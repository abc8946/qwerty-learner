import { parseUnitTranslation } from '../../src/utils/markdown/parser'
import { expect, test } from '@playwright/test'

test.describe('parseUnitTranslation', () => {
  test('只把最后一个顶层 // 当翻译；代码块内 // 保留', () => {
    const source = ['The **quick** fox.', '```js', '// code comment', 'const x = 1 // inline', '```', '// 敏捷的狐狸。'].join('\n')
    const parsed = parseUnitTranslation(source)
    expect(parsed.translation).toBe('敏捷的狐狸。')
    expect(parsed.body).toContain('// code comment')
    expect(parsed.body).toContain('const x = 1 // inline')
    expect(parsed.body).not.toContain('// 敏捷的狐狸。')
    expect(parsed.warning).toBeNull()
  })

  test('多个顶层 //：只有最后一个作为翻译，前面的保留', () => {
    const parsed = parseUnitTranslation('line A\n// earlier\nline B\n// final')
    expect(parsed.translation).toBe('final')
    expect(parsed.body).toContain('// earlier')
    expect(parsed.body).not.toContain('// final')
  })

  test('规则在尾部、大小写不敏感、重复取最后一条、\\@ 转义', () => {
    const parsed = parseUnitTranslation('bucket[off]\n// 桶[偏移]@Off:偏移;@off:关闭;')
    expect(parsed.translation).toBe('桶[偏移]')
    expect(parsed.redirects.off).toBe('关闭')

    const escaped = parseUnitTranslation('mail me\\@site\n// 发到 \\@ 的地址')
    expect(escaped.translation).toBe('发到 @ 的地址')
  })

  test('空翻译 / 只有规则', () => {
    const empty = parseUnitTranslation('text\n//')
    expect(empty.translation).toBe('')
    expect(empty.redirects).toEqual({})

    const rulesOnly = parseUnitTranslation('text\n//@off:偏移;')
    expect(rulesOnly.translation).toBe('')
    expect(rulesOnly.redirects.off).toBe('偏移')
  })

  test('代码块含 // 但缺末尾翻译行时 warning，解析继续', () => {
    const parsed = parseUnitTranslation('```js\n// code\n```')
    expect(parsed.translation).toBeNull()
    expect(parsed.warning).toContain('不可控')
    expect(parsed.body).toContain('// code')
  })
})
