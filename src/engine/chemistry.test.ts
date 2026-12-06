import { describe, expect, it } from 'vitest'
import {
  ELEMENTS,
  addBond,
  changeBondOrder,
  countConnectedComponents,
  createAtom,
  cycleBond,
  formulaFromAtoms,
  getBondBetween,
  getRemainingValence,
  getValenceUsed,
  matchesTargetGraph,
  validateStructure,
  type Molecule,
  type MoleculeTarget,
} from './chemistry'
import {
  LEVEL_BY_ID,
  LEVELS,
  calculateStars,
  createDefaultProgress,
  getActiveLevel,
  getLevelLockReason,
  getNextLevel,
  getStarCaps,
  isCampaignComplete,
  isLevelUnlocked,
  isLevelTested,
  recordLevelResult,
} from '../data/levels'

function moleculeForTarget(
  target: MoleculeTarget,
  prefix = 'player',
): Molecule {
  const idMap = new Map<string, string>()
  const atoms = target.atoms.map((atom, index) => {
    const id = `${prefix}-${atom.id}`
    idMap.set(atom.id, id)
    return {
      id,
      element: atom.element,
      x: 80 + index * 53,
      y: 120 + (index % 3) * 71,
    }
  })

  const bonds = target.bonds.map((bond, index) => ({
    id: `${prefix}-bond-${index}`,
    a: idMap.get(bond.a) ?? bond.a,
    b: idMap.get(bond.b) ?? bond.b,
    order: bond.order,
  }))

  return { atoms, bonds }
}

function reverseMolecule(molecule: Molecule): Molecule {
  const idMap = new Map(
    molecule.atoms.map((atom) => [
      atom.id,
      `scrambled-${atom.id}-${Math.random().toString(36).slice(2)}`,
    ]),
  )
  return {
    atoms: [...molecule.atoms]
      .reverse()
      .map((atom, index) => ({
        id: idMap.get(atom.id) ?? atom.id,
        element: atom.element,
        x: 900 - index * 47,
        y: 70 + index * 39,
      })),
    bonds: [...molecule.bonds].reverse().map((bond, index) => ({
      id: `scrambled-bond-${index}`,
      a: idMap.get(bond.a) ?? bond.a,
      b: idMap.get(bond.b) ?? bond.b,
      order: bond.order,
    })),
  }
}

function saturatedHydrogens(
  base: Molecule,
  count: number,
): { molecule: Molecule; atomIds: string[] } {
  const atom = base.atoms[0]
  if (!atom) throw new Error('fixture needs a central atom')
  let molecule = base
  const atomIds: string[] = []
  for (let index = 0; index < count; index += 1) {
    const hydrogen = createAtom(
      'H',
      300 + index * 20,
      300,
      `fixture-h-${index}`,
    )
    atomIds.push(hydrogen.id)
    molecule = {
      atoms: [...molecule.atoms, hydrogen],
      bonds: molecule.bonds,
    }
    const result = addBond(molecule, atom.id, hydrogen.id, 1)
    if (!result.ok) throw new Error(result.error.message)
    molecule = result.molecule
  }
  return { molecule, atomIds }
}

describe('element specifications', () => {
  it('defines the five CPK-coloured elements with strict valencies', () => {
    expect(ELEMENTS.C).toMatchObject({
      name: 'Carbon',
      maxValency: 4,
      cpkColor: '#3d454d',
    })
    expect(ELEMENTS.H).toMatchObject({
      name: 'Hydrogen',
      maxValency: 1,
      cpkColor: '#f3f7f2',
    })
    expect(ELEMENTS.O).toMatchObject({
      name: 'Oxygen',
      maxValency: 2,
      cpkColor: '#e5484d',
    })
    expect(ELEMENTS.N).toMatchObject({
      name: 'Nitrogen',
      maxValency: 3,
      cpkColor: '#3b82f6',
    })
    expect(ELEMENTS.Cl).toMatchObject({
      name: 'Chlorine',
      maxValency: 1,
      cpkColor: '#3dbe6a',
    })
  })
})

