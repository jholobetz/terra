# 12 Dual-Lens Interactive Axiom Stages — Post-Rollout Audit & Cleanup Specification

> **Document Status**: Completed & Verified (All 12 Stages Refined; Full-View `≥ 768px` Mandate Codified)  
> **Audit & Completion Date**: 2026-12-20  
> **Scope**: All 12 Topic Hub Dual-Lens Interactive Axiom Stages (`/physics/topic/<slug>`)  
> **Target Files**: [`app/views/physics/topic.php`](../app/views/physics/topic.php), [`public/js/topic_constellation.js`](../public/js/topic_constellation.js), [`public/css/topic_constellation.css`](../public/css/topic_constellation.css), [`tests/php/run_php_tests.php`](../tests/php/run_php_tests.php)  
> **Governing References**: [`docs/conventions.md`](../docs/conventions.md), [`docs/universal_ui_theme.md`](../docs/universal_ui_theme.md), [`docs/mandate.md`](../docs/mandate.md)

---

## 1. Executive Summary & Verified Baselines

Following the rollout and production deployment (`7cdbfcf71`) of all 12 panoramic (`1312 × 304`) `60fps` Dual-Lens Interactive Axiom stages, a full line-by-line physics, numerical stability, responsive geometry, and pointer-interaction audit was performed across all three strata:
- **Stratum 01**: `#01` Classical Mechanics, `#02` Electromagnetism, `#03` Fluid Dynamics & Nonlinear Systems, `#04` Thermodynamics & Statistical Mechanics
- **Stratum 02**: `#05` Quantum Physics, `#06` Condensed Matter Physics, `#07` The Standard Model, `#08` Theoretical Physics
- **Stratum 03**: `#09` Relativity, `#10` Astrophysics and Cosmology, `#11` Mathematical Methods in Physics, `#12` Philosophy of Physics

### What Verified 100% Clean
1. **1:1 Formula & Security Parity**: All 12 `$playableConfigs[$slug]['formula_id']` and `'latex'` entries in [`app/views/physics/topic.php`](../app/views/physics/topic.php) resolve 1:1 to live canonical shard cards (`38 / 38` PHP unit tests, `1,718` assertions), with zero CSP-violating inline `onclick=` attributes.
2. **Lifecycle & Animation Hygiene**: `requestAnimationFrame` properly cancels on `resizeCanvas()`, pauses when scrolled off-screen via `IntersectionObserver` (`threshold: 0.05`), and suspends when backgrounded via `document.hidden`.
3. **Core Governing Formulations**:
   - East-Coast `(-, +, +, +)` metric invariance ($ds^2 = -c^2 dt^2 + dx^2$) and oblique Lorentz projections in `#09 Relativity`.
   - Exact arithmetic-geometric mean (AGM) complete elliptic integrals $K(k)$ for both libration ($E < 1$) and rotation ($E > 1$) periods in `#01 Classical Mechanics`.
   - Exact 3D hard-sphere elastic collision kinematics (relaxing mono-energetic shells to 3D Maxwell–Boltzmann $v^2 e^{-mv^2/2k_BT}$ rather than 2D $v e^{-mv^2/2k_BT}$) in `#04 Thermodynamics`.
   - Exact quadratic gravitational variational excess action $\Delta S(\eta_1, \eta_2) = \kappa(\eta_1^2 + 4\eta_2^2)$ and stationary-phase $-\pi/4$ rotation in `#08 Theoretical Physics`.
   - Exact 256-sample midpoint Fourier quadrature, horizontal epicycle-to-waveform laser projection, and Parseval $L^2$ energy identity in `#11 Mathematical Methods`.
   - Exact optimal local hidden-variable ($\lambda$) triangle-wave correlation integral $E_{\text{LHV}}(\Delta\theta) = 1 - \frac{4}{\pi}\min(\Delta\theta \bmod \pi, \pi - (\Delta\theta \bmod \pi))$ yielding the flat-topped $|S_{\text{LHV}}(\theta)| = 2.000$ Bell ceiling across $[0^\circ, 30^\circ] \cup [60^\circ, 90^\circ]$ in `#12 Philosophy of Physics`.

---

## 2. Cross-Cutting UI, Responsive & Interaction Bugs (Affecting Multiple/All Hubs)

