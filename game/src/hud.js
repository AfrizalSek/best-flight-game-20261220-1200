// ASHWING chase-cam — flight HUD: compass tape, speed/altitude tapes,
// decision banner, checklist, minimap, cockpit gauge strip.

import { mission, front, glideReachKm } from "./state.js";
import { DECISIONS, VOLCANOES, TOTAL_RINGS } from "./data.js";

const PANEL = "rgba(9,15,25,0.74)";
const EDGE = "rgba(255,205,110,0.5)";
const INK = "#f4ecd9";
const DIM = "#b9c4d4";
const AMBER = "#ffc94d";

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = "left", weight = "700") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

export function drawCompass(ctx, g, W, H) {
  const w = Math.min(360, W * 0.34);
  const x = W / 2 - w / 2;
  const y = H > W ? 208 : 10;
  panel(ctx, x, y, w, 40);
  const names = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 4, y + 2, w - 8, 36); ctx.clip();
  for (let d = -60; d <= 60; d += 5) {
    const heading = ((g.heading + d) % 360 + 360) % 360;
    const px = W / 2 + d * (w / 110);
    const major = Math.round(heading) % 15 === 0;
    ctx.strokeStyle = major ? AMBER : DIM;
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(px, y + 26);
    ctx.lineTo(px, y + (major ? 16 : 21));
    ctx.stroke();
  }
  names.forEach((name, i) => {
    const offset = ((i * 45 - g.heading + 540) % 360) - 180;
    if (Math.abs(offset) <= 58) text(ctx, name, W / 2 + offset * (w / 110), y + 9, 11, AMBER, "center");
  });
  ctx.restore();
  ctx.fillStyle = "#ff5040";
  ctx.beginPath();
  ctx.moveTo(W / 2 - 5, y + 40); ctx.lineTo(W / 2 + 5, y + 40); ctx.lineTo(W / 2, y + 33);
  ctx.closePath(); ctx.fill();
  text(ctx, `HDG ${String(Math.round(((g.heading % 360) + 360) % 360)).padStart(3, "0")}°`, W / 2, y + 52, 12, INK, "center");
}

function drawTape(ctx, x, y, h, value, step, label, unit) {
  panel(ctx, x, y, 58, h);
  const mid = y + h / 2;
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 2, y + 2, 54, h - 4); ctx.clip();
  const base = Math.round(value / step) * step;
  for (let i = -4; i <= 4; i++) {
    const v = base + i * step;
    const py = mid - (v - value) * (h / (step * 6));
    ctx.strokeStyle = DIM;
    ctx.beginPath(); ctx.moveTo(x + 34, py); ctx.lineTo(x + 46, py); ctx.stroke();
    text(ctx, String(v), x + 30, py, 10, DIM, "right", "600");
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(x + 46, mid - 6); ctx.lineTo(x + 56, mid); ctx.lineTo(x + 46, mid + 6);
  ctx.closePath(); ctx.fill();
  text(ctx, label, x + 29, y + h + 12, 11, INK, "center");
  panel(ctx, x + 1, y - 28, 56, 21);
  text(ctx, `${Math.round(value)} ${unit}`, x + 29, y - 17, 12.5, AMBER, "center");
}

export function drawMissionPanel(ctx, g, W, H, portrait) {
  const w = portrait ? W * 0.52 : 270;
  const x = 12, y = 12;
  const m = mission(g);
  panel(ctx, x, y, w, 168);
  text(ctx, `MISSION ${g.missionIndex + 1}/24`, x + 12, y + 20, 13, AMBER);
  text(ctx, m.name.toUpperCase(), x + 12, y + 42, portrait ? 15 : 17, INK);
  text(ctx, `${m.from} → ${m.to}`, x + 12, y + 62, 11, DIM, "left", "600");
  let cy = y + 86;
  for (const item of g.checklist) {
    const mark = item.done ? "✓" : "○";
    const col = item.done ? "#7dd87d" : DIM;
    text(ctx, mark, x + 14, cy, 13, col);
    const label = item.progress ? `${item.label} ${item.progress()}` : item.label;
    text(ctx, label, x + 34, cy, 12, item.done ? INK : DIM, "left", "600");
    cy += 17;
  }
}

