import { expect, test } from '@playwright/test'

test.use({ baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173' })

const PARAGRAPH = Array.from(
  { length: 8 },
  (_, index) => `Sentence ${index + 1} has enough words to fill a line in the reading card for layout probing.`,
).join(' ')

function makeSource(paragraphs: number) {
  return (
    Array.from({ length: paragraphs }, (_, index) => {
      const prefix = `Paragraph ${index + 1}: `
      return prefix + (index === 0 ? '**horrible** ' : '') + PARAGRAPH
    }).join('\n\n') + '\n// 第一行译文。\n// 第二行译文。'
  )
}

async function openSource(page: import('@playwright/test').Page, source: string, name: string) {
  await page.goto('/markdown')
  await page.locator('textarea').fill(source)
  await page.locator('input[placeholder="词单名称（可留空）"]').fill(name)
  await expect(page.getByRole('button', { name: '导入并保存' })).toBeEnabled()
  await page.getByRole('button', { name: '导入并保存' }).click()
  const item = page.locator('li').filter({ hasText: name }).first()
  // 导入落库后列表偶发未即时刷新；稍等后 reload 兜底，不改变导入内容。
  await page.waitForTimeout(1200)
  if (!(await item.isVisible().catch(() => false))) {
    await page.reload()
  }
  await expect(item).toBeVisible({ timeout: 15000 })
  await item.getByRole('button', { name: '开始练习' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.waitForTimeout(800)
  if (await page.getByLabel('关闭提示').count()) await page.getByLabel('关闭提示').click()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(700)
}

async function openUnit(page: import('@playwright/test').Page, paragraphs: number, name: string) {
  await openSource(page, makeSource(paragraphs), name)
}

async function measure(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const rect = (selector: string) => {
      const el = document.querySelector(selector)
      if (!el) return null
      const box = el.getBoundingClientRect()
      return {
        top: Math.round(box.top),
        bottom: Math.round(box.bottom),
        left: Math.round(box.left),
        right: Math.round(box.right),
        height: Math.round(box.height),
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        display: getComputedStyle(el).display,
        position: getComputedStyle(el).position,
      }
    }
    const footer = rect('footer')
    const card = rect('.md-card')
    const point = document.elementFromPoint(innerWidth / 2, innerHeight - 8)
    return {
      viewport: { width: innerWidth, height: innerHeight },
      mainClass: document.querySelector('main')?.className ?? '',
      speed: rect('.typing-speed'),
      progress: rect('[data-testid="typing-progress"]'),
      topbar: rect('[data-testid="md-topbar"]'),
      wordSlot: rect('[data-testid="md-word-slot"]'),
      sideLeft: rect('[class*="fixed"][class*="left-6"]'),
      sideRight: rect('[class*="fixed"][class*="right-6"]'),
      topArea: rect('[data-testid="md-top-area"]'),
      card,
      scroll: rect('.allow-select.customized-scrollbar'),
      translation: rect('[data-testid="md-unit-translation"]'),
      footer,
      footerCoveredByCard: Boolean(point?.closest('.md-card')),
      pageScrollHeight: document.documentElement.scrollHeight,
    }
  })
}

async function expectTranslations(page: import('@playwright/test').Page) {
  await expect(page.getByText('第一行译文。')).toBeVisible()
  await expect(page.getByText('第二行译文。')).toBeVisible()
}
test.describe('MD 四档布局', () => {
  test.skip(!process.env.E2E_LOCAL, '需要本地 dev server（E2E_LOCAL=1）')

  test('短内容：4:6、Speed 与页脚可见', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 })
    await openUnit(page, 1, '布局短内容')
    const m = await measure(page)
    expect(m.mainClass).toContain('md-stage-base')
    expect(m.speed?.display).not.toBe('none')
    expect(m.footer?.position).not.toBe('fixed')
    expect(m.topArea?.height).toBe(299)
    expect(m.card!.bottom).toBeLessThan(m.footer!.top)
    expect(m.scroll!.scrollHeight).toBeLessThanOrEqual(m.scroll!.clientHeight + 1)
    expect(m.translation).not.toBeNull()
    expect(m.translation!.bottom).toBeLessThanOrEqual(1080)
    expect(m.footerCoveredByCard).toBe(false)
    await expectTranslations(page)
  })

  test('中档内容：Speed 收起，页脚仍可见，顶部高度不变', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 })
    await openUnit(page, 2, '布局中内容')
    const m = await measure(page)
    expect(m.mainClass).toContain('md-stage-speed')
    expect(m.speed?.display).toBe('none')
    expect(m.footer?.position).not.toBe('fixed')
    expect(m.topArea?.height).toBe(299)
    expect(m.progress?.display).not.toBe('none')
    expect(m.card!.bottom).toBeLessThan(m.footer!.top)
    expect(m.scroll!.scrollHeight).toBeLessThanOrEqual(m.scroll!.clientHeight + 1)
    expect(m.footerCoveredByCard).toBe(false)
    await expectTranslations(page)
  })

  test('较大内容：MD 覆盖页脚、卡片贴底、译文可见', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 })
    await openUnit(page, 3, '布局覆盖页脚')
    const m = await measure(page)
    expect(m.mainClass).toContain('md-stage-cover')
    expect(m.speed?.display).toBe('none')
    expect(m.progress?.display).toBe('none')
    expect(m.footer?.position).toBe('fixed')
    expect(m.topArea?.height).toBe(299)
    expect(m.card!.bottom).toBe(1080)
    await expectTranslations(page)
    expect(m.footerCoveredByCard).toBe(true)
    expect(m.translation).not.toBeNull()
    expect(m.translation!.bottom).toBeLessThanOrEqual(1080)
    expect(m.pageScrollHeight).toBeLessThanOrEqual(1080)
  })

  test('超长内容：只滚 MD 内部，页面不滚动', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 })
    await openUnit(page, 8, '布局超长内容')
    const m = await measure(page)
    expect(m.mainClass).toContain('md-stage-cover')
    expect(m.card!.bottom).toBe(1080)
    expect(m.scroll!.scrollHeight).toBeGreaterThan(m.scroll!.clientHeight + 1)
    expect(m.pageScrollHeight).toBeLessThanOrEqual(1080)
    expect(m.translation!.bottom).toBeLessThanOrEqual(1080)
    await expectTranslations(page)
    expect(m.footerCoveredByCard).toBe(true)
  })

  test('1280×720：覆盖页脚仍不越屏，顶部不挤占 MD', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await openUnit(page, 8, '布局720')
    const m = await measure(page)
    expect(m.mainClass).toContain('md-stage-cover')
    expect(m.card!.bottom).toBe(720)
    expect(m.topArea!.height).toBe(264)
    expect(m.topArea!.scrollHeight).toBeLessThanOrEqual(m.topArea!.height + 2)
    expect(m.wordSlot!.top).toBeGreaterThanOrEqual(m.topbar!.bottom - 1)
    expect(m.card!.left).toBeGreaterThanOrEqual(m.sideLeft!.right)
    expect(m.card!.right).toBeLessThanOrEqual(m.sideRight!.left)
    expect(m.scroll!.scrollHeight).toBeGreaterThan(m.scroll!.clientHeight + 1)
    expect(m.pageScrollHeight).toBeLessThanOrEqual(720)
    expect(m.translation).not.toBeNull()
    expect(m.translation!.bottom).toBeLessThanOrEqual(720)
    await expectTranslations(page)
    expect(m.footerCoveredByCard).toBe(true)
  })

  test('1280×720 短内容：大词区不被顶栏遮挡，Speed 自动让位', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await openSource(page, 'The **quick** fox jumps.\n// 第一行译文。\n// 第二行译文。', '布局720短')
    const m = await measure(page)
    expect(m.mainClass).toContain('md-stage-speed')
    expect(m.speed?.display).toBe('none')
    expect(m.footer?.position).not.toBe('fixed')
    expect(m.topArea!.height).toBe(264)
    expect(m.topArea!.scrollHeight).toBeLessThanOrEqual(m.topArea!.height + 2)
    expect(m.wordSlot!.top).toBeGreaterThanOrEqual(m.topbar!.bottom - 1)
    expect(m.card!.bottom).toBeLessThan(m.footer!.top)
    await expectTranslations(page)
    expect(m.pageScrollHeight).toBeLessThanOrEqual(720)
  })
})