### C1. Desktop `#playable-canvas-hint` Overlay Pill Occludes Right-Lens Bottom Labels (`W > 900px`, All 12 Hubs)
- **Location**: [`app/views/physics/topic.php`](../app/views/physics/topic.php) (canvas hint `<span>`), [`public/css/topic_constellation.css`](../public/css/topic_constellation.css) (`.ps-canvas-hint`: `position: absolute; right: 12px; bottom: 9px;`, hidden only below `900px`).
- **Mechanism**: On desktop (`W > 900px`), the 85–115 character hint pill is `~440–580 px` wide and `~22 px` tall, occupying `x ∈ [W - 580, W - 12]`, `y ∈ [H - 31, H - 9]` directly over the bottom of the Right Lens. Every Dual-Lens renderer draws critical Right-Lens readouts, gauges, or axis labels in that exact rectangle:
  - `#01 Classical`: `+π (Saddle)` axis label (`y = H - 8`).
  - `#02 Electromagnetism`: Entire boundary flux cancellation summary strip (`Φ_out`, `Φ_in`, `Net = +1.00 q₁/ε₀` at `y = H - 15`).
  - `#03 Fluids`: Mini supercritical Hopf bifurcation gauge, `Re_c = 47`, and `Limit Cycle |C_L|` (`y = H - 24 .. H - 10`).
  - `#04 Thermodynamics`: `Entropy S / Nk_B = ...` (`y = H - 12`) and `Speed v (m/s) →`.
  - `#05 Quantum`: Complementarity summary `Visibility V = ... · Path Info D = ...` (`y = H - 10`).
  - `#06 Condensed Matter`: Brillouin Zone & DOS x-axis labels `−π/a`, `0`, `+π/a`, `Van Hove` (`y = H - 10`).
  - `#07 Standard Model`: GeV mass spectrum bar labels `γ`, `W±`, `Z⁰`, `H⁰`, `t` (`y = H - 10`).
  - `#08 Theoretical`: Action Bowl caption `δS = 0 (Euler–Lagrange Minimum)` (`y = H - 7`).
  - `#09 Relativity`: `Drag Event E(x, ct): Timelike (ds² < 0) vs Spacelike...` (`y = H - 10`).
  - `#10 Astrophysics`: `Scrub Epoch: t = ... Gyr · Cosmic Time →` (`y = H - 10`).
  - `#11 Mathematical Methods`: Spectral baseline and all harmonic frequency labels `1ω..31ω` (`y = H - 8`).
  - `#12 Philosophy`: Analyzer degree ticks (`0°..90°`) and `Live Coincidence Tally (... pairs): |S_exp| = ...` (`y = H - 8`).
- **Required Fix**: Remove `position: absolute` canvas overlay occlusion by placing `#playable-canvas-hint` in a dedicated non-overlapping micro-bar right below `.ps-playable-visual` (or right-aligned above/below the slider header) so **zero `<canvas>` pixels are ever covered at any viewport width**.

### C2. Desktop Proportional Landmark Stop Button Collisions (`W = 901..1360px`, 7 of 12 Hubs)
- **Location**: [`app/views/physics/topic.php`](../app/views/physics/topic.php) (`--stop-pct`), [`public/css/topic_constellation.css`](../public/css/topic_constellation.css) (`.ps-scale-stops`, `.ps-scale-stop`).
- **Mechanism**: Above `900px`, `.ps-scale-stop` uses `position: absolute; left: var(--stop-pct); transform: translateX(-50%); white-space: nowrap`, with `:first-child { transform: translateX(0); }` and `:last-child { transform: translateX(-100%); }`. Because labels are `145–205 px` wide (`11%–22%` of track width), stops clustered near one end—or `:last-child` stops located at `< 90%`—physically overlap each other on desktop:
  1. **`#03 Fluids`** (`min = 5, max = 280`): Stops 1, 2, and 3 sit at `1.09%`, `9.82%`, and `18.18%` — a **3-way button pile-up** across all desktop widths (`901px–1440px+`).
  2. **`#01 Classical`** (`min = -1.00, max = 1.80`): Stop 3 is centered at `71.29%` while Stop 4 (`1.45`, `:last-child` with `translateX(-100%)`) extends leftward from `87.50%`, colliding directly over Stop 3.
  3. **`#04 Thermodynamics`** (`min = 0.7071, max = 34.6410`): Stop 1 (`0.55%`) and Stop 2 (`11.74%`) collide for `W = 901..1120px`.
  4. **`#06 Condensed Matter`** (`min = 0.00, max = 1.25`): Stop 1 (`0.00%`) and Stop 2 (`14.40%`) collide across desktop widths.
  5. **`#08 Theoretical`** (`min = 0.05, max = 1.50`): Stop 1 (`0.69%`) and Stop 2 (`14.48%`) collide across desktop widths.
  6. **`#09 Relativity`** (`min = 0.00, max = 0.99`): Stop 3 (`87.47%`) and Stop 4 (`99.49%`, `translateX(-100%)`) collide across desktop widths.
  7. **`#11 Mathematical Methods`** (`min = 1, max = 35`): Stop 1 (`0.00%`) and Stop 2 (`11.76%`) collide across desktop widths.
- **Required Fix**: Replace raw overlapping `position: absolute` button text with either:
  - A **collision-free 4-column / flex landmark strip** (with subtle tick markers on the slider rail at the exact `--stop-pct` positions, while the 4 clickable preset pills distribute cleanly without overlap), OR
  - A client/CSS non-overlapping layout so all 4 preset labels are guaranteed `≥ 8 px` horizontal separation at every viewport width from `320px` to `2560px`.

