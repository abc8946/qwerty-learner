import { expect, test } from '@playwright/test'

test.use({ baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173' })

test.describe('MD 等句与反斜杠跳过', () => {
  test.skip(!process.env.E2E_LOCAL, '需要本地 dev server（E2E_LOCAL=1）')

  test('等整句读完再继续，按 \\ 立即到下一词', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __spoken: string[]; SpeechSynthesisUtterance: unknown; speechSynthesis: unknown }
      w.__spoken = []

      class FakeUtterance {
        text: string
        lang = ''
        rate = 1
        volume = 1
        voice: { voiceURI: string; name: string; lang: string } | null = null
        onend: (() => void) | null = null
        onerror: (() => void) | null = null

        constructor(text: string) {
          this.text = text
        }
      }

      w.SpeechSynthesisUtterance = FakeUtterance
      const stub = {
        speak(utterance: FakeUtterance) {
          w.__spoken.push(utterance.text)
          // 故意不触发 onend：模拟“等整句读完”卡住，用 \ 跳过
        },
        cancel() {
          // noop
        },
        getVoices() {
          return []
        },
        speaking: false,
        pending: false,
        addEventListener() {
          // noop
        },
        removeEventListener() {
          // noop
        },
      }
      Object.defineProperty(window, 'speechSynthesis', { value: stub, configurable: true })
    })

    await page.goto('/markdown')
    await page.locator('textarea').fill('The **quick** fox jumps.\n// 敏捷的狐狸跳过了那只懒狗。')
    await page.locator('input[placeholder="词单名称（可留空）"]').fill('MD 等句测试')
    await page.getByRole('button', { name: '导入并保存' }).click()

    const item = page.locator('li').filter({ hasText: 'MD 等句测试' }).first()
    await expect(item).toBeVisible()
    await item.getByRole('button', { name: '开始练习' }).click()
    await expect(page).toHaveURL(/\/$/)

    await page.waitForTimeout(800)
    if (await page.getByLabel('关闭提示').count()) await page.getByLabel('关闭提示').click()
    await page.keyboard.press('Enter')
    await page.keyboard.type('quick')

    await expect(page.getByText(/朗读中/)).toBeVisible()
    await expect(page.getByRole('button', { name: '返回 Markdown 页' })).toHaveCount(0)

    const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken)
    expect(spoken.join(' ')).toContain('The quick fox jumps.')
    expect(spoken.join(' ')).not.toContain('敏捷')

    await page.keyboard.press('Backslash')
    await expect(page.getByRole('button', { name: '返回 Markdown 页' })).toBeVisible()
  })
})
