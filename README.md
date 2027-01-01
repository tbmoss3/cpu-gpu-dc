# CPU · GPU · Data Center

An interactive 3D simulation of how a computer works — from the parts on a
motherboard, through the von Neumann instruction cycle, to the GPU data
centers that train and serve large language models.

**Live:** see the Railway project `CPU-GPU-DC` (service `web`).

Built with Three.js, vendored under `vendor/three/`. `index.html` is the
generated page Railway serves.

## Scenes

| Tab | What it shows |
|---|---|
| **The computer** (Phase 1) | A desktop motherboard. Every part is a separate labeled 3D object: CPU, RAM, GPU + VRAM, NVMe/SATA/HDD storage, power supply and voltage regulators, cooling, I/O, chipset, and the buses carrying animated data packets. Click a part for its data sheet. |
| **Von Neumann cycle** (Phase 2) | A 5-instruction program (`R1 ← 5`, `R2 ← 7`, `R3 ← R1 + R2`, `mem[20] ← R3`, `HALT`) stepped through fetch → decode → execute → write-back. Play / Step / Back / Reset, speed slider, live register and memory panel, a Harvard-architecture toggle, and the von Neumann bottleneck ("Starve the CPU"). |
| **Data center** | A hall of racks (rack → row → hall), with power, cooling and network fabric. Four modes: Overview, Inference (a prompt answered token by token), Training (forward pass, backpropagation, gradient all-reduce across GPU nodes), and Power & cooling. |
| **Lessons** | The in-app README, guided tour, and the 24-lesson curriculum. |

Phase 3 adds six post-classical computing scenes: neuromorphic, in-memory,
quantum, photonic, reversible/thermodynamic, and analog, plus a comparison
dashboard.

## Lessons

Twenty-four short lessons in six units, listed on the Lessons tab. Each lesson
explains one idea in plain language, opens the scene it describes, defines
its terms when tapped, and ends with two quick questions. Progress is saved
in the browser only.

| Unit | Lessons |
|---|---|
| 1. The computer | What a computer is made of; the processor; memory; storage |
| 2. The processor at work | The instruction cycle; the von Neumann bottleneck |
| 3. The graphics chip | Why a GPU repeats the same maths a million times at once |
| 4. Power and heat | Where the electricity goes; why chips get hot |
| 5. The data center | Racks; answering a prompt; training a model |
| 6. New ways to compute | Why look beyond today's design; neuromorphic; in-memory and its tradeoffs; quantum and its limits; photonic and optical limits; Landauer's limit; analog and analog accuracy |

Lesson text lives in `_src/20a_unit1.html` to `_src/21e_unit6.html`. Check
edits with `node tools/check_lessons.mjs`.

## Running locally

Serve the generated page (needed for the vendored Three.js modules):

```bash
PORT=8791 python3 server.py
# then open http://127.0.0.1:8791/
```

## Specs and sources

Every hardware figure in the data sheets is a published specification with a
named example and a link to its source. Anything computed by the page itself
(flow rates, bandwidth meters, utilization, timings) is labeled **SIMULATED**.
Maker-published figures in the comparison table are labeled **PUBLISHED**.

## Editing

`index.html` is generated. Edit the parts in `_src/` and rebuild:

```bash
python3 _src/build.py
```

## Tests

```bash
npm install
npx playwright-core install chromium
npm test
```

The smoke test opens every scene and lesson, checks that the teaching program
stores 12 at address 20, checks that Starve the CPU raises stall above 4%,
and checks that texture counts stay flat across scene switches.

## Deploying

Push to `main`. Railway builds and serves `server.py` (see `Procfile` and
`railpack.json`) and binds the port in `$PORT`.
