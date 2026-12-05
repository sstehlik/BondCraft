import type { Level } from '../data/levels'
import {
  ArrowRightIcon,
  BrandMark,
  ChevronRightIcon,
  FlaskIcon,
  StarIcon,
} from './icons'

interface HeaderProps {
  level: Level
  onTest: () => void
}

export function Header({ level, onTest }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-bench-950/82 backdrop-blur-xl">
      <div className="mx-auto flex min-h-[66px] max-w-[1680px] items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-5 md:min-h-[76px] md:px-6">
        <div className="flex shrink-0 items-center gap-2.5">
          <BrandMark
            size={42}
            className="h-9 w-9 shrink-0 drop-shadow-[0_0_18px_rgba(210,255,114,0.12)] md:h-[42px] md:w-[42px]"
          />
          <div className="hidden leading-none md:block">
            <div className="font-display text-[17px] font-bold tracking-[0.13em] text-ink-50">
              BONDCRAFT
            </div>
            <div className="mt-1.5 font-mono text-[8.5px] tracking-[0.21em] text-ink-500">
              ORGANIC SYNTHESIS LAB
            </div>
          </div>
        </div>

        <div className="hidden h-8 w-px shrink-0 bg-white/10 md:block" />

        <div className="min-w-0 flex-1">
          <div className="hidden items-center gap-1.5 font-mono text-[9px] tracking-[0.15em] text-ink-500 uppercase sm:flex">
            <span>Campaign</span>
            <ChevronRightIcon size={10} className="text-ink-500/70" />
            <span>Experiment {String(level.number).padStart(2, '0')}</span>
            <span className="hidden text-ink-500/60 lg:inline">/ {level.family}</span>
          </div>
          <div className="mt-0.5 flex min-w-0 items-center gap-2">
            <h1 className="truncate font-display text-[15px] font-semibold tracking-[-0.01em] text-ink-50 sm:text-[18px]">
              {level.name}
            </h1>
            <span className="inline-flex shrink-0 items-center rounded-md border border-mint-300/20 bg-mint-300/[0.08] px-1.5 py-0.5 font-mono text-[10px] font-medium text-mint-200 sm:text-xs">
              {level.formula}
            </span>
            {level.boss ? (
              <span className="lab-chip hidden !border-rose-400/25 !bg-rose-400/10 !text-rose-300 lg:inline-flex">
                Boss
              </span>
            ) : null}
          </div>
        </div>

        <div
          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.025] px-2.5 py-1.5"
          title={`Three stars at ${level.par} actions. Two stars at ${level.starCaps.two}.`}
        >
          <StarIcon size={12} filled className="text-mint-300" />
          <span className="font-mono text-[10px] font-semibold tracking-[0.08em] text-ink-200 sm:text-[11px]">
            PAR {String(level.par).padStart(2, '0')}
          </span>
        </div>

        <button
          type="button"
          onClick={onTest}
          className="primary-button shrink-0 !min-h-[40px] !rounded-lg !px-2.5 sm:!px-3.5"
          aria-label="Test molecule"
        >
          <FlaskIcon size={17} />
          <span className="hidden sm:inline">Test Molecule</span>
          <span className="hidden sm:inline-flex items-center gap-0.5 rounded border border-black/15 bg-black/10 px-1 py-0.5 font-mono text-[8px] font-semibold tracking-normal text-black/55 lg:inline-flex">
            <span className="text-[10px] leading-none">↵</span>
            Enter
          </span>
          <ArrowRightIcon size={15} className="sm:hidden" />
        </button>
      </div>
    </header>
  )
}
