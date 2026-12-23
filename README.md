# FEEE Virtual Lab (FIC 120L) — SRM University AP

Interactive virtual hardware laboratory for **Foundations of Electrical and Electronics Engineering (FIC 120L)**, built with a declarative component registry, Union-Find netlist engine, Modified Nodal Analysis (MNA) + Newton-Raphson non-linear solver, time-stepped transient AC/rectifier solver, Virtual Dual-Trace CRO, and two-stage role-based verification.

## Experiments Covered (All 13)
1. Introduction to Electrical Lab (Trainer Kits & Digital Multimeter)
2. Affirmation of Ohm's Law
3. Affirmation of Kirchhoff's Voltage Law (KVL)
4. Affirmation of Kirchhoff's Current Law (KCL)
5. Affirmation of Superposition Theorem
6. Affirmation of Thevenin's Theorem
7. Introduction to Electronics Lab, Resistor Color Code & Breadboard
8. V-I Characteristics of PN Junction Diode (1N4007)
9. Design of Half-Wave Rectifier (with 4.7 µF & 100 µF Filters)
10. Design of Full-Wave Center-Tapped Rectifier (with 4.7 µF & 100 µF Filters)
11. Application of PN Junction Diode (Positive & Negative Series Clippers)
12. BJT Common-Emitter I-V Characteristics (BC107)
13. Study of Cathode Ray Oscilloscope (CRO)

## Local Development & Testing
```bash
npm install
npm test        # Run Vitest verification suite across all 13 experiments
npm run dev     # Start local Vite dev server at http://localhost:5173
npm run build   # Build production static bundle into ./dist
```

## Deploy to Render
1. Push this repository to GitHub.
2. In Render, click **New + → Blueprint** (uses `render.yaml`) or **New + → Static Site**:
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
