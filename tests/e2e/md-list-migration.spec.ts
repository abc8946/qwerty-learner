import { expect, test } from '@playwright/test'

test.use({ baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173' })

test.describe('v7 → v8 列表迁移', () => {
  test.skip(!process.env.E2E_LOCAL, '需要本地 dev server（E2E_LOCAL=1）')

  test.fixme('旧词单与 Markdown 单元迁移为 wordLists/wordListItems', async ({ page }) => {
    await page.goto('/__e2e_empty.html')

    await page.evaluate(async () => {
      await new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('RecordDB', 7)

        request.onupgradeneeded = () => {
          const database = request.result
          const stores: Array<[string, string]> = [
            ['wordRecords', 'id'],
            ['chapterRecords', 'id'],
            ['reviewRecords', 'id'],
            ['wordLists', 'id'],
            ['wordListItems', 'id'],
            ['markdownLists', 'id'],
            ['markdownUnits', 'id'],
            ['textDocuments', 'id'],
            ['readingDocuments', 'id'],
          ]
          for (const [name, keyPath] of stores) {
            if (!database.objectStoreNames.contains(name)) {
              database.createObjectStore(name, { keyPath, autoIncrement: true })
            }
          }
        }

        request.onsuccess = () => {
          const database = request.result
          const tx = database.transaction(['wordLists', 'wordListItems', 'markdownLists', 'markdownUnits'], 'readwrite')
          tx.objectStore('wordLists').add({ name: '旧词单', createTime: 1, updateTime: 1 })
          tx.objectStore('wordListItems').add({
            listId: 1,
            word: 'swift',
            content: '**swift**',
            kind: 'word',
            data: { name: 'swift', trans: ['迅速的'], usphone: '', ukphone: '' },
            dict: 'cet4',
            createTime: 1,
          })
          tx.objectStore('markdownLists').add({ name: '旧 MD', createTime: 2, updateTime: 2, unitCount: 1, wordCount: 2 })
          tx.objectStore('markdownUnits').add({
            listId: 1,
            index: 0,
            source: 'The **quick** **fox** jumps.\n// 敏捷的狐狸。@quick:迅速的;',
            words: ['quick', 'fox'],
          })
          tx.oncomplete = () => {
            database.close()
            resolve()
          }
          tx.onerror = () => reject(tx.error)
        }

        request.onerror = () => reject(request.error)
      })
    })

    await page.goto('/center', { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: '列表管理' }).click()
    await expect(page.getByText('旧词单')).toBeVisible()
    await expect(page.getByText('旧 MD')).toBeVisible()

    await page.getByText('旧 MD').click()
    await expect(page.getByText('quick&fox')).toBeVisible()
    await expect(page.getByText('敏捷的狐狸。')).toBeVisible()
  })
})
