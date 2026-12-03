import { chromium } from '@playwright/test'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 840 } })
page.setDefaultTimeout(12000)
const unit = 'The **quick** brown fox jumps over the lazy dog.\n// 敏捷的棕色狐狸跳过了那只懒狗。'
await page.goto('http://127.0.0.1:5173/markdown', { waitUntil: 'domcontentloaded' })
await page.locator('textarea').fill(unit)
await page.locator('input[placeholder="词单名称（可留空）"]').fill('1280 测试')
await page.getByRole('button', { name: '导入并保存' }).click()
await page.locator('li').filter({ hasText: '1280 测试' }).first().getByRole('button', { name: '开始练习' }).click()
await page.waitForTimeout(900)
if (await page.getByLabel('关闭提示').count()) await page.getByLabel('关闭提示').click()
await page.keyboard.press('Enter')
await page.waitForTimeout(400)
const metrics = await page.evaluate(() => {
  const header = document.querySelector('header')
  const nav = document.querySelector('header nav')
  const bar = Array.from(document.querySelectorAll('div')).find((el) => el.className.includes('h-2') && el.className.includes('rounded-xl'))
  const barBox = bar?.getBoundingClientRect()
  const headerBox = header?.getBoundingClientRect()
  const navBox = nav?.getBoundingClientRect()
  return {
    scrollHeight: document.documentElement.scrollHeight,
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    header: headerBox ? { height: Math.round(headerBox.height) } : null,
    nav: navBox ? { top: Math.round(navBox.top), left: Math.round(navBox.left), width: Math.round(navBox.width), height: Math.round(navBox.height) } : null,
    bar: barBox ? { left: Math.round(barBox.left), width: Math.round(barBox.width), center: Math.round(barBox.left + barBox.width / 2) } : null,
  }
})
console.log(JSON.stringify(metrics))
await page.screenshot({ path: '/root/verify-shots/md-1280.png' })
await browser.close()