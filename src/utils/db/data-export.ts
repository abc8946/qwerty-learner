import { db } from '.'
import { getCurrentDate, recordDataAction } from '..'

export type ExportProgress = {
  totalRows?: number
  completedRows: number
  done: boolean
}

export type ImportProgress = {
  totalRows?: number
  completedRows: number
  done: boolean
}

export const SYNC_BACKUP_FILENAME = 'Qwerty-Learner-User-Data.gz'

export async function buildBackupBlob(callback?: (exportProgress: ExportProgress) => boolean) {
  const [pako] = await Promise.all([import('pako'), import('dexie-export-import')])
  const blob = await db.export({
    progressCallback: ({ totalRows, completedRows, done }) => callback?.({ totalRows, completedRows, done }) ?? true,
  })
  const [wordCount, chapterCount] = await Promise.all([db.wordRecords.count(), db.chapterRecords.count()])
  const json = await blob.text()
  const gzip = pako.gzip(json)
  return { blob: new Blob([gzip], { type: 'application/gzip' }), wordCount, chapterCount }
}

export async function exportDatabase(callback: (exportProgress: ExportProgress) => boolean) {
  const { blob, wordCount, chapterCount } = await buildBackupBlob(callback)
  const { saveAs } = await import('file-saver')
  const currentDate = getCurrentDate()
  saveAs(blob, `Qwerty-Learner-User-Data-${currentDate}.gz`)
  recordDataAction({ type: 'export', size: blob.size, wordCount, chapterCount })
}

export async function importBackupBlob(file: Blob, callback: (importProgress: ImportProgress) => boolean) {
  const [pako] = await Promise.all([import('pako'), import('dexie-export-import')])
  const json = pako.ungzip(await file.arrayBuffer(), { to: 'string' })
  await db.import(new Blob([json]), {
    acceptVersionDiff: true,
    acceptMissingTables: true,
    acceptNameDiff: false,
    acceptChangedPrimaryKey: false,
    overwriteValues: true,
    clearTablesBeforeImport: true,
    progressCallback: ({ totalRows, completedRows, done }) => callback({ totalRows, completedRows, done }),
  })
  const [wordCount, chapterCount] = await Promise.all([db.wordRecords.count(), db.chapterRecords.count()])
  recordDataAction({ type: 'import', size: file.size, wordCount, chapterCount })
}

export async function importDatabase(onStart: () => void, callback: (importProgress: ImportProgress) => boolean) {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'application/gzip,.gz'
  input.addEventListener('change', async () => {
    const file = input.files?.[0]
    if (!file) return
    onStart()
    await importBackupBlob(file, callback)
  })
  input.click()
}

/** 把当前数据库导出到已经由用户选择的同步目录。 */
export async function exportDatabaseToDirectory(
  directory: FileSystemDirectoryHandle,
  callback: (exportProgress: ExportProgress) => boolean,
) {
  const { blob, wordCount, chapterCount } = await buildBackupBlob(callback)
  const fileHandle = (await directory.getFileHandle(SYNC_BACKUP_FILENAME, { create: true })) as FileSystemFileHandle & {
    createWritable: () => Promise<{ write: (data: Blob) => Promise<void>; close: () => Promise<void> }>
  }
  const writable = await fileHandle.createWritable()
  await writable.write(blob)
  await writable.close()
  recordDataAction({ type: 'export', size: blob.size, wordCount, chapterCount })
}

/** 从已经授权给用户的同步目录导入备份。 */
export async function importDatabaseFromDirectory(
  directory: FileSystemDirectoryHandle,
  callback: (importProgress: ImportProgress) => boolean,
) {
  const fileHandle = await directory.getFileHandle(SYNC_BACKUP_FILENAME)
  const file = await fileHandle.getFile()
  await importBackupBlob(file, callback)
}
