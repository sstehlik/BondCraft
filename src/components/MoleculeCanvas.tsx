import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import type { Level } from '../data/levels'
import {
  addBond,
  createAtom,
  cycleBond,
  ELEMENTS,
  ELEMENT_SYMBOLS,
  getBondBetween,
  getBondsForAtom,
  getRemainingValence,
  getValenceUsed,
  isElementSymbol,
  moleculeFormula,
  removeAtom,
  removeBond,
  type Atom,
  type Bond,
  type BondOrder,
  type ElementSymbol,
  type Molecule,
} from '../engine/chemistry'
import {
  AlertIcon,
  BondIcon,
  EraserIcon,
  EyeIcon,
  FlaskIcon,
  GripIcon,
  MouseIcon,
  OrbitIcon,
  RotateIcon,
} from './icons'

const VIEW_WIDTH = 860
const VIEW_HEIGHT = 580
const CENTER_X = VIEW_WIDTH / 2
const CENTER_Y = VIEW_HEIGHT / 2
const MIN_X = 54
const MAX_X = VIEW_WIDTH - 54
const MIN_Y = 58
const MAX_Y = VIEW_HEIGHT - 58
const GRID_SNAP = 5
const MAX_ATOMS = 24

type Tool = 'bond' | 'eraser'
type ViewMode = 'standard' | 'valence'

interface Point {
  x: number
  y: number
}

interface WarningMessage {
  id: number
  message: string
}

interface DragSession {
  atomId: string
  pointerId: number
  originClientX: number
  originClientY: number
  offsetX: number
  offsetY: number
  moved: boolean
}

