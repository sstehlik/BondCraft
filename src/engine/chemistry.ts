/**
 * BondCraft chemistry engine.
 *
 * Everything here is pure and local: no backend, no network, no rendering.
 * Atoms are graph nodes; bonds are labelled edges. Canvas coordinates are
 * deliberately ignored by validation so the same molecule always validates
 * no matter where it is drawn on the bench.
 */

export type ElementSymbol = 'C' | 'H' | 'O' | 'N' | 'Cl'
export type BondOrder = 1 | 2 | 3

export interface ElementSpec {
  symbol: ElementSymbol
  name: string
  maxValency: 1 | 2 | 3 | 4
  cpkColor: string
  textColor: string
  radius: number
  description: string
}

export const ELEMENTS: Record<ElementSymbol, ElementSpec> = {
  C: {
    symbol: 'C',
    name: 'Carbon',
    maxValency: 4,
    cpkColor: '#3d454d',
    textColor: '#f2f7f3',
    radius: 24,
    description: 'Tetravalent backbone of organic molecules',
  },
  H: {
    symbol: 'H',
    name: 'Hydrogen',
    maxValency: 1,
    cpkColor: '#f3f7f2',
    textColor: '#101713',
    radius: 17,
    description: 'Monovalent terminal atom',
  },
  O: {
    symbol: 'O',
    name: 'Oxygen',
    maxValency: 2,
    cpkColor: '#e5484d',
    textColor: '#fff7f6',
    radius: 23,
    description: 'Divalent — hydroxyl and carbonyl oxygen',
  },
  N: {
    symbol: 'N',
    name: 'Nitrogen',
    maxValency: 3,
    cpkColor: '#3b82f6',
    textColor: '#f4f9ff',
    radius: 23,
    description: 'Trivalent — amine nitrogen',
  },
  Cl: {
    symbol: 'Cl',
    name: 'Chlorine',
    maxValency: 1,
    cpkColor: '#3dbe6a',
    textColor: '#06150b',
    radius: 24,
    description: 'Monovalent halogen',
  },
}

export const ELEMENT_SYMBOLS: readonly ElementSymbol[] = [
  'C',
  'H',
  'O',
  'N',
  'Cl',
]

export interface Atom {
  id: string
  element: ElementSymbol
  x: number
  y: number
}

export interface Bond {
  id: string
  a: string
  b: string
  order: BondOrder
}

export interface Molecule {
  atoms: Atom[]
  bonds: Bond[]
}

export interface MoleculeTarget {
  atoms: Array<Pick<Atom, 'id' | 'element'>>
  bonds: Array<Pick<Bond, 'a' | 'b' | 'order'>>
}

export interface StructureIssue {
  code:
    | 'duplicate-atom-id'
    | 'unknown-atom'
    | 'self-bond'
    | 'duplicate-bond'
    | 'missing-bond-endpoint'
    | 'invalid-bond-order'
    | 'valency-exceeded'
  message: string
  atomIds: string[]
}

export interface StructureReport {
  valid: boolean
  issues: StructureIssue[]
  formula: string
}

export interface ElementCountDiff {
  expected: Partial<Record<ElementSymbol, number>>
  actual: Partial<Record<ElementSymbol, number>>
  missing: Partial<Record<ElementSymbol, number>>
  extra: Partial<Record<ElementSymbol, number>>
}

export interface TargetMatchReport {
  isMatch: boolean
  structure: StructureReport
  playerFormula: string
  targetFormula: string
  playerAtomCount: number
  targetAtomCount: number
  playerBondCount: number
  targetBondCount: number
  atomCountMatches: boolean
  bondCountMatches: boolean
  elementCountsMatch: boolean
  connectivityMatches: boolean
  disconnectedAtoms: string[]
  counts: ElementCountDiff
}

export type BondErrorCode =
  | 'atom-not-found'
  | 'same-atom'
  | 'already-bonded'
  | 'bond-not-found'
  | 'invalid-order'
  | 'max-valency'

