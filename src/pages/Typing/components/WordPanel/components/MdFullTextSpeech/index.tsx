import useChunkedSpeech from '@/pages/Center/hooks/useChunkedSpeech'
import { mdFullTextOnlyAtom, readingConfigAtom } from '@/store'
import type { WordWithIndex } from '@/typings'
import { buildTargetSentenceSpeech } from '@/utils/markdown/parser'
import { useAtomValue } from 'jotai'
import { useEffect, useRef } from 'react'

/**
 * MD「全文连听」：不读单词，也不按 token 逐段朗读。
 * - 进入单元时读一遍全文；
 * - 单元中途开启时，从当前句读到单元结尾；
 * - 关闭后立即停止，逐词朗读恢复；
 * - 不参与 mdWaitSentence，不阻塞打字。
 */
export default function MdFullTextSpeech({ word }: { word?: WordWithIndex }) {
  const mdFullTextOnly = useAtomValue(mdFullTextOnlyAtom)
  const readingConfig = useAtomValue(readingConfigAtom)
  const { speakChunks, cancel, isSupported } = useChunkedSpeech()

  const wordRef = useRef(word)
  const speakChunksRef = useRef(speakChunks)
  const cancelRef = useRef(cancel)
  const readingConfigRef = useRef(readingConfig)
  wordRef.current = word
  speakChunksRef.current = speakChunks
  cancelRef.current = cancel
  readingConfigRef.current = readingConfig

  const markdown = word?.markdown
  const unitKey = markdown?.unitIndex
  const prevEnabledRef = useRef(false)
  const prevUnitRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (unitKey === undefined) return

    if (!mdFullTextOnly) {
      if (prevEnabledRef.current) cancelRef.current()
      prevEnabledRef.current = false
      prevUnitRef.current = unitKey
      return
    }

    if (!isSupported) return

    const wasEnabled = prevEnabledRef.current
    const unitChanged = prevUnitRef.current !== unitKey
    const mode = unitChanged || !wasEnabled ? 'all' : 'rest'
    const currentMarkdown = wordRef.current?.markdown
    if (!currentMarkdown) return

    const text = buildTargetSentenceSpeech(currentMarkdown.unitSource, currentMarkdown.boldIndex, mode)
    cancelRef.current()
    if (text) {
      const config = readingConfigRef.current
      speakChunksRef.current([text], {
        voiceURI: config.voiceURI,
        rate: config.rate,
        volume: config.volume,
        lang: 'en-US',
      })
    }

    prevEnabledRef.current = true
    prevUnitRef.current = unitKey
    // 只在开关、单元、语音支持变化时决策；token 切换不重读。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mdFullTextOnly, unitKey, isSupported])

  useEffect(
    () => () => {
      cancelRef.current()
    },
    [],
  )

  return null
}
