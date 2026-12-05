import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CampaignProgress, Level, LevelId } from '../data/levels'
import {
  completedLevels,
  isLevelTested,
  LEVELS,
  totalStars,
} from '../data/levels'
import {
  CheckIcon,
  SearchIcon,
  SparkIcon,
  StarIcon,
  TrophyIcon,
} from './icons'
import { StarRating } from './StarRating'

interface ModuleGroup {
  name: string
  levels: Level[]
}

function groupsByModule(): ModuleGroup[] {
  const groups: ModuleGroup[] = []
  for (const level of LEVELS) {
    const current = groups[groups.length - 1]
    if (current?.name === level.module) {
      current.levels.push(level)
    } else {
      groups.push({ name: level.module, levels: [level] })
    }
  }
  return groups
}

const MODULE_GROUPS = groupsByModule()

const CATEGORY_FILTERS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All molecules' },
  { id: 'untested', label: 'Not yet tested' },
  { id: 'tested', label: 'Tested (replayable)' },
  ...MODULE_GROUPS.map((group) => ({
    id: group.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    label: group.name,
  })),
]

interface CampaignRailProps {
  currentLevelId: LevelId
  progress: CampaignProgress
  onSelect: (level: Level) => void
}

export function CampaignRail({
  currentLevelId,
  progress,
  onSelect,
}: CampaignRailProps) {
  const [filterId, setFilterId] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [showTestedOnly, setShowTestedOnly] = useState<boolean>(false)
  const [expandedModules, setExpandedModules] = useState<Set<string>>(() => {
    const active = LEVELS.find((l) => l.id === currentLevelId)
    return active ? new Set([active.module]) : new Set()
  })

  const completed = completedLevels(progress)
  const stars = totalStars(progress)
  const untestedCount = LEVELS.filter(
    (level) => !isLevelTested(progress, level.id),
  ).length

  const activeModule = useMemo(() => {
    const level = LEVELS.find((l) => l.id === currentLevelId)
    return level ? level.module : undefined
  }, [currentLevelId])

  useEffect(() => {
    if (!activeModule) return
    setExpandedModules((prev) => {
      if (prev.has(activeModule)) return prev
      const next = new Set(prev)
      next.add(activeModule)
      return next
    })
  }, [activeModule])

  const hasActiveFilter =
    searchQuery.trim().length > 0 || filterId !== 'all' || showTestedOnly

  const toggleExpandAll = useCallback(() => {
    setExpandedModules((prev) =>
      prev.size === MODULE_GROUPS.length
        ? new Set()
        : new Set(MODULE_GROUPS.map((g) => g.name)),
    )
  }, [])

  const toggleModule = useCallback((moduleName: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev)
      if (next.has(moduleName)) next.delete(moduleName)
      else next.add(moduleName)
      return next
    })
  }, [])

  const filteredLevels = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return LEVELS.filter((level) => {
      const matchesFilter =
        filterId === 'all' ||
        (filterId === 'untested' && !isLevelTested(progress, level.id)) ||
        (filterId === 'tested' && isLevelTested(progress, level.id)) ||
        filterId === level.module.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      const matchesSearch =
        !q ||
        level.name.toLowerCase().includes(q) ||
        level.iupacName.toLowerCase().includes(q) ||
        level.formula.toLowerCase().includes(q) ||
        level.functionalGroup.toLowerCase().includes(q) ||
        level.module.toLowerCase().includes(q)
      const matchesTestedToggle =
        !showTestedOnly || isLevelTested(progress, level.id)
      return matchesFilter && matchesSearch && matchesTestedToggle
    })
  }, [filterId, searchQuery, showTestedOnly, progress])

  return (
    <aside className="panel flex flex-col overflow-hidden xl:max-h-[calc(100dvh-108px)]">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5">
        <div>
          <div className="lab-label">Molecule catalog</div>
          <div className="mt-1 font-display text-[15px] font-semibold tracking-[-0.01em] text-ink-100">
            Organic Chemistry
          </div>
        </div>
        <div className="text-right">
          <div className="font-mono text-[10px] text-ink-400">
            {String(completed).padStart(2, '0')}/
            {String(LEVELS.length).padStart(2, '0')}
          </div>
          <div className="mt-1.5 flex h-1 w-14 overflow-hidden rounded-full bg-white/[0.08]">
            <span
              className="h-full rounded-full bg-mint-300 transition-[width] duration-500"
              style={{
                width: `${Math.round((completed / LEVELS.length) * 100)}%`,
              }}
            />
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="border-b border-white/[0.06] bg-black/15 p-3">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="relative min-w-[120px] flex-1">
              <SearchIcon
                size={13}
                className="text-ink-500/50 absolute top-1/2 left-2.5 -translate-y-1/2"
              />
              <input
                type="text"
                placeholder="Search molecules…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="placeholder-ink-500/40 min-h-[30px] w-full rounded-lg border border-white/[0.08] bg-white/[0.03] py-1.5 pr-3 pl-7 text-[11px] text-ink-300 transition focus:border-mint-300/40 focus:outline-none"
                aria-label="Search molecules by name, formula, or group"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowTestedOnly((v) => !v)}
              aria-pressed={showTestedOnly}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[9px] tracking-[0.1em] uppercase transition ${
                showTestedOnly
                  ? 'border-mint-300/25 bg-mint-300/[0.07] text-mint-200 shadow-[inset_0_0_0_1px_rgba(210,255,114,0.15)]'
                  : 'border-white/[0.08] bg-white/[0.02] text-ink-500 hover:border-white/20 hover:text-ink-200'
              }`}
            >
              <SparkIcon size={11} />
              Tested only
            </button>
            <button
              type="button"
              onClick={toggleExpandAll}
              className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.02] px-2.5 py-1.5 font-mono text-[9px] tracking-[0.1em] text-ink-500 uppercase transition hover:border-white/20 hover:text-ink-200"
            >
              {expandedModules.size === MODULE_GROUPS.length
                ? 'Collapse All'
                : 'Expand All'}
            </button>
          </div>

          <div className="no-scrollbar flex gap-1 overflow-x-auto pb-2">
            {CATEGORY_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => {
                  setFilterId(filter.id)
                  setShowTestedOnly(false)
                }}
                role="tab"
                aria-selected={filterId === filter.id}
                className={`shrink-0 rounded-lg border px-3 py-1.5 font-mono text-[8.5px] tracking-[0.08em] whitespace-nowrap uppercase transition ${
                  filterId === filter.id
                    ? 'border-mint-300/35 bg-mint-300/[0.08] text-mint-200 shadow-[inset_0_0_0_1px_rgba(210,255,114,0.12)]'
                    : 'border-white/[0.07] bg-white/[0.02] text-ink-500 hover:border-white/20 hover:text-ink-200'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="mt-2 flex items-center justify-between font-mono text-[9px] text-ink-500">
            <span>
              {untestedCount} untested ·{' '}
              {String(completed).padStart(2, '0')}/
              {String(LEVELS.length).padStart(2, '0')} tested
            </span>
          </div>
        </div>

        <div className="min-h-0 overflow-y-auto p-2 xl:p-2.5">
          {MODULE_GROUPS.map((group) => {
            const groupLevels = filteredLevels.filter(
              (l) => l.module === group.name,
            )
            if (hasActiveFilter && groupLevels.length === 0) return null

            const expanded =
              expandedModules.has(group.name) ||
              (hasActiveFilter && groupLevels.length > 0)
            const groupTested = group.levels.filter((l) =>
              isLevelTested(progress, l.id),
            ).length

            return (
              <div key={group.name} className="mb-2">
                <button
                  type="button"
                  onClick={() => toggleModule(group.name)}
                  aria-expanded={expanded}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-left transition hover:border-white/20 hover:bg-white/[0.04]"
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <span
                      className="shrink-0 font-mono text-[10px] text-ink-400 transition-transform duration-200"
                      style={{
                        transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)',
                      }}
                    >
                      ▶
                    </span>
                    <span className="truncate font-display text-[11px] font-semibold text-ink-200">
                      {group.name}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[8px] text-ink-500">
                    {String(groupTested).padStart(2, '0')}/
                    {String(group.levels.length).padStart(2, '0')}
                  </span>
                </button>

                {expanded && (
                  <div className="mt-1 space-y-1">
                    {groupLevels.length === 0 ? (
                      <div className="text-ink-500/40 px-2 py-1 text-[9px] italic">
                        No matches
                      </div>
                    ) : (
                      groupLevels.map((level) => {
                        const isCurrent = level.id === currentLevelId
                        const isTested = isLevelTested(progress, level.id)
                        const levelStars = progress.stars[level.id] ?? 0

                        return (
                          <button
                            key={level.id}
                            type="button"
                            onClick={() => onSelect(level)}
                            data-level-id={level.id}
                            aria-current={isCurrent ? 'step' : undefined}
                            aria-label={`${level.number}. ${level.name}${
                              isTested
                                ? `. Tested with ${levelStars} stars. Replay available.`
                                : '. Click to load.'
                            }`}
                            title={
                              isTested
                                ? `Replay ${level.name} to improve your best score`
                                : `Load ${level.name} onto the bench`
                            }
                            className={`group flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                              isCurrent
                                ? 'border-mint-300/40 bg-mint-300/[0.10] shadow-[inset_0_0_16px_rgba(210,255,114,0.06)]'
                                : 'border-transparent bg-white/[0.015] hover:border-white/[0.08] hover:bg-white/[0.03]'
                            }`}
                          >
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-[9px] font-semibold transition ${
                                isCurrent
                                  ? 'border-mint-300/50 bg-mint-300 text-[#0d170b]'
                                  : isTested
                                    ? 'border-mint-300/20 bg-mint-300/10 text-mint-200'
                                    : 'border-white/[0.06] bg-white/[0.02] text-ink-500'
                              }`}
                            >
                              {isTested && !isCurrent ? (
                                <CheckIcon size={12} />
                              ) : isCurrent ? (
                                String(level.number).padStart(2, '0')
                              ) : (
                                <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/[0.12]" />
                              )}
                            </span>

                            <span className="min-w-0 flex-1">
                              <span
                                className={`truncate font-display text-[11px] font-semibold ${
                                  isCurrent ? 'text-mint-200' : 'text-ink-200'
                                }`}
                              >
                                {level.name}
                              </span>
                              {level.boss && !isCurrent ? (
                                <span className="ml-1 inline-block h-1 w-1 shrink-0 rounded-full bg-rose-400" />
                              ) : null}
                            </span>

                            <span className="shrink-0">
                              {isTested ? (
                                <StarRating value={levelStars} size={8} />
                              ) : (
                                <span className="h-2 w-2 shrink-0 rounded-full border border-white/[0.10]" />
                              )}
                            </span>
                          </button>
                        )
                      })
                    )}
                  </div>
                )}
              </div>
            )
          })}

          {filteredLevels.length === 0 && (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <span className="text-ink-500/40">No molecules match</span>
            </div>
          )}

          {filteredLevels.length > 0 &&
            filteredLevels.length < LEVELS.length && (
              <div className="mt-3 px-2">
                <span className="text-ink-500/60 font-mono text-[8px] tracking-[0.15em] uppercase">
                  {filteredLevels.length} of {LEVELS.length} molecules shown
                </span>
              </div>
            )}
        </div>
      </div>

      <div className="mt-auto border-t border-white/[0.07] px-4 py-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {completed === LEVELS.length ? (
              <TrophyIcon size={14} className="text-mint-300" />
            ) : (
              <StarIcon size={13} filled className="text-mint-300" />
            )}
            <span className="font-mono text-[9px] tracking-[0.13em] text-ink-500 uppercase">
              {completed === LEVELS.length
                ? 'Campaign complete'
                : 'Total stars'}
            </span>
          </div>
          <span className="font-mono text-[10px] font-semibold text-ink-200">
            {stars}
            <span className="text-ink-500"> / {LEVELS.length * 3}</span>
          </span>
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-ink-500">
          {completed === LEVELS.length
            ? 'All 50 molecules tested. Replay any level to improve your stars.'
            : `${String(completed).padStart(2, '0')}/${String(LEVELS.length).padStart(2, '0')} tested · Jump to any molecule above.`}
        </p>
      </div>
    </aside>
  )
}