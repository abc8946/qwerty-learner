import { buildTargetSentenceSpeech, parseMarkdownUnitDirectives, splitUnitTranslation } from '../../src/utils/markdown/parser'
import { expect, test } from '@playwright/test'

test.describe('MD 单元翻译与朗读文本', () => {
  test('最后一行 // 是翻译，去掉该行保留其他行', () => {
    expect(splitUnitTranslation('First line.\n// 翻译')).toEqual({ body: 'First line.', translationLine: '// 翻译' })

    const earlier = splitUnitTranslation('First line.\n// 注释\n// 翻译')
    expect(earlier.body).toBe('First line.')
    expect(earlier.translationLine).toBe('// 翻译')

    expect(splitUnitTranslation('First line.').translationLine).toBeNull()
  })

  test('只读目标词所在句，且不读翻译', () => {
    const source = 'The **quick** fox jumps. A **fox** runs.\n// 翻译'
    expect(buildTargetSentenceSpeech(source, 0, 'current')).toBe('The quick fox jumps.')
    expect(buildTargetSentenceSpeech(source, 1, 'current')).toBe('A fox runs.')
    expect(buildTargetSentenceSpeech(source, 0, 'current')).not.toContain('翻译')
    expect(buildTargetSentenceSpeech(source, 0, 'all')).toBe('The quick fox jumps. A fox runs.')
    expect(buildTargetSentenceSpeech(source, 0, 'first')).toBe('The quick fox jumps.')
  })

  test('去掉 Markdown 标记', () => {
    const source = '## Title\nThe **quick** fox jumps.\n// 翻译'
    expect(buildTargetSentenceSpeech(source, 0, 'current')).toBe('The quick fox jumps.')
  })
})
test.describe('@read 指令', () => {
  test('显式 @read current 从正文移除', () => {
    const parsed = parseMarkdownUnitDirectives('<!-- @read current -->\nThe **quick** fox jumps.')
    expect(parsed.readMode).toBe('current')
    expect(parsed.body).toBe('The **quick** fox jumps.')
    expect(parsed.warning).toBeNull()
  })

  test('非法值 warning，并回退 next', () => {
    const parsed = parseMarkdownUnitDirectives('<!-- @read strange -->\nText')
    expect(parsed.readMode).toBe('next')
    expect(parsed.warning).toContain('all / first / current / next / rest')
  })
})
test('@read first 作为默认朗读范围', () => {
  const source = '<!-- @read first -->\nFirst **quick** sentence.\nSecond **quick** sentence.\n// 译文'
  expect(buildTargetSentenceSpeech(source, 0)).toBe('First quick sentence.')
  expect(buildTargetSentenceSpeech(source, 0, 'all')).toBe('First quick sentence. Second quick sentence.')
})

test('@phrase 代码块不成为朗读首句', () => {
  const source = [
    '```@phrase',
    'account for',
    '```',
    '',
    'The rise accounts for the change in demand.',
    '',
    'Scientists must account for unexpected results.',
    '// 说明变化。',
  ].join('\n')
  expect(buildTargetSentenceSpeech(source, 0, 'first')).toBe('The rise accounts for the change in demand.')
  expect(buildTargetSentenceSpeech(source, 0, 'all')).toBe(
    'The rise accounts for the change in demand. Scientists must account for unexpected results.',
  )
  expect(buildTargetSentenceSpeech(source, 0, 'current')).toBe('The rise accounts for the change in demand.')
})

test('@phrase 无显式 @read 时默认只读第一条', () => {
  const source = ['```@phrase', 'account for', '```', 'First example.', 'Second example.'].join('\n')
  expect(parseMarkdownUnitDirectives(source).readMode).toBe('first')
})

test('@phrase 的显式 @read all 可以覆盖默认值', () => {
  const source = ['<!-- @read all -->', '```@phrase', 'account for', '```', 'First example.', 'Second example.'].join('\n')
  expect(parseMarkdownUnitDirectives(source).readMode).toBe('all')
})

test('默认朗读范围为 next，显式 @read next/rest 可覆盖', () => {
  expect(parseMarkdownUnitDirectives('Text').readMode).toBe('next')
  expect(parseMarkdownUnitDirectives('<!-- @read next -->\nText').readMode).toBe('next')
  expect(parseMarkdownUnitDirectives('<!-- @read rest -->\nText').readMode).toBe('rest')
})

test('next：读当前句到下一 token 所在句之前，末词读当前句', () => {
  const source = 'First **quick** sentence. Second sentence. Third **quick** sentence. Fourth **quick** sentence.'
  expect(buildTargetSentenceSpeech(source, 0, 'next')).toBe('First quick sentence. Second sentence.')
  expect(buildTargetSentenceSpeech(source, 1, 'next')).toBe('Third quick sentence.')
  expect(buildTargetSentenceSpeech(source, 2, 'next')).toBe('Fourth quick sentence.')
})

test('next：同句后续 token 不重复读；current 仍可单独读该句', () => {
  const source = 'The **quick** **fox** jumps. Second **quick** sentence.'
  expect(buildTargetSentenceSpeech(source, 0, 'next')).toBe('The quick fox jumps.')
  expect(buildTargetSentenceSpeech(source, 1, 'next')).toBeNull()
  expect(buildTargetSentenceSpeech(source, 1, 'current')).toBe('The quick fox jumps.')
  expect(buildTargetSentenceSpeech(source, 2, 'next')).toBe('Second quick sentence.')
})

test('rest：从当前句读到单元结尾', () => {
  const source = 'First **quick** sentence. Second **quick** sentence. Third **quick** sentence.'
  expect(buildTargetSentenceSpeech(source, 1, 'rest')).toBe('Second quick sentence. Third quick sentence.')
})