export function drawMinimap(ctx, g, x, y, w, h) {
  panel(ctx, x, y, w, h);
  text(ctx, "JAVA → LOMBOK RELIEF ROUTE", x + w / 2, y + 13, 10, DIM, "center", "600");
  const px = (v) => x + 12 + v.x * (w - 24);
  const py = (v) => y + 24 + v.y * (h - 40);
  ctx.strokeStyle = "rgba(255,201,77,0.65)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  VOLCANOES.forEach((v, i) => { if (i === 0) ctx.moveTo(px(v), py(v)); else ctx.lineTo(px(v), py(v)); });
  ctx.stroke();
  VOLCANOES.forEach((v, i) => {
    const active = mission(g).volcano === i;
    ctx.fillStyle = active ? "#ff7a3c" : "#8fa3bd";
    ctx.beginPath();
    ctx.moveTo(px(v), py(v) - (active ? 8 : 5));
    ctx.lineTo(px(v) - (active ? 7 : 5), py(v) + 4);
    ctx.lineTo(px(v) + (active ? 7 : 5), py(v) + 4);
    ctx.closePath(); ctx.fill();
    if (active) text(ctx, v.name.toUpperCase(), px(v), py(v) + 14, 9, AMBER, "center");
  });
  const v = VOLCANOES[mission(g).volcano];
  ctx.fillStyle = "#7dd87d";
  ctx.beginPath(); ctx.arc(px(v) + 10, py(v) - 6, 3, 0, Math.PI * 2); ctx.fill();
}

export function drawScorePanel(ctx, g, W, H, portrait) {
  const w = portrait ? W * 0.42 : 250;
  const x = W - w - 12, y = 12;
  panel(ctx, x, y, w, 84);
  text(ctx, "SCORE", x + 12, y + 18, 11, DIM);
  text(ctx, g.score.toLocaleString("en-US"), x + 12, y + 42, 26, INK);
  text(ctx, `×${(Math.min(1 + 0.5 * Math.max(0, g.streak - 1), 4)).toFixed(1)} STREAK`, x + w - 12, y + 42, 14, AMBER, "right");
  text(ctx, `RINGS ${g.rings}/${TOTAL_RINGS}`, x + 12, y + 68, 13, "#7dd87d");
  text(ctx, `ASH ${Math.round(g.ash)}%`, x + w - 12, y + 68, 13, g.ash > 60 ? "#ff7a3c" : DIM, "right");
  drawMinimap(ctx, g, x, y + 92, w, portrait ? 96 : 118);
}

export function drawDecisionBanner(ctx, g, W, H, portrait) {
  if (g.phase !== "decision") return;
  const d = DECISIONS[front(g).decision];
  if (!d) return;
  const w = portrait ? W * 0.94 : Math.min(620, W * 0.56);
  const x = W / 2 - w / 2;
  const y = portrait ? H * 0.34 : H * 0.15;
  panel(ctx, x, y, w, 118);
  ctx.fillStyle = "rgba(255,122,60,0.16)";
  ctx.fillRect(x, y, w, 34);
  text(ctx, `⚠ ${d.title}`, x + 14, y + 18, portrait ? 15 : 17, "#ffb03c");
  text(ctx, `${g.decisionTimer.toFixed(1)}s`, x + w - 14, y + 18, 17, "#ff5040", "right");
  const rows = [d.optionA, d.optionB];
  rows.forEach((opt, i) => {
    const ry = y + 56 + i * 30;
    ctx.fillStyle = i === 0 ? "rgba(125,216,125,0.14)" : "rgba(255,160,60,0.14)";
    ctx.beginPath(); ctx.roundRect(x + 10, ry - 13, w - 20, 26, 6); ctx.fill();
    text(ctx, opt.key, x + 24, ry, 15, AMBER, "center");
    text(ctx, opt.label, x + 42, ry, 14, INK);
    text(ctx, opt.detail(g), x + w - 16, ry, 12.5, DIM, "right", "600");
  });
}

