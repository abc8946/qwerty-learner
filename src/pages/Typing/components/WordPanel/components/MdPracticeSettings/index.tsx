import { mdFullTextOnlyAtom, mdMaxTokensPerUnitAtom, mdReadModeAtom } from '@/store'
import { Popover, Transition } from '@headlessui/react'
import { useAtom } from 'jotai'
import { Settings2 } from 'lucide-react'
import { Fragment } from 'react'

/** Markdown 练习页的即时设置：朗读范围与每单元最大抓取量 */
export default function MdPracticeSettings() {
  const [readMode, setReadMode] = useAtom(mdReadModeAtom)
  const [fullTextOnly, setFullTextOnly] = useAtom(mdFullTextOnlyAtom)
  const [maxTokens, setMaxTokens] = useAtom(mdMaxTokensPerUnitAtom)

  return (
    <Popover className="relative">
      {({ open }) => (
        <>
          <Popover.Button
            type="button"
            aria-label="Markdown 练习设置"
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition-colors ${
              open ? 'bg-indigo-500 text-white' : 'text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            本单元
          </Popover.Button>
          <Transition
            as={Fragment}
            enter="transition ease-out duration-150"
            enterFrom="opacity-0 translate-y-1"
            enterTo="opacity-100 translate-y-0"
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100 translate-y-0"
            leaveTo="opacity-0 translate-y-1"
          >
            <Popover.Panel className="absolute left-1/2 top-full z-30 mt-2 w-56 -translate-x-1/2 rounded-xl border border-gray-100 bg-white p-3 shadow-lg dark:border-gray-700 dark:bg-gray-800">
              <label className="flex items-center justify-between gap-2 text-[11px] text-gray-400">
                <span>全文连听（不读单词）</span>
                <input
                  data-testid="md-full-text-only"
                  type="checkbox"
                  checked={fullTextOnly}
                  onChange={(event) => setFullTextOnly(event.target.checked)}
                  className="h-3.5 w-3.5 accent-indigo-500"
                />
              </label>
              <p className="mt-1 text-[10px] leading-4 text-gray-400">开启后只读当前单元全文，不逐词朗读，也不等待。</p>
              <label className={fullTextOnly ? 'mt-3 block text-[11px] text-gray-400 opacity-40' : 'mt-3 block text-[11px] text-gray-400'}>
                朗读范围
                <select
                  data-testid="md-read-mode"
                  value={readMode}
                  disabled={fullTextOnly}
                  onChange={(event) => setReadMode(event.target.value as typeof readMode)}
                  className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-600 outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                >
                  <option value="auto">跟随单元（默认下一词前）</option>
                  <option value="next">到下一词前</option>
                  <option value="rest">本词到单元结尾</option>
                  <option value="all">整个单元</option>
                  <option value="current">只读当前句</option>
                  <option value="first">只读第一句</option>
                </select>
              </label>
              <label className="mt-3 block text-[11px] text-gray-400">
                每单元练习
                <select
                  data-testid="md-max-tokens"
                  value={maxTokens}
                  onChange={(event) => setMaxTokens(Number(event.target.value))}
                  className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-600 outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                >
                  <option value={0}>全部 token</option>
                  <option value={1}>1 个 token</option>
                  <option value={2}>2 个 token</option>
                  <option value={3}>3 个 token</option>
                </select>
              </label>
            </Popover.Panel>
          </Transition>
        </>
      )}
    </Popover>
  )
}