describe('valency validation', () => {
  it('rejects a fifth bond on carbon without mutating the molecule', () => {
    const carbon = createAtom('C', 200, 200, 'c1')
    const { molecule } = saturatedHydrogens(
      { atoms: [carbon], bonds: [] },
      4,
    )
    const extraHydrogen = createAtom('H', 400, 400, 'h5')
    const before = {
      atomCount: molecule.atoms.length,
      bondCount: molecule.bonds.length,
    }

    const result = addBond(
      { atoms: [...molecule.atoms, extraHydrogen], bonds: molecule.bonds },
      carbon.id,
      extraHydrogen.id,
      1,
    )

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.code).toBe('max-valency')
      expect(result.error.message).toBe('Carbon max valency is 4')
      expect(result.error.maxValency).toBe(4)
      expect(result.error.atomIds).toContain(carbon.id)
    }
    expect(molecule.atoms).toHaveLength(before.atomCount)
    expect(molecule.bonds).toHaveLength(before.bondCount)
  })

  it.each([
    ['O', 2, 'Oxygen max valency is 2'],
    ['N', 3, 'Nitrogen max valency is 3'],
    ['H', 1, 'Hydrogen max valency is 1'],
    ['Cl', 1, 'Chlorine max valency is 1'],
  ] as const)(
    'rejects an over-valent %s atom',
    (element, numberOfBonds, message) => {
      const central = createAtom(element, 200, 200, `central-${element}`)
      const { molecule } = saturatedHydrogens(
        { atoms: [central], bonds: [] },
        numberOfBonds,
      )
      const extra = createAtom('H', 600, 300, `extra-${element}`)
      const withExtra = {
        atoms: [...molecule.atoms, extra],
        bonds: molecule.bonds,
      }
      const result = addBond(withExtra, central.id, extra.id, 1)

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.code).toBe('max-valency')
        expect(result.error.message).toBe(message)
      }
    },
  )

  it('counts double and triple bonds as multiple valence slots', () => {
    const carbon = createAtom('C', 200, 200, 'c1')
    const nitrogen = createAtom('N', 350, 200, 'n1')
    const oxygen = createAtom('O', 500, 200, 'o1')

    const first = addBond(
      { atoms: [carbon, nitrogen, oxygen], bonds: [] },
      carbon.id,
      nitrogen.id,
      3,
    )
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(getValenceUsed(first.molecule, carbon.id)).toBe(3)
    expect(getRemainingValence(first.molecule, carbon.id)).toBe(1)

    const second = addBond(first.molecule, carbon.id, oxygen.id, 2)
    expect(second.ok).toBe(false)
    if (!second.ok) {
      expect(second.error.message).toBe('Carbon max valency is 4')
    }
  })

  it('does not mutate the original molecule when a bond is accepted', () => {
    const carbon = createAtom('C', 200, 200, 'c1')
    const hydrogen = createAtom('H', 300, 200, 'h1')
    const original: Molecule = {
      atoms: [carbon, hydrogen],
      bonds: [],
    }

    const result = addBond(original, carbon.id, hydrogen.id, 1)
    expect(result.ok).toBe(true)
    expect(original.bonds).toHaveLength(0)
    if (result.ok) expect(result.molecule.bonds).toHaveLength(1)
  })

  it('rejects raising a bond order past valency', () => {
    const molecule: Molecule = {
      atoms: [
        createAtom('C', 200, 200, 'c1'),
        createAtom('C', 300, 200, 'c2'),
        createAtom('H', 150, 150, 'h1'),
        createAtom('H', 150, 250, 'h2'),
        createAtom('H', 350, 150, 'h3'),
        createAtom('H', 350, 250, 'h4'),
        createAtom('H', 350, 300, 'h5'),
        createAtom('H', 350, 350, 'h6'),
      ],
      bonds: [],
    }
    let current = molecule
    for (const [a, b] of [
      ['c1', 'h1'],
      ['c1', 'h2'],
      ['c1', 'h5'],
      ['c2', 'h3'],
      ['c2', 'h4'],
      ['c2', 'h6'],
    ] as const) {
      const result = addBond(current, a, b, 1)
      if (!result.ok) throw new Error(result.error.message)
      current = result.molecule
    }
    const double = addBond(current, 'c1', 'c2', 2)
    expect(double.ok).toBe(false)
  })

  it('cycles a bond 1 → 2 → 3 → removal', () => {
    const molecule: Molecule = {
      atoms: [
        createAtom('C', 200, 200, 'c1'),
        createAtom('C', 300, 200, 'c2'),
      ],
      bonds: [],
    }
    const first = addBond(molecule, 'c1', 'c2', 1)
    expect(first.ok).toBe(true)
    if (!first.ok) return

    const orderTwo = cycleBond(first.molecule, first.bond.id)
    expect(orderTwo.ok).toBe(true)
    if (!orderTwo.ok) return
    expect(orderTwo.nextOrder).toBe(2)

    const orderThree = cycleBond(orderTwo.molecule, first.bond.id)
    expect(orderThree.ok).toBe(true)
    if (!orderThree.ok) return
    expect(orderThree.nextOrder).toBe(3)

    const removed = cycleBond(orderThree.molecule, first.bond.id)
    expect(removed.ok).toBe(true)
    if (removed.ok) {
      expect(removed.removed).toBe(true)
      expect(removed.molecule.bonds).toHaveLength(0)
    }
  })

  it('refuses an order change above the atom limit', () => {
    const molecule: Molecule = {
      atoms: [
        createAtom('C', 200, 200, 'c1'),
        createAtom('C', 300, 200, 'c2'),
        createAtom('H', 150, 150, 'h1'),
        createAtom('H', 150, 250, 'h2'),
        createAtom('H', 350, 150, 'h3'),
        createAtom('H', 350, 250, 'h4'),
        createAtom('H', 350, 300, 'h5'),
        createAtom('H', 350, 350, 'h6'),
      ],
      bonds: [],
    }
    let current = molecule
    for (const [a, b] of [
      ['c1', 'h1'],
      ['c1', 'h2'],
      ['c1', 'h5'],
      ['c2', 'h3'],
      ['c2', 'h4'],
      ['c2', 'h6'],
    ] as const) {
      const result = addBond(current, a, b, 1)
      if (!result.ok) throw new Error(result.error.message)
      current = result.molecule
    }
    const carbonBond = addBond(current, 'c1', 'c2', 1)
    expect(carbonBond.ok).toBe(true)
    if (!carbonBond.ok) return
    const changed = changeBondOrder(
      carbonBond.molecule,
      carbonBond.bond.id,
      2,
    )
    expect(changed.ok).toBe(false)
    if (!changed.ok) {
      expect(changed.error.code).toBe('max-valency')
    }
  })

  it('detects duplicate and already-bonded edges', () => {
    const base: Molecule = {
      atoms: [
        createAtom('C', 200, 200, 'c1'),
        createAtom('H', 300, 200, 'h1'),
      ],
      bonds: [],
    }
    const first = addBond(base, 'c1', 'h1', 1)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    const duplicate = addBond(first.molecule, 'c1', 'h1', 1)
    expect(duplicate.ok).toBe(false)
    if (!duplicate.ok) {
      expect(duplicate.error.code).toBe('already-bonded')
    }
    expect(getBondBetween(first.molecule, 'c1', 'h1')).toBeDefined()
  })
})

