import { expect, test } from '@playwright/test'

test.use({ baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173' })

test.describe('MD 等句', () => {
  test.skip(!process.env.E2E_LOCAL, '需要本地 dev server（E2E_LOCAL=1）')

  test('等整句读完再继续', async ({ page }) => {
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
          // 让句子按真实语音节奏结束，验证“等整句读完再继续”
          setTimeout(() => utterance.onend?.(), 300)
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
    await page.waitForTimeout(300)
    await page.keyboard.type('quick')

    await expect(page.getByRole('button', { name: '返回 Markdown 页' })).toHaveCount(0)

    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.join(' ')), { timeout: 3000 })
      .toContain('The quick fox jumps.')
    const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.join(' '))
    expect(spoken).not.toContain('敏捷')

    await expect(page.getByRole('button', { name: '返回 Markdown 页' })).toBeVisible()
  })

  test('长句朗读仍在进行时不会被 10s 兜底提前推进', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as {
        __spoken: string[]
        __currentUtterance: { onend: (() => void) | null } | null
        __finishSpeech: () => void
        SpeechSynthesisUtterance: unknown
        speechSynthesis: unknown
      }
      w.__spoken = []
      w.__currentUtterance = null
      w.__finishSpeech = () => w.__currentUtterance?.onend?.()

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
          w.__currentUtterance = utterance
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
    await page
      .locator('textarea')
      .fill(
        'The **quick** fox jumps over the lazy dog while the whole class waits for the example sentence to finish without being interrupted.',
      )
    await page.locator('input[placeholder="词单名称（可留空）"]').fill('MD 长句等句测试')
    await page.getByRole('button', { name: '导入并保存' }).click()

    const item = page.locator('li').filter({ hasText: 'MD 长句等句测试' }).first()
    await expect(item).toBeVisible()
    await item.getByRole('button', { name: '开始练习' }).click()
    await expect(page).toHaveURL(/\/$/)

    await page.waitForTimeout(800)
    if (await page.getByLabel('关闭提示').count()) await page.getByLabel('关闭提示').click()
    await page.keyboard.press('Enter')

    // 先等例句开始（可能是词音频结束，也可能是 3s 启动兜底），再完成输入。
    await page.waitForFunction(() => (window as unknown as { __spoken?: string[] }).__spoken?.length, { timeout: 8000 })
    await page.keyboard.type('quick')

    // 旧实现固定 10s 后会直接推进；此时例句仍在朗读，不能出现返回按钮。
    await page.waitForTimeout(10_500)
    await expect(page.getByRole('button', { name: '返回 Markdown 页' })).toHaveCount(0)

    await page.evaluate(() => (window as unknown as { __finishSpeech: () => void }).__finishSpeech())
    await expect(page.getByRole('button', { name: '返回 Markdown 页' })).toBeVisible()
  })

})
