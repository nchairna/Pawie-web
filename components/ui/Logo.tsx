import Image from 'next/image'
import { cn } from '@/lib/utils'

interface LogoProps {
  width?: number
  height?: number
  className?: string
}

export function Logo({ width = 150, height = 64, className }: LogoProps) {
  return (
    <Image
      src="/images/logo.svg"
      alt="Pawie Logo"
      width={width}
      height={height}
      className={cn(className)}
      priority
      unoptimized // SVG files don't need Next.js optimization
    />
  )
}