describe('formula generation', () => {
  it.each([
    [['C', 'H', 'H', 'H', 'H'], 'CH₄'],
    [['C', 'C', 'H', 'H', 'H', 'H', 'O', 'H', 'H'], 'C₂H₆O'],
    [['C', 'C', 'H', 'H', 'H', 'H', 'H', 'N', 'O', 'O'], 'C₂H₅NO₂'],
  ] as const)('formats Hill notation for %j', (elements, expected) => {
    expect(
      formulaFromAtoms(
        elements.map((element) => ({ element })),
      ),
    ).toBe(expected)
  })
})

describe('graph matching', () => {
  it.each(LEVELS)(
    'level $number ($name) matches its own target graph',
    (level) => {
      const candidate = moleculeForTarget(level.target)
      expect(matchesTargetGraph(candidate, level.target)).toBe(true)
    },
  )

  it.each(LEVELS)(
    'level $number ($name) is coordinate- and id-independent',
    (level) => {
      const candidate = reverseMolecule(moleculeForTarget(level.target))
      expect(matchesTargetGraph(candidate, level.target)).toBe(true)
    },
  )

  it('is independent of unrelated atom ordering / coordinates', () => {
    const level = LEVEL_BY_ID.propanone
    const candidate = moleculeForTarget(level.target)
    const scrambled = reverseMolecule(candidate)
    expect(matchesTargetGraph(scrambled, level.target)).toBe(true)
  })

  it('validates every target structure as chemically legal', () => {
    for (const level of LEVELS) {
      const report = validateStructure(moleculeForTarget(level.target))
      expect(report.issues, level.name).toEqual([])
      expect(report.valid, level.name).toBe(true)
    }
  })

  it('rejects a wrong element count', () => {
    const level = LEVEL_BY_ID.methane
    const candidate = moleculeForTarget(level.target)
    const firstHydrogen = candidate.atoms.find((atom) => atom.element === 'H')
    if (!firstHydrogen) throw new Error('missing hydrogen')
    firstHydrogen.element = 'Cl'
    expect(matchesTargetGraph(candidate, level.target)).toBe(false)
  })

  it('rejects same atoms and bond count with the wrong bond order', () => {
    const ethene = LEVEL_BY_ID.ethene
    const candidate: Molecule = {
      atoms: [
        createAtom('C', 200, 200, 'c1'),
        createAtom('C', 350, 200, 'c2'),
        createAtom('H', 100, 120, 'h1'),
        createAtom('H', 100, 280, 'h2'),
        createAtom('H', 450, 120, 'h3'),
        createAtom('H', 450, 280, 'h4'),
      ],
      bonds: [],
    }
    let molecule = candidate
    for (const [a, b] of [
      ['c1', 'c2'],
      ['c1', 'h1'],
      ['c1', 'h2'],
      ['c2', 'h3'],
      ['c2', 'h4'],
    ] as const) {
      const result = addBond(molecule, a, b, 1)
      if (!result.ok) throw new Error(result.error.message)
      molecule = result.molecule
    }
    expect(formulaFromAtoms(molecule.atoms)).toBe('C₂H₄')
    expect(molecule.bonds).toHaveLength(ethene.target.bonds.length)
    expect(matchesTargetGraph(molecule, ethene.target)).toBe(false)
  })

  it('rejects disconnected structures even with the right formula', () => {
    const methane = LEVEL_BY_ID.methane
    const atoms = moleculeForTarget(methane.target).atoms
    expect(
      matchesTargetGraph({ atoms, bonds: [] }, methane.target),
    ).toBe(false)
    expect(countConnectedComponents({ atoms, bonds: [] })).toBe(5)
  })
})

