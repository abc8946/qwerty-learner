import type { PracticeStatsMode, WordPracticeStats } from './level'
import type { IWordListItem } from '@/utils/db/word-list'

/** 按模式取条目的熟练度；默写从独立字段读取 */
export function getItemStats(item: IWordListItem, mode: PracticeStatsMode): WordPracticeStats {
  if (mode === 'dictation') {
    return {
      level: item.dictationLevel ?? 0,
      streak: item.dictationStreak ?? 0,
      correctCount: item.dictationCorrectCount ?? 0,
      rusty: item.dictationRusty ?? false,
      lastPracticedAt: item.dictationLastPracticedAt,
    }
  }
  return {
    level: item.level ?? 0,
    streak: item.streak ?? 0,
    correctCount: item.correctCount ?? 0,
    rusty: item.rusty ?? false,
    lastPracticedAt: item.lastPracticedAt,
  }
}
