import { useEffect, useRef } from 'react'
import type { Level } from '../data/levels'
import { LEVELS } from '../data/levels'
import {
  ArrowRightIcon,
  CheckIcon,
  RotateIcon,
  SparkIcon,
  StarIcon,
  XIcon,
} from './icons'

interface CompletionDialogProps {
  level: Level
  stars: 1 | 2 | 3
  moves: number
  nextLevel: Level | undefined
  isCampaignComplete: boolean
  totalStars: number
  onClose: () => void
  onNext: () => void
  onReplay: () => void
}

const STAR_COPY: Record<1 | 2 | 3, string> = {
  1: 'Molecule verified. Replay the build to push toward par.',
  2: 'Clean synthesis. A little more efficiency will earn the third star.',
  3: 'Flawless bench work — par or better. This one belongs in the lab log.',
}

export function CompletionDialog({
  level,
  stars,
  moves,
  nextLevel,
  isCampaignComplete,
  totalStars,
  onClose,
  onNext,
  onReplay,
}: CompletionDialogProps) {
  const primaryRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    primaryRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="completion-title"
    >
      <button
        type="button"
        className="fixed inset-0 h-full w-full cursor-default bg-[#020504]/82 backdrop-blur-md"
        aria-label="Close synthesis results"
        onClick={onClose}
      />

      <div className="relative flex min-h-full items-center justify-center p-3 sm:p-5">
        <div className="panel dialog-pop relative w-full max-w-[540px] overflow-hidden !rounded-2xl border-white/[0.12] shadow-[0_50px_140px_-40px_rgba(0,0,0,1)]">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-44 overflow-hidden">
            <div className="absolute -top-24 left-1/2 h-56 w-[420px] -translate-x-1/2 rounded-full bg-mint-300/[0.09] blur-3xl" />
            <div className="absolute top-9 left-1/2 h-24 w-64 -translate-x-1/2 rounded-full border border-mint-300/[0.08]" />
            <div className="absolute top-16 left-1/2 h-14 w-40 -translate-x-1/2 rounded-full border border-aqua-300/[0.07]" />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 z-20 flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-black/20 text-ink-400 transition hover:border-white/20 hover:text-ink-100"
            aria-label="Close results"
          >
            <XIcon size={15} />
          </button>

          <div className="relative px-5 pt-8 pb-5 sm:px-7">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-11 items-center gap-2 rounded-full border border-mint-300/25 bg-mint-300/[0.07] px-3.5 font-mono text-[9px] tracking-[0.15em] text-mint-200 uppercase">
                <CheckIcon size={13} />
                Experiment {String(level.number).padStart(2, '0')} complete
              </div>

              <div className="mt-5 flex items-center gap-2.5">
                {[1, 2, 3].map((star) => {
                  const earned = star <= stars
                  return (
                    <span
                      key={star}
                      className="star-pop"
                      style={{ animationDelay: `${160 + star * 110}ms` }}
                    >
                      <StarIcon
                        size={star === 2 ? 46 : 38}
                        filled={earned}
                        className={
                          earned
                            ? 'text-mint-300 drop-shadow-[0_0_16px_rgba(210,255,114,0.48)]'
                            : 'text-ink-500/25'
                        }
                      />
                    </span>
                  )
                })}
              </div>

              <h2
                id="completion-title"
                className="mt-4 font-display text-[30px] leading-tight font-semibold tracking-[-0.035em] text-ink-50 sm:text-[34px]"
              >
                Synthesis complete.
              </h2>
              <p className="mt-1.5 font-display text-[15px] text-ink-300">
                {level.name}{' '}
                <span className="ml-1 font-mono text-[12px] text-mint-200">
                  {level.formula}
                </span>
              </p>
              <p className="mt-2 max-w-sm text-[12px] leading-relaxed text-ink-400">
                {STAR_COPY[stars]}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 text-center">
                <div className="lab-label">Actions</div>
                <div className="mt-1 font-display text-xl font-semibold text-ink-50">
                  {moves}
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 text-center">
                <div className="lab-label">Star par</div>
                <div className="mt-1 font-display text-xl font-semibold text-mint-200">
                  {level.par}
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 text-center">
                <div className="lab-label">Molecule</div>
                <div className="mt-1 truncate font-mono text-[15px] leading-6 font-semibold text-ink-100">
                  {level.formula}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-lg border border-white/[0.06] bg-black/15 px-3 py-2 font-mono text-[9px] text-ink-500">
              <span>
                3★ ≤ {level.starCaps.three} actions
              </span>
              <span className="hidden h-2.5 w-px bg-white/10 sm:block" />
              <span>2★ ≤ {level.starCaps.two} actions</span>
              <span className="hidden h-2.5 w-px bg-white/10 sm:block" />
              <span className="text-mint-300/80">
                {totalStars}/{LEVELS.length * 3} campaign stars
              </span>
            </div>

            {isCampaignComplete ? (
              <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-mint-300/20 bg-mint-300/[0.055] px-3.5 py-3 text-left">
                <SparkIcon size={18} className="shrink-0 text-mint-300" />
                <div>
                  <div className="font-display text-[12.5px] font-semibold text-mint-200">
                    Campaign complete
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-ink-400">
                    All {LEVELS.length} syntheses are in the lab log. Replay any
                    experiment to hunt for three-star runs.
                  </div>
                </div>
              </div>
            ) : null}

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button
                ref={primaryRef}
                type="button"
                className="primary-button flex-1"
                onClick={onNext}
              >
                {nextLevel ? (
                  <>
                    Next experiment
                    <ArrowRightIcon size={16} />
                  </>
                ) : (
                  <>
                    <CheckIcon size={16} />
                    Finish campaign
                  </>
                )}
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={onClose}
              >
                Review bench
              </button>
            </div>

            <button
              type="button"
              onClick={onReplay}
              className="mx-auto mt-3 flex items-center gap-1.5 rounded px-2 py-1 text-[10px] font-medium text-ink-500 transition hover:text-ink-200"
            >
              <RotateIcon size={11} />
              Rebuild from scratch
            </button>
          </div>

          <div className="h-1 bg-gradient-to-r from-transparent via-mint-300/50 to-transparent" />
        </div>
      </div>
    </div>
  )
}
