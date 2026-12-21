// ASHWING chase-cam — static content tables.
// Every number the HUD prints comes from these tables or from live game state.

export const VOLCANOES = [
  { id: "merapi", name: "Merapi", x: 0.30, y: 0.30 },
  { id: "kelud", name: "Kelud", x: 0.42, y: 0.48 },
  { id: "bromo", name: "Bromo", x: 0.52, y: 0.36 },
  { id: "semeru", name: "Semeru", x: 0.57, y: 0.58 },
  { id: "raung", name: "Raung", x: 0.64, y: 0.44 },
  { id: "ijen", name: "Ijen", x: 0.70, y: 0.32 },
  { id: "agung", name: "Agung", x: 0.80, y: 0.52 },
  { id: "rinjani", name: "Rinjani", x: 0.90, y: 0.40 },
];

export const FRONTS = [
  { id: "ash", name: "Ash Front", ashRate: 3.3, ambientAsh: 1.9, wind: 6, decision: "ash" },
  { id: "rain", name: "Rain Squall", ashRate: 0.6, ambientAsh: 0.3, wind: 11, decision: "rain" },
  { id: "wind", name: "Crosswind Ridge", ashRate: 1.2, ambientAsh: 0.8, wind: 19, decision: "wind" },
  { id: "clear", name: "Clear Dawn", ashRate: 0.0, ambientAsh: 0.0, wind: 2, decision: "none" },
];

// 24 missions. rings: 3 normally, 4 on every 4th mission (total 78).
// manifest: cargo units; delivery bonus = 25 points per unit.
export const MISSIONS = [
  { name: "Merapi Milk Run", volcano: 0, front: 3, manifest: 44, from: "Sleman Strip", to: "Kaliurang Strip" },
  { name: "Kelud Sulfur Lift", volcano: 1, front: 0, manifest: 48, from: "Pare Strip", to: "Wates Strip" },
  { name: "Bromo Dawn Mail", volcano: 2, front: 3, manifest: 52, from: "Tosari Strip", to: "Cemoro Strip" },
  { name: "Semeru First Shadow", volcano: 3, front: 0, manifest: 56, from: "Lumajang Strip", to: "Senduro Strip" },
  { name: "Raung Ridge Post", volcano: 4, front: 2, manifest: 50, from: "Jember Strip", to: "Bondowoso Strip" },
  { name: "Ijen Blue Fire Run", volcano: 5, front: 1, manifest: 54, from: "Banyuwangi Strip", to: "Licin Strip" },
  { name: "Agung Temple Cargo", volcano: 6, front: 3, manifest: 51, from: "Rendang Strip", to: "Besakih Strip" },
  { name: "Rinjani Lake Drop", volcano: 7, front: 2, manifest: 58, from: "Sembalun Strip", to: "Senaru Strip" },
  { name: "Merapi Second Wind", volcano: 0, front: 1, manifest: 59, from: "Sleman Strip", to: "Boyolali Strip" },
  { name: "Semeru Shadow", volcano: 3, front: 0, manifest: 62, from: "Lumajang Strip", to: "Kintamani Strip" },
  { name: "Kelud Night Freight", volcano: 1, front: 0, manifest: 55, from: "Pare Strip", to: "Blitar Strip" },
  { name: "Bromo Sea of Sand", volcano: 2, front: 2, manifest: 60, from: "Tosari Strip", to: "Ngadas Strip" },
  { name: "Raung Coffee Lift", volcano: 4, front: 3, manifest: 53, from: "Jember Strip", to: "Kalisat Strip" },
  { name: "Ijen Crater Mail", volcano: 5, front: 0, manifest: 57, from: "Banyuwangi Strip", to: "Genteng Strip" },
  { name: "Agung Rice Relief", volcano: 6, front: 1, manifest: 61, from: "Rendang Strip", to: "Karangasem Strip" },
  { name: "Rinjani Summit Post", volcano: 7, front: 0, manifest: 64, from: "Sembalun Strip", to: "Lombok Strip" },
  { name: "Merapi Ash Harvest", volcano: 0, front: 0, manifest: 58, from: "Sleman Strip", to: "Magelang Strip" },
  { name: "Kelud River Run", volcano: 1, front: 1, manifest: 56, from: "Pare Strip", to: "Kediri Strip" },
  { name: "Bromo Caldera Cross", volcano: 2, front: 0, manifest: 63, from: "Tosari Strip", to: "Probolinggo Strip" },
  { name: "Kintamani Climb", volcano: 6, front: 1, manifest: 66, from: "Besakih Strip", to: "Kintamani Strip" },
  { name: "Raung Storm Ledger", volcano: 4, front: 0, manifest: 60, from: "Jember Strip", to: "Situbondo Strip" },
  { name: "Ijen Sulfur Express", volcano: 5, front: 2, manifest: 62, from: "Banyuwangi Strip", to: "Kalibaru Strip" },
  { name: "Semeru Long Shadow", volcano: 3, front: 0, manifest: 68, from: "Lumajang Strip", to: "Malang Strip" },
  { name: "Rinjani Final Dawn", volcano: 7, front: 3, manifest: 70, from: "Sembalun Strip", to: "Mataram Strip" },
];

