# CPU · GPU · Data Center

An interactive 3D simulation of how a computer works — from the parts on a
motherboard, through the von Neumann instruction cycle, to the GPU data
centers that train and serve large language models.

**Live:** see the Railway project `CPU-GPU-DC` (service `web`).

Built with Three.js (loaded from a CDN); no build step is required to run it.

## Scenes

| Tab | What it shows |
|---|---|
| **The computer** (Phase 1) | A desktop motherboard. Every part is a separate labeled 3D object: CPU, RAM, GPU + VRAM, NVMe/SATA/HDD storage, power supply and voltage regulators, cooling, I/O, chipset, and the buses carrying animated data packets. Click a part for its data sheet. |
| **Von Neumann cycle** (Phase 2) | A 5-instruction program (`R1 ← 5`, `R2 ← 7`, `R3 ← R1 + R2`, `mem[20] ← R3`, `HALT`) stepped through fetch → decode → execute → write-back. Play / Step / Back / Reset, speed slider, live register and memory panel, a Harvard-architecture toggle, and the von Neumann bottleneck ("Starve the CPU"). |
| **Data center** | A hall of racks (rack → row → hall), with power, cooling and network fabric. Four modes: Overview, Inference (a prompt answered token by token), Training (forward pass, backpropagation, gradient all-reduce across GPU nodes), and Power & cooling. |

Phase 3 (post-classical computing: neuromorphic, in-memory, quantum, photonic,
reversible/thermodynamic, analog, and a comparison dashboard) is planned for a
second release.

## Running locally

The page is a single self-contained `index.html`. You can open it directly in a
browser, or serve it:

```powershell
$env:PORT=8791; python server.py
# then open http://127.0.0.1:8791/
```

## Specs and sources

Every hardware figure in the data sheets is a published specification with a
named example and a link to its source. Anything computed by the page itself
(flow rates, bandwidth meters, utilization, timings) is labeled **SIMULATED**.

## Editing

`index.html` is generated. Edit the parts in `_src/` and rebuild:

```powershell
python _src/build.py
```

## Deploying

Push to `main`. Railway builds and serves `server.py` (see `Procfile` and
`railpack.json`) and binds the port in `$PORT`.
