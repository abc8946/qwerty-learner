import SettingScroll from './SettingScroll'
import styles from './index.module.css'
import type { ExportProgress, ImportProgress } from '@/utils/db/data-export'
import {
  SYNC_BACKUP_FILENAME,
  exportDatabase,
  exportDatabaseToDirectory,
  importDatabase,
  importDatabaseFromDirectory,
} from '@/utils/db/data-export'
import {
  clearSyncDirectory,
  ensureDirectoryPermission,
  isFolderSyncSupported,
  loadSyncDirectory,
  pickSyncDirectory,
} from '@/utils/db/folder-sync'
import * as Progress from '@radix-ui/react-progress'
import { useCallback, useEffect, useState } from 'react'

export default function DataSetting() {
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)
  const [isImporting, setIsImporting] = useState(false)
  const [importProgress, setImportProgress] = useState(0)
  const [syncDirectory, setSyncDirectory] = useState<FileSystemDirectoryHandle | null>(null)
  const [isFolderBusy, setIsFolderBusy] = useState(false)
  const [folderStatus, setFolderStatus] = useState('')
  const folderSupported = isFolderSyncSupported()

  useEffect(() => {
    void loadSyncDirectory().then((handle) => {
      if (handle) setSyncDirectory(handle)
    })
  }, [])

  const exportProgressCallback = useCallback(({ totalRows, completedRows, done }: ExportProgress) => {
    if (done) {
      setIsExporting(false)
      setExportProgress(100)
      return true
    }
    if (totalRows) setExportProgress(Math.floor((completedRows / totalRows) * 100))
    return true
  }, [])

  const onClickExport = useCallback(() => {
    setExportProgress(0)
    setIsExporting(true)
    exportDatabase(exportProgressCallback)
  }, [exportProgressCallback])

  const importProgressCallback = useCallback(({ totalRows, completedRows, done }: ImportProgress) => {
    if (done) {
      setIsImporting(false)
      setImportProgress(100)
      return true
    }
    if (totalRows) setImportProgress(Math.floor((completedRows / totalRows) * 100))
    return true
  }, [])

  const onStartImport = useCallback(() => {
    setImportProgress(0)
    setIsImporting(true)
  }, [])

  const onClickImport = useCallback(() => {
    importDatabase(onStartImport, importProgressCallback)
  }, [importProgressCallback, onStartImport])

  const chooseSyncDirectory = useCallback(async () => {
    setFolderStatus('')
    try {
      const handle = await pickSyncDirectory()
      if (handle) {
        setSyncDirectory(handle)
        setFolderStatus(`已选择同步文件夹：${handle.name}`)
      }
    } catch (error) {
      setFolderStatus(error instanceof Error ? error.message : '选择同步文件夹失败')
    }
  }, [])

  const getAuthorizedDirectory = useCallback(async () => {
    if (!syncDirectory) {
      setFolderStatus('请先选择同步文件夹')
      return null
    }
    if (!(await ensureDirectoryPermission(syncDirectory))) {
      setFolderStatus('未获得同步文件夹权限')
      return null
    }
    return syncDirectory
  }, [syncDirectory])

  const exportToSyncDirectory = useCallback(async () => {
    const directory = await getAuthorizedDirectory()
    if (!directory) return
    setFolderStatus('')
    setIsFolderBusy(true)
    try {
      await exportDatabaseToDirectory(directory, exportProgressCallback)
      setFolderStatus(`已导出到 ${directory.name}/${SYNC_BACKUP_FILENAME}`)
    } catch (error) {
      setFolderStatus(error instanceof Error ? error.message : '导出到同步文件夹失败')
    } finally {
      setIsFolderBusy(false)
    }
  }, [exportProgressCallback, getAuthorizedDirectory])

  const importFromSyncDirectory = useCallback(async () => {
    const directory = await getAuthorizedDirectory()
    if (!directory) return
    if (!window.confirm('从同步文件夹导入将完全覆盖当前数据，确定继续吗？')) return
    setFolderStatus('')
    setIsFolderBusy(true)
    setIsImporting(true)
    try {
      await importDatabaseFromDirectory(directory, importProgressCallback)
      setFolderStatus(`已从 ${directory.name}/${SYNC_BACKUP_FILENAME} 导入，刷新页面后查看最新数据`)
    } catch (error) {
      setFolderStatus(error instanceof Error ? error.message : '从同步文件夹导入失败')
    } finally {
      setIsFolderBusy(false)
      setIsImporting(false)
    }
  }, [getAuthorizedDirectory, importProgressCallback])

  const forgetSyncDirectory = useCallback(async () => {
    await clearSyncDirectory()
    setSyncDirectory(null)
    setFolderStatus('已清除同步文件夹选择')
  }, [])

  return (
    <SettingScroll>
      <div className={styles.tabContent}>
        <div className={styles.section}>
          <span className={styles.sectionLabel}>数据导出</span>
          <span className={styles.sectionDescription}>
            目前，用户的练习数据<strong>仅保存在本地</strong>。如果您需要在不同的设备、浏览器或者其他非官方部署上使用 Qwerty Learner，
            您需要手动进行数据同步和保存。为了保留您的练习进度，以及使用近期即将上线的数据分析和智能训练功能， 我们建议您及时备份您的数据。
          </span>
          <span className="pl-4 text-left text-sm font-bold leading-tight text-red-500">为了您的数据安全，请不要修改导出的数据文件。</span>
          <div className="flex h-3 w-full items-center justify-start px-5">
            <Progress.Root
              className="translate-z-0 relative h-2 w-11/12 transform  overflow-hidden rounded-full bg-gray-200"
              value={exportProgress}
            >
              <Progress.Indicator
                className="cubic-bezier(0.65, 0, 0.35, 1) h-full w-full bg-indigo-400 transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${100 - exportProgress}%)` }}
              />
            </Progress.Root>
            <span className="ml-4 w-10 text-xs font-normal text-gray-600">{`${exportProgress}%`}</span>
          </div>
          <button
            className="my-btn-primary ml-4 disabled:bg-gray-300"
            type="button"
            onClick={onClickExport}
            disabled={isExporting}
            title="导出数据"
          >
            导出数据
          </button>
        </div>
        <div className={styles.section}>
          <span className={styles.sectionLabel}>数据导入</span>
          <span className={styles.sectionDescription}>
            请注意，导入数据将<strong className="text-sm font-bold text-red-500"> 完全覆盖 </strong>当前数据。请谨慎操作。
          </span>
          <div className="flex h-3 w-full items-center justify-start px-5">
            <Progress.Root
              className="translate-z-0 relative h-2 w-11/12 transform  overflow-hidden rounded-full bg-gray-200"
              value={importProgress}
            >
              <Progress.Indicator
                className="cubic-bezier(0.65, 0, 0.35, 1) h-full w-full bg-indigo-400 transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${100 - importProgress}%)` }}
              />
            </Progress.Root>
            <span className="ml-4 w-10 text-xs font-normal text-gray-600">{`${importProgress}%`}</span>
          </div>
          <button
            className="my-btn-primary ml-4 disabled:bg-gray-300"
            type="button"
            onClick={onClickImport}
            disabled={isImporting}
            title="导入数据"
          >
            导入数据
          </button>
        </div>
        <div className={styles.section}>
          <span className={styles.sectionLabel}>同步文件夹</span>
          <span className={styles.sectionDescription}>
            选择一个本机中由坚果云等客户端同步的文件夹。只有点击下方按钮时才会读取或写入文件，不会自动同步。
          </span>
          {!folderSupported && (
            <span className="pl-4 text-left text-sm font-bold leading-tight text-amber-600">
              当前浏览器不支持文件夹权限，请使用 Chrome / Edge，或使用上方的手动导出导入。
            </span>
          )}
          {folderSupported && (
            <>
              <p className="px-4 text-xs text-gray-500 dark:text-gray-400">
                {syncDirectory ? `当前文件夹：${syncDirectory.name}` : '尚未选择同步文件夹'}
              </p>
              <div className="flex flex-wrap gap-3 pl-4">
                <button className="my-btn-primary" type="button" onClick={() => void chooseSyncDirectory()} disabled={isFolderBusy}>
                  选择同步文件夹
                </button>
                <button
                  className="my-btn-primary"
                  type="button"
                  onClick={() => void exportToSyncDirectory()}
                  disabled={isFolderBusy || !syncDirectory}
                >
                  导出到同步文件夹
                </button>
                <button
                  className="my-btn-primary"
                  type="button"
                  onClick={() => void importFromSyncDirectory()}
                  disabled={isFolderBusy || !syncDirectory}
                >
                  从同步文件夹导入
                </button>
                {syncDirectory && (
                  <button
                    className="rounded border border-gray-300 px-3 py-2 text-xs text-gray-600 dark:border-gray-600 dark:text-gray-300"
                    type="button"
                    onClick={() => void forgetSyncDirectory()}
                    disabled={isFolderBusy}
                  >
                    清除选择
                  </button>
                )}
              </div>
              {folderStatus && <p className="px-4 text-xs text-gray-500 dark:text-gray-400">{folderStatus}</p>}
            </>
          )}
        </div>
      </div>
    </SettingScroll>
  )
}
