import { expect, test } from '@playwright/test'

test.use({ baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173' })

test.describe('TIPA 练习', () => {
  test.skip(!process.env.E2E_LOCAL, '需要本地 dev server（E2E_LOCAL=1）')

  test('@tipa 代码块渲染 Unicode，短输入可完成练习', async ({ page }) => {
    await page.goto('/markdown', { waitUntil: 'domcontentloaded' })

    const source = ['```@tipa', '\\:t', '\\*j', '```', '// 卷舌清塞音、硬腭浊塞音'].join('\n')
    await page.locator('textarea').fill(source)
    await page.locator('input[placeholder="词单名称（可留空）"]').fill('TIPA 测试')
    await page.getByRole('button', { name: '导入并保存' }).click()

    const item = page.locator('li').filter({ hasText: 'TIPA 测试' }).first()
    await expect(item).toBeVisible()
    await item.getByRole('button', { name: '开始练习' }).click()
    await expect(page).toHaveURL(/\/$/)

    await page.waitForTimeout(900)
    if (await page.getByLabel('关闭提示').count()) await page.getByLabel('关闭提示').click()
    await page.keyboard.press('Enter')

    await expect(page.getByText('ʈ').first()).toBeVisible()
    await expect(page.getByText('ɟ').first()).toBeVisible()

    // 大小写敏感、允许反斜杠与冒号：\:t 三个字符全部正确
    await page.keyboard.type('\\:t', { delay: 30 })
    await expect(page.getByText('输入数').first().locator('xpath=preceding-sibling::*[1]')).toHaveText('3')
    await expect(page.getByText('正确数').first().locator('xpath=preceding-sibling::*[1]')).toHaveText('3')
  })
})
