import type { SVGProps } from 'react'

export interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number
}

export function BrandMark({ size = 40, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bc-brand-bg" x1="0" y1="0" x2="40" y2="40">
          <stop stopColor="#14251c" />
          <stop offset="1" stopColor="#09100d" />
        </linearGradient>
        <linearGradient id="bc-brand-mint" x1="8" y1="4" x2="32" y2="36">
          <stop stopColor="#eaffb8" />
          <stop offset="1" stopColor="#b8f04c" />
        </linearGradient>
      </defs>
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="11"
        fill="url(#bc-brand-bg)"
        stroke="rgba(197,210,201,0.17)"
        strokeWidth="1.5"
      />
      <path
        d="M20 6.5 31 12.9v13.2L20 32.5 9 26.1V12.9L20 6.5Z"
        stroke="#44614f"
        strokeWidth="1.15"
      />
      <path
        d="m20 14.8 6.3 3.6v7.2L20 29.2l-6.3-3.6v-7.2L20 14.8Z"
        fill="url(#bc-brand-mint)"
        fillOpacity="0.94"
      />
      <path
        d="M20 6.5v8.3M31 12.9l-4.7 5.5M9 12.9l4.7 5.5M13.7 25.6l-4.7 5.5M26.3 25.6l4.7 5.5M20 29.2v3.3"
        stroke="#6a8b77"
        strokeWidth="1.05"
      />
      <circle cx="20" cy="6.5" r="2" fill="#d2ff72" />
      <circle cx="31" cy="12.9" r="1.7" fill="#72f4dc" />
      <circle cx="9" cy="12.9" r="1.7" fill="#f3f7f2" />
      <circle cx="9" cy="26.1" r="1.7" fill="#e5484d" />
      <circle cx="31" cy="26.1" r="1.7" fill="#3b82f6" />
      <circle cx="20" cy="32.5" r="2" fill="#3dbe6a" />
      <circle cx="20" cy="21.8" r="2.3" fill="#26322c" stroke="#7e9a89" strokeWidth="1" />
    </svg>
  )
}

export function StarIcon({
  size = 16,
  filled = false,
  className = '',
  ...props
}: IconProps & { filled?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="m12 2.8 2.75 5.57 6.15.9-4.45 4.33 1.05 6.12L12 16.83l-5.5 2.89 1.05-6.12L3.1 9.27l6.15-.9L12 2.8Z" />
    </svg>
  )
}

export function LockIcon({
  size = 16,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect x="4.5" y="10" width="15" height="10" rx="2.4" />
      <path d="M8 10V7.6a4 4 0 0 1 8 0V10" />
      <path d="M12 14v2.5" />
    </svg>
  )
}

export function CheckIcon({
  size = 16,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="m5 12.5 4.1 4L19 6.7" />
    </svg>
  )
}

export function ChevronRightIcon({
  size = 16,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="m9 5 7 7-7 7" />
    </svg>
  )
}

export function ArrowRightIcon({
  size = 16,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M4 12h16M14 6l6 6-6 6" />
    </svg>
  )
}

export function FlaskIcon({
  size = 18,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M9 3h6M10 3v6.3L4.8 18a2.3 2.3 0 0 0 1.9 3.5h10.6a2.3 2.3 0 0 0 1.9-3.5L14 9.3V3" />
      <path d="M7.1 15h9.8M9.5 18.5h.01M13.8 18.2h.01" />
    </svg>
  )
}

export function BeakerIcon({
  size = 18,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M5 4h14M6.5 4v14.5A2.5 2.5 0 0 0 9 21h6a2.5 2.5 0 0 0 2.5-2.5V4" />
      <path d="M6.5 13.5c2.2-1.4 3.9-1.4 5.5 0s3.3 1.4 5.5 0M9 8h6" />
    </svg>
  )
}

export function EraserIcon({
  size = 16,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="m7.5 19.5-3-3a2 2 0 0 1 0-2.9l8.8-8.8a2 2 0 0 1 2.8 0l4.1 4.1a2 2 0 0 1 0 2.8l-7.8 7.8" />
      <path d="M10 19.5h9M8.5 9.5l6 6" />
    </svg>
  )
}

export function BondIcon({
  size = 16,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="5.5" cy="18" r="2.5" />
      <circle cx="18.5" cy="6" r="2.5" />
      <path d="m7.5 16.2 9-8.4" />
    </svg>
  )
}

export function OrbitIcon({
  size = 16,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="6.5" strokeDasharray="1 3.2" />
      <circle cx="12" cy="3.5" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="19.5" cy="16" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="16" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function EyeIcon({
  size = 16,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M2.8 12S6 6.2 12 6.2 21.2 12 21.2 12 18 17.8 12 17.8 2.8 12 2.8 12Z" />
      <circle cx="12" cy="12" r="2.7" />
    </svg>
  )
}

export function SearchIcon({
  size = 16,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="11" cy="11" r="8" />
      <path d="M21 21l-4.3-4.3" />
    </svg>
  )
}

export function SparkIcon({
  size = 16,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M12 3.2c.5 4.7 3.6 7.8 8.3 8.3-4.7.5-7.8 3.6-8.3 8.3-.5-4.7-3.6-7.8-8.3-8.3 4.7-.5 7.8-3.6 8.3-8.3Z" />
      <path d="M19 3v3.2M20.6 4.6h-3.2" />
    </svg>
  )
}

export function XIcon({ size = 16, className = '', ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

export function ExternalLinkIcon({
  size = 14,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M19 14v4.5A2.5 2.5 0 0 1 16.5 21h-11A2.5 2.5 0 0 1 3 18.5v-11A2.5 2.5 0 0 1 5.5 5H10" />
    </svg>
  )
}

export function RotateIcon({
  size = 15,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M4.5 9.5A8 8 0 0 1 20 12a8 8 0 1 1-2.35-5.65" />
      <path d="M4.5 4.5v5h5" />
    </svg>
  )
}

export function InfoIcon({
  size = 15,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 10.5V17M12 7.2h.01" />
    </svg>
  )
}

export function AlertIcon({
  size = 16,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M10.3 3.8 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4.2M12 16.7h.01" />
    </svg>
  )
}

export function GripIcon({
  size = 14,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="8.5" cy="6" r="1.3" />
      <circle cx="15.5" cy="6" r="1.3" />
      <circle cx="8.5" cy="12" r="1.3" />
      <circle cx="15.5" cy="12" r="1.3" />
      <circle cx="8.5" cy="18" r="1.3" />
      <circle cx="15.5" cy="18" r="1.3" />
    </svg>
  )
}

export function TrophyIcon({
  size = 18,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 5H4.5v1.5A3.5 3.5 0 0 0 8 10M17 5h2.5v1.5A3.5 3.5 0 0 1 16 10M12 14v4M8.5 21h7M10 18h4" />
    </svg>
  )
}

export function MouseIcon({
  size = 15,
  className = '',
  ...props
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect x="6.5" y="2.5" width="11" height="19" rx="5.5" />
      <path d="M12 6v3.5" />
    </svg>
  )
}