export function missionRings(index) {
  return (index + 1) % 4 === 0 ? 4 : 3;
}

export const TOTAL_RINGS = MISSIONS.reduce((sum, _m, i) => sum + missionRings(i), 0);

export const AIRCRAFT = [
  { id: "kutilang", name: "Kutilang", climb: 6.2, glide: 9.2, hull: 100, ashShed: 15, speed: 148, color: "#e8b13c", wing: "#f4c95d", tail: "single" },
  { id: "jalak", name: "Jalak", climb: 7.4, glide: 8.1, hull: 92, ashShed: 13, speed: 162, color: "#3f8f5f", wing: "#57b47e", tail: "single" },
  { id: "elang", name: "Elang", climb: 5.6, glide: 11.4, hull: 88, ashShed: 17, speed: 141, color: "#4a6fa5", wing: "#6d90c2", tail: "twin" },
  { id: "gagak", name: "Gagak", climb: 6.8, glide: 7.6, hull: 118, ashShed: 12, speed: 155, color: "#5a4a72", wing: "#7a6899", tail: "twin" },
  { id: "cendrawasih", name: "Cendrawasih", climb: 8.1, glide: 10.2, hull: 96, ashShed: 19, speed: 171, color: "#c4553b", wing: "#e07a5f", tail: "single" },
];

export const MODES = [
  { id: "campaign", name: "Campaign", blurb: "24 relief missions in order" },
  { id: "free", name: "Free Flight", blurb: "Pick any mission and aircraft" },
  { id: "storm", name: "Storm Run", blurb: "90 seconds, most rings wins" },
];

