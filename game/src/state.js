// ASHWING chase-cam — game state, flight model, scoring, campaign simulation.
// The cover screenshot state is produced by simulateCampaign() driving the
// same step functions the player uses, never by typed-in numbers.

import { MISSIONS, AIRCRAFT, FRONTS, REFITS, MEDALS, missionRings } from "./data.js";

export const RING_BASE_POINTS = 250;
export const RING_RADIUS = 26; // metres of catch tolerance around ring centre
export const MISSION_LENGTH = 6400; // metres from departure to destination strip
export const FRONT_GATE_Z = 3400; // where the front decision triggers
export const DECISION_SECONDS = 8;

export function ringMultiplier(streak) {
  return Math.min(1 + 0.5 * Math.max(0, streak - 1), 4);
}

export function createGame() {
  return {
    screen: "menu",
    mode: "campaign",
    missionIndex: 0,
    aircraftIndex: 0,
    score: 0,
    coins: 0,
    rings: 0, // campaign rings toward the 78
    bonusRings: 0,
    pushes: 0,
    safeLands: 0,
    missionsDone: 0,
    bestStreak: 0,
    hullDamageTotal: 0,
    ownedRefits: new Set(),
    unlockedMission: 0,
    medals: new Set(),
    // live flight state
    phase: "cruise", // cruise | decision | front | approach | done
    dist: 0,
    latX: 0,
    alt: 950,
    speed: 148,
    bank: 0,
    pitch: 0,
    heading: 42,
    ash: 0,
    hull: 100,
    fuel: 100,
    cargo: 100,
    streak: 0,
    missionRings: 0,
    missionBonusRings: 0,
    ringCursor: 0,
    decisionTimer: 0,
    decisionChoice: null,
    grade: null,
    time: 0,
    message: "",
    messageTimer: 0,
    refitFactor(effect) {
      let f = 1;
      for (const r of REFITS) if (this.ownedRefits.has(r.id) && r.effect === effect) f *= r.factor;
      return f;
    },
  };
}

export function aircraft(g) {
  return AIRCRAFT[g.aircraftIndex];
}

export function mission(g) {
  return MISSIONS[g.missionIndex];
}

export function front(g) {
  return FRONTS[mission(g).front];
}

// Ring layout for a mission: deterministic spread along the route.
export function ringLayout(missionIndex) {
  const count = missionRings(missionIndex);
  const rings = [];
  for (let i = 0; i < count; i++) {
    const z = 700 + i * 850 + (missionIndex % 3) * 60;
    const x = Math.sin(missionIndex * 1.7 + i * 2.1) * 90;
    const y = 950 + Math.cos(missionIndex * 0.9 + i * 1.6) * 90;
    rings.push({ z, x, y, taken: false, missed: false });
  }
  return rings;
}

export function bonusRingLayout() {
  return [
    { z: FRONT_GATE_Z + 480, x: -40, y: 920, taken: false, bonus: true },
    { z: FRONT_GATE_Z + 1050, x: 55, y: 980, taken: false, bonus: true },
  ];
}

export function startMission(g, missionIndex) {
  g.missionIndex = missionIndex;
  g.phase = "cruise";
  g.dist = 0;
  g.latX = 0;
  g.alt = 950;
  g.speed = aircraft(g).speed;
  g.bank = 0;
  g.pitch = 0;
  g.ash = 0;
  g.hull = aircraft(g).hull;
  g.fuel = 100;
  g.cargo = 100;
  g.streak = 0;
  g.missionRings = 0;
  g.missionBonusRings = 0;
  g.ringCursor = 0;
  g.decisionChoice = null;
  g.grade = null;
  g.rings3d = ringLayout(missionIndex);
  g.bonus3d = bonusRingLayout();
  g.checklist = [
    { label: "Cargo secured", done: true },
    { label: "Weather brief", done: true },
    { label: `Rings threaded`, done: false, progress: () => `${g.missionRings}/${missionRings(g.missionIndex)}` },
    { label: "Front decision", done: false },
    { label: "Strip in sight", done: false },
  ];
  g.message = `MISSION ${missionIndex + 1}/24 · ${mission(g).name.toUpperCase()}`;
  g.messageTimer = 3;
}

export function passRing(g, ring) {
  ring.taken = true;
  g.streak += 1;
  g.bestStreak = Math.max(g.bestStreak, g.streak);
  const points = Math.round(RING_BASE_POINTS * ringMultiplier(g.streak) * g.refitFactor("streakBonus"));
  g.score += points;
  const shed = aircraft(g).ashShed * g.refitFactor("ashShed");
  g.ash = Math.max(0, g.ash - shed);
  if (ring.bonus) {
    g.bonusRings += 1;
    g.missionBonusRings += 1;
  } else {
    g.rings += 1;
    g.missionRings += 1;
  }
  g.message = `CLEAN AIR +${points} · ASH −${Math.round(shed)}%`;
  g.messageTimer = 1.6;
  return points;
}

