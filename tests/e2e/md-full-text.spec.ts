import { expect, test } from '@playwright/test'

test.use({ baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173' })

test.describe('MD 全文连听', () => {
  test.skip(!process.env.E2E_LOCAL, '需要本地 dev server（E2E_LOCAL=1）')

  test('开启后自动读完整单元，不逐词朗读也不阻塞打字', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __spoken: string[]; SpeechSynthesisUtterance: unknown; speechSynthesis: unknown }
      w.__spoken = []
      localStorage.setItem('mdFullTextOnly', 'true')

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
          // 故意让全文朗读保持进行中，验证打字不会被等待阻塞。
          setTimeout(() => utterance.onend?.(), 5000)
        },
        cancel() {
          // noop
        },
        getVoices() {
          return []
        },
        speaking: true,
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
    await page.locator('textarea').fill('First **quick** sentence. Second **quick** sentence.\n// 第一句。')
    await page.locator('input[placeholder="词单名称（可留空）"]').fill('MD 全文连听测试')
    await page.getByRole('button', { name: '导入并保存' }).click()

    const item = page.locator('li').filter({ hasText: 'MD 全文连听测试' }).first()
    await expect(item).toBeVisible()
    await item.getByRole('button', { name: '开始练习' }).click()
    await expect(page).toHaveURL(/\/$/)

    await page.waitForTimeout(800)
    if (await page.getByLabel('关闭提示').count()) await page.getByLabel('关闭提示').click()
    await page.keyboard.press('Enter')

    const fullText = 'First quick sentence. Second quick sentence.'
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.join(' ')), { timeout: 4000 })
      .toContain(fullText)

    // 设置面板里开关应为已开启状态。
    await page.getByRole('button', { name: 'Markdown 练习设置' }).click()
    await expect(page.getByTestId('md-full-text-only')).toBeChecked()
    await page.keyboard.press('Escape')

    await page.keyboard.type('quick', { delay: 30 })
    await page.waitForTimeout(500)
    await page.keyboard.type('quick', { delay: 30 })

    // 全文朗读仍在进行，但打字已完成并进入结果页，说明不等待。
    await expect(page.getByRole('button', { name: '返回 Markdown 页' })).toBeVisible({ timeout: 4000 })

    const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.join(' '))
    expect(spoken.match(/First quick sentence\. Second quick sentence\./g)).toHaveLength(1)
  })

  test('练习中开启后立即从当前句读到结尾', async ({ page }) => {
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
          setTimeout(() => utterance.onend?.(), 2000)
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
    await page.locator('textarea').fill('First **quick** sentence. Second **quick** sentence.\n// 第一句。')
    await page.locator('input[placeholder="词单名称（可留空）"]').fill('MD 全文连听切换测试')
    await page.getByRole('button', { name: '导入并保存' }).click()

    const item = page.locator('li').filter({ hasText: 'MD 全文连听切换测试' }).first()
    await expect(item).toBeVisible()
    await item.getByRole('button', { name: '开始练习' }).click()
    await expect(page).toHaveURL(/\/$/)

    await page.waitForTimeout(800)
    if (await page.getByLabel('关闭提示').count()) await page.getByLabel('关闭提示').click()
    await page.keyboard.press('Enter')

    await page.getByRole('button', { name: 'Markdown 练习设置' }).click()
    const toggle = page.getByTestId('md-full-text-only')
    await expect(toggle).not.toBeChecked()
    await toggle.check()
    await expect(toggle).toBeChecked()

    const fullText = 'First quick sentence. Second quick sentence.'
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.join(' ')), { timeout: 4000 })
      .toContain(fullText)
  })
})
