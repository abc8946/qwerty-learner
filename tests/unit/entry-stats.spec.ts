import { autoLevelTogglePatch, entryStatsToDbPatch } from '../../src/core/practice/entry-stats'
import { normalizeWordStats } from '../../src/core/practice/level'
import { expect, test } from '@playwright/test'

const stats = normalizeWordStats({ level: 2, streak: 1, correctCount: 4, rusty: true, mastered: true })

test('打字统计映射到对应字段', () => {
  expect(entryStatsToDbPatch(stats, 'typing', 123)).toEqual({
    level: 2,
    streak: 1,
    correctCount: 4,
    rusty: true,
    mastered: true,
    lastPracticedAt: 123,
  })
})

test('默写统计映射到独立字段', () => {
  expect(entryStatsToDbPatch(stats, 'dictation', 123, 456)).toEqual({
    dictationLevel: 2,
    dictationStreak: 1,
    dictationCorrectCount: 4,
    dictationRusty: true,
    dictationMastered: true,
    dictationMasteredAt: 456,
    dictationLastPracticedAt: 123,
  })
})

test('自动熟练度开关只写对应模式', () => {
  expect(autoLevelTogglePatch('typing', true)).toEqual({ autoLevelDisabled: true })
  expect(autoLevelTogglePatch('dictation', false)).toEqual({ dictationAutoLevelDisabled: false })
})
