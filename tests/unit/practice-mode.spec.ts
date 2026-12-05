import { getItemStats } from '../../src/core/practice/item-stats'
import { buildListPracticeWords } from '../../src/core/practice/list-words'
import type { IWordListItem } from '../../src/utils/db/word-list'
import { expect, test } from '@playwright/test'

const base: IWordListItem = {
  id: 1,
  listId: 1,
  word: 'test',
  content: '**test**',
  kind: 'word',
  dict: 'cet4',
  createTime: 1,
}

test.describe('两套熟练度', () => {
  test('打字与默写字段互相独立', () => {
    const item: IWordListItem = {
      ...base,
      level: 2,
      streak: 1,
      correctCount: 8,
      rusty: false,
      dictationLevel: 0,
      dictationStreak: 0,
      dictationCorrectCount: 0,
      dictationRusty: true,
    }

    expect(getItemStats(item, 'typing')).toMatchObject({ level: 2, streak: 1, correctCount: 8, rusty: false })
    expect(getItemStats(item, 'dictation')).toMatchObject({ level: 0, streak: 0, correctCount: 0, rusty: true })
  })

  test('缺省默写字段从 0 开始', () => {
    expect(getItemStats(base, 'dictation')).toMatchObject({ level: 0, streak: 0, correctCount: 0, rusty: false })
  })
})

test('buildListPracticeWords 按模式选择 entryStats', () => {
  const item: IWordListItem = {
    ...base,
    content: '**test**',
    level: 2,
    streak: 1,
    correctCount: 8,
    dictationLevel: 0,
    dictationStreak: 0,
    dictationCorrectCount: 0,
    dictationRusty: true,
  }

  const typingWords = buildListPracticeWords([item], 'typing')
  const dictationWords = buildListPracticeWords([item], 'dictation')

  expect(typingWords[0].entryStats).toMatchObject({ level: 2, streak: 1, correctCount: 8 })
  expect(dictationWords[0].entryStats).toMatchObject({ level: 0, streak: 0, correctCount: 0, rusty: true })
})
