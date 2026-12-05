import type { CSSProperties } from 'react'
import { StarIcon } from './icons'

interface StarRatingProps {
  value: number
  total?: number
  size?: number
  className?: string
  style?: CSSProperties
}

export function StarRating({
  value,
  total = 3,
  size = 14,
  className = '',
  style,
}: StarRatingProps) {
  const normalized = Math.max(0, Math.min(total, Math.round(value)))
  return (
    <span
      className={`inline-flex items-center gap-0.5 ${className}`}
      role="img"
      aria-label={`${normalized} out of ${total} stars`}
      style={style}
    >
      {Array.from({ length: total }, (_, index) => (
        <StarIcon
          key={index}
          size={size}
          filled={index < normalized}
          className={
            index < normalized ? 'text-mint-300' : 'text-ink-500/35'
          }
        />
      ))}
    </span>
  )
}
