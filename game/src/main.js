// ASHWING chase-cam — boot, input, game loop, screenshot staging.

import { createGame, startMission, stepFlight, resolveDecision, simulateCampaign, autoBuyRefits, land } from "./state.js";
import { drawScene } from "./render.js";
import { drawHud } from "./hud.js";
import { drawMenu, drawMap, drawHangar, drawResult } from "./screens.js";
import { REFITS } from "./data.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let W = 1280, H = 800;

function resize() {
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = W + "px";
  canvas.style.height = H + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize);
resize();

const g = createGame();
g.backdrop = simulateCampaign(createGame(), 9);
g.backdrop.time = 12;
g.backdrop.latX = -30;
g.backdrop.alt = 930;

const keys = {};
const touch = { active: false, startX: 0, startY: 0, bank: 0, pitch: 0 };
let hits = [];
let frozen = false;
let resultDelay = 0;

function currentInput() {
  let bank = 0, pitch = 0;
  if (keys.ArrowLeft || keys.KeyA) bank -= 1;
  if (keys.ArrowRight || keys.KeyD) bank += 1;
  if (keys.ArrowUp || keys.KeyW) pitch += 1;
  if (keys.ArrowDown || keys.KeyS) pitch -= 1;
  if (touch.active) { bank += touch.bank; pitch += touch.pitch; }
  return { bank: Math.max(-1, Math.min(1, bank)), pitch: Math.max(-1, Math.min(1, pitch)) };
}

function startFlight() {
  if (g.mode === "campaign" && g.missionIndex === 0 && g.missionsDone === 0 && g.score > 0) {
    const keep = { mode: g.mode, aircraftIndex: g.aircraftIndex, backdrop: g.backdrop };
    Object.assign(g, createGame(), keep);
  }
  startMission(g, g.missionIndex);
  g.screen = "flight";
  if (g.mode === "storm") g.stormTimer = 90;
}

function handleHit(id) {
  if (id.startsWith("mode:")) g.mode = id.slice(5);
  else if (id.startsWith("aircraft:")) g.aircraftIndex = Number(id.slice(9));
  else if (id.startsWith("mission:")) g.missionIndex = Number(id.slice(8));
  else if (id.startsWith("refit:")) {
    const r = REFITS.find((x) => x.id === id.slice(6));
    if (r && g.coins >= r.price && !g.ownedRefits.has(r.id)) {
      g.coins -= r.price;
      g.ownedRefits.add(r.id);
    }
  }
  else if (id === "start") startFlight();
  else if (id === "map") g.screen = "map";
  else if (id === "hangar") g.screen = "hangar";
  else if (id === "menu") g.screen = "menu";
  else if (id === "next") { g.missionIndex = Math.min(23, g.missionIndex + 1); startFlight(); }
}

function decisionHit(x, y) {
  if (g.screen !== "flight" || g.phase !== "decision") return false;
  const portrait = H > W;
  const w = portrait ? W * 0.94 : Math.min(620, W * 0.56);
  const bx = W / 2 - w / 2;
  const by = portrait ? H * 0.34 : H * 0.15;
  if (x < bx || x > bx + w || y < by || y > by + 118) return false;
  resolveDecision(g, y < by + 72 ? "land" : "push");
  return true;
}

canvas.addEventListener("pointerdown", (e) => {
  const x = e.clientX, y = e.clientY;
  if (decisionHit(x, y)) return;
  for (const h of hits) {
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { handleHit(h.id); return; }
  }
  touch.active = true;
  touch.startX = x; touch.startY = y; touch.bank = 0; touch.pitch = 0;
});
canvas.addEventListener("pointermove", (e) => {
  if (!touch.active) return;
  touch.bank = Math.max(-1, Math.min(1, (e.clientX - touch.startX) / 90));
  touch.pitch = Math.max(-1, Math.min(1, (touch.startY - e.clientY) / 90));
});
canvas.addEventListener("pointerup", () => { touch.active = false; touch.bank = 0; touch.pitch = 0; });

window.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (g.screen === "flight" && g.phase === "decision") {
    if (e.code === "Digit1") resolveDecision(g, "land");
    if (e.code === "Digit2") resolveDecision(g, "push");
  }
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
});
window.addEventListener("keyup", (e) => { keys[e.code] = false; });

function draw() {
  hits = [];
  if (g.screen === "menu") drawMenu(ctx, g, W, H, hits);
  else if (g.screen === "map") drawMap(ctx, g, W, H, hits);
  else if (g.screen === "hangar") drawHangar(ctx, g, W, H, hits);
  else if (g.screen === "result") drawResult(ctx, g, W, H, hits);
  else {
    drawScene(ctx, g, W, H);
    drawHud(ctx, g, W, H);
    if (g.mode === "storm" && g.stormTimer !== undefined && g.phase !== "done") {
      ctx.fillStyle = g.stormTimer < 10 ? "#ff5040" : "#f4ecd9";
      ctx.font = "800 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${Math.ceil(g.stormTimer)}s`, W / 2, 84);
    }
  }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen) {
    if (g.backdrop) g.backdrop.time += dt * 0.4;
    if (g.screen === "flight") {
      if (g.phase !== "done") {
        stepFlight(g, dt, currentInput());
        if (g.mode === "storm" && g.stormTimer !== undefined) {
          g.stormTimer -= dt;
          if (g.stormTimer <= 0 && g.phase !== "done") {
            land(g, true, 300);
            g.grade = g.missionRings >= 4 ? "S" : g.missionRings >= 3 ? "A" : g.missionRings >= 2 ? "B" : "C";
          }
        }
        g.messageTimer = Math.max(0, g.messageTimer - dt);
      } else {
        resultDelay += dt;
        if (resultDelay > 1.4) { g.screen = "result"; resultDelay = 0; }
      }
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Screenshot staging: ?shot=cover|map|storm|hangar renders one frozen frame
// whose numbers come from simulateCampaign(), the same code the player runs.
const shot = new URLSearchParams(location.search).get("shot");
if (shot) {
  frozen = true;
  if (shot === "cover") {
    simulateCampaign(g, 9);
    g.screen = "flight";
    g.time = 12;
    g.latX = -30;
    g.alt = 930;
    g.bank = 0.18;
    g.message = "";
    g.messageTimer = 0;
  } else if (shot === "map") {
    simulateCampaign(g, 9);
    g.screen = "map";
  } else if (shot === "storm") {
    simulateCampaign(g, 19);
    g.screen = "flight";
    g.time = 7;
    g.latX = 10;
    g.alt = 920;
    g.bank = -0.12;
    g.message = "";
    g.messageTimer = 0;
  } else if (shot === "hangar") {
    simulateCampaign(g, 9);
    autoBuyRefits(g);
    g.screen = "hangar";
  }
  draw();
}

// Playtest hooks (headless verification drives the real functions).
window.__ashwing = {
  game: g,
  startFlight,
  step: (dt, input) => stepFlight(g, dt, input || { bank: 0, pitch: 0 }),
  decide: (choice) => resolveDecision(g, choice),
  simulate: (n) => simulateCampaign(g, n),
  draw,
};
