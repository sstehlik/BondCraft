import { useCallback, useEffect, useState } from 'react'
import { CampaignRail } from './components/CampaignRail'
import { CompletionDialog } from './components/CompletionDialog'
import { Header } from './components/Header'
import { MissionBrief } from './components/MissionBrief'
import { MoleculeCanvas } from './components/MoleculeCanvas'
import { AlertIcon, InfoIcon, TrophyIcon, XIcon } from './components/icons'
import {
  calculateStars,
  isCampaignComplete,
  isLevelTested,
  LEVELS,
  loadCampaignProgress,
  recordLevelResult,
  saveCampaignProgress,
  totalStars,
  type CampaignProgress,
  type Level,
} from './data/levels'
import {
  createMolecule,
  ELEMENTS,
  validateAgainstTarget,
  type ElementSymbol,
  type Molecule,
  type TargetMatchReport,
} from './engine/chemistry'

interface AnalysisFeedback {
  title: string
  message: string
  hint?: string
}

interface CompletionState {
  level: Level
  stars: 1 | 2 | 3
  moves: number
}

function getNextLevel(currentLevel: Level): Level | undefined {
  const currentIdx = LEVELS.findIndex((item) => item.id === currentLevel.id)
  if (currentIdx < 0 || currentIdx >= LEVELS.length - 1) return undefined
  return LEVELS[currentIdx + 1]
}

function formatCountList(
  counts: Partial<Record<ElementSymbol, number>>,
): string {
  return (Object.entries(counts) as Array<[ElementSymbol, number]>)
    .filter(([, count]) => count > 0)
    .map(([element, count]) => {
      const name = ELEMENTS[element].name.toLowerCase()
      return `${count} ${name}${count === 1 ? '' : 's'}`
    })
    .join(', ')
}

function buildAnalysis(
  report: TargetMatchReport,
  level: Level,
): AnalysisFeedback {
  if (report.playerAtomCount === 0) {
    return {
      title: 'The bench is empty',
      message: `${level.name} needs ${level.formula}. Start by placing the atoms from the shelf.`,
      hint: 'Tap an element to place it at an open spot, or drag it onto the grid.',
    }
  }

  if (!report.structure.valid) {
    return {
      title: 'Valence check failed',
      message:
        report.structure.issues[0]?.message ??
        'One or more atoms exceed their maximum valency.',
      hint: 'Use the Eraser to remove an over-bonded connection, then rebuild it with a legal bond order.',
    }
  }

  if (!report.atomCountMatches || !report.elementCountsMatch) {
    const missing = formatCountList(report.counts.missing)
    const extra = formatCountList(report.counts.extra)
    return {
      title: 'Molecular formula off',
      message: `${level.name} needs ${level.formula}. Your bench reads ${
        report.playerFormula || 'nothing yet'
      }.`,
      hint: [missing ? `Add ${missing}.` : '', extra ? `Remove ${extra}.` : '']
        .filter(Boolean)
        .join(' '),
    }
  }

  if (!report.bondCountMatches) {
    const difference = report.playerBondCount - report.targetBondCount
    return {
      title: 'Connections incomplete',
      message: `Every atom is present, but the blueprint needs ${report.targetBondCount} bonds. Your bench has ${report.playerBondCount}.`,
      hint:
        difference < 0
          ? `Add ${Math.abs(difference)} more connection${
              Math.abs(difference) === 1 ? '' : 's'
            }. The Valence view shows empty slots waiting to bond.`
          : `Remove ${difference} extra connection${
              difference === 1 ? '' : 's'
            } or re-check which atoms should be joined.`,
    }
  }

  if (report.disconnectedAtoms.length > 0) {
    return {
      title: 'Structure is disconnected',
      message:
        'The atom and bond counts are right, but the molecule has separate fragments. Every atom must sit in one connected graph.',
      hint: 'Trace the blueprint from one end to the other and join the isolated fragment to the main structure.',
    }
  }

  return {
    title: 'Connectivity out of sync',
    message:
      'The atoms, bond count, and valencies are right — but the graph does not match the target. Re-check which atoms are joined and whether each bond is single, double, or triple.',
    hint: 'Tap any bond to cycle it: single → double → triple → remove. Use the Valence view to find open slots.',
  }
}

