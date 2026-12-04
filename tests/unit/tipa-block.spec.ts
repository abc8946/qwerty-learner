import { extractPracticeWords, placeholderOf } from '../../src/utils/markdown/parser'
import { expect, test } from '@playwright/test'

test.describe('@tipa 代码块', () => {
  test('每行一个 token，忽略空行与 # 注释，渲染源保留代码块', () => {
    const source = ['```@tipa', '\\:t', '', '\\*j', '# 注释', '```', '// 卷舌、硬腭'].join('\n')
    const { words, renderSource } = extractPracticeWords(source)
    expect(words).toEqual(['\\:t', '\\*j'])
    expect(renderSource).toContain('```@tipa')
    expect(renderSource).not.toContain(placeholderOf(0))
  })

  test('普通代码块不产生 token', () => {
    const { words } = extractPracticeWords('```js\n**not-a-word**\n```')
    expect(words).toEqual([])
  })

  test('与正文加粗混用时占位符索引仍对应 words', () => {
    const source = ['```@tipa', '\\:t', '```', 'The **quick** fox.'].join('\n')
    const { words, renderSource } = extractPracticeWords(source)
    expect(words).toEqual(['\\:t', 'quick'])
    expect(renderSource).toContain(placeholderOf(1))
  })
})

test('单字母与任意非 # 行都作为 token', () => {
  const source = ['```@tipa', 'N', 'T', '# 注释', '', '\\textipa{kwɪk}', '```'].join('\n')
  const { words, tipaIndexes } = extractPracticeWords(source)
  expect(words).toEqual(['N', 'T', '\\textipa{kwɪk}'])
  expect(tipaIndexes).toEqual([0, 1, 2])
})
