import { currentWordStart, rollbackInputToWordBoundary, splitInputBuffers } from '../../src/core/practice/input-buffer'
import { expect, test } from '@playwright/test'

test('按显式空格切分输入缓冲区', () => {
  expect(splitInputBuffers('The␣quick␣brown')).toEqual(['The', 'quick', 'brown'])
  expect(splitInputBuffers('The␣quick␣')).toEqual(['The', 'quick', ''])
})

test('定位当前单词起点', () => {
  expect(currentWordStart('The␣quick␣brown')).toBe(10)
  expect(currentWordStart('The␣quick␣')).toBe(10)
  expect(currentWordStart('The')).toBe(0)
})

test('回滚只清除当前单词，保留前面的缓冲区', () => {
  expect(rollbackInputToWordBoundary('The␣quick␣brown')).toMatchObject({
    input: 'The␣quick␣',
    start: 10,
    buffers: ['The', 'quick', ''],
  })
  expect(rollbackInputToWordBoundary('The␣quick␣').input).toBe('The␣quick␣')
  expect(rollbackInputToWordBoundary('The').input).toBe('')
})
