import { expect, test } from '@playwright/test'

test.use({ baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173' })

test.describe('学习设置', () => {
  test.skip(!process.env.E2E_LOCAL, '需要本地 dev server（E2E_LOCAL=1）')

  test('集中入口可控制一抄一默、默写、释义和单词循环', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 })
    await page.goto('/markdown')
    await page.locator('textarea').fill('The **quick** fox jumps.\n// 敏捷的狐狸跳过了那只懒狗。')
    await page.locator('input[placeholder="词单名称（可留空）"]').fill('学习设置测试')
    await page.getByRole('button', { name: '导入并保存' }).click()

    const item = page.locator('li').filter({ hasText: '学习设置测试' }).first()
    await expect(item).toBeVisible()
    await item.getByRole('button', { name: '开始练习' }).click()
    await expect(page).toHaveURL(/\/$/)
    await page.waitForTimeout(800)
    if (await page.getByLabel('关闭提示').count()) await page.getByLabel('关闭提示').click()
    await page.keyboard.press('Enter')
    await page.waitForTimeout(400)

    await page.getByTestId('learning-settings-button').click()
    await expect(page.getByRole('heading', { name: '学习设置' })).toBeVisible()

    const twoPass = page.getByTestId('learning-two-pass')
    await expect(twoPass).toHaveAttribute('aria-checked', 'false')
    await twoPass.click()
    await expect(twoPass).toHaveAttribute('aria-checked', 'true')

    const dictation = page.getByTestId('learning-dictation')
    await expect(dictation).toHaveAttribute('aria-checked', 'false')
    await dictation.click()
    await expect(dictation).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByTestId('learning-dictation-type')).toBeVisible()
    await expect(page.getByTestId('learning-dictation-stats')).toBeVisible()

    const translation = page.getByTestId('learning-translation')
    await expect(translation).toHaveAttribute('aria-checked', 'true')
    await translation.click()
    await expect(translation).toHaveAttribute('aria-checked', 'false')
    await expect(page.getByTestId('md-unit-translation')).toHaveCount(0)

    const loopFive = page.getByTestId('learning-loop-5')
    await loopFive.click()
    await expect(loopFive).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByTestId('learning-loop-1')).toHaveAttribute('aria-pressed', 'false')

    await page.getByLabel('关闭学习设置').click()
    await expect(page.getByRole('heading', { name: '学习设置' })).toHaveCount(0)
  })
})
