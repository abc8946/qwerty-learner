import Footer from './Footer'
import type React from 'react'

export default function Layout({
  children,
  className,
  style,
}: {
  children: React.ReactNode
  className?: string
  style?: React.CSSProperties
}) {
  const classes = ['flex h-screen w-full flex-col items-center pb-4', className].filter(Boolean).join(' ')
  return (
    <main className={classes} style={style}>
      {children}
      <Footer />
    </main>
  )
}