function AnalysisBanner({
  feedback,
  onDismiss,
}: {
  feedback: AnalysisFeedback
  onDismiss: () => void
}) {
  return (
    <div
      id="analysis"
      role="alert"
      aria-live="polite"
      className="fade-up panel relative overflow-hidden border-amber-300/20 bg-amber-300/[0.035] px-3.5 py-3 sm:px-4"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 w-0.5 bg-gradient-to-b from-amber-300/70 via-amber-300/20 to-transparent" />
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-300/20 bg-amber-300/[0.07] text-amber-300">
          <AlertIcon size={15} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[9px] tracking-[0.14em] text-amber-300/80 uppercase">
              Analysis
            </span>
            <span className="h-1 w-1 rounded-full bg-amber-300/50" />
            <h2 className="truncate font-display text-[13px] font-semibold text-ink-100">
              {feedback.title}
            </h2>
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-ink-300">
            {feedback.message}
          </p>
          {feedback.hint ? (
            <p className="mt-1.5 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-ink-500">
              <InfoIcon size={12} className="mt-0.5 shrink-0" />
              <span>{feedback.hint}</span>
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-500 transition hover:bg-white/[0.05] hover:text-ink-200"
          aria-label="Dismiss analysis"
        >
          <XIcon size={13} />
        </button>
      </div>
    </div>
  )
}

function App() {
  const [progress, setProgress] = useState<CampaignProgress>(
    loadCampaignProgress,
  )
  const [levelIndex, setLevelIndex] = useState(0)
  const [molecule, setMolecule] = useState<Molecule>(createMolecule)
  const [moves, setMoves] = useState(0)
  const [feedback, setFeedback] = useState<AnalysisFeedback | null>(null)
  const [completion, setCompletion] = useState<CompletionState | null>(null)
  const [showCampaignComplete, setShowCampaignComplete] = useState(false)

  const level = LEVELS[levelIndex] ?? LEVELS[0]

  useEffect(() => {
    saveCampaignProgress(progress)
  }, [progress])

  const resetBench = useCallback(() => {
    setMolecule(createMolecule())
    setMoves(0)
    setFeedback(null)
  }, [])

  const handleMoleculeChange = useCallback(
    (next: Molecule, actionDelta: number) => {
      setMolecule(next)
      if (actionDelta !== 0) {
        setMoves((current) => current + actionDelta)
        setFeedback(null)
      }
    },
    [],
  )

  const handleTest = useCallback(() => {
    const report = validateAgainstTarget(molecule, level.target)

    if (report.isMatch) {
      const stars = calculateStars(moves, level.par)
      const nextProgress = recordLevelResult(progress, level.id, stars)
      setProgress(nextProgress)
      setFeedback(null)
      setCompletion({ level, stars, moves })
      return
    }

    setFeedback(buildAnalysis(report, level))
  }, [level, molecule, moves, progress])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter') return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (completion) return
      const target = event.target as HTMLElement | null
      if (
        target?.closest(
          'button, a, input, textarea, select, summary, [contenteditable="true"]',
        )
      ) {
        return
      }
      event.preventDefault()
      handleTest()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [completion, handleTest])

  const handleSelectLevel = useCallback(
    (nextLevel: Level) => {
      if (nextLevel.id === level.id) return
      const nextIndex = LEVELS.findIndex((item) => item.id === nextLevel.id)
      setLevelIndex(nextIndex >= 0 ? nextIndex : nextLevel.number - 1)
      resetBench()
      setCompletion(null)
      setShowCampaignComplete(false)
    },
    [level.id, resetBench],
  )

  const closeCompletion = useCallback(() => {
    setCompletion(null)
  }, [])

  const handleNextLevel = useCallback(() => {
    if (!completion) return
    const nextLevel = getNextLevel(completion.level)
    setCompletion(null)
    if (nextLevel) {
      const nextIndex = LEVELS.findIndex((item) => item.id === nextLevel.id)
      setLevelIndex(nextIndex >= 0 ? nextIndex : nextLevel.number - 1)
      resetBench()
    } else {
      setShowCampaignComplete(true)
    }
  }, [completion, resetBench])

  const handleReplay = useCallback(() => {
    setCompletion(null)
    resetBench()
  }, [resetBench])

  const campaignComplete = isCampaignComplete(progress)
  const nextLevel = completion ? getNextLevel(completion.level) : undefined

  return (
    <div className="relative min-h-dvh">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-52 right-[6%] h-[460px] w-[460px] rounded-full bg-mint-300/[0.025] blur-3xl" />
        <div className="absolute top-[42%] -left-40 h-[420px] w-[420px] rounded-full bg-aqua-300/[0.02] blur-3xl" />
      </div>

      <Header level={level} onTest={handleTest} />

      <main className="relative mx-auto w-full max-w-[1680px] px-3 pt-3 pb-8 sm:px-5 md:px-6 md:pt-4">
        {showCampaignComplete ? (
          <div className="fade-up mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-mint-300/20 bg-mint-300/[0.05] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-mint-300/25 bg-mint-300/10 text-mint-300">
                <TrophyIcon size={14} />
              </span>
              <div>
                <div className="font-display text-[12.5px] font-semibold text-mint-200">
                  Campaign logged: {totalStars(progress)}/{LEVELS.length * 3} stars
                </div>
                <div className="text-[10.5px] text-ink-400">
                  Replay any experiment to improve your best runs.
                </div>
              </div>
            </div>
            <button
              type="button"
              className="secondary-button !min-h-[32px] !px-3 !py-1 !text-[10px]"
              onClick={() => setShowCampaignComplete(false)}
            >
              Dismiss
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[210px_minmax(0,1fr)_300px]">
          <div className="min-w-0 self-start lg:col-span-2 xl:col-span-1 xl:sticky xl:top-[92px]">
            <CampaignRail
              currentLevelId={level.id}
              progress={progress}
              onSelect={handleSelectLevel}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-3 self-start">
            {feedback ? (
              <AnalysisBanner
                feedback={feedback}
                onDismiss={() => setFeedback(null)}
              />
            ) : null}
            <MoleculeCanvas
              key={level.id}
              level={level}
              molecule={molecule}
              moves={moves}
              onChange={handleMoleculeChange}
              onReset={resetBench}
            />
          </div>

          <div className="min-w-0 self-start">
            <MissionBrief
              key={level.id}
              level={level}
              molecule={molecule}
              tested={isLevelTested(progress, level.id)}
              stars={progress.stars[level.id] ?? 0}
            />
          </div>
        </div>

        <footer className="mt-6 flex flex-col items-start justify-between gap-2 border-t border-white/[0.06] pt-4 font-mono text-[8.5px] tracking-[0.12em] text-ink-500 uppercase sm:flex-row sm:items-center">
          <span>BondCraft · organic synthesis training module</span>
          <span className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-mint-300/60" />
            {campaignComplete
              ? 'All experiments complete'
              : `Experiment ${String(level.number).padStart(2, '0')} of ${String(
                  LEVELS.length,
                ).padStart(2, '0')}`}
            <span className="text-ink-500/50">·</span>
            Progress saved locally
          </span>
        </footer>
      </main>

      {completion ? (
        <CompletionDialog
          level={completion.level}
          stars={completion.stars}
          moves={completion.moves}
          nextLevel={nextLevel}
          isCampaignComplete={campaignComplete}
          totalStars={totalStars(progress)}
          onClose={closeCompletion}
          onNext={handleNextLevel}
          onReplay={handleReplay}
        />
      ) : null}
    </div>
  )
}

export default App