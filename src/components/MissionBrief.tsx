import { useState } from 'react'
import {
  countElements,
  ELEMENTS,
  ELEMENT_SYMBOLS,
  getValenceUsed,
  moleculeFormula,
  type Molecule,
} from '../engine/chemistry'
import type { Level } from '../data/levels'
import { getStarCapLabel } from '../data/levels'
import {
  BeakerIcon,
  CheckIcon,
  ExternalLinkIcon,
  InfoIcon,
  SparkIcon,
} from './icons'
import { StarRating } from './StarRating'

interface MissionBriefProps {
  level: Level
  molecule: Molecule
  tested: boolean
  stars: number
}

type InspectorTab = 'brief' | 'info'

const ACCENTS = {
  lime: {
    panel: 'border-lime-300/20 bg-lime-300/[0.055]',
    text: 'text-lime-300',
    dot: 'bg-lime-300',
    glow: 'shadow-[0_0_22px_-4px_rgba(190,242,100,0.5)]',
  },
  aqua: {
    panel: 'border-aqua-300/20 bg-aqua-300/[0.055]',
    text: 'text-aqua-300',
    dot: 'bg-aqua-300',
    glow: 'shadow-[0_0_22px_-4px_rgba(114,244,220,0.45)]',
  },
  amber: {
    panel: 'border-amber-300/20 bg-amber-300/[0.055]',
    text: 'text-amber-300',
    dot: 'bg-amber-300',
    glow: 'shadow-[0_0_22px_-4px_rgba(252,211,77,0.45)]',
  },
  rose: {
    panel: 'border-rose-300/20 bg-rose-300/[0.055]',
    text: 'text-rose-300',
    dot: 'bg-rose-300',
    glow: 'shadow-[0_0_22px_-4px_rgba(253,164,175,0.45)]',
  },
  violet: {
    panel: 'border-violet-300/20 bg-violet-300/[0.055]',
    text: 'text-violet-300',
    dot: 'bg-violet-300',
    glow: 'shadow-[0_0_22px_-4px_rgba(196,181,253,0.45)]',
  },
} as const

