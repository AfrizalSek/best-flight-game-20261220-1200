// ASHWING chase-cam — menu, route map, hangar and result screens.
// Hit areas are registered per frame and consumed by main.js input.

import { MISSIONS, AIRCRAFT, MODES, REFITS, MEDALS, VOLCANOES, FRONTS, missionRings } from "./data.js";
import { mission, refreshMedals } from "./state.js";
import { drawScene, drawPlane } from "./render.js";

const PANEL = "rgba(9,15,25,0.82)";
const EDGE = "rgba(255,205,110,0.55)";
const INK = "#f4ecd9";
const DIM = "#b9c4d4";
const AMBER = "#ffc94d";

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1; ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = "left", weight = "700") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function button(ctx, hits, id, x, y, w, h, label, active) {
  ctx.fillStyle = active ? "rgba(255,201,77,0.28)" : "rgba(255,255,255,0.07)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = active ? AMBER : "rgba(255,255,255,0.25)";
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, Math.min(15, h * 0.42), active ? AMBER : INK, "center");
  hits.push({ id, x, y, w, h });
}

export function drawMenu(ctx, g, W, H, hits) {
  drawScene(ctx, g.backdrop || g, W, H);
  ctx.fillStyle = "rgba(6,10,18,0.45)";
  ctx.fillRect(0, 0, W, H);
  const portrait = H > W;
  text(ctx, "ASHWING", W / 2, H * 0.13, portrait ? 44 : 58, INK, "center", "900");
  text(ctx, "EVERY RING SHEDS THE ASH OFF YOUR WINGS", W / 2, H * 0.13 + (portrait ? 34 : 44), portrait ? 12 : 15, AMBER, "center");
  text(ctx, "1,440 FLIGHTS · 24 MISSIONS × 3 MODES × 5 AIRCRAFT × 4 FRONTS", W / 2, H * 0.13 + (portrait ? 54 : 68), portrait ? 10 : 12, DIM, "center", "600");

  const pw = portrait ? W * 0.92 : Math.min(760, W * 0.72);
  const px = W / 2 - pw / 2;
  let y = H * 0.30;
  panel(ctx, px, y, pw, portrait ? 330 : 300);
  text(ctx, "MODE", px + 16, y + 22, 12, DIM);
  MODES.forEach((m, i) => {
    const bw = (pw - 48) / 3;
    button(ctx, hits, `mode:${m.id}`, px + 16 + i * (bw + 8), y + 36, bw, 38, m.name, g.mode === m.id);
  });
  text(ctx, MODES.find((m) => m.id === g.mode).blurb, px + 16, y + 88, 12, DIM, "left", "600");

  text(ctx, "AIRCRAFT", px + 16, y + 116, 12, DIM);
  AIRCRAFT.forEach((a, i) => {
    const bw = (pw - 48) / 5;
    button(ctx, hits, `aircraft:${i}`, px + 16 + i * (bw + 8), y + 130, bw, 38, a.name, g.aircraftIndex === i);
  });
  const ac = AIRCRAFT[g.aircraftIndex];
  text(ctx, `Climb ${ac.climb} m/s · Glide ${ac.glide}:1 · Hull ${ac.hull} · Ring shed −${ac.ashShed}% · ${ac.speed} kt`, px + 16, y + 182, 12, DIM, "left", "600");

  text(ctx, "MISSION", px + 16, y + 210, 12, DIM);
  const perRow = portrait ? 6 : 12;
  const cell = (pw - 32 - (perRow - 1) * 6) / perRow;
  MISSIONS.forEach((_m, i) => {
    const col = i % perRow;
    const row = Math.floor(i / perRow);
    const locked = g.mode === "campaign" && i > g.unlockedMission;
    const bx = px + 16 + col * (cell + 6);
    const by = y + 224 + row * (cell + 6);
    ctx.fillStyle = g.missionIndex === i ? "rgba(255,201,77,0.35)" : locked ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.09)";
    ctx.beginPath(); ctx.roundRect(bx, by, cell, cell, 6); ctx.fill();
    text(ctx, locked ? "🔒" : String(i + 1), bx + cell / 2, by + cell / 2 + 1, 13, locked ? DIM : INK, "center");
    if (!locked) hits.push({ id: `mission:${i}`, x: bx, y: by, w: cell, h: cell });
  });
  const m = mission(g);
  text(ctx, `${g.missionIndex + 1}. ${m.name} — ${FRONTS[m.front].name} · ${missionRings(g.missionIndex)} rings`, px + 16, y + (portrait ? 316 : 288), 12.5, AMBER, "left", "600");

  const by = y + (portrait ? 344 : 314);
  button(ctx, hits, "start", W / 2 - 130, by, 260, 48, "▶  TAKE OFF", true);
  button(ctx, hits, "map", W / 2 - 130, by + 58, 124, 38, "ROUTE MAP", false);
  button(ctx, hits, "hangar", W / 2 + 6, by + 58, 124, 38, "HANGAR", false);
  text(ctx, "Steer ←→ / A D · Pitch ↑↓ / W S · Decisions 1 / 2 · Touch drag works too", W / 2, by + 118, 11.5, DIM, "center", "600");
}