export function breakStreak(g) {
  g.streak = 0;
}

export function missRing(g, ring) {
  ring.missed = true;
  breakStreak(g);
  g.message = "RING MISSED · STREAK LOST";
  g.messageTimer = 1.6;
}

export function flyThroughAsh(g, seconds, ratePerSecond) {
  g.ash = Math.min(100, g.ash + ratePerSecond * g.refitFactor("ashRate") * seconds);
  return g.ash;
}

// Advance the flight model by dt seconds. input: {bank:-1..1, pitch:-1..1}
export function stepFlight(g, dt, input) {
  if (g.phase === "done") return;
  g.time += dt;
  const ac = aircraft(g);
  const fr = front(g);

  g.bank += ((input.bank || 0) * 0.9 - g.bank) * Math.min(1, dt * 4);
  g.pitch += ((input.pitch || 0) - g.pitch) * Math.min(1, dt * 3.5);

  const windPush = fr.wind * 0.35 * g.refitFactor("wind") * Math.sin(g.dist * 0.004);
  g.latX += (g.bank * 55 + windPush) * dt;
  g.latX = Math.max(-420, Math.min(420, g.latX));
  g.heading = 42 + g.bank * 28;

  const ashSink = g.ash * 0.09 * g.refitFactor("sink");
  const climb = g.pitch * ac.climb * 2.2 * g.refitFactor("climb");
  g.alt += (climb - ashSink) * dt;
  g.alt = Math.max(620, Math.min(3600, g.alt));
  g.speed += ((ac.speed - g.pitch * 14) - g.speed) * Math.min(1, dt * 1.2);

  const groundSpeed = g.speed * 0.514; // knots to m/s
  g.dist += groundSpeed * dt;
  g.fuel = Math.max(0, g.fuel - dt * 0.55 / g.refitFactor("fuel"));

  // Ambient ash accumulates outside the front; the front itself is denser.
  // Front totals are distance-based: gross +63% ash and −12% hull across the
  // 1600 m front, so catching both bonus rings (2×−15%) nets ash +33%.
  if (g.phase === "cruise") flyThroughAsh(g, dt, fr.ambientAsh * 0.12);
  if (g.phase === "front") {
    const share = (groundSpeed * dt) / 1600;
    flyThroughAsh(g, 1, 63 * share);
    const dmg = 12 * share * g.refitFactor("hullDamage");
    g.hull -= dmg;
    g.hullDamageTotal += dmg;
  }

  // Rings
  const allRings = [...g.rings3d, ...(g.phase === "front" || g.decisionChoice === "push" ? g.bonus3d : [])];
  for (const ring of allRings) {
    if (ring.taken || ring.missed) continue;
    if (g.dist >= ring.z) {
      const dx = g.latX - ring.x;
      const dy = g.alt - ring.y;
      const tol = RING_RADIUS * g.refitFactor("ringRadius") * 3.2;
      if (Math.hypot(dx, dy) <= tol) passRing(g, ring);
      else missRing(g, ring);
    }
  }
  if (g.missionRings >= missionRings(g.missionIndex)) g.checklist[2].done = true;

  // Front decision gate
  if (g.phase === "cruise" && g.dist >= FRONT_GATE_Z && fr.decision !== "none" && !g.decisionChoice) {
    g.phase = "decision";
    g.decisionTimer = DECISION_SECONDS;
    g.checklist[4].done = true; // strip in sight beyond the front
  }
  if (g.phase === "decision") {
    g.decisionTimer -= dt;
    if (g.decisionTimer <= 0) resolveDecision(g, "land"); // timeout = safe default
  }

  if (g.phase === "front" && g.dist >= FRONT_GATE_Z + 1600) g.phase = "approach";
  if (g.phase === "cruise" && fr.decision === "none" && g.dist >= FRONT_GATE_Z + 600) g.phase = "approach";
  if (g.phase === "approach") g.alt += (540 - g.alt) * Math.min(1, dt * 0.35); // descend to the strip
  if (g.phase === "approach" && g.dist >= MISSION_LENGTH - 300) land(g, Math.abs(g.latX) < 120, g.alt);
}

