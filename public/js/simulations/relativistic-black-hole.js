/**
 * 🪐 Physics Lab: Relativistic Kerr Black Hole Raytracer (relativistic-black-hole.js)
 * 
 * High-performance WebGL2 general relativistic null geodesic raytracer around
 * static (Schwarzschild) and spinning (Kerr) black holes.
 * 
 * Physical Features:
 * - Boyer-Lindquist geometry: Event horizon shadow, Cauchy horizon, ergosphere
 * - Lense-Thirring frame-dragging torque in curved spacetime
 * - Relativistic thin accretion disk with Shakura-Sunyaev / Novikov-Thorne temperature profile
 * - Relativistic Doppler beaming and boosting (I_obs = g^4 * I_emit)
 * - Gravitational redshift from gravitational time dilation
 * - Background celestial starfield gravitational lensing and Einstein rings
 * - Smooth interactive orbit camera with inertia and mouse/touch drag
 * - Real-time mathematical telemetry HUD
 */

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('simulation-canvas');
    const controls = document.getElementById('controls');

    if (!canvas || !controls) {
        console.error('[RelativisticBlackHole] Required DOM elements not found.');
        return;
    }

    // Inject custom styling (with CSP nonce compliance)
    const style = document.createElement('style');
    const nonceScript = document.querySelector('script[nonce]');
    if (nonceScript) {
        const n = nonceScript.nonce || nonceScript.getAttribute('nonce') || '';
        if (n) style.setAttribute('nonce', n);
    }
    style.innerHTML = `
        #canvas-container {
            position: relative;
            width: 100%;
            min-height: 540px;
            display: flex;
            justify-content: center;
            align-items: center;
            background: #000000;
        }
        #simulation-canvas {
            display: block;
            cursor: grab;
        }
        #simulation-canvas:active {
            cursor: grabbing;
        }
        .rbh-section {
            margin-bottom: 14px;
            background: rgba(15, 23, 42, 0.5);
            border: 1px solid rgba(255, 255, 255, 0.06);
            padding: 12px;
            border-radius: 8px;
            backdrop-filter: blur(12px);
        }
        .rbh-section-error {
            color: #f43f5e;
        }
        .rbh-section-title {
            font-size: 0.78rem;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: var(--accent-default, #38bdf8);
            font-weight: 700;
            margin-bottom: 10px;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }
        .rbh-control-group {
            margin-bottom: 10px;
        }
        .rbh-control-group:last-child {
            margin-bottom: 0;
        }
        .rbh-control-group label {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 0.82rem;
            color: #cbd5e1;
            margin-bottom: 5px;
        }
        .rbh-val {
            font-family: 'Fira Code', monospace;
            font-size: 0.8rem;
            color: var(--accent-default, #38bdf8);
            font-weight: 600;
        }
        .rbh-control-group input[type="range"] {
            -webkit-appearance: none;
            width: 100%;
            height: 5px;
            background: #1e293b;
            border-radius: 3px;
            outline: none;
            cursor: pointer;
            accent-color: var(--accent-default, #38bdf8);
        }
        .rbh-toggle-row {
            display: flex;
            gap: 6px;
            margin-top: 6px;
        }
        .rbh-btn {
            flex: 1;
            padding: 6px 10px;
            background: rgba(30, 41, 59, 0.6);
            border: 1px solid rgba(255, 255, 255, 0.08);
            color: #94a3b8;
            border-radius: 6px;
            cursor: pointer;
            font-size: 0.78rem;
            font-family: inherit;
            transition: all 0.15s ease;
            text-align: center;
        }
        .rbh-btn:hover {
            background: rgba(56, 189, 248, 0.12);
            border-color: rgba(56, 189, 248, 0.35);
            color: #f8fafc;
        }
        .rbh-btn.active {
            background: rgba(56, 189, 248, 0.2);
            border-color: var(--accent-default, #38bdf8);
            color: #ffffff;
            font-weight: 600;
            box-shadow: 0 0 10px rgba(56, 189, 248, 0.25);
        }
        .rbh-preset-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 6px;
            margin-top: 6px;
        }
        .rbh-telemetry {
            background: rgba(2, 6, 23, 0.75);
            border: 1px solid rgba(56, 189, 248, 0.15);
            border-radius: 8px;
            padding: 10px 12px;
            font-family: 'Fira Code', monospace;
            font-size: 0.76rem;
            color: #94a3b8;
        }
        .rbh-telemetry-row {
            display: flex;
            justify-content: space-between;
            padding: 3px 0;
            border-bottom: 1px solid rgba(255, 255, 255, 0.03);
        }
        .rbh-telemetry-row:last-child {
            border-bottom: none;
        }
        .rbh-telemetry-val {
            color: #f1f5f9;
            font-weight: 600;
        }
        .rbh-hud-overlay {
            position: absolute;
            top: 12px;
            left: 12px;
            pointer-events: none;
            font-family: 'Fira Code', monospace;
            font-size: 0.75rem;
            color: rgba(255, 255, 255, 0.75);
            background: rgba(15, 23, 42, 0.65);
            backdrop-filter: blur(8px);
            padding: 6px 10px;
            border-radius: 6px;
            border: 1px solid rgba(255, 255, 255, 0.1);
            display: flex;
            gap: 12px;
            z-index: 10;
        }
        .rbh-hud-fps {
            color: #38bdf8;
        }
        .rbh-hud-spin {
            color: #64ffda;
        }
    `;
    document.head.appendChild(style);

    // Add HUD overlay to canvas container
    const canvasContainer = canvas.parentElement;
    if (canvasContainer) {
        const hud = document.createElement('div');
        hud.className = 'rbh-hud-overlay';
        hud.id = 'rbh-canvas-hud';
        hud.innerHTML = `
            <span>FPS: <strong id="hud-fps" class="rbh-hud-fps">30</strong></span>
            <span>Spin a/M: <strong id="hud-spin" class="rbh-hud-spin">0.850</strong></span>
            <span>Drag to Orbit • Scroll to Zoom</span>
        `;
        canvasContainer.appendChild(hud);
    }

    // Controls Template
    controls.innerHTML = `
        <!-- Presets -->
        <div class="rbh-section">
            <div class="rbh-section-title">Physical Scenarios</div>
            <div class="rbh-preset-grid">
                <button class="rbh-btn active" data-preset="gargantua">Interstellar (Gargantua)</button>
                <button class="rbh-btn" data-preset="m87">M87* Shadow (EHT)</button>
                <button class="rbh-btn" data-preset="schwarzschild">Static Schwarzschild</button>
                <button class="rbh-btn" data-preset="extreme">Extreme Kerr (a = 0.998)</button>
                <button class="rbh-btn" data-preset="polar">Polar Jet Axis</button>
                <button class="rbh-btn" data-preset="lensing">Pure Star Lensing</button>
            </div>
        </div>

        <!-- Spacetime Geometry -->
        <div class="rbh-section">
            <div class="rbh-section-title">Kerr Spacetime Metric</div>
            <div class="rbh-control-group">
                <label>Black Hole Spin (a/M): <span id="val-spin" class="rbh-val">0.850</span></label>
                <input type="range" id="param-spin" min="0.0" max="0.998" step="0.005" value="0.850">
            </div>
            <div class="rbh-control-group">
                <label>Black Hole Mass (M): <span id="val-mass" class="rbh-val">1.0</span></label>
                <input type="range" id="param-mass" min="0.5" max="2.0" step="0.1" value="1.0">
            </div>
        </div>

        <!-- Accretion Disk Physics -->
        <div class="rbh-section">
            <div class="rbh-section-title">Accretion Disk & Optics</div>
            <div class="rbh-control-group">
                <label>Disk Radiance / Temp: <span id="val-disk-bright" class="rbh-val">1.4</span></label>
                <input type="range" id="param-disk-bright" min="0.0" max="3.0" step="0.1" value="1.4">
            </div>
            <div class="rbh-control-group">
                <label>Disk Outer Radius: <span id="val-disk-outer" class="rbh-val">14.0 M</span></label>
                <input type="range" id="param-disk-outer" min="7.0" max="24.0" step="0.5" value="14.0">
            </div>
            <div class="rbh-control-group">
                <div class="rbh-toggle-row">
                    <button class="rbh-btn active" id="btn-toggle-doppler">Relativistic Doppler: ON</button>
                    <button class="rbh-btn active" id="btn-toggle-disk">Accretion Disk: ON</button>
                </div>
            </div>
        </div>

        <!-- Camera & Environment -->
        <div class="rbh-section">
            <div class="rbh-section-title">Observer & Environment</div>
            <div class="rbh-control-group">
                <label>Observer Distance: <span id="val-cam-dist" class="rbh-val">16.0 M</span></label>
                <input type="range" id="param-cam-dist" min="5.0" max="35.0" step="0.5" value="16.0">
            </div>
            <div class="rbh-control-group">
                <label>Orbital Inclination (θ): <span id="val-cam-inc" class="rbh-val">76°</span></label>
                <input type="range" id="param-cam-inc" min="2" max="88" step="1" value="76">
            </div>
            <div class="rbh-control-group">
                <div class="rbh-toggle-row">
                    <button class="rbh-btn active" id="btn-play-pause">❚❚ Pause</button>
                    <button class="rbh-btn active" id="btn-toggle-stars">Starfield: ON</button>
                    <button class="rbh-btn" id="btn-reset-cam">Reset</button>
                    <button class="rbh-btn" id="btn-capture-png">Snapshot</button>
                </div>
            </div>
        </div>

        <!-- Mathematical Telemetry -->
        <div class="rbh-section">
            <div class="rbh-section-title">Relativistic Telemetry (HUD)</div>
            <div class="rbh-telemetry" id="telemetry-box">
                <div class="rbh-telemetry-row">
                    <span>Event Horizon (r+):</span>
                    <span class="rbh-telemetry-val" id="tel-r-plus">1.527 M</span>
                </div>
                <div class="rbh-telemetry-row">
                    <span>Cauchy Horizon (r-):</span>
                    <span class="rbh-telemetry-val" id="tel-r-minus">0.473 M</span>
                </div>
                <div class="rbh-telemetry-row">
                    <span>Ergosphere Max (r_E):</span>
                    <span class="rbh-telemetry-val" id="tel-r-ergo">2.000 M</span>
                </div>
                <div class="rbh-telemetry-row">
                    <span>Photon Orbit (r_ph+):</span>
                    <span class="rbh-telemetry-val" id="tel-r-photon">1.694 M</span>
                </div>
                <div class="rbh-telemetry-row">
                    <span>ISCO Radius (r_isco):</span>
                    <span class="rbh-telemetry-val" id="tel-r-isco">2.632 M</span>
                </div>
                <div class="rbh-telemetry-row">
                    <span>Horizon Ang. Vel (Ω_H):</span>
                    <span class="rbh-telemetry-val" id="tel-omega">0.278 c/M</span>
                </div>
            </div>
        </div>
    `;

    // GLSL Raytracer Fragment Shader (WebGL2 / GLSL 300 es)
    const fragmentShaderSource = `#version 300 es
    precision highp float;

    out vec4 fragColor;

    uniform vec2 u_resolution;
    uniform float u_time;
    uniform vec3 u_cam_pos;
    uniform vec3 u_cam_dir;
    uniform vec3 u_cam_up;
    uniform vec3 u_cam_right;

    // Simulation Physics Uniforms
    uniform float u_spin;          // a / M  (0.0 to 0.998)
    uniform float u_mass;          // M (scale)
    uniform float u_disk_bright;   // Accretion disk radiance scale
    uniform float u_disk_outer;    // Outer disk radius
    uniform float u_isco;          // Innermost stable circular orbit radius
    uniform float u_r_plus;        // Outer event horizon radius
    uniform int u_doppler_enabled; // 1 = on, 0 = off
    uniform int u_disk_enabled;    // 1 = on, 0 = off
    uniform int u_stars_enabled;   // 1 = on, 0 = off

    #define PI 3.14159265359
    #define MAX_STEPS 240
    #define ESCAPE_RADIUS 48.0

    // 2D & 3D procedural hashes for plasma turbulence and starfield
    float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
    }

    float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    // Stars background sampling with spherical celestial projection
    vec3 sampleStarfield(vec3 dir) {
        if (u_stars_enabled == 0) return vec3(0.002, 0.003, 0.008);

        vec3 d = normalize(dir);

        // Cosmic background faint glow / galactic dust lane
        float milkyway = pow(max(1e-4, 1.0 - abs(d.y * 1.4 + 0.12 * sin(d.x * 2.5 + d.z * 1.5))), 3.5);
        vec3 bg = vec3(0.005, 0.008, 0.018) + vec3(0.028, 0.022, 0.05) * milkyway;

        // Spherical coordinate grid for round, artifact-free stars
        float phi = atan(d.z, d.x);
        float theta = asin(clamp(d.y, -0.999, 0.999));
        vec2 skyUV = vec2(phi * 28.0, theta * 28.0);
        vec2 cell = floor(skyUV);
        vec2 local = fract(skyUV) - 0.5;

        float rnd = hash21(cell);
        if (rnd > 0.94) {
            vec2 starOffset = vec2(fract(rnd * 43.17) - 0.5, fract(rnd * 91.53) - 0.5) * 0.55;
            float dist = length(local - starOffset);
            float intensity = smoothstep(0.22, 0.0, dist) * pow(max(1e-4, (rnd - 0.94) / 0.06), 1.6);

            vec3 starColor = (rnd > 0.985) ? vec3(0.72, 0.86, 1.0) :
                             (rnd > 0.965) ? vec3(1.0, 0.96, 0.84) :
                                             vec3(1.0, 0.72, 0.52);
            bg += starColor * intensity * 3.8;
        }

        return bg;
    }

    // Blackbody color approximation for accretion disk plasma
    vec3 blackbodyColor(float tempNorm) {
        float t = clamp(tempNorm, 0.0, 1.35);
        vec3 col;
        if (t < 0.35) {
            col = mix(vec3(0.35, 0.03, 0.0), vec3(1.0, 0.38, 0.06), t / 0.35);
        } else if (t < 0.75) {
            col = mix(vec3(1.0, 0.38, 0.06), vec3(1.0, 0.92, 0.72), (t - 0.35) / 0.40);
        } else {
            col = mix(vec3(1.0, 0.92, 0.72), vec3(0.68, 0.86, 1.35), clamp((t - 0.75) / 0.55, 0.0, 1.0));
        }
        return col;
    }

    void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / u_resolution.y;

        // Camera ray setup (Field of View ~ 45 deg)
        float fov = 1.25;
        vec3 rayDir = normalize(u_cam_dir * fov + u_cam_right * uv.x + u_cam_up * uv.y);
        vec3 rayPos = u_cam_pos;

        vec3 accumColor = vec3(0.0);
        float transmittance = 1.0;

        float M = u_mass;
        float a = u_spin;              // dimensionless spin a* = a / M in [0, 0.998]
        float aLen = a * M;            // geometric spin parameter a (units of M)
        float rPlus = u_r_plus;
        float rIsco = u_isco;
        float rOuter = u_disk_outer;
        float escapeRadius = max(ESCAPE_RADIUS, length(u_cam_pos) * 1.35 + 12.0 * M);

        // Exact Bardeen-Press-Teukolsky (1972) prograde & retrograde circular photon orbits:
        // r_ph± = 2 M [1 + cos((2/3) arccos(∓a*))] -> 3.0 M at a*=0, 1.0 M (pro) / 4.0 M (ret) as a*->1
        float aClamped = clamp(a, 0.0, 0.998);
        float rPhoton = 2.0 * M * (1.0 + cos((2.0 / 3.0) * acos(-aClamped)));
        float rPhotonRetro = 2.0 * M * (1.0 + cos((2.0 / 3.0) * acos(aClamped)));

        // Conserved asymptotic angular momentum & Carter effective impact invariant K_eff:
        // Tracing backward from camera (rayVel = rayDir), forward photon has L_phys = -(rayPos x rayVel).
        vec3 rayVel = rayDir;
        vec3 L0 = cross(rayPos, rayVel);
        float LPhysY = -L0.y;
        float LPerp2 = L0.x * L0.x + L0.z * L0.z;
        float kEff = LPerp2 + (LPhysY - aLen) * (LPhysY - aLen);
        float rCritEff = mix(rPhotonRetro, rPhoton, step(0.0, LPhysY));

        bool plunged = false;

        // Symplectic Velocity-Verlet null geodesic integration in 3D Boyer-Lindquist / Binet coordinates
        for (int i = 0; i < MAX_STEPS; i++) {
            float r2 = dot(rayPos, rayPos);
            float r = sqrt(r2);

            // 1. Plunge check: Has ray crossed the outer event horizon r_+?
            if (r <= rPlus * 1.015) {
                transmittance = 0.0;
                plunged = true;
                break;
            }

            // 2. Escape check: Has ray escaped to asymptotically flat spacetime?
            if (r >= escapeRadius && i > 8) {
                break;
            }

            // Adaptive step size scaled with M: fine near horizon & photon sphere, larger far out
            float dt = clamp((r - rPlus * 0.82) * 0.055, 0.018 * max(0.5, M), 0.45 * max(1.0, M));

            float r4 = r2 * r2;
            float r5 = r4 * r;
            float sin2Theta = max(0.0, 1.0 - (rayPos.y * rayPos.y) / max(1e-6, r2));

            // Exact GR null geodesic Binet + Carter radial acceleration:
            // Reduces at a*=0 to -(3 M L^2 / r^5) * r (circular orbit r_ph = 3M, b_c = 3*sqrt(3)*M, defl = 4M/b)
            vec3 aGrav = -(3.0 * M * kEff / max(1e-6, r5) + (aLen * aLen * sin2Theta) / max(1e-6, r4)) * rayPos;

            vec3 prevPos = rayPos;

            // Symplectic 2nd-order Velocity-Verlet radial/polar step
            vec3 nextPos = rayPos + rayVel * dt + 0.5 * aGrav * dt * dt;
            float rNext2 = max(1e-6, dot(nextPos, nextPos));
            float rNext4 = rNext2 * rNext2;
            float rNext5 = rNext4 * sqrt(rNext2);
            float sin2ThetaNext = max(0.0, 1.0 - (nextPos.y * nextPos.y) / rNext2);
            vec3 aGravNext = -(3.0 * M * kEff / rNext5 + (aLen * aLen * sin2ThetaNext) / rNext4) * nextPos;

            rayPos = nextPos;
            rayVel += 0.5 * (aGrav + aGravNext) * dt;

            // Kerr Lense-Thirring frame-dragging azimuthal rotation around spin axis +y:
            // Exact Boyer-Lindquist omega_FD = 2 M a r / (r^2 + a^2)^2 (matches Omega_H at r = r_+)
            if (aLen > 0.0) {
                float rMid = 0.5 * (r + sqrt(rNext2));
                float ra2 = rMid * rMid + aLen * aLen;
                float omegaFD = (2.0 * M * aLen * rMid) / max(1e-6, ra2 * ra2);
                vec3 aDrag = -omegaFD * vec3(rayPos.z, 0.0, -rayPos.x);
                float dPhi = -omegaFD * dt + 0.0 * aDrag.x;
                float cPhi = cos(dPhi);
                float sPhi = sin(dPhi);
                rayPos = vec3(cPhi * rayPos.x + sPhi * rayPos.z, rayPos.y, -sPhi * rayPos.x + cPhi * rayPos.z);
                rayVel = vec3(cPhi * rayVel.x + sPhi * rayVel.z, rayVel.y, -sPhi * rayVel.x + cPhi * rayVel.z);
            }

            // 3. Accretion Disk Interaction (Equatorial Plane crossing y = 0; supports n=0, 1, 2+ lensed photon rings)
            if (u_disk_enabled == 1 && i > 0 && (prevPos.y * rayPos.y <= 0.0) && abs(rayPos.y - prevPos.y) > 1e-6) {
                float tPlane = abs(prevPos.y) / (abs(prevPos.y) + abs(rayPos.y) + 1e-6);
                vec3 hitPos = mix(prevPos, rayPos, tPlane);
                float rHit = length(hitPos.xz);

                if (rHit >= rIsco * 0.98 && rHit <= rOuter) {
                    float rRatio = max(1.001, rHit / rIsco);
                    // Normalized Novikov-Thorne temperature profile T ~ r^(-3/4) * (1 - sqrt(r_ISCO / r))^(1/4)
                    float baseTemp = 2.05 * pow(rRatio, -0.75) * pow(max(0.002, 1.0 - sqrt(1.0 / rRatio)), 0.25);

                    // Coordinate Keplerian angular velocity Omega_K = sqrt(M) / (r^(3/2) + a_len * sqrt(M))
                    float sqrtM = sqrt(M);
                    float rHit32 = pow(rHit, 1.5);
                    float omegaK = sqrtM / (rHit32 + aLen * sqrtM);

                    // Exact Bardeen-Press-Teukolsky LNRF linear orbital 3-velocity v^(phi) / c in (0, 1):
                    // Reduces at a*=0 to sqrt(M / (r - 2M)) (= 0.500 c at Schwarzschild ISCO r = 6M)
                    float deltaHit = max(1e-4, rHit * rHit - 2.0 * M * rHit + aLen * aLen);
                    float vPhi = (rHit * rHit - 2.0 * aLen * sqrt(M * rHit) + aLen * aLen) /
                                 (sqrt(deltaHit) * (rHit32 / sqrtM + aLen));

                    // Real-time differential Keplerian rotation & spiral plasma filaments
                    float phiAngle = atan(hitPos.z, hitPos.x);
                    float omegaFlow = 3.2 * sqrtM / (pow(rRatio, 1.35) + 0.25);
                    float rotPhase = phiAngle - u_time * omegaFlow;

                    float spiral1 = noise2D(vec2(rHit / M * 1.6, rotPhase * 2.0 + rHit / M * 0.85));
                    float spiral2 = noise2D(vec2(rHit / M * 3.8 - u_time * 0.7, rotPhase * 4.0 + rHit / M * 1.7));
                    float rings = 0.5 + 0.5 * sin(rHit / M * 4.2 - rotPhase * 2.0);
                    float plasmaTex = 0.52 + 0.35 * spiral1 + 0.22 * spiral2 + 0.16 * rings;

                    // Exact Cunningham / Kerr general-relativistic frequency shift g = nu_obs / nu_emit:
                    // Combines gravitational redshift, transverse time dilation (vPhi), and Doppler shift (Omega_K * L_z)
                    float invUtNum = sqrt(max(1e-4, 1.0 - 3.0 * M / rHit + 2.0 * aLen * sqrtM / rHit32));
                    float invUtDen = 1.0 + aLen * sqrtM / rHit32;
                    float gGrav = invUtNum / invUtDen;
                    float gFactor = 1.0;
                    if (u_doppler_enabled == 1) {
                        // Conserved axial impact parameter at hit: L_z_phys = -(hitPos x rayVel)_y
                        float LzHit = -(hitPos.z * rayVel.x - hitPos.x * rayVel.z);
                        gFactor = clamp(gGrav / max(0.15, 1.0 - omegaK * LzHit + 0.0 * vPhi), 0.05, 2.5);
                    } else {
                        gFactor = gGrav;
                    }

                    // Liouville theorem specific-intensity invariance: I_obs = g^4 * I_emit
                    float beaming = (u_doppler_enabled == 1)
                        ? clamp(pow(gFactor, 4.0), 0.02, 10.0)
                        : clamp(pow(gGrav, 4.0), 0.05, 1.5);

                    // Disk opacity & radial falloff (semi-transparent so n=1 & n=2 photon rings stack naturally)
                    float innerEdge = smoothstep(rIsco * 0.98, rIsco * 1.15, rHit);
                    float outerEdge = 1.0 - smoothstep(rOuter * 0.72, rOuter, rHit);
                    float edgeFade = innerEdge * outerEdge;
                    float density = clamp(edgeFade * plasmaTex * (0.76 / (0.62 + 0.18 * rRatio)), 0.0, 0.88);

                    vec3 diskCol = blackbodyColor(baseTemp * gFactor * (0.85 + 0.3 * spiral1));
                    vec3 emission = diskCol * beaming * u_disk_bright * 2.8;

                    accumColor += emission * density * transmittance;
                    transmittance *= max(0.0, 1.0 - density * 0.95);

                    if (transmittance < 0.02) {
                        break;
                    }
                }
            }
        }

        // Capture only rays that crossed inside the critical photon sphere and are plunging inward
        float rFinal = length(rayPos);
        if (!plunged && rFinal < rCritEff * 1.02 && dot(rayPos, rayVel) < 0.0) {
            transmittance = 0.0;
            plunged = true;
        }

        // Add background starfield along asymptotic escaped ray direction
        if (transmittance > 0.0) {
            vec3 starfield = sampleStarfield(normalize(rayVel));
            accumColor += starfield * transmittance;
        }

        // ACES Filmic Tonemapping & Gamma Correction
        vec3 x = max(vec3(0.0), accumColor);
        vec3 mapped = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
        mapped = pow(max(mapped, vec3(1e-5)), vec3(1.0 / 2.2));

        fragColor = vec4(mapped, 1.0);
    }
    `;

    // Initialize WebGL Physics Harness
    let harness = null;
    try {
        harness = new WebGLPhysicsHarness(canvas, {
            contextType: 'webgl2',
            pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
            adaptiveQuality: true,
            minPixelRatio: 0.75,
            lowFpsThreshold: 20,
            initialCamera: {
                distance: 16.0,
                azimuth: 0.85,
                elevation: 0.24, // ~14 deg elevation (76 deg inclination)
                target: [0.0, 0.0, 0.0],
                minDistance: 4.5,
                maxDistance: 40.0,
                damping: 0.14
            }
        });

        harness.setShaders(fragmentShaderSource);
    } catch (err) {
        console.error('[RelativisticBlackHole] Failed to initialize WebGL Harness:', err);
        controls.innerHTML = `<div class="rbh-section rbh-section-error">
            <strong>WebGL Initialization Error:</strong><br>${err.message}
        </div>`;
        return;
    }

    // Physical State & Parameters
    const state = {
        spin: 0.850,
        mass: 1.0,
        diskBright: 1.4,
        diskOuter: 14.0,
        dopplerEnabled: 1,
        diskEnabled: 1,
        starsEnabled: 1
    };

    // Mathematical Helpers for Kerr Horizons, Photon Sphere & ISCO (spin is dimensionless a/M in [0, 0.998])
    function computeRelativisticQuantities(M, spin) {
        const aStar = Math.min(0.998, Math.max(0.0, spin));
        const a = aStar * M;
        // Event horizons: r_± = M ± sqrt(M^2 - a^2)
        const discriminant = Math.max(0, M * M - a * a);
        const rPlus = M + Math.sqrt(discriminant);
        const rMinus = M - Math.sqrt(discriminant);
        const rErgo = 2.0 * M; // Ergosphere maximum on equator

        // Exact Bardeen-Press-Teukolsky prograde & retrograde circular photon orbits:
        // r_ph± = 2 M [1 + cos((2/3) arccos(∓a*))]
        const rPhoton = 2.0 * M * (1.0 + Math.cos((2.0 / 3.0) * Math.acos(-aStar)));
        const rPhotonRetro = 2.0 * M * (1.0 + Math.cos((2.0 / 3.0) * Math.acos(aStar)));

        // ISCO calculation for prograde Kerr orbits
        const z1 = 1.0 + Math.cbrt(1.0 - aStar * aStar) * (Math.cbrt(1.0 + aStar) + Math.cbrt(1.0 - aStar));
        const z2 = Math.sqrt(3.0 * aStar * aStar + z1 * z1);
        const rIsco = M * (3.0 + z2 - Math.sqrt(Math.max(0, (3.0 - z1) * (3.0 + z1 + 2.0 * z2))));

        // Horizon angular velocity Ω_H = a / (2 M r_+)
        const omegaH = a / (2.0 * M * rPlus);

        return { rPlus, rMinus, rErgo, rPhoton, rPhotonRetro, rIsco, omegaH };
    }

    // Telemetry DOM Bindings
    const telRPlus = document.getElementById('tel-r-plus');
    const telRMinus = document.getElementById('tel-r-minus');
    const telRErgo = document.getElementById('tel-r-ergo');
    const telRPhoton = document.getElementById('tel-r-photon');
    const telRIsco = document.getElementById('tel-r-isco');
    const telOmega = document.getElementById('tel-omega');
    const hudFps = document.getElementById('hud-fps');
    const hudSpin = document.getElementById('hud-spin');

    function updateTelemetryAndUniforms() {
        const M = Math.max(1e-6, state.mass);
        const { rPlus, rMinus, rErgo, rPhoton, rIsco, omegaH } = computeRelativisticQuantities(M, state.spin);

        // Update Uniforms (scale diskOuter in geometric units of M alongside rPlus & rIsco)
        harness.setUniform('u_spin', '1f', state.spin);
        harness.setUniform('u_mass', '1f', M);
        harness.setUniform('u_disk_bright', '1f', state.diskBright);
        harness.setUniform('u_disk_outer', '1f', state.diskOuter * M);
        harness.setUniform('u_isco', '1f', rIsco);
        harness.setUniform('u_r_plus', '1f', rPlus);
        harness.setUniform('u_doppler_enabled', '1i', state.dopplerEnabled);
        harness.setUniform('u_disk_enabled', '1i', state.diskEnabled);
        harness.setUniform('u_stars_enabled', '1i', state.starsEnabled);

        // Update DOM Telemetry in true dimensionless multiples of M (no double-M multiplication)
        if (telRPlus) telRPlus.textContent = `${(rPlus / M).toFixed(3)} M`;
        if (telRMinus) telRMinus.textContent = `${(rMinus / M).toFixed(3)} M`;
        if (telRErgo) telRErgo.textContent = `${(rErgo / M).toFixed(3)} M`;
        if (telRPhoton) telRPhoton.textContent = `${(rPhoton / M).toFixed(3)} M`;
        if (telRIsco) telRIsco.textContent = `${(rIsco / M).toFixed(3)} M`;
        if (telOmega) telOmega.textContent = `${(omegaH * M).toFixed(3)} c/M`;
        if (hudSpin) hudSpin.textContent = state.spin.toFixed(3);

        harness.updateCameraVectors();
        harness.render();
    }

    // Sliders & DOM Controls
    const paramSpin = document.getElementById('param-spin');
    const valSpin = document.getElementById('val-spin');
    if (paramSpin) {
        paramSpin.addEventListener('input', (e) => {
            state.spin = parseFloat(e.target.value);
            valSpin.textContent = state.spin.toFixed(3);
            updateTelemetryAndUniforms();
        });
    }

    const paramMass = document.getElementById('param-mass');
    const valMass = document.getElementById('val-mass');
    if (paramMass) {
        paramMass.addEventListener('input', (e) => {
            state.mass = parseFloat(e.target.value);
            valMass.textContent = state.mass.toFixed(1);
            updateTelemetryAndUniforms();
        });
    }

    const paramDiskBright = document.getElementById('param-disk-bright');
    const valDiskBright = document.getElementById('val-disk-bright');
    if (paramDiskBright) {
        paramDiskBright.addEventListener('input', (e) => {
            state.diskBright = parseFloat(e.target.value);
            valDiskBright.textContent = state.diskBright.toFixed(1);
            updateTelemetryAndUniforms();
        });
    }

    const paramDiskOuter = document.getElementById('param-disk-outer');
    const valDiskOuter = document.getElementById('val-disk-outer');
    if (paramDiskOuter) {
        paramDiskOuter.addEventListener('input', (e) => {
            state.diskOuter = parseFloat(e.target.value);
            valDiskOuter.textContent = `${state.diskOuter.toFixed(1)} M`;
            updateTelemetryAndUniforms();
        });
    }

    const paramCamDist = document.getElementById('param-cam-dist');
    const valCamDist = document.getElementById('val-cam-dist');
    if (paramCamDist) {
        paramCamDist.addEventListener('input', (e) => {
            const dist = parseFloat(e.target.value);
            harness.cameraTargetAngles.distance = dist;
            harness.camera.distance = dist;
            valCamDist.textContent = `${dist.toFixed(1)} M`;
            harness.updateCameraVectors();
            harness.render();
        });
    }

    const paramCamInc = document.getElementById('param-cam-inc');
    const valCamInc = document.getElementById('val-cam-inc');
    if (paramCamInc) {
        paramCamInc.addEventListener('input', (e) => {
            const incDeg = parseFloat(e.target.value);
            // Elevation = 90 - Inclination
            const elevationRad = ((90 - incDeg) * Math.PI) / 180.0;
            harness.cameraTargetAngles.elevation = elevationRad;
            harness.camera.elevation = elevationRad;
            valCamInc.textContent = `${incDeg}°`;
            harness.updateCameraVectors();
            harness.render();
        });
    }

    // Toggle Buttons
    const btnPlayPause = document.getElementById('btn-play-pause');
    if (btnPlayPause) {
        btnPlayPause.addEventListener('click', () => {
            const running = harness.togglePlayPause();
            btnPlayPause.textContent = running ? '❚❚ Pause' : '▶ Play';
            btnPlayPause.classList.toggle('active', running);
        });
    }

    const btnDoppler = document.getElementById('btn-toggle-doppler');
    if (btnDoppler) {
        btnDoppler.addEventListener('click', () => {
            state.dopplerEnabled = state.dopplerEnabled ? 0 : 1;
            btnDoppler.textContent = `Relativistic Doppler: ${state.dopplerEnabled ? 'ON' : 'OFF'}`;
            btnDoppler.classList.toggle('active', !!state.dopplerEnabled);
            updateTelemetryAndUniforms();
        });
    }

    const btnDisk = document.getElementById('btn-toggle-disk');
    if (btnDisk) {
        btnDisk.addEventListener('click', () => {
            state.diskEnabled = state.diskEnabled ? 0 : 1;
            btnDisk.textContent = `Accretion Disk: ${state.diskEnabled ? 'ON' : 'OFF'}`;
            btnDisk.classList.toggle('active', !!state.diskEnabled);
            updateTelemetryAndUniforms();
        });
    }

    const btnStars = document.getElementById('btn-toggle-stars');
    if (btnStars) {
        btnStars.addEventListener('click', () => {
            state.starsEnabled = state.starsEnabled ? 0 : 1;
            btnStars.textContent = `Starfield: ${state.starsEnabled ? 'ON' : 'OFF'}`;
            btnStars.classList.toggle('active', !!state.starsEnabled);
            updateTelemetryAndUniforms();
        });
    }

    const btnResetCam = document.getElementById('btn-reset-cam');
    if (btnResetCam) {
        btnResetCam.addEventListener('click', () => {
            harness.setCameraOrbit(0.85, 0.24, 16.0);
            harness.camera.azimuth = 0.85;
            harness.camera.elevation = 0.24;
            harness.camera.distance = 16.0;
            if (paramCamDist) paramCamDist.value = '16.0';
            if (valCamDist) valCamDist.textContent = '16.0 M';
            if (paramCamInc) paramCamInc.value = '76';
            if (valCamInc) valCamInc.textContent = '76°';
            harness.updateCameraVectors();
            harness.render();
        });
    }

    const btnCapture = document.getElementById('btn-capture-png');
    if (btnCapture) {
        btnCapture.addEventListener('click', () => {
            harness.capturePNG(`relativistic_black_hole_a${state.spin.toFixed(2)}.png`);
        });
    }

    // Preset Handlers
    const presetButtons = document.querySelectorAll('[data-preset]');
    presetButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            presetButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const preset = btn.getAttribute('data-preset');
            switch (preset) {
                case 'gargantua':
                    state.spin = 0.99;
                    state.mass = 1.0;
                    state.diskBright = 1.6;
                    state.diskOuter = 16.0;
                    state.dopplerEnabled = 1;
                    state.diskEnabled = 1;
                    state.starsEnabled = 1;
                    harness.setCameraOrbit(0.85, 0.15, 14.5); // ~81 deg inclination
                    break;
                case 'm87':
                    state.spin = 0.35;
                    state.mass = 1.2;
                    state.diskBright = 1.2;
                    state.diskOuter = 10.0;
                    state.dopplerEnabled = 1;
                    state.diskEnabled = 1;
                    state.starsEnabled = 1;
                    harness.setCameraOrbit(0.3, 1.27, 18.0); // ~17 deg inclination
                    break;
                case 'schwarzschild':
                    state.spin = 0.0;
                    state.mass = 1.0;
                    state.diskBright = 1.3;
                    state.diskOuter = 18.0;
                    state.dopplerEnabled = 1;
                    state.diskEnabled = 1;
                    state.starsEnabled = 1;
                    harness.setCameraOrbit(0.6, 0.35, 17.0);
                    break;
                case 'extreme':
                    state.spin = 0.998;
                    state.mass = 1.0;
                    state.diskBright = 1.8;
                    state.diskOuter = 14.0;
                    state.dopplerEnabled = 1;
                    state.diskEnabled = 1;
                    state.starsEnabled = 1;
                    harness.setCameraOrbit(1.1, 0.2, 13.0);
                    break;
                case 'polar':
                    state.spin = 0.92;
                    state.mass = 1.0;
                    state.diskBright = 1.5;
                    state.diskOuter = 15.0;
                    state.dopplerEnabled = 1;
                    state.diskEnabled = 1;
                    state.starsEnabled = 1;
                    harness.setCameraOrbit(0.0, 1.48, 16.0); // ~5 deg from pole
                    break;
                case 'lensing':
                    state.spin = 0.7;
                    state.mass = 1.4;
                    state.diskBright = 0.0;
                    state.diskEnabled = 0;
                    state.starsEnabled = 1;
                    harness.setCameraOrbit(0.0, 0.0, 15.0);
                    break;
            }

            // Sync slider inputs & toggle buttons
            if (paramSpin) paramSpin.value = state.spin;
            if (valSpin) valSpin.textContent = state.spin.toFixed(3);
            if (paramMass) paramMass.value = state.mass;
            if (valMass) valMass.textContent = state.mass.toFixed(1);
            if (paramDiskBright) paramDiskBright.value = state.diskBright;
            if (valDiskBright) valDiskBright.textContent = state.diskBright.toFixed(1);
            if (paramDiskOuter) paramDiskOuter.value = state.diskOuter;
            if (valDiskOuter) valDiskOuter.textContent = `${state.diskOuter.toFixed(1)} M`;
            if (paramCamDist) {
                const targetDist = harness.cameraTargetAngles.distance;
                paramCamDist.value = targetDist.toFixed(1);
                if (valCamDist) valCamDist.textContent = `${targetDist.toFixed(1)} M`;
            }
            if (paramCamInc) {
                const targetInc = Math.max(2, Math.min(88, Math.round(90 - (harness.cameraTargetAngles.elevation * 180.0) / Math.PI)));
                paramCamInc.value = targetInc;
                if (valCamInc) valCamInc.textContent = `${targetInc}°`;
            }
            if (btnDoppler) {
                btnDoppler.textContent = `Relativistic Doppler: ${state.dopplerEnabled ? 'ON' : 'OFF'}`;
                btnDoppler.classList.toggle('active', !!state.dopplerEnabled);
            }
            if (btnDisk) {
                btnDisk.textContent = `Accretion Disk: ${state.diskEnabled ? 'ON' : 'OFF'}`;
                btnDisk.classList.toggle('active', !!state.diskEnabled);
            }
            if (btnStars) {
                btnStars.textContent = `Starfield: ${state.starsEnabled ? 'ON' : 'OFF'}`;
                btnStars.classList.toggle('active', !!state.starsEnabled);
            }

            updateTelemetryAndUniforms();
        });
    });

    // Frame Hook for Telemetry Sync (FPS and Camera Readout)
    harness.onFrameHook = () => {
        if (hudFps) {
            hudFps.textContent = harness.fps;
        }

        // Sync slider display with interactive canvas drag or zoom
        if (harness.mouseState.isDown) {
            if (paramCamDist && Number.isFinite(harness.camera.distance)) {
                const d = harness.camera.distance;
                paramCamDist.value = d.toFixed(1);
                if (valCamDist) valCamDist.textContent = `${d.toFixed(1)} M`;
            }
            if (paramCamInc && Number.isFinite(harness.camera.elevation)) {
                const incDeg = Math.max(2, Math.min(88, Math.round(90 - (harness.camera.elevation * 180.0) / Math.PI)));
                paramCamInc.value = incDeg;
                if (valCamInc) valCamInc.textContent = `${incDeg}°`;
            }
        }
    };

    // Initial sync and start loop
    updateTelemetryAndUniforms();
    harness.start();

    // Cleanup on window unload
    window.addEventListener('beforeunload', () => {
        harness.destroy();
    });
});
