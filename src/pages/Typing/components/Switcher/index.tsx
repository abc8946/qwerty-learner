import ErrorBookButton from '../ErrorBookButton'
import HandPositionIllustration from '../HandPositionIllustration'
import LearningSettings from '../LearningSettings'
import Setting from '../Setting'
import Tooltip from '@/components/Tooltip'
import { isOpenDarkModeAtom } from '@/store'
import { useAtom } from 'jotai'
import { useNavigate } from 'react-router-dom'
import IconMoon from '~icons/heroicons/moon-solid'
import IconSun from '~icons/heroicons/sun-solid'
import IconApps from '~icons/tabler/apps'

export default function Switcher() {
  const [isOpenDarkMode, setIsOpenDarkMode] = useAtom(isOpenDarkModeAtom)
  const navigate = useNavigate()

  const changeDarkModeState = () => {
    setIsOpenDarkMode((old) => !old)
  }

  return (
    <div className="flex items-center justify-center gap-2">
      <LearningSettings />

      <Tooltip content="错题本">
        <ErrorBookButton />
      </Tooltip>

      <Tooltip content="学习工具">
        <button
          type="button"
          onClick={(event) => {
            navigate('/center')
            event.currentTarget.blur()
          }}
          className="flex items-center justify-center rounded p-[2px] text-lg text-indigo-500 outline-none transition-colors duration-300 ease-in-out hover:bg-indigo-400 hover:text-white"
          title="打开学习工具"
          aria-label="打开学习工具"
        >
          <IconApps className="icon" />
        </button>
      </Tooltip>

      <Tooltip className="h-7 w-7" content="开关深色模式">
        <button
          className="p-[2px] text-lg text-indigo-500 focus:outline-none"
          type="button"
          onClick={(e) => {
            changeDarkModeState()
            e.currentTarget.blur()
          }}
          aria-label="开关深色模式"
        >
          {isOpenDarkMode ? <IconMoon className="icon" /> : <IconSun className="icon" />}
        </button>
      </Tooltip>
      <Tooltip className="h-7 w-7" content="指法图示">
        <HandPositionIllustration />
      </Tooltip>
      <Tooltip content="设置">
        <Setting />
      </Tooltip>
    </div>
  )
}
