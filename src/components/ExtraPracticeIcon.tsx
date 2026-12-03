import type { SVGProps } from 'react'
import { useId } from 'react'

/**
 * 加练图标：上半区粗箭头（30° 半三角、圆角），下半区「X 实心块 + 分隔线 + 空心块」。
 * 颜色跟随 currentColor；右块为空心，避免填充色被误读为开关状态。
 */
export default function ExtraPracticeIcon(props: SVGProps<SVGSVGElement>) {
  const maskId = useId().replace(/:/g, '')

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      focusable="false"
      aria-hidden="true"
      {...props}
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect x="1.8" y="14" width="8" height="8" rx="1.3" fill="#fff" />
          <path d="M3.8 16 7.8 20M7.8 16 3.8 20" fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round" />
        </mask>
      </defs>
      <rect x="2.31" y="9.4" width="8.388" height="3" fill="currentColor" />
      <path d="M10.698 5.8 21.09 11.8 10.698 11.8Z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <rect x="1.8" y="14" width="8" height="8" rx="1.3" fill="currentColor" mask={`url(#${maskId})`} />
      <rect x="11.4" y="14" width="1.2" height="8" rx="0.6" fill="currentColor" />
      <rect x="14.9" y="14.7" width="6.6" height="6.6" rx="0.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}