describe('structural isomers', () => {
  it('distinguishes butane from 2-methylpropane (both C₄H₁₀)', () => {
    const butane = LEVEL_BY_ID.butane
    const isobutane = LEVEL_BY_ID.isobutane
    const butaneMolecule = moleculeForTarget(butane.target)
    const isobutaneMolecule = moleculeForTarget(isobutane.target)

    expect(formulaFromAtoms(butaneMolecule.atoms)).toBe('C₄H₁₀')
    expect(formulaFromAtoms(isobutaneMolecule.atoms)).toBe('C₄H₁₀')
    expect(matchesTargetGraph(butaneMolecule, butane.target)).toBe(true)
    expect(matchesTargetGraph(isobutaneMolecule, isobutane.target)).toBe(true)
    expect(matchesTargetGraph(butaneMolecule, isobutane.target)).toBe(false)
    expect(matchesTargetGraph(isobutaneMolecule, butane.target)).toBe(false)
  })

  it('distinguishes the three C₅H₁₂ alkane isomers', () => {
    const pentane = LEVEL_BY_ID.pentane
    const isopentane = LEVEL_BY_ID.isopentane
    const neopentane = LEVEL_BY_ID.neopentane
    const pentaneMolecule = moleculeForTarget(pentane.target)
    const isopentaneMolecule = moleculeForTarget(isopentane.target)
    const neopentaneMolecule = moleculeForTarget(neopentane.target)

    expect(formulaFromAtoms(pentaneMolecule.atoms)).toBe('C₅H₁₂')
    expect(formulaFromAtoms(isopentaneMolecule.atoms)).toBe('C₅H₁₂')
    expect(formulaFromAtoms(neopentaneMolecule.atoms)).toBe('C₅H₁₂')
    expect(matchesTargetGraph(pentaneMolecule, pentane.target)).toBe(true)
    expect(matchesTargetGraph(isopentaneMolecule, isopentane.target)).toBe(true)
    expect(matchesTargetGraph(neopentaneMolecule, neopentane.target)).toBe(true)
    expect(matchesTargetGraph(pentaneMolecule, isopentane.target)).toBe(false)
    expect(matchesTargetGraph(pentaneMolecule, neopentane.target)).toBe(false)
    expect(matchesTargetGraph(isopentaneMolecule, neopentane.target)).toBe(false)
  })

  it('distinguishes but-1-ene from but-2-ene and 2-methylpropene (all C₄H₈)', () => {
    const but1ene = LEVEL_BY_ID['but-1-ene']
    const but2ene = LEVEL_BY_ID['but-2-ene']
    const isobutylene = LEVEL_BY_ID['2-methylpropene']
    const m1 = moleculeForTarget(but1ene.target)
    const m2 = moleculeForTarget(but2ene.target)
    const m3 = moleculeForTarget(isobutylene.target)

    expect(formulaFromAtoms(m1.atoms)).toBe('C₄H₈')
    expect(formulaFromAtoms(m2.atoms)).toBe('C₄H₈')
    expect(formulaFromAtoms(m3.atoms)).toBe('C₄H₈')
    expect(matchesTargetGraph(m1, but1ene.target)).toBe(true)
    expect(matchesTargetGraph(m2, but2ene.target)).toBe(true)
    expect(matchesTargetGraph(m3, isobutylene.target)).toBe(true)
    expect(matchesTargetGraph(m1, but2ene.target)).toBe(false)
    expect(matchesTargetGraph(m1, isobutylene.target)).toBe(false)
    expect(matchesTargetGraph(m2, but1ene.target)).toBe(false)
    expect(matchesTargetGraph(m2, isobutylene.target)).toBe(false)
    expect(matchesTargetGraph(m3, but1ene.target)).toBe(false)
    expect(matchesTargetGraph(m3, but2ene.target)).toBe(false)
  })

  it('distinguishes propan-1-ol from propan-2-ol and ethyl methyl ether (all C₃H₈O)', () => {
    const propan1ol = LEVEL_BY_ID['propan-1-ol']
    const propan2ol = LEVEL_BY_ID['propan-2-ol']
    const ethylMethylEther = LEVEL_BY_ID['ethyl-methyl-ether']
    const m1 = moleculeForTarget(propan1ol.target)
    const m2 = moleculeForTarget(propan2ol.target)
    const m3 = moleculeForTarget(ethylMethylEther.target)

    expect(formulaFromAtoms(m1.atoms)).toBe('C₃H₈O')
    expect(formulaFromAtoms(m2.atoms)).toBe('C₃H₈O')
    expect(formulaFromAtoms(m3.atoms)).toBe('C₃H₈O')
    expect(matchesTargetGraph(m1, propan1ol.target)).toBe(true)
    expect(matchesTargetGraph(m2, propan2ol.target)).toBe(true)
    expect(matchesTargetGraph(m3, ethylMethylEther.target)).toBe(true)
    expect(matchesTargetGraph(m1, propan2ol.target)).toBe(false)
    expect(matchesTargetGraph(m1, ethylMethylEther.target)).toBe(false)
    expect(matchesTargetGraph(m2, propan1ol.target)).toBe(false)
    expect(matchesTargetGraph(m2, ethylMethylEther.target)).toBe(false)
    expect(matchesTargetGraph(m3, propan1ol.target)).toBe(false)
    expect(matchesTargetGraph(m3, propan2ol.target)).toBe(false)
  })

  it('distinguishes propanal from propanone (both C₃H₆O)', () => {
    const propanal = LEVEL_BY_ID.propanal
    const propanone = LEVEL_BY_ID.propanone
    const m1 = moleculeForTarget(propanal.target)
    const m2 = moleculeForTarget(propanone.target)

    expect(formulaFromAtoms(m1.atoms)).toBe('C₃H₆O')
    expect(formulaFromAtoms(m2.atoms)).toBe('C₃H₆O')
    expect(matchesTargetGraph(m1, propanal.target)).toBe(true)
    expect(matchesTargetGraph(m2, propanone.target)).toBe(true)
    expect(matchesTargetGraph(m1, propanone.target)).toBe(false)
    expect(matchesTargetGraph(m2, propanal.target)).toBe(false)
  })

  it('distinguishes butanal from butan-2-one (both C₄H₈O)', () => {
    const butanal = LEVEL_BY_ID.butanal
    const butan2one = LEVEL_BY_ID['butan-2-one']
    const m1 = moleculeForTarget(butanal.target)
    const m2 = moleculeForTarget(butan2one.target)

    expect(formulaFromAtoms(m1.atoms)).toBe('C₄H₈O')
    expect(formulaFromAtoms(m2.atoms)).toBe('C₄H₈O')
    expect(matchesTargetGraph(m1, butanal.target)).toBe(true)
    expect(matchesTargetGraph(m2, butan2one.target)).toBe(true)
    expect(matchesTargetGraph(m1, butan2one.target)).toBe(false)
    expect(matchesTargetGraph(m2, butanal.target)).toBe(false)
  })

  it('distinguishes ethanoic acid from methyl methanoate (both C₂H₄O₂)', () => {
    const acid = LEVEL_BY_ID['ethanoic-acid']
    const ester = LEVEL_BY_ID['methyl-methanoate']
    const acidMolecule = moleculeForTarget(acid.target)
    const esterMolecule = moleculeForTarget(ester.target)

    expect(formulaFromAtoms(acidMolecule.atoms)).toBe('C₂H₄O₂')
    expect(formulaFromAtoms(esterMolecule.atoms)).toBe('C₂H₄O₂')
    expect(matchesTargetGraph(acidMolecule, acid.target)).toBe(true)
    expect(matchesTargetGraph(esterMolecule, ester.target)).toBe(true)
    expect(matchesTargetGraph(acidMolecule, ester.target)).toBe(false)
    expect(matchesTargetGraph(esterMolecule, acid.target)).toBe(false)
  })

  it('distinguishes ethanamine from dimethylamine (both C₂H₇N)', () => {
    const ethanamine = LEVEL_BY_ID.ethanamine
    const dimethylamine = LEVEL_BY_ID.dimethylamine
    const m1 = moleculeForTarget(ethanamine.target)
    const m2 = moleculeForTarget(dimethylamine.target)

    expect(formulaFromAtoms(m1.atoms)).toBe('C₂H₇N')
    expect(formulaFromAtoms(m2.atoms)).toBe('C₂H₇N')
    expect(matchesTargetGraph(m1, ethanamine.target)).toBe(true)
    expect(matchesTargetGraph(m2, dimethylamine.target)).toBe(true)
    expect(matchesTargetGraph(m1, dimethylamine.target)).toBe(false)
    expect(matchesTargetGraph(m2, ethanamine.target)).toBe(false)
  })
})

