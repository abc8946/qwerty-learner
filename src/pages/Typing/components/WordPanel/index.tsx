import { TypingContext, TypingStateActionType } from '../../store'
import type { TypingState } from '../../store/type'
import PrevAndNextWord from '../PrevAndNextWord'
import Progress from '../Progress'
import MarkdownUnit from './components/MarkdownUnit'
import Phonetic from './components/Phonetic'
import Translation from './components/Translation'
import WordComponent from './components/Word'
import { usePrefetchPronunciationSound } from '@/hooks/usePronunciation'
import {
  fontSizeConfigAtom,
  isReviewModeAtom,
  isShowPrevAndNextWordAtom,
  isWordListCenterOpenAtom,
  loopWordConfigAtom,
  mdVerifyNonceAtom,
  phoneticConfigAtom,
  reviewModeInfoAtom,
} from '@/store'
import type { Word } from '@/typings'
import { parseUnitTranslation } from '@/utils/markdown/parser'
import { useAtomValue, useSetAtom } from 'jotai'
import { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useHotkeys } from 'react-hotkeys-hook'

export default function WordPanel() {
  // eslint-disable-next-line  @typescript-eslint/no-non-null-assertion
  const { state, dispatch } = useContext(TypingContext)!
  const phoneticConfig = useAtomValue(phoneticConfigAtom)
  const fontSizeConfig = useAtomValue(fontSizeConfigAtom)
  const isShowPrevAndNextWord = useAtomValue(isShowPrevAndNextWordAtom)
  const isWordListCenterOpen = useAtomValue(isWordListCenterOpenAtom)
  const [wordComponentKey, setWordComponentKey] = useState(0)
  const [currentWordExerciseCount, setCurrentWordExerciseCount] = useState(0)
  const { times: loopWordTimes } = useAtomValue(loopWordConfigAtom)
  // Looping the same word keeps this index. Skip, previous, and a new chapter do not.
  useEffect(() => {
    setCurrentWordExerciseCount(0)
  }, [state.chapterData.index, state.chapterData.words])
  const currentWord = state.chapterData.words[state.chapterData.index]
  const nextWord = state.chapterData.words[state.chapterData.index + 1] as Word | undefined
  const mdTranslation = useMemo(
    () => (currentWord?.markdown?.unitSource ? parseUnitTranslation(currentWord.markdown.unitSource) : null),
    [currentWord?.markdown?.unitSource],
  )
  const mdTranslationText = currentWord ? mdTranslation?.redirects[currentWord.name.toLowerCase()] ?? currentWord.trans[0] ?? '' : ''

  const setReviewModeInfo = useSetAtom(reviewModeInfoAtom)
  const isReviewMode = useAtomValue(isReviewModeAtom)
  const mdVerifyNonce = useAtomValue(mdVerifyNonceAtom)

  usePrefetchPronunciationSound(currentWord?.markdown ? undefined : nextWord?.name)

  const reloadCurrentWordComponent = useCallback(() => {
    setWordComponentKey((old) => old + 1)
  }, [])

  const updateReviewRecord = useCallback(
    (state: TypingState) => {
      setReviewModeInfo((old) => ({
        ...old,
        reviewRecord: old.reviewRecord ? { ...old.reviewRecord, index: state.chapterData.index } : undefined,
      }))
    },
    [setReviewModeInfo],
  )

  const onFinish = useCallback(() => {
    if (state.chapterData.index < state.chapterData.words.length - 1 || currentWordExerciseCount < loopWordTimes - 1) {
      // 用户完成当前单词
      if (currentWordExerciseCount < loopWordTimes - 1) {
        setCurrentWordExerciseCount((old) => old + 1)
        dispatch({ type: TypingStateActionType.LOOP_CURRENT_WORD })
        reloadCurrentWordComponent()
      } else {
        setCurrentWordExerciseCount(0)
        if (isReviewMode) {
          dispatch({
            type: TypingStateActionType.NEXT_WORD,
            payload: {
              updateReviewRecord,
            },
          })
        } else {
          dispatch({ type: TypingStateActionType.NEXT_WORD })
        }
      }
    } else {
      // 用户完成当前章节
      dispatch({ type: TypingStateActionType.FINISH_CHAPTER })
      if (isReviewMode) {
        setReviewModeInfo((old) => ({ ...old, reviewRecord: old.reviewRecord ? { ...old.reviewRecord, isFinished: true } : undefined }))
      }
    }
  }, [
    state.chapterData.index,
    state.chapterData.words.length,
    currentWordExerciseCount,
    loopWordTimes,
    dispatch,
    reloadCurrentWordComponent,
    isReviewMode,
    updateReviewRecord,
    setReviewModeInfo,
  ])

  const onSkipWord = useCallback(
    (type: 'prev' | 'next') => {
      dispatch({ type: TypingStateActionType.STEP_WORD, direction: type })
    },
    [dispatch],
  )

  useHotkeys(
    'Ctrl + Shift + ArrowLeft',
    (e) => {
      e.preventDefault()
      onSkipWord('prev')
    },
    { preventDefault: true, enabled: !isWordListCenterOpen },
    [isWordListCenterOpen],
  )

  useHotkeys(
    'Ctrl + Shift + ArrowRight',
    (e) => {
      e.preventDefault()
      onSkipWord('next')
    },
    { preventDefault: true, enabled: !isWordListCenterOpen },
    [isWordListCenterOpen],
  )
  const [isShowTranslation, setIsHoveringTranslation] = useState(false)

  const handleShowTranslation = useCallback((checked: boolean) => {
    setIsHoveringTranslation(checked)
  }, [])

  useHotkeys(
    'tab',
    () => {
      handleShowTranslation(true)
    },
    { enableOnFormTags: true, preventDefault: true, enabled: !isWordListCenterOpen },
    [isWordListCenterOpen],
  )

  useHotkeys(
    'tab',
    () => {
      handleShowTranslation(false)
    },
    { enableOnFormTags: true, keyup: true, preventDefault: true, enabled: !isWordListCenterOpen },
    [isWordListCenterOpen],
  )

  const shouldShowTranslation = useMemo(() => {
    return isShowTranslation || state.isTransVisible
  }, [isShowTranslation, state.isTransVisible])

  if (currentWord?.markdown) {
    return (
      <div className="relative flex h-full w-full flex-col overflow-hidden">
        <div className="container absolute inset-x-0 top-0 z-10 flex h-24 justify-between px-12 pt-6">
          {isShowPrevAndNextWord && state.isTyping && (
            <>
              <PrevAndNextWord type="prev" />
              <PrevAndNextWord type="next" />
            </>
          )}
        </div>

        <div className="relative flex h-[50%] w-full shrink-0 flex-col items-center justify-end px-12 pb-[2%]">
          {!state.isTyping && (
            <div className="absolute inset-0 z-10 flex items-center justify-center backdrop-blur-sm">
              <p className="w-full select-none text-center text-xl text-gray-600 dark:text-gray-50">
                按任意键{state.timerData.time ? '继续' : '开始'}
              </p>
            </div>
          )}
          <WordComponent
            word={currentWord}
            onFinish={onFinish}
            fontScale={1.1}
            key={`${state.chapterData.index}-${wordComponentKey + mdVerifyNonce}`}
          />
          <div className="flex max-w-full flex-wrap items-center justify-center gap-x-4 gap-y-1">
            {phoneticConfig.isOpen && <Phonetic word={currentWord} />}
            {state.isTransVisible !== false && mdTranslationText && (
              <span
                className="max-w-full text-center font-sans text-gray-600 dark:text-gray-400"
                style={{ fontSize: `${fontSizeConfig.translateFont}px` }}
              >
                {mdTranslationText}
              </span>
            )}
          </div>
        </div>

        <div className="flex min-h-0 w-full flex-1 flex-col items-center">
          <MarkdownUnit word={currentWord} />
          <Progress className={`mb-2 mt-2 shrink-0 ${state.isTyping ? 'opacity-100' : 'opacity-0'}`} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center">
      <div className="container flex h-24 w-full shrink-0 grow-0 justify-between px-12 pt-10">
        {isShowPrevAndNextWord && state.isTyping && (
          <>
            <PrevAndNextWord type="prev" />
            <PrevAndNextWord type="next" />
          </>
        )}
      </div>
      <div className="container flex flex-grow flex-col items-center justify-center">
        {currentWord && (
          <div className="relative flex w-full justify-center">
            {!state.isTyping && (
              <div className="absolute flex h-full w-full justify-center">
                <div className="z-10 flex w-full items-center backdrop-blur-sm">
                  <p className="w-full select-none text-center text-xl text-gray-600 dark:text-gray-50">
                    按任意键{state.timerData.time ? '继续' : '开始'}
                  </p>
                </div>
              </div>
            )}
            <div className="relative">
              <WordComponent word={currentWord} onFinish={onFinish} key={`${state.chapterData.index}-${wordComponentKey}`} />
              {phoneticConfig.isOpen && <Phonetic word={currentWord} />}
              <Translation
                trans={currentWord.trans.join('；')}
                showTrans={shouldShowTranslation}
                onMouseEnter={() => handleShowTranslation(true)}
                onMouseLeave={() => handleShowTranslation(false)}
              />
            </div>
          </div>
        )}
      </div>
      <Progress className={`mb-10 mt-auto ${state.isTyping ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  )
}
