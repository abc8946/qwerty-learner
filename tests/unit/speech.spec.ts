import { computeSentenceStartDelay, computeSpeechWaitTimeoutMs } from '../../src/utils/speech'
import { expect, test } from '@playwright/test'

test.describe('句子预启动延迟', () => {
  test('按单词时长减去提前量', () => {
    expect(computeSentenceStartDelay(1000, 300)).toBe(700)
    expect(computeSentenceStartDelay(2000, 300)).toBe(1700)
    expect(computeSentenceStartDelay(300, 300)).toBe(0)
    expect(computeSentenceStartDelay(1000, 2000)).toBe(0)
  })

  test('不预启动的情况', () => {
    expect(computeSentenceStartDelay(1000, 0)).toBeNull()
    expect(computeSentenceStartDelay(1000, -50)).toBeNull()
    expect(computeSentenceStartDelay(undefined, 300)).toBeNull()
    expect(computeSentenceStartDelay(0, 300)).toBeNull()
  })
})

test.describe('例句朗读等待兜底', () => {
  test('长句和整段朗读不再被固定 10s 截断', () => {
    const sentence = 'The quick brown fox jumps over the lazy dog while the whole class is waiting for the example sentence to finish.'
    expect(computeSpeechWaitTimeoutMs(sentence, 0.95)).toBeGreaterThan(10000)
    expect(computeSpeechWaitTimeoutMs(sentence.repeat(5), 0.95)).toBeGreaterThan(computeSpeechWaitTimeoutMs(sentence, 0.95))
  })

  test('语速越慢，兜底时间越长；空文本仍保留最短保护', () => {
    const sentence = 'A sentence long enough to show the difference between speech rates.'
    expect(computeSpeechWaitTimeoutMs(sentence, 0.6)).toBeGreaterThan(computeSpeechWaitTimeoutMs(sentence, 1.4))
    expect(computeSpeechWaitTimeoutMs('', 0.95)).toBe(10000)
    expect(computeSpeechWaitTimeoutMs(sentence, Number.NaN)).toBe(computeSpeechWaitTimeoutMs(sentence, 0.95))
  })
})
