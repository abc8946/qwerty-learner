import { buildTargetSentenceSpeech, splitUnitTranslation } from '../../src/utils/markdown/parser'
import { expect, test } from '@playwright/test'

test.describe('MD 单元翻译与朗读文本', () => {
  test('最后一行 // 是翻译，去掉该行保留其他行', () => {
    expect(splitUnitTranslation('First line.\n// 翻译')).toEqual({ body: 'First line.', translationLine: '// 翻译' })

    const earlier = splitUnitTranslation('First line.\n// 注释\n// 翻译')
    expect(earlier.body).toBe('First line.\n// 注释')
    expect(earlier.translationLine).toBe('// 翻译')

    expect(splitUnitTranslation('First line.').translationLine).toBeNull()
  })

  test('只读目标词所在句，且不读翻译', () => {
    const source = 'The **quick** fox jumps. A **fox** runs.\n// 翻译'
    expect(buildTargetSentenceSpeech(source, 0)).toBe('The quick fox jumps.')
    expect(buildTargetSentenceSpeech(source, 1)).toBe('A fox runs.')
    expect(buildTargetSentenceSpeech(source, 0)).not.toContain('翻译')
  })

  test('去掉 Markdown 标记', () => {
    const source = '## Title\nThe **quick** fox jumps.\n// 翻译'
    expect(buildTargetSentenceSpeech(source, 0)).toBe('The quick fox jumps.')
  })
})