### C3. Mobile & Narrow-Viewport Right-Lens Crush & Header-Button Collisions (`W = 340..750px`, All 12 Hubs)
- **Location**: Every `get*Layout()` helper in [`public/js/topic_constellation.js`](../public/js/topic_constellation.js).
- **Mechanism**:
  1. Hardcoded pixel floors on `splitX` (`Math.max(255..305, ...)`) leave only **`15–66 px`** for the entire Right Lens on mobile viewports (`W ≈ 343..390 px`), while inner Right-Lens plot widths enforce `Math.max(85..180, ...)`. As a result, Right-Lens curves, axes, and top-right buttons either invert (`bzRight < bzLeft`, `trackX1 < trackX0`), cross backward across `splitX` into the Left Lens, or clip `40–150 px` off the right edge of the `<canvas>`.
  2. On tablet/narrow-desktop widths (`W = 520..760px`), 230–315 px uppercase lens titles collide with top-corner interactive pill buttons (`☀ Pump hν`, `⚡ Perch at φ = 0`, `▶ Sync c-Race`, `↺ Relax to δS = 0`, `⚡ Bow/Stern Flash`, `⊙ Lock Today a=1`, `✎ Draw on Wave`, `⚛ Quantum Singlet ⇄`).
- **Required Fix**:
  - Replace hardcoded `Math.max(295..305, ...)` floors on `splitX` with responsive proportional bounds (or stack Top Lens / Bottom Lens vertically when `W < 560px` with an increased mobile `.ps-playable-visual` height such as `420px`, which gives *both* lenses full `W - 32px` width on phones!).
  - Truncate or switch lens headers to compact titles whenever available header space left of an action pill is `< 240 px`.

