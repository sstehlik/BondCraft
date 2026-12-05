# BondCraft

A playable, high-school organic chemistry game built around a fast 2D molecular
bench. Work through 14 molecules in strict sequence, check each graph against the
target, and chase a three-star par. Every tested molecule stays open for free
replay.

No backend, no login, no 3D engine — just a crisp SVG builder with local
validation and saved campaign progress.

## Run it

```bash
cd bondcraft
npm run dev
```

Open the printed URL (defaults to `http://localhost:5173`).

```bash
npm test        # Vitest: valency, isomers, graph matching, progression
npm run typecheck
npm run lint
npm run build
npm run preview
```

### Use the ZIP distribution

1. Extract the ZIP.
2. On Windows or macOS, install Node.js 20 or newer.
3. Open a terminal in the extracted folder and run:
   ```bash
   npm install
   npm run preview
   ```
4. Open the printed local address in a browser.

To use it on Android or another phone on the same Wi-Fi network:

1. Start `npm run preview -- --host 0.0.0.0` on the PC.
2. Find the PC's LAN IP address (for example, `192.168.1.20`).
3. Open `http://<PC-LAN-IP>:4173` in the phone's browser.

The app is a responsive web application. A native Android APK is not included.

## Campaign & progression

Players start with **Methane** as the only active challenge.

- A new molecule unlocks only after the current active challenge is passed with
  **Test Molecule**.
- Every tested molecule is permanently available for rebuilds and star replays.
- Untested future molecules are locked with a visible lock message naming the
  prerequisite, plus a full explanation in the button tooltip.
- Progress is stored locally as `testedIds` plus best star scores. Legacy v1
  saves are migrated automatically.

### Alkanes
1. Methane — CH₄
2. Ethane — C₂H₆
3. Propane — C₃H₈

### Alkenes & alkynes
4. Ethene — C₂H₄
5. Propene — C₃H₆
6. Ethyne — C₂H₂

### Haloalkanes
7. Chloroethane — C₂H₅Cl

### Alcohols & ethers
8. Ethanol — C₂H₆O
9. Dimethyl Ether — C₂H₆O (isomer of ethanol)

### Aldehydes & ketones
10. Ethanal — C₂H₄O
11. Propanone — C₃H₆O

### Carboxylic acids & esters
12. Ethanoic Acid — C₂H₄O₂
13. Methyl Methanoate — C₂H₄O₂ (isomer of ethanoic acid)

### Amines
14. Methanamine — CH₅N

Each level includes IUPAC/common names, formula, functional group, category,
summary, key facts, and external reference links. Open the **Molecule info** tab
in the inspector to browse the reference shelf: PubChem compound pages and
LibreTexts Organic Chemistry. External links open in a new tab with
`noopener noreferrer`.

## Bench controls

- Click an element on the shelf, or drag it onto the grid, to spawn an atom.
- Select an atom, then another atom, to connect them.
- Choose **Single**, **Double**, or **Triple** before connecting.
- Click any existing bond to cycle its order: 1 → 2 → 3 → remove.
- Use **Eraser** to delete an atom or bond, or **Reset** to clear the bench and
  restart the move count.
- Drag placed atoms to reposition them; bond endpoints snap to atom centres.
- Toggle **Valence** view to reveal glowing dots for each remaining open valence
  slot.
- Submission shortcut: `Enter`. Bond-order shortcuts: `1` / `2` / `3`.
  Eraser: `E`. X-Ray toggle: `X`.

## How validation works

`src/engine/chemistry.ts` is a pure graph engine. Atoms are labelled nodes and
bonds are edges with an order of 1, 2, or 3. Every proposed connection is checked
against the strict maximum valency of each element before it is committed.
Rejected attempts shake the offending atom(s) and show an inline warning.

Level completion uses exact labelled graph isomorphism: atom element counts,
edge count, bond orders, and connectivity must all match. Canvas coordinates and
atom IDs never affect the result. This correctly separates structural isomers
such as ethanol/dimethyl ether and ethanoic acid/methyl methanoate.

Stars are based on action efficiency:

- 3 stars at or below par
- 2 stars within the second cap
- 1 star beyond that

Par equals the number of atoms plus the number of bonds in the target graph.

## Project structure

```text
src/
  data/levels.ts             fourteen blueprints, references, star rules, progression
  engine/chemistry.ts        valency, element data, formulas, graph isomorphism
  engine/chemistry.test.ts   59 Vitest checks
  components/MoleculeCanvas.tsx
  components/CampaignRail.tsx
  components/MissionBrief.tsx  Mission + Molecule info tabs
  components/Header.tsx
  components/CompletionDialog.tsx
  components/StarRating.tsx
  components/icons.tsx
  App.tsx
  index.css                  Tailwind theme, Lab Bench surface, animations
```

## Stack

Vite, React 19, TypeScript, Tailwind CSS v4, and Vitest. The molecular builder is
a responsive inline SVG — no canvas library and no external 3D engine.