describe('level catalogue', () => {
  it('contains exactly fifty molecules with unique ids', () => {
    expect(LEVELS).toHaveLength(50)
    const ids = LEVELS.map((level) => level.id)
    expect(new Set(ids).size).toBe(50)
    expect(LEVELS.map((level) => level.number)).toEqual(
      Array.from({ length: 50 }, (_, i) => i + 1),
    )
  })

  it('includes the expected modules and formulas', () => {
    const modules = LEVELS.map((level) => level.module)
    expect(new Set(modules).size).toBe(7)
    expect(LEVELS.map((level) => level.formula)).toEqual([
      'CH₄', 'C₂H₆', 'C₃H₈', 'C₄H₁₀', 'C₄H₁₀', 'C₅H₁₂', 'C₅H₁₂', 'C₅H₁₂',
      'C₂H₄', 'C₃H₆', 'C₄H₈', 'C₄H₈', 'C₄H₈', 'C₂H₂', 'C₃H₄', 'C₄H₆',
      'CH₃Cl', 'CH₂Cl₂', 'CHCl₃', 'CCl₄', 'C₂H₅Cl', 'C₃H₇Cl', 'C₃H₇Cl',
      'CH₄O', 'C₂H₆O', 'C₃H₈O', 'C₃H₈O', 'C₄H₁₀O', 'C₄H₁₀O', 'C₂H₆O', 'C₃H₈O', 'C₄H₁₀O',
      'CH₂O', 'C₂H₄O', 'C₃H₆O', 'C₄H₈O', 'C₃H₆O', 'C₄H₈O', 'C₅H₁₀O',
      'CH₂O₂', 'C₂H₄O₂', 'C₃H₆O₂', 'C₂H₄O₂', 'C₃H₆O₂', 'C₃H₆O₂',
      'CH₅N', 'C₂H₇N', 'C₂H₇N', 'CHN', 'C₂H₅NO₂',
    ])
  })

  it('includes summary and reference metadata for every molecule', () => {
    for (const level of LEVELS) {
      expect(level.iupacName.length, level.name).toBeGreaterThan(1)
      expect(level.functionalGroup.length, level.name).toBeGreaterThan(1)
      expect(level.category.length, level.name).toBeGreaterThan(1)
      expect(level.summary.length, level.name).toBeGreaterThan(60)
      expect(level.keyFacts.length, level.name).toBeGreaterThanOrEqual(2)
      expect(level.externalLinks).toHaveLength(3)
      const pubChemLink = level.externalLinks[0]
      const referenceName = pubChemLink?.label.replace('PubChem — ', '')
      expect(level.externalLinks).toContainEqual({
        label: `Wikipedia — ${referenceName}`,
        url: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(referenceName ?? '')}`,
      })
      expect(level.externalLinks.some((link) => /MolView|PubChem 3D/i.test(link.label))).toBe(false)
      expect(level.externalLinks.some((link) => link.url.includes('app.molview.com') || link.url.includes('#section=3D-Conformer'))).toBe(false)
      if (level.commonName !== null) {
        expect(level.commonName.length, level.name).toBeGreaterThan(1)
      }
      for (const link of level.externalLinks) {
        expect(link.label.length, level.name).toBeGreaterThan(1)
        expect(link.url, level.name).toMatch(/^https:\/\//)
      }
    }
  })

  it('calculates par and star caps from each target graph', () => {
    for (const level of LEVELS) {
      expect(level.par).toBe(
        level.target.atoms.length + level.target.bonds.length,
      )
      expect(level.starCaps.three).toBe(level.par)
      expect(level.starCaps.two).toBeGreaterThan(level.par)
    }
    expect(getNextLevel(LEVELS[0]!)).toBe(LEVELS[1])
    expect(getNextLevel(LEVELS[LEVELS.length - 1]!)).toBeUndefined()
  })

  it('awards 1–3 stars by move efficiency', () => {
    expect(calculateStars(9, 9)).toBe(3)
    expect(calculateStars(10, 9)).toBe(2)
    expect(calculateStars(getStarCaps(9).two, 9)).toBe(2)
    expect(calculateStars(getStarCaps(9).two + 1, 9)).toBe(1)
  })
})

describe('strict sequential progression', () => {
  it('starts with only methane unlocked', () => {
    const progress = createDefaultProgress()
    expect(progress.testedIds).toEqual([])
    expect(getActiveLevel(progress)?.id).toBe('methane')
    expect(isLevelUnlocked(progress, LEVEL_BY_ID.methane)).toBe(true)
    expect(isLevelUnlocked(progress, LEVEL_BY_ID.ethane)).toBe(false)
    expect(isLevelUnlocked(progress, LEVEL_BY_ID.isobutane)).toBe(false)
    expect(getLevelLockReason(progress, LEVEL_BY_ID.ethane)).toBe(
      'Complete and test Methane first to unlock',
    )
    expect(getLevelLockReason(progress, LEVEL_BY_ID.propane)).toBe(
      'Complete and test Ethane first to unlock',
    )
  })

  it('unlocks only the next challenge after a pass', () => {
    let progress = recordLevelResult(
      createDefaultProgress(),
      'methane',
      2,
    )
    expect(progress.testedIds).toEqual(['methane'])
    expect(isLevelTested(progress, 'methane')).toBe(true)
    expect(getActiveLevel(progress)?.id).toBe('ethane')
    expect(isLevelUnlocked(progress, LEVEL_BY_ID.methane)).toBe(true)
    expect(isLevelUnlocked(progress, LEVEL_BY_ID.ethane)).toBe(true)
    expect(isLevelUnlocked(progress, LEVEL_BY_ID.propane)).toBe(false)

    progress = recordLevelResult(progress, 'ethane', 1)
    expect(progress.testedIds).toEqual(['methane', 'ethane'])
    expect(getActiveLevel(progress)?.id).toBe('propane')
    expect(isLevelUnlocked(progress, LEVEL_BY_ID.butane)).toBe(false)
  })

  it('cannot record a locked molecule or skip the active challenge', () => {
    const progress = createDefaultProgress()
    expect(recordLevelResult(progress, 'ethane', 3)).toEqual(progress)
    expect(recordLevelResult(progress, 'glycine', 3)).toEqual(progress)

    const afterMethane = recordLevelResult(progress, 'methane', 3)
    expect(recordLevelResult(afterMethane, 'propane', 3)).toEqual(
      afterMethane,
    )
  })

  it('keeps tested molecules replayable and preserves their best score', () => {
    let progress = recordLevelResult(
      createDefaultProgress(),
      'methane',
      2,
    )
    progress = recordLevelResult(progress, 'methane', 3)
    expect(progress.testedIds).toEqual(['methane'])
    expect(progress.stars.methane).toBe(3)
    expect(getActiveLevel(progress)?.id).toBe('ethane')
    expect(isLevelUnlocked(progress, LEVEL_BY_ID.methane)).toBe(true)

    progress = recordLevelResult(progress, 'methane', 1)
    expect(progress.stars.methane).toBe(3)
    expect(getActiveLevel(progress)?.id).toBe('ethane')
  })

  it('completes the campaign only after all fifty are tested', () => {
    let progress = createDefaultProgress()
    for (const level of LEVELS) {
      expect(isLevelUnlocked(progress, level)).toBe(true)
      progress = recordLevelResult(progress, level.id, 3)
      expect(isLevelTested(progress, level.id)).toBe(true)
    }

    expect(progress.testedIds).toHaveLength(LEVELS.length)
    expect(isCampaignComplete(progress)).toBe(true)
    expect(getActiveLevel(progress)).toBeUndefined()
    for (const level of LEVELS) {
      expect(isLevelUnlocked(progress, level)).toBe(true)
    }
  })
})