export interface BondError {
  ok: false
  code: BondErrorCode
  message: string
  atomIds: string[]
  atomId?: string
  element?: ElementSymbol
  maxValency?: number
}

export type BondCheck = { ok: true } | BondError
export type AddBondResult =
  | { ok: true; molecule: Molecule; bond: Bond }
  | { ok: false; error: BondError }

export type ChangeBondOrderResult =
  | { ok: true; molecule: Molecule; bond: Bond }
  | { ok: false; error: BondError }

export type CycleBondResult =
  | {
      ok: true
      molecule: Molecule
      removed: boolean
      nextOrder: BondOrder | 0
    }
  | { ok: false; error: BondError }

let idCounter = 0

/** Runtime identifiers only; validation never depends on their format. */
export function createEntityId(prefix: 'atom' | 'bond' = 'atom'): string {
  idCounter += 1
  return `${prefix}-${idCounter.toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function createMolecule(): Molecule {
  return { atoms: [], bonds: [] }
}

export function isElementSymbol(value: string): value is ElementSymbol {
  return Object.prototype.hasOwnProperty.call(ELEMENTS, value)
}

export function createAtom(
  element: ElementSymbol,
  x: number,
  y: number,
  id: string = createEntityId('atom'),
): Atom {
  return { id, element, x, y }
}

export function getAtom(
  molecule: Molecule,
  atomId: string,
): Atom | undefined {
  return molecule.atoms.find((atom) => atom.id === atomId)
}

export function getBond(
  molecule: Molecule,
  bondId: string,
): Bond | undefined {
  return molecule.bonds.find((bond) => bond.id === bondId)
}

export function getBondsForAtom(
  molecule: Molecule,
  atomId: string,
): Bond[] {
  return molecule.bonds.filter(
    (bond) => bond.a === atomId || bond.b === atomId,
  )
}

export function getValenceUsed(molecule: Molecule, atomId: string): number {
  return getBondsForAtom(molecule, atomId).reduce(
    (total, bond) => total + bond.order,
    0,
  )
}

export function getRemainingValence(
  molecule: Molecule,
  atomId: string,
): number {
  const atom = getAtom(molecule, atomId)
  if (!atom) return 0
  return Math.max(
    0,
    ELEMENTS[atom.element].maxValency - getValenceUsed(molecule, atomId),
  )
}

export function getBondBetween(
  molecule: Molecule,
  aId: string,
  bId: string,
): Bond | undefined {
  return molecule.bonds.find(
    (bond) =>
      (bond.a === aId && bond.b === bId) ||
      (bond.a === bId && bond.b === aId),
  )
}

export function countElements(
  atoms: ReadonlyArray<Pick<Atom, 'element'>>,
): Partial<Record<ElementSymbol, number>> {
  const counts: Partial<Record<ElementSymbol, number>> = {}
  for (const atom of atoms) {
    counts[atom.element] = (counts[atom.element] ?? 0) + 1
  }
  return counts
}

const SUBSCRIPT_DIGITS = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉']

function toSubscript(value: number): string {
  return String(value)
    .split('')
    .map((digit) => SUBSCRIPT_DIGITS[Number(digit)] ?? digit)
    .join('')
}

/** Hill notation, with unicode subscripts for display. */
export function formulaFromAtoms(
  atoms: ReadonlyArray<Pick<Atom, 'element'>>,
): string {
  const counts = countElements(atoms)
  const present = ELEMENT_SYMBOLS.filter((element) => (counts[element] ?? 0) > 0)
  let ordered: ElementSymbol[]

  if ((counts.C ?? 0) > 0) {
    ordered = ['C']
    if ((counts.H ?? 0) > 0) ordered.push('H')
    ordered.push(
      ...present
        .filter((element) => element !== 'C' && element !== 'H')
        .sort((a, b) => a.localeCompare(b)),
    )
  } else {
    ordered = [...present].sort((a, b) => a.localeCompare(b))
  }

  return ordered
    .map((element) => {
      const count = counts[element] ?? 0
      return count > 1 ? `${element}${toSubscript(count)}` : element
    })
    .join('')
}

export function moleculeFormula(molecule: Molecule): string {
  return formulaFromAtoms(molecule.atoms)
}

function valencyError(atom: Atom): BondError {
  const spec = ELEMENTS[atom.element]
  return {
    ok: false,
    code: 'max-valency',
    message: `${spec.name} max valency is ${spec.maxValency}`,
    atomIds: [atom.id],
    atomId: atom.id,
    element: atom.element,
    maxValency: spec.maxValency,
  }
}

/**
 * Checks whether a new bond (or a changed bond order) is allowed without
 * mutating the molecule. This is the single source of truth for valency.
 */
export function checkBondValency(
  molecule: Molecule,
  aId: string,
  bId: string,
  order: BondOrder,
  ignoreBondId?: string,
): BondCheck {
  const atomA = getAtom(molecule, aId)
  const atomB = getAtom(molecule, bId)

  if (!atomA || !atomB) {
    return {
      ok: false,
      code: 'atom-not-found',
      message: 'That atom is no longer on the bench',
      atomIds: [aId, bId],
    }
  }

  if (aId === bId) {
    return {
      ok: false,
      code: 'same-atom',
      message: 'An atom cannot bond to itself',
      atomIds: [aId],
    }
  }

  if (order !== 1 && order !== 2 && order !== 3) {
    return {
      ok: false,
      code: 'invalid-order',
      message: 'Bond order must be 1, 2, or 3',
      atomIds: [aId, bId],
    }
  }

  const existing = getBondBetween(molecule, aId, bId)
  if (existing && existing.id !== ignoreBondId) {
    return {
      ok: false,
      code: 'already-bonded',
      message: 'These atoms are already bonded',
      atomIds: [aId, bId],
    }
  }

  const excludedBonds = ignoreBondId
    ? molecule.bonds.filter((bond) => bond.id === ignoreBondId)
    : []
  const excludedTotal = excludedBonds.reduce(
    (total, bond) => total + bond.order,
    0,
  )

  const usedA = getValenceUsed(molecule, aId) - excludedTotal
  const usedB = getValenceUsed(molecule, bId) - excludedTotal
  const maxA = ELEMENTS[atomA.element].maxValency
  const maxB = ELEMENTS[atomB.element].maxValency
  const overloaded = [
    ...(usedA + order > maxA ? [atomA] : []),
    ...(usedB + order > maxB ? [atomB] : []),
  ]

  if (overloaded.length > 0) {
    const error = valencyError(overloaded[0])
    return {
      ...error,
      atomIds: overloaded.map((atom) => atom.id),
    }
  }

  return { ok: true }
}

/** Adds a validated bond and returns a new molecule. Never mutates input. */
export function addBond(
  molecule: Molecule,
  aId: string,
  bId: string,
  order: BondOrder,
  bondId: string = createEntityId('bond'),
): AddBondResult {
  const check = checkBondValency(molecule, aId, bId, order)
  if (!check.ok) return { ok: false, error: check }

  const bond: Bond = { id: bondId, a: aId, b: bId, order }
  return {
    ok: true,
    molecule: {
      atoms: molecule.atoms,
      bonds: [...molecule.bonds, bond],
    },
    bond,
  }
}

export function changeBondOrder(
  molecule: Molecule,
  bondId: string,
  order: BondOrder,
): ChangeBondOrderResult {
  const bond = getBond(molecule, bondId)
  if (!bond) {
    return {
      ok: false,
      error: {
        ok: false,
        code: 'bond-not-found',
        message: 'That bond is no longer on the bench',
        atomIds: [],
      },
    }
  }

  if (bond.order === order) {
    return { ok: true, molecule, bond }
  }

  const check = checkBondValency(
    molecule,
    bond.a,
    bond.b,
    order,
    bond.id,
  )
  if (!check.ok) return { ok: false, error: check }

  const nextBond: Bond = { ...bond, order }
  return {
    ok: true,
    molecule: {
      atoms: molecule.atoms,
      bonds: molecule.bonds.map((item) =>
        item.id === bondId ? nextBond : item,
      ),
    },
    bond: nextBond,
  }
}

export function removeBond(molecule: Molecule, bondId: string): Molecule {
  return {
    atoms: molecule.atoms,
    bonds: molecule.bonds.filter((bond) => bond.id !== bondId),
  }
}

export function removeAtom(molecule: Molecule, atomId: string): Molecule {
  return {
    atoms: molecule.atoms.filter((atom) => atom.id !== atomId),
    bonds: molecule.bonds.filter(
      (bond) => bond.a !== atomId && bond.b !== atomId,
    ),
  }
}

/**
 * 1 -> 2 -> 3 -> remove. Valency is enforced when increasing the order.
 */
export function cycleBond(molecule: Molecule, bondId: string): CycleBondResult {
  const bond = getBond(molecule, bondId)
  if (!bond) {
    return {
      ok: false,
      error: {
        ok: false,
        code: 'bond-not-found',
        message: 'That bond is no longer on the bench',
        atomIds: [],
      },
    }
  }

  if (bond.order === 3) {
    return {
      ok: true,
      molecule: removeBond(molecule, bondId),
      removed: true,
      nextOrder: 0,
    }
  }

  const nextOrder = (bond.order + 1) as BondOrder
  const result = changeBondOrder(molecule, bondId, nextOrder)
  if (!result.ok) {
    return { ok: false, error: result.error }
  }

  return {
    ok: true,
    molecule: result.molecule,
    removed: false,
    nextOrder,
  }
}

/**
 * Structural integrity: unique ids, real endpoints, no duplicate edges,
 * legal bond orders, and no atom above its max valency.
 */
export function validateStructure(molecule: Molecule): StructureReport {
  const issues: StructureIssue[] = []
  const atomIds = new Set<string>()

  for (const atom of molecule.atoms) {
    if (atomIds.has(atom.id)) {
      issues.push({
        code: 'duplicate-atom-id',
        message: `Duplicate atom identifier ${atom.id}`,
        atomIds: [atom.id],
      })
    }
    atomIds.add(atom.id)
  }

  const seenPairs = new Set<string>()
  for (const bond of molecule.bonds) {
    if (!atomIds.has(bond.a) || !atomIds.has(bond.b)) {
      issues.push({
        code: 'missing-bond-endpoint',
        message: 'A bond points to an atom that is not on the bench',
        atomIds: [bond.a, bond.b],
      })
      continue
    }

    if (bond.a === bond.b) {
      issues.push({
        code: 'self-bond',
        message: 'An atom cannot bond to itself',
        atomIds: [bond.a],
      })
      continue
    }

    if (bond.order !== 1 && bond.order !== 2 && bond.order !== 3) {
      issues.push({
        code: 'invalid-bond-order',
        message: 'Bond order must be 1, 2, or 3',
        atomIds: [bond.a, bond.b],
      })
    }

    const pair = [bond.a, bond.b].sort().join('::')
    if (seenPairs.has(pair)) {
      issues.push({
        code: 'duplicate-bond',
        message: 'Two atoms have more than one bond record',
        atomIds: [bond.a, bond.b],
      })
    }
    seenPairs.add(pair)
  }

  for (const atom of molecule.atoms) {
    const spec = ELEMENTS[atom.element]
    const used = getValenceUsed(molecule, atom.id)
    if (used > spec.maxValency) {
      issues.push({
        code: 'valency-exceeded',
        message: `${spec.name} max valency is ${spec.maxValency}`,
        atomIds: [atom.id],
      })
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    formula: formulaFromAtoms(molecule.atoms),
  }
}

export function countConnectedComponents(molecule: Molecule): number {
  if (molecule.atoms.length === 0) return 0
  const adjacency = new Map<string, string[]>()
  for (const atom of molecule.atoms) adjacency.set(atom.id, [])
  for (const bond of molecule.bonds) {
    adjacency.get(bond.a)?.push(bond.b)
    adjacency.get(bond.b)?.push(bond.a)
  }

  const visited = new Set<string>()
  let components = 0
  for (const atom of molecule.atoms) {
    if (visited.has(atom.id)) continue
    components += 1
    const stack = [atom.id]
    while (stack.length > 0) {
      const current = stack.pop()
      if (!current || visited.has(current)) continue
      visited.add(current)
      for (const neighbor of adjacency.get(current) ?? []) {
        if (!visited.has(neighbor)) stack.push(neighbor)
      }
    }
  }
  return components
}

export function findDisconnectedAtoms(molecule: Molecule): string[] {
  if (molecule.atoms.length === 0) return []
  const adjacency = new Map<string, string[]>()
  for (const atom of molecule.atoms) adjacency.set(atom.id, [])
  for (const bond of molecule.bonds) {
    adjacency.get(bond.a)?.push(bond.b)
    adjacency.get(bond.b)?.push(bond.a)
  }

  const start = molecule.atoms[0]?.id
  if (!start) return []
  const visited = new Set<string>([start])
  const stack = [start]
  while (stack.length > 0) {
    const current = stack.pop()
    if (!current) continue
    for (const neighbor of adjacency.get(current) ?? []) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor)
        stack.push(neighbor)
      }
    }
  }

  return molecule.atoms
    .filter((atom) => !visited.has(atom.id))
    .map((atom) => atom.id)
}

function emptyDiff(): ElementCountDiff {
  return { expected: {}, actual: {}, missing: {}, extra: {} }
}

interface GraphNode {
  id: string
  element: ElementSymbol
}

interface Graph {
  nodes: GraphNode[]
  adjacency: number[][]
  degrees: number[]
}

function buildGraph(
  atoms: ReadonlyArray<Pick<Atom, 'id' | 'element'>>,
  bonds: ReadonlyArray<Pick<Bond, 'a' | 'b' | 'order'>>,
): Graph {
  const index = new Map(atoms.map((atom, position) => [atom.id, position]))
  const adjacency = atoms.map(() => atoms.map(() => 0))
  const degrees = atoms.map(() => 0)

  for (const bond of bonds) {
    const a = index.get(bond.a)
    const b = index.get(bond.b)
    if (a === undefined || b === undefined || a === b) continue
    adjacency[a][b] = bond.order
    adjacency[b][a] = bond.order
    degrees[a] += bond.order
    degrees[b] += bond.order
  }

  return {
    nodes: atoms.map((atom) => ({ id: atom.id, element: atom.element })),
    adjacency,
    degrees,
  }
}

/**
 * Exact labelled graph isomorphism. Atom types, edge multiplicity, and
 * total connectivity must all match; 2D coordinates never participate.
 */
export function areGraphsIsomorphic(
  leftAtoms: ReadonlyArray<Pick<Atom, 'id' | 'element'>>,
  leftBonds: ReadonlyArray<Pick<Bond, 'a' | 'b' | 'order'>>,
  rightAtoms: ReadonlyArray<Pick<Atom, 'id' | 'element'>>,
  rightBonds: ReadonlyArray<Pick<Bond, 'a' | 'b' | 'order'>>,
): boolean {
  if (leftAtoms.length !== rightAtoms.length) return false
  if (leftBonds.length !== rightBonds.length) return false

  const leftCounts = countElements(leftAtoms)
  const rightCounts = countElements(rightAtoms)
  for (const element of ELEMENT_SYMBOLS) {
    if ((leftCounts[element] ?? 0) !== (rightCounts[element] ?? 0)) {
      return false
    }
  }

  const left = buildGraph(leftAtoms, leftBonds)
  const right = buildGraph(rightAtoms, rightBonds)

  const targetOrder = left.nodes
    .map((node, index) => ({
      index,
      element: node.element,
      degree: left.degrees[index] ?? 0,
    }))
    .sort(
      (a, b) =>
        b.degree - a.degree ||
        a.element.localeCompare(b.element) ||
        a.index - b.index,
    )

  const candidatesByElement = new Map<
    ElementSymbol,
    Array<{ index: number; degree: number }>
  >()
  right.nodes.forEach((node, index) => {
    const list = candidatesByElement.get(node.element) ?? []
    list.push({ index, degree: right.degrees[index] ?? 0 })
    candidatesByElement.set(node.element, list)
  })

  const mapping = new Array<number>(left.nodes.length).fill(-1)
  const used = new Array<boolean>(right.nodes.length).fill(false)

  function backtrack(depth: number): boolean {
    if (depth === targetOrder.length) return true

    const targetNode = targetOrder[depth]
    if (!targetNode) return false

    const candidates = candidatesByElement.get(targetNode.element) ?? []
    for (const candidate of candidates) {
      if (used[candidate.index]) continue
      if (candidate.degree !== targetNode.degree) continue

      let compatible = true
      for (let previousDepth = 0; previousDepth < depth; previousDepth += 1) {
        const previousTarget = targetOrder[previousDepth]
        if (!previousTarget) continue
        const mappedRight = mapping[previousTarget.index]
        if (mappedRight === undefined || mappedRight < 0) continue
        const expected =
          left.adjacency[targetNode.index][previousTarget.index] ?? 0
        const actual =
          right.adjacency[candidate.index][mappedRight] ?? 0
        if (expected !== actual) {
          compatible = false
          break
        }
      }

      if (!compatible) continue

      mapping[targetNode.index] = candidate.index
      used[candidate.index] = true
      if (backtrack(depth + 1)) return true
      used[candidate.index] = false
      mapping[targetNode.index] = -1
    }

    return false
  }

  return backtrack(0)
}

function buildCountDiff(
  playerCounts: Partial<Record<ElementSymbol, number>>,
  targetCounts: Partial<Record<ElementSymbol, number>>,
): ElementCountDiff {
  const diff = emptyDiff()
  diff.expected = { ...targetCounts }
  diff.actual = { ...playerCounts }
  for (const element of ELEMENT_SYMBOLS) {
    const actual = playerCounts[element] ?? 0
    const expected = targetCounts[element] ?? 0
    if (expected > actual) diff.missing[element] = expected - actual
    if (actual > expected) diff.extra[element] = actual - expected
  }
  return diff
}

/** Detailed check used by the Test Molecule action and the campaign UI. */
export function validateAgainstTarget(
  molecule: Molecule,
  target: MoleculeTarget,
): TargetMatchReport {
  const structure = validateStructure(molecule)
  const playerCounts = countElements(molecule.atoms)
  const targetCounts = countElements(target.atoms)
  const counts = buildCountDiff(playerCounts, targetCounts)

  const atomCountMatches = molecule.atoms.length === target.atoms.length
  const bondCountMatches = molecule.bonds.length === target.bonds.length
  const elementCountsMatch = ELEMENT_SYMBOLS.every(
    (element) =>
      (playerCounts[element] ?? 0) === (targetCounts[element] ?? 0),
  )
  const connectivityMatches =
    structure.valid &&
    areGraphsIsomorphic(
      molecule.atoms,
      molecule.bonds,
      target.atoms,
      target.bonds,
    )

  return {
    isMatch:
      structure.valid &&
      atomCountMatches &&
      bondCountMatches &&
      elementCountsMatch &&
      connectivityMatches,
    structure,
    playerFormula: formulaFromAtoms(molecule.atoms),
    targetFormula: formulaFromAtoms(target.atoms),
    playerAtomCount: molecule.atoms.length,
    targetAtomCount: target.atoms.length,
    playerBondCount: molecule.bonds.length,
    targetBondCount: target.bonds.length,
    atomCountMatches,
    bondCountMatches,
    elementCountsMatch,
    connectivityMatches,
    disconnectedAtoms: findDisconnectedAtoms(molecule),
    counts,
  }
}

export function matchesTargetGraph(
  molecule: Molecule,
  target: MoleculeTarget,
): boolean {
  return validateAgainstTarget(molecule, target).isMatch
}