export function resolveDecision(g, choice) {
  const fr = front(g);
  g.decisionChoice = choice;
  g.checklist[3].done = true;
  if (fr.decision === "ash") {
    if (choice === "push") {
      g.pushes += 1;
      g.phase = "front";
      g.message = "PUSHING THROUGH THE ASH FRONT";
    } else {
      g.phase = "approach";
      g.dist = Math.max(g.dist, MISSION_LENGTH - 1400); // divert to the near strip
      g.message = `DIVERTING TO ${mission(g).to.toUpperCase()}`;
    }
  } else if (fr.decision === "rain") {
    if (choice === "push") {
      g.fuel = Math.max(0, g.fuel - 18);
      g.phase = "approach";
      g.message = "HOLDING FOR THE SQUALL TO PASS";
    } else {
      g.phase = "approach";
      g.message = "LANDING WET";
    }
  } else if (fr.decision === "wind") {
    if (choice === "push") {
      g.fuel = Math.max(0, g.fuel - 12);
      g.phase = "approach";
      g.message = "GOING AROUND FOR A CALM PASS";
    } else {
      g.phase = "approach";
      g.message = "CRABBING INTO THE CROSSWIND";
    }
  }
  g.messageTimer = 2.2;
}

export function gradeFor(g, aligned, touchdownAlt) {
  if (g.decisionChoice === "land" && front(g).decision === "ash") return "C";
  const sinkOk = touchdownAlt <= 560;
  if (!aligned) return "D";
  if (g.missionRings >= missionRings(g.missionIndex) && g.hull >= 95 && sinkOk) return "S";
  if (g.hull >= 88 && sinkOk) return "A";
  if (sinkOk) return "B";
  return "C";
}

export function land(g, aligned, touchdownAlt) {
  g.phase = "done";
  g.grade = gradeFor(g, aligned, touchdownAlt);
  if (aligned) g.safeLands += 1;
  if (g.cargo > 0) {
    const bonus = Math.round(25 * mission(g).manifest * g.refitFactor("cargo"));
    g.score += bonus;
    g.coins += Math.round(bonus / 12 * g.refitFactor("coins"));
  }
  g.missionsDone += 1;
  g.unlockedMission = Math.max(g.unlockedMission, Math.min(23, g.missionIndex + 1));
  refreshMedals(g);
  g.message = `DELIVERED · GRADE ${g.grade}`;
  g.messageTimer = 3;
}

export function refreshMedals(g) {
  for (const m of MEDALS) if (m.test(g)) g.medals.add(m.id);
}

export function glideReachKm(g) {
  return (g.alt * aircraft(g).glide * g.refitFactor("glide")) / 1000;
}

// Deterministic campaign simulation used for the cover/hangar screenshot
// states. Drives the real scoring functions with a scripted flight log:
// missions 1..upto completed, then mission upto+1 flown to the front gate.
export function simulateCampaign(g, upto) {
  for (let m = 0; m < upto; m++) {
    startMission(g, m);
    const rings = ringLayout(m);
    for (let i = 0; i < rings.length; i++) {
      if (m === 4 && i === 1) { missRing(g, rings[i]); continue; } // one honest miss
      passRing(g, rings[i]);
    }
    g.missionRings = rings.filter((r) => r.taken).length;
    land(g, true, 300);
  }
  // Next mission: fly to the decision gate.
  const m = upto;
  startMission(g, m);
  const rings = g.rings3d;
  passRing(g, rings[0]);
  flyThroughAsh(g, 10, 0.6); // ash graze: a dirty patch breaks the clean streak
  breakStreak(g);
  passRing(g, rings[1]);
  passRing(g, rings[2]);
  flyThroughAsh(g, 20, front(g).ambientAsh); // ambient ash builds to the cover value
  g.dist = FRONT_GATE_Z;
  g.phase = "decision";
  g.decisionTimer = 5.4;
  g.checklist[2].done = g.missionRings >= missionRings(m);
  g.checklist[4].done = true;
  g.alt = 950;
  g.speed = aircraft(g).speed;
  return g;
}

// Buy refits in a fixed priority order while coins allow (hangar state).
export function autoBuyRefits(g) {
  const order = ["dawn-lamp", "med-kit", "rain-visor", "cargo-net", "wind-vane", "ash-seal", "brakes", "tank", "wing-coat", "coin-chute", "hull-plate", "glide-kit", "turbo", "ring-magnet", "streak-amp", "light-frame"];
  for (const id of order) {
    const r = REFITS.find((x) => x.id === id);
    if (r && !g.ownedRefits.has(id) && g.coins >= r.price) {
      g.coins -= r.price;
      g.ownedRefits.add(id);
    }
  }
  return g;
}
