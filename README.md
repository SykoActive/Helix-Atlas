# Helix Atlas

Helix Atlas is a computational biology workbench that runs in a browser. Explore protein–DNA and protein–RNA interfaces, compute comparative protein structures, dock a ligand onto the model you just built, and inspect the numbers and source records behind each result. The same JavaScript calculations are available as importable modules and through a Model Context Protocol (MCP) server.

## Run the laboratory

Use Node.js 22 or later with npm. From the repository root, run the following commands.

```sh
npm ci
npm run build
npm test
npm start
```

Open the local laboratory at [127.0.0.1:4287](http://127.0.0.1:4287). The preview binds to the loopback interface. Set `PORT` to choose another port. The initial install downloads the pinned esbuild toolchain. The build, calculations and tests use bundled data and run offline after installation.

The build produces three files.

| File | Use |
| --- | --- |
| `dist/offline/helix-atlas.html` | Open directly in a modern browser, including offline. Source code, reference data and fonts travel with the file. |
| `dist/offline/research-workflows.zip` | Extract the examples, algorithms, datasets and notices, then run `node workflow.mjs` from the extracted directory. |
| `dist/server/index.js` | Worker-style ES module with a `fetch(Request)` handler that serves the laboratory and MCP endpoint. The preview runs this same artifact. |

## Workspaces and evidence

| Workspaces | What you can investigate | How to interpret the result |
| --- | --- | --- |
| Structure explorer and sequence analysis | Rotate deposited ubiquitin, inspect distance contacts in p53–DNA and U1A–RNA, inspect α-globin's archived AlphaFold trace and pLDDT, and count symbols and repeated sequence words. | A deposited contact is a distance in that structure. pLDDT is confidence reported by the archived model. Sequence statistics describe the supplied sequence. |
| Fold and dock | Align the fixed human CA I or CA II sequence with one or two homolog templates. Inspect the projected Cα trace, held-out structural RMSD and zinc pocket. Search candidate orientations for acetazolamide and brinzolamide using an ideal ligand conformer and the computed or deposited receptor. Save and compare runs. | Missing template coverage and incomplete side chains limit the model. The docking score is a geometric penalty in arbitrary units. An experimental pose RMSD in ångströms requires a matching reference and coordinate frame. Binding affinity requires an independent measurement. |
| Protein flexibility | Predict residue-level relative crystallographic displacement from the comparative fold's local packing. Inspect predicted and observed values against a held-out target chain. | The ridge regression is trained on two homologous human isozymes. Crystallographic B factors also depend on refinement, disorder and crystal packing. |
| RNA folding and protein dynamics | Find a maximum-pair secondary structure on four teaching RNAs with optional GU wobble. Inspect the dot-bracket trace and count of tied optima. For ubiquitin, adjust a harmonic contact network and follow an imposed perturbation over 25 frames. | The RNA objective counts compatible noncrossing pairs. The network supplies relative fluctuations and dimensionless relaxation time. Free energies and physical kinetic timescales require additional models or experimental measurements. |
| Binding poses | Perturb the deposited 3HS4 ligand and compare geometric rankings with a neural estimate of pose error. Compare deposited acetazolamide and brinzolamide coordination geometries. | The network learns from displacement examples of this same complex. Its estimate describes the local redocking benchmark. Generalization to new targets or ligands is untested. |
| Compound library and datasets | Inspect a neutral compound graph, compute formula, mass, heavy-atom and hydrogen-bond counts, and convert recognized records between MOL V2000, SDF, SMILES, CSV and JSON. Import a list and inspect rejected rows and duplicates. | Conversion recognizes a 14-compound reference set and checks structure when a graph is supplied. Dataset preparation reports each accepted, duplicate and rejected row. |
| Property models and molecular design | Fit and cross-validate an alcohol boiling-temperature regression with USCG CHRIS measurements. Search ten linear homologs by mass, or grow distinct C1–C8 alcohol graphs and rank by mass and carbon branching. | Leave-one-compound-out error is measured on the selected straight-chain alcohols. The design score measures user-selected physical and graph objectives. Biological activity requires separate evaluation. |
| Notebook and methods | Save parameters and outputs in the browser, export individual runs or the whole notebook as JSON, and download the workflow modules used in each analysis. | Browser storage is local to the current profile and origin. Export the notebook to retain a portable record. |

## Reproduce a calculation

Run the included example with `node src/workflow.mjs`. To run a custom workflow, save the following example as `example.mjs` at the repository root and run `node example.mjs`.

```js
import {computeFold, computeDock} from './src/discovery.mjs';
import {generateAlcoholCandidates} from './src/alcohol-design.mjs';

const model = {target: 'CA2', mode: 'consensus'};
const fold = computeFold({...model, detail: 'coordinates'});
const dock = computeDock({...model, receptor: 'computed-fold', ligand: 'acetazolamide',
  seed: 17, samples: 400, detail: 'coordinates'});
console.log(fold.receptor.coordinateSignature === dock.target.coordinateSignature);
console.log(dock.poses[0].score, dock.poses[0].zincDistance);

const search = generateAlcoholCandidates({targetMass: 74.123, targetBranches: 1,
  branchWeight: 2, budget: 32, limit: 4});
console.table(search.candidates);
```

The branched search starts from methanol. Each expansion adds one carbon at an available valence and retains a single canonical oxygen-rooted graph for each connectivity. The score adds the absolute mass error divided by 14.027 g/mol to a weighted branch-count error. The search reports its expansion budget, number of distinct graphs visited and whether it exhausted the C1–C8 space. Stereoisomers share one graph.

## MCP and verification

The running preview accepts JSON-RPC at `POST /mcp`. Use `tools/list` for the tool names, parameter schemas and bounds supported by the current build. Open the interactive laboratory with `open_laboratory`. A host that supports MCP Apps and server tool calls can render the embedded interface. The bootstrap verifies the compressed interface against its pinned SHA-256 digest before it renders. An installation may set an HTTPS `HELIX_LAB_URL` at build time to offer its own standalone laboratory if embedded loading fails.

`npm test` exercises the packaged Worker, protocol negotiation, tool input bounds, coordinate and score reproducibility, model validation, and the embedded startup exchange. The startup test reproduces the host handshake in Node and tests the effect of stale or corrupted chunks. To exercise the delivered HTML in a real browser, run `npm run test:browser -- "/path/to/chromium"` with a locally installed Chromium, Chrome or Edge executable. This opens an isolated headless profile, visits all twelve workspaces, runs a fold and docks a ligand, generates branched structures, converts a record and saves a notebook entry. Third-party host availability and cloud deployments require separate verification. The `src/*prepare*.mjs` files document input preparation, and `src/poses-train.py` provides the optional NumPy training program for the neural pose scorer.

## License and sources

The original application and algorithms use the Apache License 2.0. Bundled data and fonts have their own terms and source records. See the [code license](LICENSE) and [third-party notices](THIRD_PARTY_NOTICES.md).