function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export function MissionBrief({
  level,
  molecule,
  tested,
  stars,
}: MissionBriefProps) {
  const [tab, setTab] = useState<InspectorTab>('brief')
  const accent = ACCENTS[level.accent]
  const targetCounts = countElements(level.target.atoms)
  const liveCounts = countElements(molecule.atoms)
  const playerFormula = moleculeFormula(molecule)
  const openValences = molecule.atoms.reduce((total, atom) => {
    const used = getValenceUsed(molecule, atom.id)
    const max = ELEMENTS[atom.element].maxValency
    return total + Math.max(0, max - used)
  }, 0)
  const frontier = ELEMENT_SYMBOLS.filter(
    (element) => (targetCounts[element] ?? 0) > 0,
  )

  return (
    <aside className="panel overflow-hidden">
      <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-mint-300">
            <BeakerIcon size={17} />
          </span>
          <div>
            <div className="lab-label">Inspector</div>
            <div className="mt-0.5 font-display text-sm font-semibold text-ink-100">
              Experiment {String(level.number).padStart(2, '0')}
            </div>
          </div>
        </div>
        <span
          className={`rounded-md border px-2 py-1 font-mono text-[8.5px] tracking-[0.12em] uppercase ${
            level.boss
              ? 'border-rose-300/25 bg-rose-300/[0.08] text-rose-300'
              : tested
                ? 'border-mint-300/25 bg-mint-300/[0.07] text-mint-200'
                : 'border-white/[0.09] bg-white/[0.025] text-ink-400'
          }`}
        >
          {tested ? 'Tested' : level.difficulty}
        </span>
      </div>

      <div
        className="grid grid-cols-2 gap-1 border-b border-white/[0.07] bg-black/10 p-1.5"
        role="tablist"
        aria-label="Molecule inspector"
      >
        <button
          type="button"
          id="inspector-tab-brief"
          role="tab"
          aria-selected={tab === 'brief'}
          aria-controls="inspector-panel-brief"
          onClick={() => setTab('brief')}
          className={`flex min-h-8 items-center justify-center gap-1.5 rounded-md font-mono text-[9px] tracking-[0.10em] uppercase transition ${
            tab === 'brief'
              ? 'bg-mint-300/12 text-mint-200 shadow-[inset_0_0_0_1px_rgba(210,255,114,0.15)]'
              : 'text-ink-500 hover:bg-white/[0.035] hover:text-ink-200'
          }`}
        >
          <BeakerIcon size={13} />
          Mission
        </button>
        <button
          type="button"
          id="inspector-tab-info"
          role="tab"
          aria-selected={tab === 'info'}
          aria-controls="inspector-panel-info"
          onClick={() => setTab('info')}
          className={`flex min-h-8 items-center justify-center gap-1.5 rounded-md font-mono text-[9px] tracking-[0.10em] uppercase transition ${
            tab === 'info'
              ? 'bg-mint-300/12 text-mint-200 shadow-[inset_0_0_0_1px_rgba(210,255,114,0.15)]'
              : 'text-ink-500 hover:bg-white/[0.035] hover:text-ink-200'
          }`}
        >
          <InfoIcon size={13} />
          Molecule info
        </button>
      </div>

      {tab === 'brief' ? (
        <div
          id="inspector-panel-brief"
          role="tabpanel"
          aria-labelledby="inspector-tab-brief"
          className="px-4 py-4"
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="font-display text-[38px] leading-none font-semibold tracking-[-0.035em] text-ink-50">
                {level.formula}
              </div>
              <div className="mt-2 flex items-center gap-1.5 font-mono text-[9px] tracking-[0.13em] text-ink-500 uppercase">
                <span>{level.family}</span>
                <span className="text-ink-500/50">·</span>
                <span>{level.target.atoms.length} atoms</span>
              </div>
            </div>
            <div className="pb-0.5 text-right">
              <div className="lab-label">Live build</div>
              <div className="mt-1 font-mono text-xs font-medium text-ink-200">
                {playerFormula || '—'}
              </div>
            </div>
          </div>

          <p className="mt-4 text-[12px] leading-relaxed text-ink-300">
            {level.objective}
          </p>

          <div className={`mt-4 rounded-xl border p-3.5 ${accent.panel}`}>
            <div className="flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${accent.dot} ${accent.glow}`}
              />
              <span
                className={`font-mono text-[8.5px] tracking-[0.15em] uppercase ${accent.text}`}
              >
                {level.concept.kicker}
              </span>
            </div>
            <h2 className="mt-2 font-display text-[13.5px] font-semibold text-ink-50">
              {level.concept.title}
            </h2>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-300">
              {level.concept.body}
            </p>
          </div>

          <section className="mt-4">
            <div className="lab-label">Protocol</div>
            <ol className="mt-2 space-y-2">
              {level.protocol.map((step, index) => (
                <li key={step} className="flex gap-2.5">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.03] font-mono text-[8px] text-ink-400">
                    {index + 1}
                  </span>
                  <span className="text-[11.5px] leading-relaxed text-ink-300">
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-4 border-t border-white/[0.06] pt-3.5">
            <div className="flex items-center justify-between">
              <div className="lab-label">Atom ledger</div>
              <div className="font-mono text-[8.5px] text-ink-500">
                live / target
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {frontier.map((element) => {
                const spec = ELEMENTS[element]
                const target = targetCounts[element] ?? 0
                const live = liveCounts[element] ?? 0
                const balanced = live === target
                return (
                  <div
                    key={element}
                    className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.018] px-2 py-1.5"
                  >
                    <span
                      className="grid h-5 w-5 shrink-0 place-items-center rounded-full font-display text-[9px] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
                      style={{
                        backgroundColor: spec.cpkColor,
                        color: spec.textColor,
                      }}
                    >
                      {element}
                    </span>
                    <span className="font-mono text-[10px] text-ink-400">
                      <span
                        className={
                          balanced ? 'text-mint-200' : 'text-ink-200'
                        }
                      >
                        {live}
                      </span>
                      <span className="text-ink-500">/{target}</span>
                    </span>
                  </div>
                )
              })}
            </div>
          </section>

          <div className="mt-3 flex items-center justify-between rounded-lg border border-white/[0.06] bg-black/15 px-2.5 py-2">
            <div className="flex items-center gap-1.5">
              <InfoIcon size={12} className="text-ink-500" />
              <span className="font-mono text-[9px] text-ink-500">
                {molecule.atoms.length === 0
                  ? 'Awaiting first atom'
                  : openValences === 0
                    ? 'All valences saturated'
                    : `${openValences} open valence slot${openValences === 1 ? '' : 's'}`}
              </span>
            </div>
            <span className="font-mono text-[9px] text-ink-500">
              {molecule.bonds.length} bond
              {molecule.bonds.length === 1 ? '' : 's'}
            </span>
          </div>

          <details className="group mt-3 rounded-xl border border-white/[0.08] bg-white/[0.018]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 text-[11px] font-medium text-ink-300 transition hover:text-ink-100">
              <span className="flex items-center gap-2">
                <SparkIcon size={13} className="text-mint-300" />
                Need a nudge?
              </span>
              <span className="hint-chevron flex h-5 w-5 items-center justify-center rounded-md border border-white/[0.09] font-mono text-[13px] text-ink-500">
                +
              </span>
            </summary>
            <p className="border-t border-white/[0.06] px-3 py-3 text-[11.5px] leading-relaxed text-ink-400">
              {level.hint}
            </p>
          </details>

          <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3.5">
            <div>
              <div className="lab-label">Star par</div>
              <div className="mt-1 font-mono text-[9px] text-ink-500">
                {getStarCapLabel(level)}
              </div>
            </div>
            <StarRating value={tested ? stars : 3} size={13} />
          </div>

          <div className="mt-3 rounded-lg border border-mint-300/10 bg-mint-300/[0.035] px-3 py-2 text-center font-mono text-[9.5px] tracking-[0.04em] text-ink-400">
            {level.reaction}
          </div>
        </div>
      ) : (
        <div
          id="inspector-panel-info"
          role="tabpanel"
          aria-labelledby="inspector-tab-info"
          className="px-4 py-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="lab-label">Structure reference</div>
              <div className="mt-1.5 font-display text-[34px] leading-none font-semibold tracking-[-0.035em] text-ink-50">
                {level.formula}
              </div>
              <div className="mt-2 font-mono text-[9px] tracking-[0.1em] text-ink-500 uppercase">
                {level.module}
              </div>
            </div>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-1.5 font-mono text-[8.5px] tracking-[0.08em] uppercase ${
                tested
                  ? 'border-mint-300/25 bg-mint-300/[0.07] text-mint-200'
                  : 'border-white/[0.08] bg-white/[0.02] text-ink-500'
              }`}
            >
              {tested ? (
                <>
                  <CheckIcon size={11} />
                  Tested · {stars}★
                </>
              ) : (
                'Not yet tested'
              )}
            </span>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-white/[0.06] pt-3.5">
            <div>
              <dt className="lab-label">IUPAC name</dt>
              <dd className="mt-1 text-[12px] leading-snug text-ink-200">
                {level.iupacName}
              </dd>
            </div>
            <div>
              <dt className="lab-label">Common name</dt>
              <dd className="mt-1 text-[12px] leading-snug text-ink-200">
                {level.commonName ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="lab-label">Functional group</dt>
              <dd className="mt-1 text-[12px] leading-snug text-ink-200">
                {level.functionalGroup}
              </dd>
            </div>
            <div>
              <dt className="lab-label">Category</dt>
              <dd className="mt-1 text-[12px] leading-snug text-ink-200">
                {level.category}
              </dd>
            </div>
          </dl>

          <section className="mt-4 border-t border-white/[0.06] pt-3.5">
            <div className="lab-label">Structure &amp; role</div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-ink-300">
              {level.summary}
            </p>
          </section>

          <section className="mt-4 border-t border-white/[0.06] pt-3.5">
            <div className="lab-label">Key facts</div>
            <ul className="mt-2 space-y-2">
              {level.keyFacts.map((fact) => (
                <li key={fact} className="flex gap-2">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-mint-300/70" />
                  <span className="text-[11px] leading-relaxed text-ink-400">
                    {fact}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-4 border-t border-white/[0.06] pt-3.5">
            <div className="flex items-center justify-between">
              <div className="lab-label">Reference shelf</div>
              <span className="font-mono text-[8px] text-ink-500">
                Opens externally
              </span>
            </div>
            <div className="mt-2 space-y-1.5">
              {level.externalLinks.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${link.label} (opens in a new tab)`}
                  className="group flex items-center gap-2.5 rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-2 transition hover:border-mint-300/25 hover:bg-mint-300/[0.045]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.07] bg-black/15 text-ink-400 transition group-hover:text-mint-200">
                    <ExternalLinkIcon size={12} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[10.5px] font-medium text-ink-300 transition group-hover:text-ink-100">
                      {link.label}
                    </span>
                    <span className="block truncate font-mono text-[8px] text-ink-500">
                      {linkHost(link.url)}
                    </span>
                  </span>
                  <ExternalLinkIcon
                    size={11}
                    className="shrink-0 text-ink-500 transition group-hover:text-mint-300"
                  />
                </a>
              ))}
            </div>
            <p className="mt-2 text-[9px] leading-relaxed text-ink-500">
              Reference links are available whether or not this molecule has
              been tested. Pass it with Test Molecule to log it in your campaign.
            </p>
          </section>

          <div className="mt-4 rounded-lg border border-mint-300/10 bg-mint-300/[0.035] px-3 py-2 text-center font-mono text-[9px] tracking-[0.04em] text-ink-400">
            {level.functionalGroup} · {level.category}
          </div>
        </div>
      )}
    </aside>
  )
}
