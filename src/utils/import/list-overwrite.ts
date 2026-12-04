import type { IWordListItem } from '@/utils/db/word-list'
import type { WordListOverwriteEntry } from '@/utils/db/word-list'
import { extractPracticeWords, parseUnitTranslation } from '@/utils/markdown/parser'
import { parseMarkdownUnits } from '@/utils/markdown/parser'

export type OverwriteParseResult = {
  entries: WordListOverwriteEntry[]
  error?: string
}

function normalizeJsonEntry(raw: unknown): WordListOverwriteEntry | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Partial<IWordListItem>
  if (typeof item.word !== 'string' || typeof item.content !== 'string') return null
  return {
    word: item.word,
    content: item.content,
    kind: item.kind ?? 'word',
    data: item.data,
    markdown: item.markdown,
  }
}

/**
 * 解析覆盖追加输入：
 * - JSON：列表导出格式 `{ name, items }` 或直接数组；
 * - 其它：按 Markdown 单元解析，每条 unit 生成一条 markdown 条目。
 */
export function parseOverwriteInput(text: string): OverwriteParseResult {
  const trimmed = text.trim()
  if (!trimmed) return { entries: [], error: '内容为空' }

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown
      const list = Array.isArray(parsed) ? parsed : (parsed as { items?: unknown }).items
      if (!Array.isArray(list)) return { entries: [], error: 'JSON 里没有 items 数组' }
      const entries = list.map(normalizeJsonEntry).filter((entry): entry is WordListOverwriteEntry => entry !== null)
      if (entries.length === 0) return { entries: [], error: 'JSON 里没有可用的 word/content 条目' }
      return { entries }
    } catch (error) {
      return { entries: [], error: error instanceof Error ? error.message : 'JSON 解析失败' }
    }
  }

  const units = parseMarkdownUnits(trimmed).filter((unit) => unit.words.length > 0)
  if (units.length === 0) return { entries: [], error: '没有解析到加粗练习词' }

  const entries = units.map((unit) => {
    const words = unit.words.length > 0 ? unit.words : extractPracticeWords(unit.source).words
    const parsed = parseUnitTranslation(unit.source)
    return {
      word: words.join('&'),
      content: unit.source,
      kind: 'markdown' as const,
      markdown: { translation: parsed.translation, redirects: parsed.redirects },
    }
  })

  return { entries }
}
