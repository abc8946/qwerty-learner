import { expect, test } from '@playwright/test'

test.use({ baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173' })

test.describe('MD 章节分页', () => {
  test.skip(!process.env.E2E_LOCAL, '需要本地 dev server（E2E_LOCAL=1）')

  test('复用原版章节：21 个单元分两章，可跳章并记住', async ({ page }) => {
    const units = Array.from({ length: 21 }, (_, index) => `Unit **word${index + 1}** here.`).join('\n\n---\n\n')

    await page.goto('/markdown')
    await page.locator('textarea').fill(units)
    await page.locator('input[placeholder="词单名称（可留空）"]').fill('章节分页测试')
    await page.getByRole('button', { name: '导入并保存' }).click()

    const item = page.locator('li').filter({ hasText: '章节分页测试' }).first()
    await expect(item).toBeVisible()
    await item.getByRole('button', { name: '开始练习' }).click()
    await expect(page).toHaveURL(/\/$/)

    await page.waitForTimeout(800)
    if (await page.getByLabel('关闭提示').count()) await page.getByLabel('关闭提示').click()
    await page.keyboard.press('Enter')

    await expect(page.getByRole('link', { name: '章节分页测试' })).toBeVisible()
    await expect(page.getByRole('button', { name: /第 1 章/ })).toBeVisible()

    await page.getByRole('button', { name: /第 1 章/ }).click()
    await page.getByRole('option', { name: /第 2 章/ }).click()
    await expect(page.getByRole('button', { name: /第 2 章/ })).toBeVisible()
    await expect(page.getByTitle('查词：word21')).toBeVisible()
    await page.waitForTimeout(500)

    await page.goto('/markdown')
    await page.locator('li').filter({ hasText: '章节分页测试' }).first().getByRole('button', { name: '开始练习' }).click()
    await page.waitForTimeout(800)
    await expect(page.getByRole('button', { name: /第 2 章/ })).toBeVisible()
  })
})