export function drawGauges(ctx, g, W, H, portrait) {
  const gauges = [
    { label: "ASH", value: `${Math.round(g.ash)}%`, frac: g.ash / 100, color: "#c9a0ff" },
    { label: "HULL", value: `${Math.round(g.hull)}%`, frac: g.hull / 100, color: "#7dd87d" },
    { label: "FUEL", value: `${Math.round(g.fuel)}%`, frac: g.fuel / 100, color: "#ffc94d" },
    { label: "CARGO", value: `${Math.round(g.cargo)}%`, frac: g.cargo / 100, color: "#8fd0ff" },
    { label: "STREAK", value: `×${(Math.min(1 + 0.5 * Math.max(0, g.streak - 1), 4)).toFixed(1)}`, frac: Math.min(1, g.streak / 7), color: "#ffd94d" },
    { label: "WIND", value: `${front(g).wind} kt`, frac: front(g).wind / 25, color: "#b9c4d4" },
    { label: "GLIDE", value: `${glideReachKm(g).toFixed(1)} km`, frac: Math.min(1, glideReachKm(g) / 30), color: "#78e6ff" },
  ];
  const stripH = portrait ? 108 : 62;
  const y = H - stripH - 8;
  panel(ctx, 8, y, W - 16, stripH);
  const perRow = portrait ? 4 : 7;
  const gw = (W - 32) / perRow;
  gauges.forEach((gauge, i) => {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const gx = 16 + col * gw;
    const gy = y + 12 + row * 48;
    text(ctx, gauge.label, gx + 4, gy, 10, DIM, "left", "600");
    text(ctx, gauge.value, gx + gw - 8, gy, 12, INK, "right");
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath(); ctx.roundRect(gx + 4, gy + 9, gw - 12, 7, 3); ctx.fill();
    ctx.fillStyle = gauge.color;
    ctx.beginPath(); ctx.roundRect(gx + 4, gy + 9, (gw - 12) * Math.max(0, Math.min(1, gauge.frac)), 7, 3); ctx.fill();
  });
}

export function drawScaleBanner(ctx, g, W, H, portrait) {
  const y = H - (portrait ? 148 : 96);
  const label = "1,440 FLIGHTS · 24 MISSIONS × 3 MODES × 5 AIRCRAFT × 4 FRONTS · 78 RINGS · 8 VOLCANOES";
  ctx.font = `700 ${portrait ? 10.5 : 13}px system-ui, sans-serif`;
  const tw = ctx.measureText(label).width;
  panel(ctx, W / 2 - tw / 2 - 12, y - 13, tw + 24, 26);
  text(ctx, label, W / 2, y + 1, portrait ? 10.5 : 13, AMBER, "center");
}

export function drawHud(ctx, g, W, H) {
  const portrait = H > W;
  drawCompass(ctx, g, W, H);
  drawMissionPanel(ctx, g, W, H, portrait);
  drawScorePanel(ctx, g, W, H, portrait);
  if (!portrait) {
    drawTape(ctx, 12, H * 0.36, 190, g.speed, 20, "SPD", "kt");
    drawTape(ctx, W - 70, H * 0.36, 190, g.alt, 200, "ALT", "m");
  } else {
    text(ctx, `${Math.round(g.speed)} kt`, 16, H * 0.30, 16, AMBER);
    text(ctx, `${Math.round(g.alt)} m`, W - 16, H * 0.30, 16, AMBER, "right");
  }
  drawDecisionBanner(ctx, g, W, H, portrait);
  drawScaleBanner(ctx, g, W, H, portrait);
  drawGauges(ctx, g, W, H, portrait);
  if (g.messageTimer > 0 && g.message) {
    const y = portrait ? H * 0.62 : H * 0.66;
    ctx.font = "700 15px system-ui, sans-serif";
    const tw = ctx.measureText(g.message).width;
    panel(ctx, W / 2 - tw / 2 - 14, y - 15, tw + 28, 30);
    text(ctx, g.message, W / 2, y + 1, 15, INK, "center");
  }
}
