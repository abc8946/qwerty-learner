import { mdLayoutStageAtom } from '@/store'
import { useAtom } from 'jotai'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

type MdStage = 'base' | 'speed' | 'cover'

type MdChrome = {
  basePanelHeight: number
  speedHeight: number
  progressOuter: number
}

type UseMdLayoutOptions = {
  enabled: boolean
  unitKey?: number
  unitSource?: string
  isTransVisible?: boolean
}

/**
 * MD 练习页的四档布局：
 * base  -> 大词区 40% + MD 60%，Speed 与页脚可见
 * speed -> 内容溢出，收起 Speed，大词区高度不变，MD 吃掉释放的高度
 * cover -> 仍溢出，MD 覆盖页脚、隐藏进度条，卡片底部贴屏幕底
 * 超过 cover 可用高度后只让 MD 内部滚动；页面不滚动。
 */
export function useMdLayout({ enabled, unitKey, unitSource, isTransVisible }: UseMdLayoutOptions) {
  const [stage, setStage] = useAtom(mdLayoutStageAtom)
  const panelRef = useRef<HTMLDivElement>(null)
  const unitRef = useRef<HTMLDivElement>(null)
  const [topHeight, setTopHeight] = useState<number | null>(null)
  const [tick, setTick] = useState(0)
  const chromeRef = useRef<MdChrome | null>(null)
  const rafRef = useRef<number>()
  const stageRef = useRef<MdStage>(stage)
  stageRef.current = stage

  // 离开 MD 或组件卸载时恢复基础布局，避免污染其它页面。
  useEffect(() => {
    if (enabled) return
    chromeRef.current = null
    setTopHeight(null)
    setStage('base')
  }, [enabled, setStage])

  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      setStage('base')
    },
    [setStage],
  )

  // 窗口尺寸变化后回到 base 重新测量基准高度，再重新判定阶段。
  useEffect(() => {
    if (!enabled) return
    const onResize = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(() => {
        chromeRef.current = null
        setTopHeight(null)
        setStage('base')
        setTick((value) => value + 1)
      })
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [enabled, setStage])

  useLayoutEffect(() => {
    if (!enabled) return
    const panel = panelRef.current
    const unit = unitRef.current
    if (!panel || !unit) return

    const panelRect = panel.getBoundingClientRect()
    let chrome = chromeRef.current
    if (!chrome) {
      if (stageRef.current !== 'base') {
        setStage('base')
        return
      }
      const speed = document.querySelector('.typing-speed') as HTMLElement | null
      const progress = panel.querySelector('[data-testid="typing-progress"]') as HTMLElement | null
      const progressStyle = progress ? getComputedStyle(progress) : null
      chrome = {
        basePanelHeight: panelRect.height,
        speedHeight: speed ? speed.getBoundingClientRect().height : 0,
        progressOuter: progress
          ? progress.getBoundingClientRect().height +
            parseFloat(progressStyle?.marginTop ?? '0') +
            parseFloat(progressStyle?.marginBottom ?? '0')
          : 0,
      }
      chromeRef.current = chrome
    }

    // 720 高度下 40% 仍会被顶部操作栏压住，给大词区一个可用的最小高度。
    const nextTopHeight = Math.max(Math.round(chrome.basePanelHeight * 0.4), 264)
    setTopHeight((old) => (old === nextTopHeight ? old : nextTopHeight))

    const card = unit.querySelector('.max-w-3xl') as HTMLElement | null
    const markdownBody = card?.querySelector('.markdown-body') as HTMLElement | null
    const scroll = markdownBody?.parentElement as HTMLElement | null
    if (!card || !scroll) return

    const translation = card.lastElementChild && card.lastElementChild !== scroll ? (card.lastElementChild as HTMLElement) : null
    const cardStyle = getComputedStyle(card)
    const cardChrome =
      parseFloat(cardStyle.paddingTop) +
      parseFloat(cardStyle.paddingBottom) +
      parseFloat(cardStyle.borderTopWidth) +
      parseFloat(cardStyle.borderBottomWidth)
    const translationHeight = translation
      ? translation.getBoundingClientRect().height + parseFloat(getComputedStyle(translation).marginTop)
      : 0
    const naturalHeight = Math.ceil(scroll.scrollHeight + translationHeight + cardChrome)

    const baseAvailable = chrome.basePanelHeight - nextTopHeight - chrome.progressOuter
    const speedAvailable = baseAvailable + chrome.speedHeight
    const coverAvailable = window.innerHeight - panelRect.top - nextTopHeight
    const nextStage: MdStage = naturalHeight <= baseAvailable + 2 ? 'base' : naturalHeight <= speedAvailable + 2 ? 'speed' : 'cover'
    if (nextStage !== stageRef.current) setStage(nextStage)
    // 只在单元、显示项、窗口尺寸变化时重算；同一单元内不因打字抖动。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, unitKey, unitSource, isTransVisible, tick])

  return { panelRef, unitRef, topHeight }
}