export function drawMap(ctx, g, W, H, hits) {
  ctx.fillStyle = "#101c2c";
  ctx.fillRect(0, 0, W, H);
  text(ctx, "RELIEF ROUTE — JAVA → BALI → LOMBOK", W / 2, 34, 20, INK, "center", "800");
  text(ctx, "24 missions · 78 rings · 8 volcanoes · 24 strips", W / 2, 60, 12.5, DIM, "center", "600");
  const mx = W * 0.06, my = H * 0.16, mw = W * 0.88, mh = H * 0.52;
  panel(ctx, mx, my, mw, mh);
  // stylised island chain
  const mapY = (v) => my + 40 + ((v.y - 0.28) / 0.34) * (mh - 110);
  ctx.strokeStyle = "rgba(140,190,120,0.5)";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath();
  VOLCANOES.forEach((v, i) => {
    const x = mx + 30 + v.x * (mw - 60);
    const y = mapY(v);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,201,77,0.8)";
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  VOLCANOES.forEach((v, i) => {
    const x = mx + 30 + v.x * (mw - 60);
    const y = mapY(v);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  VOLCANOES.forEach((v, i) => {
    const x = mx + 30 + v.x * (mw - 60);
    const y = mapY(v);
    const active = mission(g).volcano === i;
    ctx.fillStyle = active ? "#ff7a3c" : "#c8b28a";
    ctx.beginPath();
    ctx.moveTo(x, y - (active ? 20 : 14));
    ctx.lineTo(x - (active ? 17 : 12), y + 10);
    ctx.lineTo(x + (active ? 17 : 12), y + 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath(); ctx.ellipse(x + 8, y - (active ? 24 : 17), 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    text(ctx, v.name, x, y + 24, active ? 13 : 11, active ? AMBER : DIM, "center");
    const count = MISSIONS.filter((mm) => mm.volcano === i).length;
    text(ctx, `${count} missions`, x, y + 40, 10, DIM, "center", "600");
  });
  // mission dots along the route
  MISSIONS.forEach((mm, i) => {
    const v = VOLCANOES[mm.volcano];
    const x = mx + 30 + v.x * (mw - 60) + ((i % 3) - 1) * 30;
    const y = mapY(v) + 62;
    const done = i < g.missionsDone;
    ctx.fillStyle = i === g.missionIndex ? AMBER : done ? "#7dd87d" : "#5a6d84";
    ctx.beginPath(); ctx.arc(x, y, i === g.missionIndex ? 9 : 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, String(i + 1), x, y + 1, 9.5, "#101c2c", "center", "800");
    hits.push({ id: `mission:${i}`, x: x - 9, y: y - 9, w: 18, h: 18 });
  });
  // selected mission card
  const m = mission(g);
  const cy = my + mh + 16;
  panel(ctx, mx, cy, mw, 92);
  text(ctx, `MISSION ${g.missionIndex + 1}/24 · ${m.name.toUpperCase()}`, mx + 16, cy + 22, 16, AMBER);
  text(ctx, `${m.from} → ${m.to} · ${VOLCANOES[m.volcano].name} · ${FRONTS[m.front].name} · ${missionRings(g.missionIndex)} rings · cargo ${m.manifest} units (bonus ${25 * m.manifest})`, mx + 16, cy + 46, 12.5, DIM, "left", "600");
  text(ctx, `Campaign: ${g.missionsDone}/24 delivered · rings ${g.rings}/78 · score ${g.score.toLocaleString("en-US")}`, mx + 16, cy + 68, 12.5, INK, "left", "600");
  button(ctx, hits, "start", mx + mw - 196, cy + 24, 180, 44, "▶  FLY THIS", true);
  button(ctx, hits, "menu", 16, H - 52, 120, 38, "← MENU", false);
}

export function drawHangar(ctx, g, W, H, hits) {
  refreshMedals(g);
  ctx.fillStyle = "#141a24";
  ctx.fillRect(0, 0, W, H);
  text(ctx, "HANGAR", W / 2, 32, 22, INK, "center", "800");
  text(ctx, `Coins ${g.coins} · Score ${g.score.toLocaleString("en-US")} · Medals ${g.medals.size}/12 · Refits ${g.ownedRefits.size}/16`, W / 2, 58, 13, AMBER, "center", "600");
  const portrait = H > W;
  // aircraft cards
  const acY = 78;
  const acW = (W - 48) / (portrait ? 2 : 5);
  AIRCRAFT.forEach((a, i) => {
    const col = portrait ? i % 2 : i;
    const row = portrait ? Math.floor(i / 2) : 0;
    const x = 16 + col * (acW + 8);
    const y = acY + row * 128;
    panel(ctx, x, y, acW, 118);
    ctx.save();
    ctx.translate(x + acW / 2, y + 46);
    const keep = g.aircraftIndex;
    g.aircraftIndex = i;
    drawPlane(ctx, g, 0, 0, acW * 0.82);
    g.aircraftIndex = keep;
    ctx.restore();
    text(ctx, a.name, x + acW / 2, y + 82, 14, g.aircraftIndex === i ? AMBER : INK, "center");
    text(ctx, `${a.speed} kt · shed −${a.ashShed}%`, x + acW / 2, y + 100, 10.5, DIM, "center", "600");
    hits.push({ id: `aircraft:${i}`, x, y, w: acW, h: 118 });
  });
  // refits grid
  const ry = acY + (portrait ? 400 : 140);
  text(ctx, "REFITS — every one changes a real flight number", 16, ry, 12, DIM);
  const perRow = portrait ? 2 : 4;
  const rw = (W - 32 - (perRow - 1) * 8) / perRow;
  REFITS.forEach((r, i) => {
    const col = i % perRow;
    const row = Math.floor(i / perRow);
    const x = 16 + col * (rw + 8);
    const y = ry + 14 + row * 62;
    const owned = g.ownedRefits.has(r.id);
    panel(ctx, x, y, rw, 54);
    text(ctx, r.name, x + 10, y + 16, 12, owned ? "#7dd87d" : INK);
    text(ctx, r.text, x + 10, y + 34, 10.5, DIM, "left", "600");
    text(ctx, owned ? "OWNED" : `${r.price}c`, x + rw - 10, y + 16, 11, owned ? "#7dd87d" : AMBER, "right");
    if (!owned) hits.push({ id: `refit:${r.id}`, x, y, w: rw, h: 54 });
  });
  // medals row
  const my = ry + 14 + Math.ceil(REFITS.length / perRow) * 62 + 16;
  text(ctx, "MEDALS", 16, my, 12, DIM);
  MEDALS.forEach((m, i) => {
    const x = 16 + i * ((W - 32) / 12);
    const earned = g.medals.has(m.id);
    ctx.fillStyle = earned ? AMBER : "rgba(255,255,255,0.12)";
    ctx.beginPath(); ctx.arc(x + 16, my + 26, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, earned ? "★" : "·", x + 16, my + 27, 13, earned ? "#101c2c" : DIM, "center");
    text(ctx, m.name.split(" ")[0], x + 16, my + 48, 8.5, earned ? INK : DIM, "center", "600");
  });
  button(ctx, hits, "menu", 16, H - 52, 120, 38, "← MENU", false);
  button(ctx, hits, "start", W - 196, H - 52, 180, 38, "▶  TAKE OFF", true);
}

export function drawResult(ctx, g, W, H, hits) {
  drawScene(ctx, g, W, H);
  ctx.fillStyle = "rgba(6,10,18,0.55)";
  ctx.fillRect(0, 0, W, H);
  const pw = Math.min(560, W * 0.9);
  const px = W / 2 - pw / 2;
  const py = H * 0.22;
  panel(ctx, px, py, pw, 300);
  text(ctx, `MISSION ${g.missionIndex + 1} DELIVERED`, W / 2, py + 34, 20, INK, "center", "800");
  text(ctx, `GRADE ${g.grade}`, W / 2, py + 86, 52, AMBER, "center", "900");
  const rows = [
    ["Rings threaded", `${g.missionRings}/${missionRings(g.missionIndex)} (+${g.missionBonusRings} bonus)`],
    ["Hull remaining", `${Math.round(g.hull)}%`],
    ["Cargo delivered", `${Math.round(g.cargo)}%`],
    ["Campaign score", g.score.toLocaleString("en-US")],
    ["Campaign rings", `${g.rings}/78`],
    ["Medals", `${g.medals.size}/12`],
  ];
  rows.forEach((r, i) => {
    text(ctx, r[0], px + 28, py + 132 + i * 24, 13, DIM);
    text(ctx, r[1], px + pw - 28, py + 132 + i * 24, 13, INK, "right");
  });
  if (g.missionIndex < 23) button(ctx, hits, "next", W / 2 - 110, py + 292, 220, 44, "NEXT MISSION ▶", true);
  button(ctx, hits, "menu", W / 2 - 110, py + (g.missionIndex < 23 ? 346 : 292), 220, 40, "MENU", false);
}
