// ASHWING chase-cam — perspective renderer (canvas 2D projection).
// Camera sits behind and above the plane; the world is projected from
// (lateral x, altitude y, distance z) so rings sit on the view axis.

import { aircraft, front, mission, FRONT_GATE_Z, MISSION_LENGTH, glideReachKm } from "./state.js";
import { VOLCANOES } from "./data.js";

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function volcanoPos(g) {
  const v = mission(g).volcano;
  return { x: (v - 3.5) * 160 - 950, z: 1200, peak: 1500 };
}

export function terrainHeight(g, x, z) {
  let h = 480 + 70 * Math.sin(x * 0.004 + z * 0.0021) + 45 * Math.sin(z * 0.006 - x * 0.003) + 30 * Math.sin((x + z) * 0.0016);
  const v = volcanoPos(g);
  const dx = x - v.x;
  const dz = z - (g.dist + v.z);
  const d2 = dx * dx + dz * dz;
  h += 1020 * Math.exp(-d2 / (2 * 330 * 330));
  return h;
}

function riverX(z) {
  return 190 * Math.sin(z * 0.0016 + 1.2);
}

function valueNoise(x, z) {
  const gx = x / 150, gz = z / 150;
  const ix = Math.floor(gx), iz = Math.floor(gz);
  const fx = gx - ix, fz = gz - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(ix * 31 + iz * 57);
  const b = hash((ix + 1) * 31 + iz * 57);
  const c = hash(ix * 31 + (iz + 1) * 57);
  const d = hash((ix + 1) * 31 + (iz + 1) * 57);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const gg = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${gg},${b})`;
}

function terrainColor(g, x, z, h) {
  const v = volcanoPos(g);
  const dVolc = Math.hypot(x - v.x, z - (g.dist + v.z));
  if (dVolc < 240 && h > 1150) return "#6e6259"; // bare volcanic rock near summit
  if (dVolc < 480 && h > 760) return "#8a7a5c";
  const patch = valueNoise(x, z);
  let base;
  if (patch < 0.38) base = "#7fae4c"; // rice green
  else if (patch < 0.58) base = "#93bd57";
  else if (patch < 0.74) base = "#6b9a44";
  else if (patch < 0.88) base = "#c9b458"; // dry field
  else base = "#a8c256";
  const lit = 0.82 + 0.36 * valueNoise(x + 900, z + 400);
  return shade(base, lit);
}

export function makeProjector(g, W, H) {
  const camX = g.latX * 0.62;
  const camY = g.alt + 6;
  const camZ = g.dist - 16;
  const f = H * 0.55;
  const horizon = H * 0.34 - g.pitch * H * 0.05;
  return {
    project(x, y, z) {
      const dz = z - camZ;
      if (dz < 3) return null;
      const s = f / dz;
      return { x: W / 2 + (x - camX) * s, y: horizon - (y - camY) * s, s, dz };
    },
    horizon,
    camZ,
  };
}

function drawSky(ctx, g, W, H, horizon) {
  const fr = front(g);
  const grad = ctx.createLinearGradient(0, 0, 0, horizon * 1.15);
  if (fr.id === "rain") {
    grad.addColorStop(0, "#2c3e57");
    grad.addColorStop(0.7, "#5a6d84");
    grad.addColorStop(1, "#8b98a8");
  } else {
    grad.addColorStop(0, "#3a6ea8");
    grad.addColorStop(0.55, "#93b4d4");
    grad.addColorStop(0.85, "#f0bc72");
    grad.addColorStop(1, "#f9d184");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // sun low on the right
  const sunX = W * 0.72, sunY = horizon - H * 0.05;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, H * 0.22);
  glow.addColorStop(0, "rgba(255,236,180,0.95)");
  glow.addColorStop(0.25, "rgba(255,205,120,0.55)");
  glow.addColorStop(1, "rgba(255,205,120,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - H * 0.22, sunY - H * 0.22, H * 0.44, H * 0.44);
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath(); ctx.arc(sunX, sunY, H * 0.028, 0, Math.PI * 2); ctx.fill();
  // distant mountain silhouettes, two parallax layers
  for (let layer = 0; layer < 2; layer++) {
    ctx.fillStyle = layer === 0 ? "rgba(70,92,120,0.55)" : "rgba(52,74,102,0.8)";
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    const base = horizon - H * (0.05 + layer * 0.035);
    for (let x = 0; x <= W; x += W / 24) {
      const n = hash(x * 0.01 + layer * 40 + Math.floor(g.heading));
      ctx.lineTo(x, base - n * H * 0.07);
    }
    ctx.lineTo(W, horizon);
    ctx.closePath();
    ctx.fill();
  }
  // clouds
  ctx.fillStyle = "rgba(255,244,220,0.5)";
  for (let i = 0; i < 7; i++) {
    const cx = hash(i * 13.7) * W;
    const cy = H * (0.06 + hash(i * 7.1) * 0.16);
    const cw = W * (0.06 + hash(i * 3.3) * 0.08);
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw, cw * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTerrainRows(ctx, g, P, W, H, zFrom, zTo) {
  const rowStep = 40;
  const colStep = 80;
  for (let z = zTo; z > zFrom; z -= rowStep) {
    for (let x = -1200; x < 1200; x += colStep) {
      const h00 = terrainHeight(g, x, z);
      const h10 = terrainHeight(g, x + colStep, z);
      const h01 = terrainHeight(g, x, z - rowStep);
      const h11 = terrainHeight(g, x + colStep, z - rowStep);
      const p00 = P.project(x, h00, z);
      const p10 = P.project(x + colStep, h10, z);
      const p01 = P.project(x, h01, z - rowStep);
      const p11 = P.project(x + colStep, h11, z - rowStep);
      if (!p00 || !p10 || !p01 || !p11) continue;
      ctx.fillStyle = terrainColor(g, x + colStep / 2, z - rowStep / 2, (h00 + h11) / 2);
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y);
      ctx.lineTo(p10.x, p10.y);
      ctx.lineTo(p11.x, p11.y);
      ctx.lineTo(p01.x, p01.y);
      ctx.closePath();
      ctx.fill();
      // village houses on near rows beside the river
      if (z - P.camZ < 900 && Math.abs(x - riverX(z)) < 160 && hash(x * 0.13 + z * 0.07) > 0.55) {
        const hp = P.project(x + 30, h01 + 6, z - rowStep / 2);
        if (hp) {
          ctx.fillStyle = "#e8ddc8";
          ctx.fillRect(hp.x, hp.y - 4 * hp.s * 0.1, 7 * hp.s * 0.1 + 2, 4 * hp.s * 0.1 + 1.5);
          ctx.fillStyle = "#a0522d";
          ctx.beginPath();
          ctx.moveTo(hp.x - 1, hp.y - 4 * hp.s * 0.1);
          ctx.lineTo(hp.x + 3.5 * hp.s * 0.1 + 1, hp.y - 7 * hp.s * 0.1 - 1);
          ctx.lineTo(hp.x + 7 * hp.s * 0.1 + 3, hp.y - 4 * hp.s * 0.1);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }
}

function drawRiver(ctx, g, P) {
  ctx.strokeStyle = "rgba(74,144,196,0.9)";
  ctx.lineCap = "round";
  let prev = null;
  for (let z = g.dist + 2600; z > g.dist; z -= 80) {
    const x = riverX(z);
    const p = P.project(x, terrainHeight(g, x, z) + 3, z);
    if (p && prev) {
      ctx.lineWidth = Math.max(1.5, 30 * p.s);
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    prev = p;
  }
}

function drawVolcanoPlume(ctx, g, P) {
  const v = volcanoPos(g);
  const top = P.project(v.x, v.peak + 90, g.dist + v.z);
  if (!top) return;
  ctx.fillStyle = "rgba(240,238,235,0.75)";
  for (let i = 0; i < 6; i++) {
    const drift = Math.sin(g.time * 0.4 + i) * 8 + i * 14;
    ctx.beginPath();
    ctx.ellipse(top.x + drift * top.s * 0.08, top.y - i * 16 * top.s * 0.08, (26 + i * 16) * top.s * 0.08, (10 + i * 5) * top.s * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(90,84,80,0.5)";
  ctx.beginPath();
  ctx.ellipse(top.x, top.y + 4, 30 * top.s * 0.08, 9 * top.s * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawAshWall(ctx, g, P, W, H) {
  const fr = front(g);
  if (fr.decision !== "ash") return;
  const wallZ = FRONT_GATE_Z + 1500;
  if (g.dist > wallZ + 900) return; // behind us
  const top = P.project(0, 1500, wallZ);
  const bot = P.project(0, 0, wallZ);
  if (!top || !bot) return;
  const left = P.project(-2400, 750, wallZ);
  const right = P.project(2400, 750, wallZ);
  const x0 = left ? left.x : 0;
  const x1 = right ? right.x : W;
  const grad = ctx.createLinearGradient(0, top.y, 0, bot.y);
  grad.addColorStop(0, "rgba(72,66,84,0.35)");
  grad.addColorStop(0.45, "rgba(58,52,70,0.60)");
  grad.addColorStop(1, "rgba(48,44,58,0.75)");
  ctx.fillStyle = grad;
  ctx.fillRect(x0, top.y, x1 - x0, bot.y - top.y);
  // darker core along the flight axis
  const core = ctx.createLinearGradient(x0, 0, x1, 0);
  core.addColorStop(0, "rgba(40,36,50,0)");
  core.addColorStop(0.5, "rgba(40,36,50,0.30)");
  core.addColorStop(1, "rgba(40,36,50,0)");
  ctx.fillStyle = core;
  ctx.fillRect(x0, top.y, x1 - x0, bot.y - top.y);
  // billowing top edge
  ctx.fillStyle = "rgba(52,46,60,0.55)";
  for (let i = 0; i < 26; i++) {
    const fx = x0 + (x1 - x0) * (i / 25);
    const fy = top.y + Math.sin(i * 1.7 + g.time * 0.5) * 10;
    ctx.beginPath();
    ctx.ellipse(fx, fy, (x1 - x0) / 22, 16 + hash(i * 3.1) * 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // drifting ash particles inside the wall
  ctx.fillStyle = "rgba(200,192,205,0.35)";
  for (let i = 0; i < 120; i++) {
    const seed = i * 17.31;
    const px = x0 + hash(seed) * (x1 - x0);
    const py = top.y + ((hash(seed + 5) + g.time * 0.02 * (0.5 + hash(seed + 9))) % 1) * (bot.y - top.y);
    const r = 1 + hash(seed + 2) * 2.4;
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
  }
  // horizontal streaks
  ctx.strokeStyle = "rgba(170,160,178,0.35)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) {
    const seed = i * 29.7;
    const py = top.y + hash(seed) * (bot.y - top.y);
    const px = x0 + ((hash(seed + 3) + g.time * 0.05) % 1) * (x1 - x0);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 26 + hash(seed + 8) * 30, py); ctx.stroke();
  }
  // occasional lightning flicker
  if ((g.time * 0.6) % 3.7 < 0.07) {
    ctx.fillStyle = "rgba(220,225,255,0.16)";
    ctx.fillRect(x0, top.y, x1 - x0, bot.y - top.y);
  }
}

function drawRing(ctx, g, P, ring, isNext) {
  const p = P.project(ring.x, ring.y, ring.z);
  if (!p) return;
  const r = 50 * p.s;
  if (r < 2) return;
  const pulse = 1 + 0.05 * Math.sin(g.time * 3.2);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const glow = ctx.createRadialGradient(p.x, p.y, r * 0.4, p.x, p.y, r * 1.7);
  const gold = ring.bonus ? "255,150,60" : "255,205,80";
  glow.addColorStop(0, `rgba(${gold},${isNext ? 0.5 : 0.22})`);
  glow.addColorStop(1, `rgba(${gold},0)`);
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = ring.bonus ? "#ff9a3c" : isNext ? "#ffd94d" : "rgba(255,217,77,0.65)";
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.beginPath(); ctx.arc(p.x, p.y, r * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,240,0.85)";
  ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.86 * pulse, 0, Math.PI * 2); ctx.stroke();
}

function drawStrip(ctx, g, P) {
  const z0 = MISSION_LENGTH - 420;
  const z1 = MISSION_LENGTH + 260;
  const a = P.project(-38, terrainHeight(g, -38, z0) + 2, z0);
  const b = P.project(38, terrainHeight(g, 38, z0) + 2, z0);
  const c = P.project(38, terrainHeight(g, 38, z1) + 2, z1);
  const d = P.project(-38, terrainHeight(g, -38, z1) + 2, z1);
  if (!a || !b || !c || !d) return;
  ctx.fillStyle = "#4c4c52";
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const m0 = P.project(0, terrainHeight(g, 0, z0) + 3, z0);
  const m1 = P.project(0, terrainHeight(g, 0, z1) + 3, z1);
  if (m0 && m1) { ctx.moveTo(m0.x, m0.y); ctx.lineTo(m1.x, m1.y); ctx.stroke(); }
}

function drawGlideReach(ctx, g, P) {
  const reach = Math.min(glideReachKm(g) * 1000, 2300);
  ctx.strokeStyle = "rgba(120,230,255,0.75)";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  let started = false;
  for (let d = 60; d <= reach; d += 120) {
    const z = g.dist + d;
    const p = P.project(g.latX, terrainHeight(g, g.latX, z) + 4, z);
    if (!p) continue;
    if (!started) { ctx.moveTo(p.x, p.y); started = true; }
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

export function drawPlane(ctx, g, W, H, spanOverride) {
  const ac = aircraft(g);
  const cx = spanOverride ? 0 : W / 2 + g.bank * W * 0.045;
  const cy = spanOverride ? 0 : H * 0.70 + g.pitch * H * 0.02;
  const span = spanOverride || W * 0.37;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(g.bank * 0.42);
  // wingtip vortices
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * span * 0.5, -span * 0.02);
    ctx.quadraticCurveTo(side * span * 0.62, span * 0.10, side * span * 0.55, span * 0.22);
    ctx.stroke();
  }
  // wings (rear view, slight dihedral)
  for (const side of [-1, 1]) {
    const grad = ctx.createLinearGradient(0, 0, side * span * 0.5, 0);
    grad.addColorStop(0, ac.wing);
    grad.addColorStop(1, ac.color);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * span * 0.06, -span * 0.03);
    ctx.lineTo(side * span * 0.5, -span * 0.09);
    ctx.lineTo(side * span * 0.5, -span * 0.015);
    ctx.lineTo(side * span * 0.06, span * 0.045);
    ctx.closePath();
    ctx.fill();
    // ash coating on the wing, density follows state
    const specks = Math.floor(g.ash * 1.6);
    ctx.fillStyle = "rgba(70,66,72,0.55)";
    for (let i = 0; i < specks; i++) {
      const t = hash(i * 7.3 + side * 3);
      const px = side * span * (0.08 + t * 0.4);
      const py = -span * 0.05 + hash(i * 3.9) * span * 0.07;
      ctx.beginPath(); ctx.arc(px, py, 1.6 + hash(i * 5.1) * 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = `rgba(60,56,64,${Math.min(0.5, g.ash / 160)})`;
    ctx.fillRect(side > 0 ? span * 0.06 : -span * 0.5, -span * 0.075, span * 0.44, span * 0.045);
  }
  // fuselage
  const fus = ctx.createLinearGradient(0, -span * 0.09, 0, span * 0.07);
  fus.addColorStop(0, ac.color);
  fus.addColorStop(1, "#2e2a33");
  ctx.fillStyle = fus;
  ctx.beginPath();
  ctx.ellipse(0, -span * 0.01, span * 0.095, span * 0.10, 0, 0, Math.PI * 2);
  ctx.fill();
  // canopy glint
  ctx.fillStyle = "rgba(190,225,255,0.85)";
  ctx.beginPath();
  ctx.ellipse(0, -span * 0.045, span * 0.04, span * 0.028, 0, 0, Math.PI * 2);
  ctx.fill();
  // tail fin(s)
  ctx.fillStyle = ac.color;
  if (ac.tail === "twin") {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * span * 0.16, -span * 0.02);
      ctx.lineTo(side * span * 0.20, -span * 0.11);
      ctx.lineTo(side * span * 0.24, -span * 0.11);
      ctx.lineTo(side * span * 0.22, -span * 0.02);
      ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(-span * 0.012, -span * 0.05);
    ctx.lineTo(0, -span * 0.125);
    ctx.lineTo(span * 0.045, -span * 0.05);
    ctx.closePath(); ctx.fill();
  }
  // horizontal stabilizers
  ctx.fillStyle = ac.wing;
  ctx.beginPath();
  ctx.moveTo(-span * 0.20, span * 0.035);
  ctx.lineTo(span * 0.20, span * 0.035);
  ctx.lineTo(span * 0.16, span * 0.06);
  ctx.lineTo(-span * 0.16, span * 0.06);
  ctx.closePath(); ctx.fill();
  // cargo pod
  ctx.fillStyle = "#8a6f4d";
  ctx.fillRect(-span * 0.055, span * 0.045, span * 0.11, span * 0.05);
  ctx.strokeStyle = "#5e4a30";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-span * 0.055, span * 0.045, span * 0.11, span * 0.05);
  ctx.beginPath();
  ctx.moveTo(-span * 0.055, span * 0.07); ctx.lineTo(span * 0.055, span * 0.07); ctx.stroke();
  // nav lights
  ctx.fillStyle = "#ff5040";
  ctx.beginPath(); ctx.arc(-span * 0.5, -span * 0.05, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#40ff70";
  ctx.beginPath(); ctx.arc(span * 0.5, -span * 0.05, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawRain(ctx, g, W, H) {
  ctx.strokeStyle = "rgba(190,215,240,0.5)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const seed = i * 23.7;
    const x = ((hash(seed) + g.time * 0.03) % 1) * W;
    const y = ((hash(seed + 4) + g.time * 0.55) % 1) * H;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 14);
  }
  ctx.stroke();
}

export function drawScene(ctx, g, W, H) {
  const P = makeProjector(g, W, H);
  drawSky(ctx, g, W, H, P.horizon);
  const wallZ = FRONT_GATE_Z + 1500;
  const farZ = g.dist + 2600;
  drawTerrainRows(ctx, g, P, W, H, Math.max(wallZ, g.dist), farZ);
  drawVolcanoPlume(ctx, g, P);
  drawAshWall(ctx, g, P, W, H);
  drawTerrainRows(ctx, g, P, W, H, g.dist - 40, Math.min(wallZ, farZ));
  drawRiver(ctx, g, P);
  drawStrip(ctx, g, P);
  drawGlideReach(ctx, g, P);
  // rings far to near
  const visible = [...g.rings3d, ...g.bonus3d].filter((r) => !r.taken && !r.missed && r.z > g.dist - 20);
  visible.sort((a, b) => b.z - a.z);
  const next = visible[visible.length - 1];
  for (const ring of visible) drawRing(ctx, g, P, ring, ring === next);
  // plane ground shadow
  const shadow = P.project(g.latX, terrainHeight(g, g.latX, g.dist + 30) + 3, g.dist + 30);
  if (shadow) {
    ctx.fillStyle = "rgba(20,30,20,0.35)";
    ctx.beginPath();
    ctx.ellipse(shadow.x, shadow.y, 60 * shadow.s, 12 * shadow.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawPlane(ctx, g, W, H);
  if (front(g).id === "rain") drawRain(ctx, g, W, H);
  // ash haze near the plane when ash is heavy
  if (g.ash > 30) {
    ctx.fillStyle = `rgba(70,64,74,${(g.ash - 30) / 500})`;
    ctx.fillRect(0, 0, W, H);
  }
}