// 16 refits; each changes a real number in the flight model.
export const REFITS = [
  { id: "ash-seal", name: "Ash-Sealed Intake", price: 180, effect: "ashRate", factor: 0.82, text: "Ash build-up −18%" },
  { id: "wing-coat", name: "Slick Wing Coat", price: 240, effect: "ashShed", factor: 1.35, text: "Ring ash shed +35%" },
  { id: "hull-plate", name: "Hull Plating", price: 300, effect: "hullDamage", factor: 0.7, text: "Front hull damage −30%" },
  { id: "turbo", name: "Turbocharger", price: 380, effect: "climb", factor: 1.18, text: "Climb +18%" },
  { id: "tank", name: "Long-Range Tank", price: 220, effect: "fuel", factor: 1.4, text: "Fuel +40%" },
  { id: "brakes", name: "Grippy Brakes", price: 200, effect: "braking", factor: 1.3, text: "Wet braking +30%" },
  { id: "glide-kit", name: "Glide Kit", price: 340, effect: "glide", factor: 1.15, text: "Glide ratio +15%" },
  { id: "cargo-net", name: "Cargo Netting", price: 160, effect: "cargo", factor: 1.1, text: "Delivery bonus +10%" },
  { id: "streak-amp", name: "Streak Amplifier", price: 420, effect: "streakBonus", factor: 1.25, text: "Streak points +25%" },
  { id: "rain-visor", name: "Rain Visor", price: 150, effect: "rainView", factor: 1.3, text: "Squall visibility +30%" },
  { id: "wind-vane", name: "Wind Vane", price: 170, effect: "wind", factor: 0.75, text: "Crosswind push −25%" },
  { id: "light-frame", name: "Light Frame", price: 460, effect: "sink", factor: 0.8, text: "Ash sink −20%" },
  { id: "ring-magnet", name: "Ring Magnet", price: 390, effect: "ringRadius", factor: 1.2, text: "Ring catch radius +20%" },
  { id: "med-kit", name: "Field Med Kit", price: 130, effect: "repair", factor: 1.2, text: "Strip repair +20%" },
  { id: "coin-chute", name: "Coin Chute", price: 260, effect: "coins", factor: 1.2, text: "Coins earned +20%" },
  { id: "dawn-lamp", name: "Dawn Lamp", price: 110, effect: "lamp", factor: 1.15, text: "Dawn visibility +15%" },
];

export const MEDALS = [
  { id: "first-ring", name: "First Ring", test: (s) => s.rings >= 1 },
  { id: "ten-rings", name: "Ten Rings", test: (s) => s.rings >= 10 },
  { id: "thirty-rings", name: "Thirty Rings", test: (s) => s.rings >= 30 },
  { id: "sixty-rings", name: "Sixty Rings", test: (s) => s.rings >= 60 },
  { id: "all-rings", name: "Every Ring", test: (s) => s.rings >= 78 },
  { id: "first-push", name: "Through the Ash", test: (s) => s.pushes >= 1 },
  { id: "five-push", name: "Ash Veteran", test: (s) => s.pushes >= 5 },
  { id: "safe-nine", name: "Nine Safe Landings", test: (s) => s.safeLands >= 9 },
  { id: "safe-all", name: "Every Strip Safe", test: (s) => s.safeLands >= 24 },
  { id: "clean-hull", name: "Clean Hull", test: (s) => s.missionsDone >= 9 && s.hullDamageTotal === 0 },
  { id: "streak-six", name: "Six Streak", test: (s) => s.bestStreak >= 6 },
  { id: "dawn-finish", name: "Dawn Finish", test: (s) => s.missionsDone >= 24 },
];

export const DECISIONS = {
  ash: {
    title: "ASH FRONT AHEAD",
    optionA: { key: "1", label: "LAND NOW", detail: (g) => `Cargo 100% · no bonus · grade C` },
    optionB: { key: "2", label: "PUSH THROUGH", detail: (g) => `+2 rings · ash ${Math.round(g.ash)}%→${Math.min(100, Math.round(g.ash + 33))}% · hull ${Math.round(g.hull)}%→${Math.round(g.hull - 12 * g.refitFactor("hullDamage"))}%` },
  },
  rain: {
    title: "RAIN SQUALL OVER STRIP",
    optionA: { key: "1", label: "LAND WET", detail: (g) => `Braking ${Math.round(34 * g.refitFactor("braking"))}% · cargo 100%` },
    optionB: { key: "2", label: "HOLD 2 MIN", detail: () => `Fuel −18% · squall passes · grade B cap` },
  },
  wind: {
    title: "CROSSWIND RIDGE",
    optionA: { key: "1", label: "CRAB APPROACH", detail: (g) => `Drift ${Math.round(19 * g.refitFactor("wind"))} kt · hull risk −6%` },
    optionB: { key: "2", label: "GO AROUND", detail: () => `Fuel −12% · calm second pass` },
  },
};