interface MoleculeCanvasProps {
  level: Level
  molecule: Molecule
  moves: number
  onChange: (next: Molecule, actionDelta: number) => void
  onReset: () => void
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function snap(value: number): number {
  return Math.round(value / GRID_SNAP) * GRID_SNAP
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function makeAutoSlots(): Point[] {
  const slots: Point[] = [{ x: CENTER_X, y: CENTER_Y }]
  const rings = [
    { radius: 122, count: 6, offset: -Math.PI / 2 },
    { radius: 214, count: 10, offset: -Math.PI / 2 + Math.PI / 10 },
    { radius: 286, count: 12, offset: -Math.PI / 2 },
  ]

  for (const ring of rings) {
    for (let index = 0; index < ring.count; index += 1) {
      const angle = ring.offset + (index * Math.PI * 2) / ring.count
      slots.push({
        x: clamp(CENTER_X + Math.cos(angle) * ring.radius, MIN_X, MAX_X),
        y: clamp(CENTER_Y + Math.sin(angle) * ring.radius, MIN_Y, MAX_Y),
      })
    }
  }
  return slots
}

const AUTO_SLOTS = makeAutoSlots()

function findSpawnPoint(molecule: Molecule): Point {
  const isClear = (candidate: Point) =>
    molecule.atoms.every(
      (atom) => distance(candidate, atom) > 66,
    )

  for (const slot of AUTO_SLOTS) {
    if (isClear(slot)) return slot
  }

  for (let attempt = 0; attempt < 60; attempt += 1) {
    const angle = attempt * 2.399963229728653
    const radius = 62 + attempt * 11
    const candidate = {
      x: clamp(snap(CENTER_X + Math.cos(angle) * radius), MIN_X, MAX_X),
      y: clamp(snap(CENTER_Y + Math.sin(angle) * radius), MIN_Y, MAX_Y),
    }
    if (isClear(candidate)) return candidate
  }

  return { x: CENTER_X, y: CENTER_Y }
}

function angleDistance(a: number, b: number): number {
  const turn = Math.PI * 2
  const delta = Math.abs((a - b + turn) % turn)
  return Math.min(delta, turn - delta)
}

function chooseOpenSlotAngles(
  atom: Atom,
  molecule: Molecule,
  count: number,
): number[] {
  const usedAngles = getBondsForAtom(molecule, atom.id)
    .map((bond) => {
      const otherId = bond.a === atom.id ? bond.b : bond.a
      const other = molecule.atoms.find((candidate) => candidate.id === otherId)
      return other ? Math.atan2(other.y - atom.y, other.x - atom.x) : 0
    })

  const candidates = Array.from({ length: 16 }, (_, index) =>
    -Math.PI / 2 + (index * Math.PI * 2) / 16,
  )
  const chosen: number[] = []

  for (let index = 0; index < count; index += 1) {
    let bestAngle = candidates[0] ?? 0
    let bestScore = -1

    for (const candidate of candidates) {
      if (chosen.some((angle) => angleDistance(angle, candidate) < 0.08)) {
        continue
      }
      const usedClearance = usedAngles.reduce(
        (minimum, angle) => Math.min(minimum, angleDistance(candidate, angle)),
        Math.PI,
      )
      const openClearance = chosen.reduce(
        (minimum, angle) => Math.min(minimum, angleDistance(candidate, angle)),
        Math.PI,
      )
      const score = Math.min(usedClearance, openClearance)
      if (score > bestScore) {
        bestScore = score
        bestAngle = candidate
      }
    }

    chosen.push(bestAngle)
  }

  return chosen
}

function bondSegments(
  a: Atom,
  b: Atom,
  order: BondOrder,
): Array<{ x1: number; y1: number; x2: number; y2: number }> {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = Math.max(1, Math.hypot(dx, dy))
  const ux = dx / length
  const uy = dy / length
  const px = -uy
  const py = ux
  const aRadius = ELEMENTS[a.element].radius + 2
  const bRadius = ELEMENTS[b.element].radius + 2
  const x1 = a.x + ux * aRadius
  const y1 = a.y + uy * aRadius
  const x2 = b.x - ux * bRadius
  const y2 = b.y - uy * bRadius

  const offsets =
    order === 1 ? [0] : order === 2 ? [-5, 5] : [-8, 0, 8]

  return offsets.map((offset) => ({
    x1: x1 + px * offset,
    y1: y1 + py * offset,
    x2: x2 + px * offset,
    y2: y2 + py * offset,
  }))
}

function atomLabel(element: ElementSymbol): string {
  return element === 'Cl' ? 'Cl' : element
}

function bondName(order: BondOrder): string {
  return order === 1 ? 'single' : order === 2 ? 'double' : 'triple'
}

function BondOrderGlyph({ order }: { order: BondOrder }) {
  return (
    <svg
      width="22"
      height="12"
      viewBox="0 0 22 12"
      fill="none"
      aria-hidden="true"
    >
      {Array.from({ length: order }, (_, index) => {
        const y = order === 1 ? 6 : order === 2 ? 3.5 + index * 5 : 2 + index * 4
        return (
          <line
            key={index}
            x1="2"
            y1={y}
            x2="20"
            y2={y}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        )
      })}
    </svg>
  )
}

export function MoleculeCanvas({
  level,
  molecule,
  moves,
  onChange,
  onReset,
}: MoleculeCanvasProps) {
  const [bondOrder, setBondOrder] = useState<BondOrder>(1)
  const [tool, setTool] = useState<Tool>('bond')
  const [selectedAtomId, setSelectedAtomId] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('standard')
  const [warning, setWarning] = useState<WarningMessage | null>(null)
  const [shakingIds, setShakingIds] = useState<string[]>([])
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [paletteDragging, setPaletteDragging] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  const svgRef = useRef<SVGSVGElement>(null)
  const dragSessionRef = useRef<DragSession | null>(null)
  const warningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const warningSeqRef = useRef(0)
  const dragDepthRef = useRef(0)

  const atomMap = useMemo(
    () => new Map(molecule.atoms.map((atom) => [atom.id, atom])),
    [molecule.atoms],
  )

  const dismissWarning = useCallback(() => {
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current)
    warningTimerRef.current = null
    setWarning(null)
  }, [])

  const showWarning = useCallback((message: string, atomIds: string[]) => {
    warningSeqRef.current += 1
    setWarning({ id: warningSeqRef.current, message })
    setShakingIds([...new Set(atomIds)])

    if (warningTimerRef.current) clearTimeout(warningTimerRef.current)
    warningTimerRef.current = setTimeout(() => {
      setWarning(null)
      warningTimerRef.current = null
    }, 3200)

    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current)
    shakeTimerRef.current = setTimeout(() => {
      setShakingIds([])
      shakeTimerRef.current = null
    }, 500)
  }, [])