### C4. Vertical Touch Drag Canceled by `touch-action: pan-y`
- **Location**: [`public/css/topic_constellation.css`](../public/css/topic_constellation.css) (`.playable-axiom-canvas { touch-action: pan-y; }`).
- **Mechanism**: Per the W3C Pointer Events specification, `setPointerCapture` does not suppress browser scroll gestures permitted by `touch-action`. On touchscreens, any vertical drag (`> 8 px`) on 2D handles (pendulum bob & phase space, EM charges & `∂Ω`, fluid cylinder & dye, double-slit jaws, 3D Mexican-Hat ball, variational trial path & endpoint `B`, Minkowski event `E`, Fourier freehand wave sketcher & spectral bars, Bob's polarizer dial) triggers page scrolling and fires `pointercancel`.
- **Required Fix**: Set `touch-action: none;` on `.playable-axiom-canvas.is-direct-stage` (or dynamically when hovering/touching interactive regions; on mobile users can scroll smoothly via the surrounding control deck and page margins).

### C5. `prefers-reduced-motion: reduce` Interactive State Updates & Dead Code Hygiene
- **Location**: [`public/js/topic_constellation.js`](../public/js/topic_constellation.js).
- **Findings**:
  1. When `prefersReduced` is `true`, `dt = 0` causes early returns before slider-change reaction logic in `#05 Quantum` (`paramDelta` phosphor hit regeneration), `#07 Standard Model` (Higgs ball equilibrium placement when $\mu^2$ changes sign), and `#08 Theoretical` (`↺ Relax to δS = 0` snap button, which should snap immediately when `prefersReduced` is active).
  2. `syncSliderAndTelemetryOnly` leaves `targetVal` unquantized (can display `−0.000` on `step = 0.005`), and `classical-mechanics` in `topic.php` omits `'default_display' => '+0.985'` (causing SSR `0.985` to jump to `+0.985` on JS load).
  3. Dead function `renderQuantumTelemetry(ratio)` (lines `7354–7363`), unused variable `armSpan` in `renderPhilosophy`, and unused property `fluidsSim.shedPhase` have zero call sites and should be removed.

---

## 3. Hub-by-Hub Physics, Math & Interaction Audit Findings

### Hub `#01` — Classical Mechanics (`classical-mechanics`)
1. **Stale Release Velocity When Holding Bob Stationary (`finishClassicalDrag`)**:
   - `dragAngVel` updates only during `pointermove` events with `4 < dtMs < 120`. Dragging quickly and then holding the bob completely still for `> 120 ms` before releasing leaves stale `dragAngVel > 0.55`, throwing the bob instead of releasing it from rest ($p = 0$).
   - *Fix*: Decay/zero `dragAngVel` in `finishClassicalDrag` whenever `performance.now() - classicalSim.lastDragTime > 120`.
2. **Stop `#3` Step-Quantization Mismatch (`topic.php`)**:
   - Slider `step="0.005"` quantizes Stop `#3` (`val => '0.996'`, labeled `+1.00 Knife-Edge Separatrix`) to `0.995` (`+0.995` readout). Also, exact `eVal === 1.000` falls through `eVal < 1.0` into the rotation branch (`p_apex = 0.00`).
   - *Fix*: Align Stop `#3` value/label cleanly (`val => '0.995'` or `'1.000'` with explicit separatrix handling at `|eVal - 1.0| <= 0.002`).
3. **Liouville Polygon Chordal Area Drift (`LIOUVILLE_VERTS = 36`)**:
   - Near the separatrix, a 36-vertex straight-edged polygon develops `3%–7%` chordal area deficit on long curved crescents (`ΔA -4.2%` displayed right beside `Liouville Phase Area`), visually contradicting Liouville's theorem despite `< 0.001%` true RK4 drift.
   - *Fix*: Increase `LIOUVILLE_VERTS` to `108` so displayed `ΔA` remains `0.0%`, sync `smoothVal = targetVal` when reseeding orbits so the active contour matches the moving state dot immediately, and guard near-pivot clicks (`r < 8 px`).

---

### Hub `#02` — Electromagnetism (`electromagnetism`)
1. **Gauss Flux Topological Quantization Leak Near Boundary $\partial\Omega$ (`computeEmGaussProfile`)**:
   - Evaluating `evalPlanarEmField(..., eps2 = 2.25)` ($\epsilon = 1.5\text{ px}$) along the 180-point Gaussian loop smears each point charge into a Lorentzian cloud $\nabla\cdot\mathbf{E} \propto \frac{2\epsilon^2}{(r^2+\epsilon^2)^2}$. Dragging `+q₁` within `1–4 px` inside $\partial\Omega$ displays `Enclosed in ∂Ω: +q₁` while `Gauss Flux ∮E·dA` drops to `+0.52..+0.65 q₁/ε₀` (and reads `+0.10..+0.45` just outside $\partial\Omega$ while saying `None (Vacuum)`), contradicting topological step invariance.
   - *Fix*: Use micro-softening (`eps2 = 1e-4` with adaptive 360-point quadrature, and reconcile `fluxNet` with exact analytical enclosed residue `(enc1 ? 1 : 0) + (enc2 ? q2 : 0)` when $|d - R| > 0.5\text{ px}$) so net flux steps cleanly at $\partial\Omega$, and skip `p2` hit-testing when `|q₂| < 0.02` (`Coulomb Monopole`).

---

### Hub `#03` — Fluid Dynamics & Nonlinear Systems (`fluids-nonlinear`)
1. **Inverted Vortex Circulation Handedness in Screen Coordinates (`evalFluidStreamfunction`, `stepFluidsPhysics`)**:
   - Because HTML5 Canvas $+y$ points **downward**, `u = +∂ψ/∂y` and `v = -∂ψ/∂x` cause a negative streamfunction core ($\psi < 0$) to rotate **counter-clockwise** on screen (leftward at smaller $y$, rightward at larger $y$) — opposite to the code comments (`// Top clockwise eddy (ψ < 0)`).
   - Both the attached Föppl twin eddies (`Re ≤ 47`) and the shed von Kármán vortices (`Re > 47`) spin backwards, producing a forward $+u$ jet along the wake centerline behind the cylinder instead of physical upstream reverse recirculation!
   - *Fix*: Flip the streamfunction sign for both attached Föppl eddies (`+= amp` on top `dyTop`, `-= amp` on bottom `dyBot`) and shed vortices (`const sign = isTop ? 1 : -1;`), add a stagnation/upstream step guard in the background streamline drawer, and ignore pointer capture on clicks over the non-interactive Right Lens (`x > lay.splitX`).

---

### Hub `#04` — Thermodynamics & Statistical Mechanics (`thermodynamics-statistical-mechanics`)
1. **Permanent Kinetic Energy Freeze When Heating Out of BEC (`stepThermoPhysics` vs. `smoothVal`)**:
   - Jumping from `0.8 K BEC` to `22 K de Broglie` calls `rescaleThermoTemperature(22)` once in `onParamInput`, while `drawFrame` feeds lagging `smoothVal` (`T ≈ 3.5 K < T_c = 12 K`) into `stepThermoPhysics` for ~4 frames, overwriting 84% of molecules (`0..113`) back down to `~1.26 K` zero-point speed and leaving the empirical histogram permanently collapsed near $v \approx 0$ after `smoothVal` passes $12\text{ K}$!
   - *Fix*: Drive `stepThermoPhysics` with `thermoKelvinFromSlider(targetVal)` (or re-thermalize condensate particles as `nCond` decreases across frames).
2. **Sackur–Tetrode Double-Counted Volume Breaks Isentropic Adiabatic Piston ($\Delta S \neq 0$) (`thermoThirdLawEntropy`)**:
   - Line `2952` computes `sAtTc + 1.5 * Math.log(T / Tc) + 0.35 * Math.log(relVol)`. Because `Tc = 12 * relVol^{-2/3}` *already* incorporates volume, `1.5 * ln(T / Tc) = 1.5 ln(T/12) + 1.0 ln(relVol)` is already the exact 3D monatomic Sackur–Tetrode entropy! The extra `+ 0.35 * ln(relVol)` makes displayed entropy change by `±0.38` during reversible adiabatic piston compression ($TV^{2/3} = \text{const}$) and creates a jump discontinuity at $T = T_c(V)$ whenever `relVol ≠ 1`.
   - *Fix*: Remove `+ 0.35 * Math.log(relVol)` so $S(T, V)$ is $C^0$-continuous at $T_c(V)$ and strictly invariant ($\Delta S = 0.00$) under adiabatic piston work.
3. **Right-Edge Histogram Overflow Spike at `1050–1200 K` (`computeRawThermoHistogram`)**:
   - Clamping `Math.min(THERMO_BINS - 1, ...)` dumps all ~10% of molecules with $u > 3.50$ (`> 1477 m/s`) into bin 35, producing an artificial `5×` spike at the right border.
   - *Fix*: Skip out-of-range tail particles (`if (u >= THERMO_U_MAX) continue;`) while retaining total normalization `n * du`.

---

### Hub `#05` — Quantum Physics (`quantum-physics`)
1. **`3.6×` Empirical Histogram vs. Analytical Born Curve `P(y)` Mismatch at `100% Which-Way Collapse`**:
   - `histSmooth` is normalized to unit integral ($\int_0^1 h(v)\,dv = 1$), whereas `evalDoubleSlitComponents` uses peak-normalized Gaussians ($P_i(y_i) = 1$) whose area shrinks by $3.4\times$ as `sigma` narrows from `sigmaWave` to `sigmaBallistic` — compounded by an extra `* 0.72` standard-deviation factor for $D > 0.96$ in `sampleDoubleSlitHit`. At `D = 100%`, empirical histogram bars stick out **$3.6\times$ wider** than the theoretical curve $P(y)$!
   - *Fix*: Normalize `evalDoubleSlitComponents` to unit integral over `[topY, botY]` (matching `histSmooth` 1:1 across all $D \in [0, 1]$ and slit spacings $d$) and remove the spurious `* 0.72` factor in `sampleDoubleSlitHit`.
2. **Huygens Wavefield Origin Offset (`renderQuantumWaveField`)**:
   - Replace `Math.hypot(dx + 8, dy1)` with `Math.hypot(dx, dy1)` so cylindrical wavelets originate directly at the slit apertures (`slitX`) rather than `8 px` upstream.

---

### Hub `#06` — Condensed Matter Physics (`condensed-matter`)
1. **$\pi/2$ Spatial Phase Error in Crystal Potential $V(x)$ vs. Peierls Dimers & $|\psi_-(x)|^2$ (`renderCondensedMatter`)**:
   - At $k = \pi/a$, the lower-energy bonding valence standing wave $|\psi_-(x)|^2 = \sin^2(\pi x/a)$ rightly peaks at the A–B dimer centers $u_{\text{cell}} = c + 0.5$. However, `V(x)` (`line 4826`) uses `-0.52 * cos(4π u) - 0.72 * Δ * sin(2π u)`, which places an **upward potential barrier** at $u_{\text{cell}} = c + 0.5$ and turns Ion A into a repulsive hill and Ion B into an attractive well!
   - *Fix*: Form $V(x)$ from attractive ionic potential wells centered at the live dimerized sublattice coordinates $u_A = 0.25 + \delta_{\text{dimer}}$ and $u_B = 0.75 - \delta_{\text{dimer}}$ (symmetric `-cos(2π u)` Peierls harmonic) so the bonding potential trough at $u_{\text{cell}} = 0.5$ visibly deepens right beneath $|\psi_-(x)|^2$ as $\Delta/t$ grows.
2. **Photo-Excited Carriers Climbing Uphill Across $k = 0$**:
   - `p.kU += dt * 0.14` drives photo-carriers across $k = 0$ (the conduction band *maximum* $E_+ = +\sqrt{4t^2 + \Delta^2}$, $+2t$ uphill!).
   - *Fix*: Relax photo-carriers intraband toward the zone-edge valleys $|k| \to \pi/a$ ($E_+ = +\Delta$), suppress sub-gap Lorentzian tail leakage inside $|E| < \Delta$ in `evalCondensedDos`, and gate valence-hole recombination flashes when $\Delta < 0.03$ (gapless metal).

---

### Hub `#07` — The Standard Model (`standard-model`)
1. **Divergent Fixed-Point Iteration in `unprojectHiggsPointer` on Steep Quartic Rim**:
   - The 3-step fixed-point loop `uZ = (sy - hatCy + V(r)*scaleV) / (scaleR*tiltY)` has Jacobian $|g'(u_Z)| \approx 4.6\text{–}7.6 > 1$ on the upper quartic wall ($V > 0$), causing wild vertical ping-pong jitter and erratic flick velocities when dragging near the brim.
   - *Fix*: Replace the fixed-point iteration with a 14-step monotonic 1D bisection / damped Newton solve for `uZ` on $[-r_{\text{max}}, +r_{\text{max}}]$, and lift `hatCy` slightly (`0.515 * H`) so the $\mu^2 = -1.40$ front trough never grazes the bottom caption.
2. **Massive Tau Lepton (`τ⁻`) Rounding to `"1.00 c"` & Symmetric-Phase Scalar Mass Telemetry**:
   - With `pRef = 18 GeV` and `m_τ = 1.78 GeV`, $\beta_\tau = 0.99514\,c$ rounds via `.toFixed(2)` to `"1.00 c"` (indistinguishable from the massless photon $\gamma$). Lower `pRef` for $\tau^-$ (e.g. `5 GeV` $\implies 0.94\,c$ at $v = 246\text{ GeV}$) and guard `< 0.9999` from printing `"1.00 c"`.
   - In telemetry for $\mu^2 > 0$, refine `(All m = 0)` to `(Gauge & Fermion m = 0)` since the unbroken Higgs scalar doublet itself has positive quadratic curvature $m_\Phi = \sqrt{\mu^2} > 0$.

---

### Hub `#08` — Theoretical Physics (`theoretical-physics`)
1. **Radial $(\eta_1, \eta_2)$ Clamp & Action-Bowl Rim Detachment**:
   - Off-center Left-Lens drags allow $\eta_{\text{eq}} = \sqrt{\eta_1^2 + 4\eta_2^2} = 1.23 > \text{TP\_ETA\_LIM} (1.12)$, clamping `bowlDotX` at the horizontal rim while `bowlDotY` floats above the parabola (and desyncing the Cornu endpoint tangent).
   - *Fix*: Clamp $\sqrt{\eta_1^2 + 4\eta_2^2} \le \text{TP\_ETA\_LIM}$ radially, solve `trialEta` after accounting for `trialEta2` so the dragged path passes through the cursor, clip the Left-Lens arena so extreme `yBFrac` + `trialEta` curves cannot overdraw the top header, use analytical tangents (skipping sub-6px outer spiral curls) for Cornu ticks at low $\hbar$, and anchor `K(b, a)` near the vector arrowhead away from the central $(\eta = 0)$ Fresnel crossover.

---

### Hub `#09` — Relativity (`relativity`)
1. **High-$\beta$ (`0.866 c`, `0.985 c`) Minkowski Simultaneity Ray Clamping Bug**:
   - `ctBow = Math.min(ctTop, ctEmit + ...)` truncates `ctBow` at `1.60`: at $\beta = 0.866$, the chord `(xStern, ctStern) → (xBow, ctBow)` loses its parallel slope $\beta$ to $x'$; at $\beta = 0.985$ ($\gamma = 5.80$), `ctEmit = 2.03 > 1.60` puts the emission vertex off-plot and makes `ctBow - ctEmit = -0.43 < 0` (sending the forward ray **backward in time**!).
   - *Fix*: Emit the Minkowski simultaneity diagram rays from a bounded lower vertex (e.g. `ctEmit = 0.22`, `xEmit = 0.22 * β`) with exact unclamped `1 - β` intersections (relying on the active `ctx.clip()` region) so the reflection chord retains exact slope $\beta$ parallel to $x'$ across all $v/c \in [0, 0.99]$.
2. **Left-Lens Simultaneity Flash Premature Abort on Ship Track Wrap**:
   - At $\beta = 0.985$, the forward photon requires `~3.9 s` / `723 px` to catch the receding bow, so vessel track wraparound (`shipU > 1.0`, `simPulse = null`) and the `3.6 s` timeout kill the pulse before `② Bow Hit` can ever flash!
   - *Fix*: Reset `shipU` cleanly to the left entry gate when firing `⚡ Bow/Stern Flash` at high $\beta$ (or scale pulse speed/cabin width consistently with `smoothVal`) and extend pulse lifetime until `bowHit.tLab + 1.2 s` so both `① Stern Hit` and `② Bow Hit (Late!)` complete reliably even at `0.985 c`. Separate tight hover hit-testing from drag fallback.

---

### Hub `#10` — Astrophysics and Cosmology (`astrophysics`)
1. **CRITICAL — Conformal-Time Regularization of `integrateFriedmannCurve(omL)`**:
   - Integrating $\frac{d^2a}{d\tau^2} = -\frac{\Omega_m}{2a^2} + \Omega_\Lambda a$ with fixed $\Delta\tau = 0.014$ from $a_0 = 0.04$ ($\ddot{a}_0 = -96.85$ at $\Omega_\Lambda = 0.69$, $-312.5$ at $\Omega_\Lambda = 0.00$) loses $\Delta\mathcal{H} \approx -1.04$ on steps 0–3, causing **our default `0.69 ΛCDM` universe (and `0.00` Matter-Only reference) to falsely halt and recollapse into a fake Big Crunch at $a \approx 0.32$**, breaking `todayTau` and the **`⊙ Lock Today a=1`** button!
   - *Exact Mathematical Fix*: Integrate in **conformal time $d\eta = d\tau / a$**:
     $$\left(\frac{da}{d\eta}\right)^2 = \Omega_m a + \Omega_\Lambda a^4 \implies \frac{d^2 a}{d\eta^2} = \frac{\Omega_m}{2} + 2\Omega_\Lambda a^3, \qquad \frac{d\tau}{d\eta} = a$$
     The $1/a^2$ singularity disappears **identically** (replaced by a smooth cubic polynomial regular at $a = 0$), reproducing exact $\Lambda\text{CDM}$ acceleration ($t_0 = 13.8\text{ Gyr}$ at $a = 1$, inflection $a_{\text{acc}} = 0.608$), exact Einstein–de Sitter $a \propto t^{2/3}$ at $\Omega_\Lambda = 0$, and exact Big Crunch turnaround $a_{\max} = 1.631$ at $\Omega_\Lambda = -0.30$ to `< 10⁻⁵` accuracy!
2. **Paused-Epoch Supernova Redshift Lookback (`z = +0.00` Bug)**:
   - When `autoPlay === false` (e.g. locked at `Today a = 1`), compute `aEmit` from lightcone lookback time $\Delta\tau_{\text{lookback}} \propto r_{\text{comov}}$ along `curve` (and interpolate $a(u_{\text{prog}})$ from $a_{\text{emit}} \to a_{\text{obs}}$ during flight) so distant galaxies show true cosmological redshift $1 + z = a_{\text{obs}} / a_{\text{emit}} > 1$ even when cosmic time is paused at $a = 1$. Cache integrated curves by `omL`.

---

### Hub `#11` — Mathematical Methods in Physics (`mathematical-methods`)
1. **Exact `N = 35` Wilbraham–Gibbs Horn Evaluation (`+7.66%` Shown Instead of `+8.95%`)**:
   - Sampling 360 points over $[0, 2\pi]$ puts only 2.57 grid points across the narrow `N = 35` Gibbs lobe ($x_{35} = \pi/70$), causing `peakVal` to miss the horn apex and print `Gibbs +7.66% jump` right on the `N = 35 Gibbs Limit (~8.95%)` preset!
   - *Fix*: In `'square'` mode, evaluate the exact analytical extremum $x_{\text{peak}} = \frac{\pi}{2N}$ directly via `evalMathPartialSum(Math.PI / (2 * nTerms), 0, modes)` (which converges smoothly and monotonically to **`+8.95%`**) and raise `nPlot` from `360` to `720` so the rendered curve reaches the exact horn apex.
2. **Consistent Harmonic Bar Frequencies (`1ω..16ω`) When Dragging From `'square'` Mode**:
   - Display consistent `1ω..16ω` harmonic slots (showing the odd harmonics populated and even harmonics at `0` in `'square'` mode, or keep odd-index mapping consistent with the clicked bar's `kFreq`) so grabbing the `3ω` bar edits `3ω` directly without shifting bar labels underneath the cursor. Also accumulate `tipX, tipY` before `if (rPx < 0.25) continue` so the laser matches `f_N(θ)` to machine precision.

---

### Hub `#12` — Philosophy of Physics (`philosophy-of-physics`)
1. **Bell State Nomenclature Consistency (`|Φ⁺⟩` vs. `"Singlet"`)**:
   - Sampling $P(B = A) = \cos^2(\Delta\theta)$ ($E(\Delta\theta) = +\cos(2\Delta\theta)$, parallel alignment at $0^\circ$) models the symmetric entangled **Bell state $|\Phi^+\rangle = \frac{1}{\sqrt{2}}(|HH\rangle + |VV\rangle)$**, whereas "Singlet" strictly denotes the antisymmetric state $|\Psi^-\rangle$ ($E = -\cos(2\Delta\theta)$).
   - *Fix*: Harmonize all UI/telemetry labels to **`Entangled Bell State |Φ⁺⟩`** (`⚛ Entangled |Φ⁺⟩ ⇄` button, telemetry `Entangled Bell State |Φ⁺⟩`, and `topic.php` hint).
2. **Stray Dashed Canvas Subpath & Empirical Decay Guard**:
   - Insert `ctx.stroke(); ctx.beginPath();` before `ctx.arc(lay.aliceX, ...)` in `renderPhilosophy` so Canvas does not connect `(bobX - dialR, benchMidY)` diagonally across the EPR crystal to Alice's light-cone arc.
   - Guard `resetPhilEmpiricalStats(true)` inside `onParamInput` behind `if (Math.abs(clamped - prevTargetVal) > 1e-6)` so holding the pointer steady during a polarizer drag does not decay empirical coincidence counts, and tighten hover hit-testing around Bob's dial, the EPR crystal, and the toggle button.

---

## 4. Staged Implementation & Verification Plan

### Pass 1 — Cross-Cutting Layout/CSS Harness + Strata 01 & 02 (`#01` – `#08`)
1. Relocate `#playable-canvas-hint` out of the absolute bottom-right canvas overlay (`C1`).
2. Make `.ps-scale-stops` 100% collision-free across all desktop and mobile widths (`C2`).
3. Implement responsive narrow/mobile Dual-Lens layout (stacked Top/Bottom lenses or proportional `splitX` for `W < 560px` + compact header labels) and `touch-action: none` on `.is-direct-stage` (`C3`, `C4`, `C5`).
4. Apply all Hub `#01` – `#08` physics, numerical, and interaction fixes (`#01` bob release & 108-pt Liouville; `#02` crisp $\partial\Omega$ Gauss step; `#03` physical vortex handedness; `#04` BEC-to-thermal rescale, exact isentropic Sackur–Tetrode entropy & tail bin fix; `#05` unit-area Born `P(y)` parity; `#06` symmetric dimer potential $V(x)$ & valley relaxation; `#07` bisection 3D unprojection & $\tau^-$ speed; `#08` radial $\eta$ clamp, Left-Lens clip & Cornu ticks).

### Pass 2 — Stratum 03 (`#09` – `#12`) + Full Regression Gate
1. Apply `#09 Relativity` high-$\beta$ Minkowski simultaneity & Left-Lens flash wrap fix.
2. Apply `#10 Astrophysics` **conformal-time Friedmann integrator** ($d\eta = d\tau / a$) + paused-epoch lightcone redshift lookback & curve caching.
3. Apply `#11 Mathematical Methods` exact $x_{\text{peak}} = \pi/(2N)$ Gibbs horn (`+8.95%` at `N = 35`), `720`-pt plot, and `1ω..16ω` bar consistency.
4. Apply `#12 Philosophy of Physics` `Entangled Bell State |Φ⁺⟩` label harmonization, `ctx.beginPath()` subpath fix, and `onParamInput` empirical tally guard; remove dead `renderQuantumTelemetry`.
5. Update any affected assertions in [`tests/php/run_php_tests.php`](../tests/php/run_php_tests.php), run `node --check public/js/topic_constellation.js`, `composer test`, `.venv/bin/python3 -m pytest tests/`, rebuild HTML disk caches (`php cli_sync.php --cache-only`), and verify `bash scripts/assess -q` (`STRICT MODE PASSED — A+`).

---

## 5. Completion Summary & Scope Resolution (`2026-12-20`)

All shared stage-frame enhancements and all 12 Hub physics, numerical, and pointer-interaction refinements (`#01` through `#12`) were implemented one-by-one, inspected, and verified against a full second-pass 3-stratum referee audit:

1. **Shared Frame & Direct Hero Equation Link (`Step 0` + `#10`)**:
   - `#playable-canvas-hint` relocated out of the canvas overlay into a dedicated `.ps-canvas-hint-bar` footer (`0` occluded pixels across all 12 Right-Lens canvases).
   - `.ps-slider-ticks` added for exact proportional slider-thumb alignment above a collision-free 4-column `.ps-scale-stops` CSS Grid; `touch-action: none` enabled on `.playable-axiom-canvas.is-direct-stage` for tablet pointer/stylus drags.
   - Redundant `"Inspect Equation →"` link removed by promoting `.ps-axiom-equation` directly to an `<a href="$flagshipExplainUrl">` Equation Explainer deep-link across all 12 hubs.
2. **All 12 Domain Stages Verified (`100%` Physics, Quadrature & Interaction Fidelity)**:
   - Every item across Hubs `#01` – `#12` (conformal-time RK4 Friedmann integration + null-lightcone redshift lookback, physical Föppl/Kármán streamfunction handedness, unit-area Born $P(y)$ inverse-CDF parity, BEC evaporation re-thermalization & exact $\Delta S = 0$ adiabatic piston work, phase-locked SSH dimer potential $V(x)$ & closed-form van Hove DOS, unclamped Minkowski simultaneity up to `0.985 c`, analytical $x_{\text{peak}} = \pi/(2N)$ `+8.95%` Gibbs overshoot, harmonized `Entangled Bell State |Φ⁺⟩` Bell/CHSH telemetry, 360-node topological Gauss flux step with overshot-spike trimming, branch-continuous 1D Higgs surface unprojection, radially bounded $(\eta_1, \eta_2)$ Feynman path drag with full endpoint label clearance, and `108`-vertex Liouville phase-area conservation) is live and verified.
3. **Full-View (`≥ 768px`) Mandate Resolution (`C3` / `C4` Mobile Items Superseded by Charter)**:
   - Per [`docs/mandate.md`](../docs/mandate.md) (*Section 3: Form-Factor & Target Viewport Charter*), Project Terra targets **Full-View scientific workstations, laptops, and tablets (`≥ 768px`)**. Small-screen `< 768px` smartphone layout reflows and `360px` phone label truncations are codified as explicit platform non-goals, while `touch-action: none` (`C5`) and collision-free 4-column `.ps-scale-stops` (`C2`) are retained for tablet and desktop precision.
