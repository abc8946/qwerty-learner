const HANDLE_DB = 'QwertyLearnerSync'
const HANDLE_STORE = 'handles'
const DIRECTORY_KEY = 'syncDirectory'
const DIRECTORY_OPTIONS = { mode: 'readwrite' as const }

type PermissionedDirectoryHandle = FileSystemDirectoryHandle & {
  queryPermission: (options?: { mode?: 'read' | 'readwrite' }) => Promise<PermissionState>
  requestPermission: (options?: { mode?: 'read' | 'readwrite' }) => Promise<PermissionState>
}

type DirectoryPickerWindow = Window & {
  showDirectoryPicker?: (options?: { id?: string; mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>
}

function openHandleDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(HANDLE_DB, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(HANDLE_STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function handleTransaction<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openHandleDatabase()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(HANDLE_STORE, mode)
      const request = action(transaction.objectStore(HANDLE_STORE))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
      transaction.onerror = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

export function isFolderSyncSupported(): boolean {
  return typeof window !== 'undefined' && typeof (window as DirectoryPickerWindow).showDirectoryPicker === 'function'
}

/** 用户点击“选择同步文件夹”时才调用原生目录选择器。 */
export async function pickSyncDirectory(): Promise<FileSystemDirectoryHandle | null> {
  const picker = (window as DirectoryPickerWindow).showDirectoryPicker
  if (!picker) throw new Error('当前浏览器不支持文件夹同步')
  try {
    const directory = await picker({ id: 'qwerty-learner-sync', mode: 'readwrite' })
    await handleTransaction('readwrite', (store) => store.put(directory, DIRECTORY_KEY))
    return directory
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return null
    throw error
  }
}

export async function loadSyncDirectory(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const handle = await handleTransaction('readonly', (store) => store.get(DIRECTORY_KEY))
    return handle && typeof (handle as FileSystemDirectoryHandle).getFileHandle === 'function'
      ? (handle as FileSystemDirectoryHandle)
      : null
  } catch {
    return null
  }
}

export async function clearSyncDirectory(): Promise<void> {
  await handleTransaction('readwrite', (store) => store.delete(DIRECTORY_KEY))
}

/** 读取或申请目录权限；必须在用户点击事件中调用。 */
export async function ensureDirectoryPermission(directory: FileSystemDirectoryHandle): Promise<boolean> {
  const permissioned = directory as PermissionedDirectoryHandle
  if ((await permissioned.queryPermission(DIRECTORY_OPTIONS)) === 'granted') return true
  return (await permissioned.requestPermission(DIRECTORY_OPTIONS)) === 'granted'
}