  useEffect(() => {
    return () => {
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current)
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (
        target?.closest(
          'input, textarea, select, [contenteditable="true"]',
        )
      ) {
        return
      }

      switch (event.key.toLowerCase()) {
        case '1':
          setBondOrder(1)
          setTool('bond')
          event.preventDefault()
          break
        case '2':
          setBondOrder(2)
          setTool('bond')
          event.preventDefault()
          break
        case '3':
          setBondOrder(3)
          setTool('bond')
          event.preventDefault()
          break
        case 'e':
          setTool((current) => (current === 'eraser' ? 'bond' : 'eraser'))
          event.preventDefault()
          break
        case 'x':
          setViewMode((current) =>
            current === 'standard' ? 'valence' : 'standard',
          )
          event.preventDefault()
          break
        case 'escape':
          setSelectedAtomId(null)
          dismissWarning()
          break
        default:
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [dismissWarning])

  const clientToSvg = useCallback(
    (clientX: number, clientY: number): Point | null => {
      const svg = svgRef.current
      if (!svg) return null
      const ctm = svg.getScreenCTM()
      if (!ctm) return null
      const point = svg.createSVGPoint()
      point.x = clientX
      point.y = clientY
      const transformed = point.matrixTransform(ctm.inverse())
      return {
        x: clamp(transformed.x, MIN_X, MAX_X),
        y: clamp(transformed.y, MIN_Y, MAX_Y),
      }
    },
    [],
  )

  const spawnAtom = useCallback(
    (element: ElementSymbol, point: Point) => {
      if (molecule.atoms.length >= MAX_ATOMS) {
        showWarning(
          `The bench holds up to ${MAX_ATOMS} atoms — remove one first`,
          [],
        )
        return
      }

      const atom = createAtom(
        element,
        clamp(snap(point.x), MIN_X, MAX_X),
        clamp(snap(point.y), MIN_Y, MAX_Y),
      )
      onChange(
        { atoms: [...molecule.atoms, atom], bonds: molecule.bonds },
        1,
      )
      dismissWarning()
    },
    [dismissWarning, molecule.atoms, molecule.bonds, onChange, showWarning],
  )

  const spawnFromShelf = useCallback(
    (element: ElementSymbol) => {
      spawnAtom(element, findSpawnPoint(molecule))
    },
    [molecule, spawnAtom],
  )

  const handleAtomTap = useCallback(
    (atomId: string) => {
      if (tool === 'eraser') return
      if (selectedAtomId === atomId) {
        setSelectedAtomId(null)
        dismissWarning()
        return
      }

      if (!selectedAtomId) {
        setSelectedAtomId(atomId)
        dismissWarning()
        return
      }

      const existing = getBondBetween(molecule, selectedAtomId, atomId)
      if (existing) {
        const result = cycleBond(molecule, existing.id)
        if (!result.ok) {
          showWarning(result.error.message, result.error.atomIds)
          return
        }
        onChange(result.molecule, 1)
        setSelectedAtomId(null)
        dismissWarning()
        return
      }

      const result = addBond(
        molecule,
        selectedAtomId,
        atomId,
        bondOrder,
      )
      if (!result.ok) {
        showWarning(result.error.message, result.error.atomIds)
        return
      }

      onChange(result.molecule, 1)
      setSelectedAtomId(null)
      dismissWarning()
    },
    [
      bondOrder,
      dismissWarning,
      molecule,
      onChange,
      selectedAtomId,
      showWarning,
      tool,
    ],
  )

  const handleAtomPointerDown = useCallback(
    (event: ReactPointerEvent<SVGGElement>, atom: Atom) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      event.stopPropagation()

      if (tool === 'eraser') {
        event.preventDefault()
        onChange(removeAtom(molecule, atom.id), 1)
        setSelectedAtomId(null)
        setDraggingId(null)
        dismissWarning()
        return
      }

      event.preventDefault()
      const point = clientToSvg(event.clientX, event.clientY)
      if (!point) return

      try {
        svgRef.current?.setPointerCapture(event.pointerId)
      } catch {
        // Pointer capture is an enhancement; pointer events still bubble to
        // the SVG if the browser declines it.
      }

      dragSessionRef.current = {
        atomId: atom.id,
        pointerId: event.pointerId,
        originClientX: event.clientX,
        originClientY: event.clientY,
        offsetX: atom.x - point.x,
        offsetY: atom.y - point.y,
        moved: false,
      }
      setDraggingId(atom.id)
    },
    [clientToSvg, dismissWarning, molecule, onChange, tool],
  )

  const handleSvgPointerMove = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      const session = dragSessionRef.current
      if (!session || session.pointerId !== event.pointerId) return

      const dx = event.clientX - session.originClientX
      const dy = event.clientY - session.originClientY
      if (!session.moved && Math.hypot(dx, dy) < 4) return
      session.moved = true

      const point = clientToSvg(event.clientX, event.clientY)
      if (!point) return

      const nextX = clamp(
        snap(point.x + session.offsetX),
        MIN_X,
        MAX_X,
      )
      const nextY = clamp(
        snap(point.y + session.offsetY),
        MIN_Y,
        MAX_Y,
      )
      const current = molecule.atoms.find(
        (atom) => atom.id === session.atomId,
      )
      if (!current) return
      if (current.x === nextX && current.y === nextY) return

      onChange(
        {
          atoms: molecule.atoms.map((atom) =>
            atom.id === session.atomId
              ? { ...atom, x: nextX, y: nextY }
              : atom,
          ),
          bonds: molecule.bonds,
        },
        0,
      )
    },
    [clientToSvg, molecule.atoms, molecule.bonds, onChange],
  )

  const finishPointerSession = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>, cancelled: boolean) => {
      const session = dragSessionRef.current
      if (!session || session.pointerId !== event.pointerId) return

      try {
        if (svgRef.current?.hasPointerCapture(event.pointerId)) {
          svgRef.current.releasePointerCapture(event.pointerId)
        }
      } catch {
        // Capture may already have been released by the browser.
      }

      dragSessionRef.current = null
      setDraggingId(null)
      if (!cancelled && !session.moved) {
        handleAtomTap(session.atomId)
      }
    },
    [handleAtomTap],
  )

  const handleSvgPointerUp = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      finishPointerSession(event, false)
    },
    [finishPointerSession],
  )

  const handleSvgPointerCancel = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      finishPointerSession(event, true)
    },
    [finishPointerSession],
  )

  const handleBondActivate = useCallback(
    (bond: Bond) => {
      if (tool === 'eraser') {
        onChange(removeBond(molecule, bond.id), 1)
        setSelectedAtomId(null)
        dismissWarning()
        return
      }

      const result = cycleBond(molecule, bond.id)
      if (!result.ok) {
        showWarning(result.error.message, result.error.atomIds)
        return
      }
      onChange(result.molecule, 1)
      setSelectedAtomId(null)
      dismissWarning()
    },
    [dismissWarning, molecule, onChange, showWarning, tool],
  )

  const handleBondKeyDown = useCallback(
    (event: ReactKeyboardEvent<SVGGElement>, bond: Bond) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      handleBondActivate(bond)
    },
    [handleBondActivate],
  )

  const handleAtomKeyDown = useCallback(
    (event: ReactKeyboardEvent<SVGGElement>, atomId: string) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      if (tool === 'eraser') {
        onChange(removeAtom(molecule, atomId), 1)
        setSelectedAtomId(null)
        return
      }
      handleAtomTap(atomId)
    },
    [handleAtomTap, molecule, onChange, tool],
  )

  const handleReset = useCallback(() => {
    setSelectedAtomId(null)
    setTool('bond')
    setWarning(null)
    setShakingIds([])
    dragSessionRef.current = null
    setDraggingId(null)
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current)
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current)
    onReset()
  }, [onReset])

  const handlePaletteDragStart = useCallback(
    (event: DragEvent<HTMLButtonElement>, element: ElementSymbol) => {
      event.dataTransfer.setData(
        'application/x-bondcraft-element',
        element,
      )
      event.dataTransfer.setData('text/plain', element)
      event.dataTransfer.effectAllowed = 'copy'
      setPaletteDragging(true)
    },
    [],
  )

  const handlePaletteDragEnd = useCallback(() => {
    setPaletteDragging(false)
    dragDepthRef.current = 0
    setDragOver(false)
  }, [])

  const handleCanvasDragEnter = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      dragDepthRef.current += 1
      setDragOver(true)
    },
    [],
  )

  const handleCanvasDragOver = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
    },
    [],
  )

  const handleCanvasDragLeave = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
      if (dragDepthRef.current === 0) setDragOver(false)
    },
    [],
  )

  const handleCanvasDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      dragDepthRef.current = 0
      setDragOver(false)
      setPaletteDragging(false)

      const raw =
        event.dataTransfer.getData('application/x-bondcraft-element') ||
        event.dataTransfer.getData('text/plain')
      if (!isElementSymbol(raw)) return
      const point = clientToSvg(event.clientX, event.clientY)
      if (!point) return
      spawnAtom(raw, point)
    },
    [clientToSvg, spawnAtom],
  )

  const handleBackgroundPointerDown = useCallback(
    (event: ReactPointerEvent<SVGRectElement>) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      setSelectedAtomId(null)
      dismissWarning()
    },
    [dismissWarning],
  )

  const selectedAtom = selectedAtomId
    ? atomMap.get(selectedAtomId)
    : undefined
  const currentFormula = moleculeFormula(molecule)
  const openValenceTotal = molecule.atoms.reduce(
    (total, atom) => total + getRemainingValence(molecule, atom.id),
    0,
  )

  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] bg-white/[0.015] px-3 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-mint-300">
            <FlaskIcon size={17} />
          </span>
          <div className="min-w-0">
            <div className="lab-label">Wet bench</div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-300">
              <span className="font-mono text-[9px] text-ink-500">TRAY 01</span>
              <span className="h-1 w-1 rounded-full bg-mint-400/70" />
              <span className="hidden truncate sm:inline">
                Tap two atoms to bond
              </span>
              <span className="sm:hidden">Tap to bond</span>
            </div>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-2">
            <span className="lab-label hidden lg:block">X-Ray</span>
            <div className="segmented" role="group" aria-label="X-Ray view mode">
              <button
                type="button"
                className="segment-button"
                data-active={viewMode === 'standard'}
                aria-pressed={viewMode === 'standard'}
                onClick={() => setViewMode('standard')}
                title="Standard view — element symbols and bonds (X)"
              >
                <EyeIcon size={13} />
                <span>Standard</span>
              </button>
              <button
                type="button"
                className="segment-button"
                data-active={viewMode === 'valence'}
                aria-pressed={viewMode === 'valence'}
                onClick={() => setViewMode('valence')}
                title="Valence view — glowing open valence slots (X)"
              >
                <OrbitIcon size={13} />
                <span>Valence</span>
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="tool-button !min-h-[34px] !gap-1.5 !rounded-lg !border-white/[0.08] !bg-transparent !px-2.5 !text-[10px]"
            title="Clear the bench and reset moves"
          >
            <RotateIcon size={13} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row">
        <aside className="shrink-0 border-b border-white/[0.07] bg-black/10 p-3 md:w-[174px] md:border-r md:border-b-0 md:p-3">
          <div className="flex items-center justify-between">
            <div className="lab-label">Atom shelf</div>
            <div className="hidden items-center gap-1 font-mono text-[8px] text-ink-500 md:flex">
              <GripIcon size={10} />
              Drag
            </div>
          </div>

          <div className="mt-2 grid grid-cols-5 gap-1.5 md:grid-cols-1 md:gap-1.5">
            {ELEMENT_SYMBOLS.map((element) => {
              const spec = ELEMENTS[element]
              return (
                <button
                  key={element}
                  type="button"
                  draggable
                  onDragStart={(event) =>
                    handlePaletteDragStart(event, element)
                  }
                  onDragEnd={handlePaletteDragEnd}
                  onClick={() => spawnFromShelf(element)}
                  className="atom-button !justify-center !px-1.5 md:!justify-start"
                  aria-label={`Place ${spec.name} atom, maximum valency ${spec.maxValency}`}
                  title={`${spec.name} — max valency ${spec.maxValency}. Click to place, or drag onto the bench.`}
                >
                  <span
                    className="atom-swatch"
                    style={{
                      backgroundColor: spec.cpkColor,
                      color: spec.textColor,
                    }}
                  >
                    {element}
                  </span>
                  <span className="hidden min-w-0 flex-1 md:block">
                    <span className="block truncate text-[11px] font-semibold text-ink-200">
                      {spec.name}
                    </span>
                    <span className="block font-mono text-[8px] tracking-[0.04em] text-ink-500">
                      valence {spec.maxValency}
                    </span>
                  </span>
                  <GripIcon
                    size={11}
                    className="ml-auto hidden shrink-0 text-ink-500/50 lg:block"
                  />
                </button>
              )
            })}
          </div>

          <div className="mt-4 border-t border-white/[0.06] pt-3">
            <div className="flex items-center justify-between">
              <div className="lab-label">Bond type</div>
              <span className="font-mono text-[8px] text-ink-500">
                1 · 2 · 3
              </span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1">
              {([1, 2, 3] as const).map((order) => (
                <button
                  key={order}
                  type="button"
                  className="flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.02] text-ink-400 transition hover:border-mint-300/20 hover:bg-mint-300/[0.045] hover:text-ink-100"
                  data-active={tool === 'bond' && bondOrder === order}
                  aria-pressed={tool === 'bond' && bondOrder === order}
                  onClick={() => {
                    setBondOrder(order)
                    setTool('bond')
                  }}
                  style={
                    tool === 'bond' && bondOrder === order
                      ? {
                          borderColor: 'rgba(210,255,114,0.4)',
                          background: 'rgba(210,255,114,0.12)',
                          color: '#eaffb8',
                        }
                      : undefined
                  }
                  title={`${bondName(order)} bond`}
                >
                  <BondOrderGlyph order={order} />
                  <span className="font-mono text-[7.5px] tracking-[0.06em] uppercase">
                    {bondName(order)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-white/[0.06] pt-3">
            <div className="lab-label">Tools</div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setTool('bond')}
                data-active={tool === 'bond'}
                aria-pressed={tool === 'bond'}
                className="tool-button !min-h-[48px] !flex-col !gap-1 !rounded-lg !px-1.5 !text-[9px]"
                title="Attach atoms / cycle bonds (Esc)"
              >
                <BondIcon size={17} />
                <span>Bond</span>
              </button>
              <button
                type="button"
                onClick={() => setTool('eraser')}
                aria-pressed={tool === 'eraser'}
                className={`tool-button !min-h-[48px] !flex-col !gap-1 !rounded-lg !px-1.5 !text-[9px] ${
                  tool === 'eraser'
                    ? '!border-rose-400/40 !bg-rose-400/10 !text-rose-300'
                    : ''
                }`}
                title="Eraser — remove atoms or bonds (E)"
              >
                <EraserIcon size={17} />
                <span>Eraser</span>
              </button>
            </div>
          </div>

          <div className="mt-4 hidden rounded-lg border border-white/[0.06] bg-white/[0.018] p-2.5 md:block">
            <div className="flex items-center gap-1.5 text-ink-500">
              <MouseIcon size={12} />
              <span className="font-mono text-[8px] tracking-[0.06em] uppercase">
                Quick guide
              </span>
            </div>
            <p className="mt-1.5 text-[9.5px] leading-relaxed text-ink-500">
              Tap two atoms to bond them. Tap a bond to cycle its order. Drag
              any atom to reposition it.
            </p>
          </div>
        </aside>

        <div
          className={`bench-surface relative flex-1 touch-none overflow-hidden transition-shadow duration-200 md:min-h-[420px] ${
            dragOver ? 'drop-target' : ''
          }`}
          data-tool={tool}
          onDragEnter={handleCanvasDragEnter}
          onDragOver={handleCanvasDragOver}
          onDragLeave={handleCanvasDragLeave}
          onDrop={handleCanvasDrop}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
            preserveAspectRatio="xMidYMid meet"
            className={`relative z-10 block h-auto w-full select-none md:absolute md:inset-0 md:h-full ${
              tool === 'eraser' ? 'cursor-crosshair' : 'cursor-default'
            }`}
            role="application"
            aria-label={`Molecular bench for ${level.name}. Select or drag atoms, then click a second atom to create a bond.`}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerCancel={handleSvgPointerCancel}
          >
            <rect
              x="0"
              y="0"
              width={VIEW_WIDTH}
              height={VIEW_HEIGHT}
              fill="transparent"
              onPointerDown={handleBackgroundPointerDown}
            />

            {molecule.bonds.map((bond) => {
              const a = atomMap.get(bond.a)
              const b = atomMap.get(bond.b)
              if (!a || !b) return null
              const aSpec = ELEMENTS[a.element]
              const bSpec = ELEMENTS[b.element]
              const active =
                selectedAtomId === a.id || selectedAtomId === b.id
              const segments = bondSegments(a, b, bond.order)
              const nextAction =
                tool === 'eraser'
                  ? 'remove this bond'
                  : bond.order === 1
                    ? 'make it double'
                    : bond.order === 2
                      ? 'make it triple'
                      : 'remove it'

              return (
                <g
                  key={bond.id}
                  className="bond-group"
                  role="button"
                  tabIndex={0}
                  aria-label={`${aSpec.name}–${bSpec.name} ${bondName(
                    bond.order,
                  )} bond. Activate to ${nextAction}.`}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => handleBondActivate(bond)}
                  onKeyDown={(event) => handleBondKeyDown(event, bond)}
                >
                  <line
                    className="bond-hit"
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                  />
                  {segments.map((segment, index) => (
                    <line
                      key={index}
                      className={`bond-line ${active ? 'bond-line-active' : ''}`}
                      x1={segment.x1}
                      y1={segment.y1}
                      x2={segment.x2}
                      y2={segment.y2}
                      strokeWidth={bond.order === 1 ? 3.2 : 2.5}
                    />
                  ))}
                  <title>
                    {aSpec.name}–{bSpec.name} {bondName(bond.order)} bond · tap
                    to change
                  </title>
                </g>
              )
            })}

            {viewMode === 'valence'
              ? molecule.atoms.map((atom) => {
                  const remaining = getRemainingValence(
                    molecule,
                    atom.id,
                  )
                  if (remaining === 0) return null
                  const spec = ELEMENTS[atom.element]
                  const angles = chooseOpenSlotAngles(
                    atom,
                    molecule,
                    remaining,
                  )
                  const orbit = spec.radius + (atom.element === 'H' ? 15 : 18)

                  return (
                    <g
                      key={`valence-${atom.id}`}
                      pointerEvents="none"
                      aria-hidden="true"
                    >
                      {angles.map((angle, index) => {
                        const x = atom.x + Math.cos(angle) * orbit
                        const y = atom.y + Math.sin(angle) * orbit
                        return (
                          <g key={index}>
                            <circle
                              cx={x}
                              cy={y}
                              r="5.5"
                              fill="#d2ff72"
                              fillOpacity="0.12"
                            />
                            <circle
                              className="valence-dot"
                              cx={x}
                              cy={y}
                              r="2.2"
                              fill="#d2ff72"
                              style={{
                                animationDelay: `${index * 170}ms`,
                              }}
                            />
                          </g>
                        )
                      })}
                    </g>
                  )
                })
              : null}

            {molecule.atoms.map((atom) => {
              const spec = ELEMENTS[atom.element]
              const used = getValenceUsed(molecule, atom.id)
              const remaining = Math.max(0, spec.maxValency - used)
              const isSelected = selectedAtomId === atom.id
              const isShaking = shakingIds.includes(atom.id)
              const isDragging = draggingId === atom.id
              const radius = spec.radius
              const fontSize =
                atom.element === 'Cl'
                  ? Math.round(radius * 0.72)
                  : atom.element === 'H'
                    ? Math.round(radius * 0.95)
                    : Math.round(radius * 0.92)

              return (
                <g
                  key={atom.id}
                  className={`atom-node ${isDragging ? 'is-dragging' : ''}`}
                  transform={`translate(${atom.x} ${atom.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${spec.name} atom, ${used} of ${spec.maxValency} valence slots used`}
                  onPointerDown={(event) => handleAtomPointerDown(event, atom)}
                  onKeyDown={(event) => handleAtomKeyDown(event, atom.id)}
                >
                  <title>
                    {spec.name} · {used}/{spec.maxValency} bonds used ·{' '}
                    {remaining} open
                  </title>
                  <circle
                    cx="0"
                    cy="0"
                    r={Math.max(radius + 17, 36)}
                    fill="transparent"
                  />
                  {isSelected ? (
                    <>
                      <circle
                        cx="0"
                        cy="0"
                        r={radius + 10}
                        fill="none"
                        stroke="#d2ff72"
                        strokeOpacity="0.88"
                        strokeWidth="1.4"
                        strokeDasharray="3 5"
                      />
                      <circle
                        cx="0"
                        cy="0"
                        r={radius + 14}
                        fill="none"
                        stroke="#d2ff72"
                        strokeOpacity="0.12"
                        strokeWidth="5"
                      />
                    </>
                  ) : null}
                  <circle
                    className="atom-focus"
                    cx="0"
                    cy="0"
                    r={radius + 8}
                    fill="none"
                    stroke="#d2ff72"
                    strokeWidth="1.5"
                    strokeDasharray="2 3"
                  />
                  <g className={isShaking ? 'atom-shake' : undefined}>
                    <circle
                      cx="0"
                      cy="0"
                      r={radius + 8}
                      fill={spec.cpkColor}
                      fillOpacity="0.09"
                    />
                    <circle
                      cx="0"
                      cy="0"
                      r={radius}
                      fill={spec.cpkColor}
                      stroke="rgba(255,255,255,0.26)"
                      strokeWidth="1.4"
                    />
                    <circle
                      cx="0"
                      cy={-radius * 0.45}
                      r={radius * 0.48}
                      fill="#ffffff"
                      fillOpacity="0.045"
                      pointerEvents="none"
                    />
                    <text
                      x="0"
                      y={atom.element === 'H' ? 1 : 1.5}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={spec.textColor}
                      fontFamily="Bahnschrift, Segoe UI, sans-serif"
                      fontWeight="700"
                      fontSize={fontSize}
                      letterSpacing={atom.element === 'Cl' ? '-0.7' : '0'}
                      pointerEvents="none"
                    >
                      {atomLabel(atom.element)}
                    </text>
                  </g>
                  {viewMode === 'valence' && remaining > 0 ? (
                    <text
                      x="0"
                      y={radius + (atom.element === 'H' ? 24 : 28)}
                      textAnchor="middle"
                      fill="#8fa598"
                      fillOpacity="0.8"
                      fontFamily="Cascadia Code, Consolas, monospace"
                      fontSize="7.5"
                      letterSpacing="0.5"
                      pointerEvents="none"
                    >
                      {remaining} OPEN
                    </text>
                  ) : null}
                </g>
              )
            })}
          </svg>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-2.5 z-20 hidden items-center justify-between font-mono text-[7.5px] tracking-[0.19em] text-ink-500/65 uppercase sm:flex"
          >
            <span>Molecular bench / 2D</span>
            <span className={viewMode === 'valence' ? 'text-mint-300/70' : ''}>
              {viewMode === 'valence' ? 'Valence probe active' : 'Scale 1:1'}
            </span>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 z-20"
          >
            <span className="absolute top-0 left-0 h-4 w-4 rounded-tl-sm border-t border-l border-ink-300/15" />
            <span className="absolute top-0 right-0 h-4 w-4 rounded-tr-sm border-t border-r border-ink-300/15" />
            <span className="absolute bottom-0 left-0 h-4 w-4 rounded-bl-sm border-b border-l border-ink-300/15" />
            <span className="absolute right-0 bottom-0 h-4 w-4 rounded-br-sm border-r border-b border-ink-300/15" />
          </div>

          {molecule.atoms.length === 0 && !paletteDragging ? (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-5">
              <div className="empty-bench flex max-w-[270px] flex-col items-center text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full border border-mint-300/20 bg-mint-300/[0.055] text-mint-300 shadow-[0_0_40px_-10px_rgba(210,255,114,0.45)]">
                  <OrbitIcon size={26} />
                </span>
                <p className="mt-4 font-display text-[15px] font-semibold text-ink-200">
                  The bench is empty
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-ink-500">
                  Tap an element above to place your first atom, or drag one
                  directly onto the grid.
                </p>
                <div className="mt-3 flex items-center gap-2 font-mono text-[8.5px] tracking-[0.12em] text-ink-500 uppercase">
                  <span className="h-px w-6 bg-white/10" />
                  {level.formula} target
                  <span className="h-px w-6 bg-white/10" />
                </div>
              </div>
            </div>
          ) : null}

          {warning ? (
            <div
              key={warning.id}
              role="alert"
              aria-live="assertive"
              className="warning-chip absolute top-3 left-1/2 z-30 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-rose-400/30 bg-[#2a1113]/95 px-3.5 py-2 text-[11px] font-medium text-rose-200 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.9)] backdrop-blur-md"
            >
              <AlertIcon size={14} className="shrink-0 text-rose-300" />
              <span className="whitespace-nowrap">{warning.message}</span>
            </div>
          ) : null}

          {selectedAtom && tool === 'bond' ? (
            <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-mint-300/20 bg-bench-950/85 px-3 py-1.5 font-mono text-[8.5px] tracking-[0.08em] text-mint-200/90 uppercase shadow-lg backdrop-blur">
              {ELEMENTS[selectedAtom.element].name} selected · tap another atom
              to bond
            </div>
          ) : null}

          {paletteDragging || dragOver ? (
            <div className="pointer-events-none absolute inset-2 z-20 rounded-xl border border-dashed border-mint-300/35 bg-mint-300/[0.025]" />
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.07] bg-black/15 px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-3">
          <span className="lab-label">Bench</span>
          <span className="rounded border border-white/[0.07] bg-white/[0.025] px-1.5 py-0.5 font-mono text-[10px] text-ink-200">
            {currentFormula || 'EMPTY'}
          </span>
          <span className="font-mono text-[9px] text-ink-500">
            {molecule.atoms.length} atoms · {molecule.bonds.length} bonds
          </span>
        </div>

        <div className="ml-auto flex items-center gap-3">
          {viewMode === 'valence' ? (
            <span className="hidden items-center gap-1.5 font-mono text-[8.5px] text-mint-300/80 sm:flex">
              <span className="valence-dot h-1.5 w-1.5 rounded-full bg-mint-300" />
              {openValenceTotal} open slot{openValenceTotal === 1 ? '' : 's'}
            </span>
          ) : (
            <span className="hidden items-center gap-1.5 font-mono text-[8.5px] text-ink-500 lg:flex">
              Click a bond to cycle 1 → 2 → 3 → remove
            </span>
          )}
          <span
            className="font-mono text-[9px] text-ink-400"
            data-testid="move-counter"
          >
            <span className="font-semibold text-ink-100">{moves}</span> moves
          </span>
          <span className="h-3 w-px bg-white/10" />
          <span className="font-mono text-[9px] text-ink-500">
            par {level.par}
          </span>
        </div>
      </div>
    </section>
  )
}
