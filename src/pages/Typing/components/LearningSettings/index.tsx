import { TypingContext, TypingStateActionType } from '../../store'
import { dictationStatsSourceAtom, loopWordConfigAtom, twoPassChapterAtom, wordDictationConfigAtom } from '@/store'
import type { WordDictationType } from '@/typings'
import { Popover, Switch, Transition } from '@headlessui/react'
import { useAtom } from 'jotai'
import { Menu, X } from 'lucide-react'
import { Fragment, useCallback, useContext } from 'react'
import { useHotkeys } from 'react-hotkeys-hook'

const dictationStatsSourceList = [
  { name: '独立（从零）', value: 'dictation' as const },
  { name: '跟随打字', value: 'typing' as const },
  { name: '只练打字生疏', value: 'typing-rusty' as const },
]
const wordDictationTypeList: { name: string; type: WordDictationType }[] = [
  { name: '全部隐藏', type: 'hideAll' },
  { name: '隐藏元音', type: 'hideVowel' },
  { name: '隐藏辅音', type: 'hideConsonant' },
  { name: '随机隐藏', type: 'randomHide' },
]
const loopOptions = [1, 3, 5, 8, Number.MAX_SAFE_INTEGER]

/**
 * 学习设置：把默写、一抄一默、释义显示、单词循环收进同一个入口。
 * 朗读相关仍在“朗读设置”，MD 版式让位由内容溢出自动触发，不再手控。
 */
