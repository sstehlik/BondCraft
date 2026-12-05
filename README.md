# BondCraft

A playable, high-school organic chemistry game built around a fast 2D molecular
bench. Work through 50 molecules across seven organic chemistry modules in
strict sequence, check each graph against the target, and chase a three-star
par. Every tested molecule stays open for free replay.

No backend, no login, no 3D engine — just a crisp SVG builder with local
validation and saved campaign progress.

![BondCraft app screenshot](./public/bondcraft-screenshot.png)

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

Download the latest packaged app: [BondCraft-Release.zip](./BondCraft-Release.zip).

1. Extract the ZIP.
2. On Windows or macOS, install Node.js 20.19 or newer, or 22.12 or newer.
3. Open a terminal in the extracted folder and run:
   ```bash
   npm install
   npm run build
   npm run preview
   ```
4. Open the printed local address in a browser.

`npm run build` creates the `dist` folder required by the preview server.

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

The 50-molecule campaign is organized into seven modules:

- **Alkanes (8):** Methane, Ethane, Propane, Butane, 2-Methylpropane,
  Pentane, 2-Methylbutane, 2,2-Dimethylpropane.
- **Alkenes & Alkynes (8):** Ethene, Propene, But-1-ene, But-2-ene,
  2-Methylpropene, Ethyne, Propyne, But-1-yne.
- **Haloalkanes (7):** Chloromethane, Dichloromethane, Trichloromethane,
  Tetrachloromethane, Chloroethane, 1-Chloropropane, 2-Chloropropane.
- **Alcohols & Ethers (9):** Methanol, Ethanol, Propan-1-ol, Propan-2-ol,
  Butan-1-ol, Butan-2-ol, Dimethyl Ether, Ethyl Methyl Ether, Diethyl Ether.
- **Aldehydes & Ketones (7):** Methanal, Ethanal, Propanal, Butanal,
  Propanone, Butan-2-one, Pentan-2-one.
- **Carboxylic Acids & Esters (6):** Methanoic Acid, Ethanoic Acid,
  Propanoic Acid, Methyl Methanoate, Methyl Ethanoate, Ethyl Methanoate.
- **Amines, Nitriles & Biomolecular (5):** Methanamine, Ethanamine,
  Dimethylamine, Hydrogen Cyanide, Glycine.

Each level includes IUPAC/common names, formula, functional group, category,
summary, key facts, and external reference links. Open the **Molecule info** tab
in the inspector to browse the reference shelf: PubChem compound and 3D
conformer pages, MolView's interactive 3D viewer, and LibreTexts Organic
Chemistry. The PubChem 3D link opens the selected compound's conformer when
available. MolView opens its search; search for the molecule by name to load
and rotate its 3D model. External links open in a new tab with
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
  data/levels.ts             50 blueprints, references, star rules, progression
  engine/chemistry.ts        valency, element data, formulas, graph isomorphism
  engine/chemistry.test.ts   138 Vitest checks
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