export default function LearningSettings() {
  const { state, dispatch } = useContext(TypingContext) ?? {}
  const [wordDictationConfig, setWordDictationConfig] = useAtom(wordDictationConfigAtom)
  const [dictationStatsSource, setDictationStatsSource] = useAtom(dictationStatsSourceAtom)
  const [twoPassChapter, setTwoPassChapter] = useAtom(twoPassChapterAtom)
  const [{ times: loopTimes }, setLoopWordConfig] = useAtom(loopWordConfigAtom)
  const transVisible = state?.isTransVisible ?? true

  const toggleWordDictation = useCallback(() => {
    setWordDictationConfig((old) => {
      if (!old.isOpen) return { ...old, isOpen: true, openBy: 'user' }
      return { ...old, isOpen: false }
    })
  }, [setWordDictationConfig])

  const toggleTransVisible = useCallback(() => {
    dispatch?.({ type: TypingStateActionType.TOGGLE_TRANS_VISIBLE })
  }, [dispatch])

  // 保留原有快捷键；迁移图标入口后快捷键仍可用。
  useHotkeys('ctrl+v', toggleWordDictation, { enableOnFormTags: true, preventDefault: true }, [toggleWordDictation])
  useHotkeys('ctrl+shift+v', toggleTransVisible, { enableOnFormTags: true, preventDefault: true }, [toggleTransVisible])

  return (
    <Popover className="relative">
      {({ open, close }) => (
        <>
          <Popover.Button
            type="button"
            data-testid="learning-settings-button"
            aria-label="学习设置"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              open
                ? 'bg-indigo-500 text-white'
                : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-900/40 dark:text-indigo-300 dark:hover:bg-indigo-900/70'
            }`}
          >
            <Menu className="h-3.5 w-3.5" />
            学习设置
          </Popover.Button>

          <Transition
            as={Fragment}
            enter="transition ease-out duration-150"
            enterFrom="opacity-0 translate-y-1"
            enterTo="opacity-100 translate-y-0"
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100 translate-y-0"
            leaveTo="opacity-0 translate-y-1"
          >
            <Popover.Panel className="absolute right-0 top-full z-50 mt-2 max-h-[calc(100vh-140px)] w-[360px] overflow-y-auto rounded-2xl border border-gray-100 bg-white p-4 text-left shadow-xl dark:border-gray-700 dark:bg-gray-800">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-500 dark:bg-indigo-900/50 dark:text-indigo-300">
                  <Menu className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">学习设置</h2>
                  <p className="mt-0.5 text-[11px] text-gray-400">练习方式与阅读显示</p>
                </div>
                <button
                  type="button"
                  onClick={close}
                  aria-label="关闭学习设置"
                  className="rounded p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mb-2 mt-4 text-[11px] text-gray-400">练习方式</p>
              <div className="rounded-xl border border-gray-100 dark:border-gray-700">
                <div className="flex items-start justify-between gap-4 px-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-200">默写模式</p>
                    <p className="mt-0.5 text-[11px] leading-4 text-gray-400">隐藏部分字母，检验拼写</p>
                  </div>
                  <Switch
                    checked={wordDictationConfig.isOpen}
                    onChange={toggleWordDictation}
                    className="switch-root"
                    aria-label="默写模式"
                    data-testid="learning-dictation"
                  >
                    <span aria-hidden="true" className="switch-thumb" />
                  </Switch>
                </div>

                {wordDictationConfig.isOpen && (
                  <div className="grid grid-cols-2 gap-2 border-t border-gray-100 px-3 pb-3 pt-2 dark:border-gray-700">
                    <label className="block text-[11px] text-gray-400">
                      默写模式
                      <select
                        data-testid="learning-dictation-type"
                        value={wordDictationConfig.type}
                        onChange={(event) => setWordDictationConfig((old) => ({ ...old, type: event.target.value as WordDictationType }))}
                        className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-600 outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                      >
                        {wordDictationTypeList.map((item) => (
                          <option key={item.type} value={item.type}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-[11px] text-gray-400">
                      默写熟练度
                      <select
                        data-testid="learning-dictation-stats"
                        value={dictationStatsSource}
                        onChange={(event) => setDictationStatsSource(event.target.value as typeof dictationStatsSource)}
                        className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-600 outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                      >
                        {dictationStatsSourceList.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}

                <div className="flex items-start justify-between gap-4 border-t border-gray-100 px-3 py-3 dark:border-gray-700">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-200">
                      一抄一默
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-indigo-500 dark:bg-indigo-900/60 dark:text-indigo-300">
                        NEW
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] leading-4 text-gray-400">章节内先抄写一遍，结束后自动进入默写</p>
                  </div>
                  <Switch
                    checked={twoPassChapter}
                    onChange={setTwoPassChapter}
                    className="switch-root"
                    aria-label="一抄一默"
                    data-testid="learning-two-pass"
                  >
                    <span aria-hidden="true" className="switch-thumb" />
                  </Switch>
                </div>
              </div>

              <p className="mb-2 mt-4 text-[11px] text-gray-400">显示与阅读</p>
              <div className="rounded-xl border border-gray-100 dark:border-gray-700">
                <div className="flex items-start justify-between gap-4 px-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-200">显示释义</p>
                    <p className="mt-0.5 text-[11px] leading-4 text-gray-400">关闭后隐藏单词释义与 MD 译文</p>
                  </div>
                  <Switch
                    checked={transVisible}
                    onChange={toggleTransVisible}
                    className="switch-root"
                    aria-label="显示释义"
                    data-testid="learning-translation"
                  >
                    <span aria-hidden="true" className="switch-thumb" />
                  </Switch>
                </div>
                <p className="border-t border-gray-100 px-3 py-2.5 text-[11px] leading-4 text-gray-400 dark:border-gray-700">
                  MD 内容溢出时，底部的 Speed 和页脚会自动让位；译文保持在卡片底部，长文只在卡片内滚动。
                </p>
              </div>

              <p className="mb-2 mt-4 text-[11px] text-gray-400">节奏</p>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 px-3 py-3 dark:border-gray-700">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-200">单词循环</p>
                  <p className="mt-0.5 text-[11px] leading-4 text-gray-400">每个词练习的次数</p>
                </div>
                <div className="flex items-center gap-1">
                  {loopOptions.map((value) => {
                    const selected = loopTimes === value
                    const label = value === Number.MAX_SAFE_INTEGER ? '∞' : String(value)
                    return (
                      <button
                        key={label}
                        type="button"
                        data-testid={`learning-loop-${label}`}
                        aria-pressed={selected}
                        onClick={() => setLoopWordConfig((old) => ({ ...old, times: value }))}
                        className={`min-w-7 h-7 rounded-lg px-1.5 text-xs font-semibold transition-colors ${
                          selected
                            ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/60 dark:text-indigo-300'
                            : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </Popover.Panel>
          </Transition>
        </>
      )}
    </Popover>
  )
}
