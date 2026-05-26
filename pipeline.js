"use strict";

const canvas = document.getElementById("scene");
const ctx    = canvas.getContext("2d");

// UI controls
const orbitSpeedSlider = document.getElementById("orbitSpeed");
const cometSpeedSlider = document.getElementById("cometSpeed");
const wireframeCheck   = document.getElementById("wireframe");

// Sun — fixed at centre of scene
const sun = {
  x: canvas.width  / 2,
  y: canvas.height / 2,
  radius: 46,
};

// Planet — orbits the sun
const planet = {
  orbitRadius: 170,  // distance from sun centre
  angle: 0,          // current angle in radians
  radius: 18,
  color: "#4fc3f7",
  // Computed world-space position 
  wx: 0,
  wy: 0,
};

// Comet — flies across the canvas, wraps around edges
const comet = {
  x: -60,            // world-space position
  y: 120,
  vx: 2.4,           // velocity vector
  vy: 0.6,
  radius: 8,
  tailLength: 60,    // pixel length of tail
  color: "#ffd54f",
};

// Star field — generated once; purely application-stage data
const STAR_COUNT = 140;
const stars = Array.from({ length: STAR_COUNT }, () => ({
  x:          Math.random() * canvas.width,
  y:          Math.random() * canvas.height,
  brightness: 0.3 + Math.random() * 0.7,   // 0–1
  size:       Math.random() * 1.4,
}));

// Timing
let lastTime = 0;

function updateScene(dt) {
  const orbitRate = parseFloat(orbitSpeedSlider.value);
  const cometRate = parseFloat(cometSpeedSlider.value);

  // Move the planet and comet in world space
  planet.angle += 0.6 * orbitRate * dt;
  comet.x += comet.vx * cometRate;
  comet.y += comet.vy * cometRate;

  if (comet.x > canvas.width + 80) {
    comet.x = -80;
    comet.y = 40 + Math.random() * (canvas.height - 80);
    comet.vy = (Math.random() - 0.5) * 1.2;
  }
}

function computeTransforms() {
  // Convert orbit angle to an on-screen position
  planet.wx = sun.x + Math.cos(planet.angle) * planet.orbitRadius;
  planet.wy = sun.y + Math.sin(planet.angle) * planet.orbitRadius;
}

// Build the orbit path
function buildOrbitPath() {
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, planet.orbitRadius, 0, Math.PI * 2);
}

// Build planet circle path
function buildPlanetPath() {
  ctx.beginPath();
  ctx.arc(planet.wx, planet.wy, planet.radius, 0, Math.PI * 2);
}

// Build comet body path
function buildCometPath() {
  ctx.beginPath();
  ctx.arc(comet.x, comet.y, comet.radius, 0, Math.PI * 2);
}

// Build comet tail path
function buildCometTailPath() {
  const speed = Math.hypot(comet.vx, comet.vy);
  const nx = -comet.vx / speed;
  const ny = -comet.vy / speed;

  const px = -ny;
  const py =  nx;

  const tipX = comet.x + nx * comet.tailLength;
  const tipY = comet.y + ny * comet.tailLength;
  const halfW = comet.radius * 0.65;

  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(comet.x + px * halfW, comet.y + py * halfW);
  ctx.lineTo(comet.x - px * halfW, comet.y - py * halfW);
  ctx.closePath();
}



// RASTERIZATION STAGE — fill and draw shapes to the canvas

function rasterizeBackground() {
  ctx.fillStyle = "#000007";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  stars.forEach(s => {
    ctx.globalAlpha = s.brightness;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function rasterizeSun() {
  const grd = ctx.createRadialGradient(
    sun.x, sun.y, sun.radius * 0.1,
    sun.x, sun.y, sun.radius * 2.2
  );
  grd.addColorStop(0,   "#fff9c4");
  grd.addColorStop(0.3, "#ffca28");
  grd.addColorStop(0.7, "#ff6f00");
  grd.addColorStop(1,   "transparent");

  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.radius * 2.2, 0, Math.PI * 2);
  ctx.fillStyle = grd;
  ctx.fill();

  // Core disc
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.radius, 0, Math.PI * 2);
  ctx.fillStyle = "#fffde7";
  ctx.fill();
}

function rasterizeOrbit(showWireframe) {
  buildOrbitPath();
  ctx.setLineDash([4, 10]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = showWireframe ? "#4fc3f7" : "rgba(255,255,255,0.12)";
  ctx.stroke();
  ctx.setLineDash([]);
}

function rasterizePlanet(showWireframe) {
  const grd = ctx.createRadialGradient(
    planet.wx - planet.radius * 0.3,
    planet.wy - planet.radius * 0.3,
    planet.radius * 0.05,
    planet.wx, planet.wy, planet.radius
  );
  grd.addColorStop(0, "#e1f5fe");
  grd.addColorStop(1, "#0277bd");

  buildPlanetPath();
  ctx.fillStyle = grd;
  ctx.fill();

  if (showWireframe) {
    // simple outline
    ctx.strokeStyle = "#69f0ae";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function rasterizeComet(showWireframe) {
  const speed = Math.hypot(comet.vx, comet.vy);
  const angle = Math.atan2(comet.vy, comet.vx);

  buildCometTailPath();
  const tailEndX = comet.x - (comet.vx / speed) * comet.tailLength;
  const tailEndY = comet.y - (comet.vy / speed) * comet.tailLength;
  const tailGrd = ctx.createLinearGradient(comet.x, comet.y, tailEndX, tailEndY);
  tailGrd.addColorStop(0,   "rgba(255, 213, 79, 0.55)");
  tailGrd.addColorStop(0.5, "rgba(255, 213, 79, 0.18)");
  tailGrd.addColorStop(1,   "rgba(255, 213, 79, 0)");
  ctx.fillStyle = tailGrd;
  ctx.fill();

  if (showWireframe) {
    ctx.strokeStyle = "#ff6b35";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // draw comet head
  buildCometPath();
  const nucleusGrd = ctx.createRadialGradient(
    comet.x, comet.y, 0,
    comet.x, comet.y, comet.radius
  );
  nucleusGrd.addColorStop(0, "#fff9c4");
  nucleusGrd.addColorStop(1, "#f9a825");
  ctx.fillStyle = nucleusGrd;
  ctx.fill();

  if (showWireframe) {
    ctx.strokeStyle = "#ff6b35";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

// Small HUD labels
function rasterizeLabels(showWireframe) {
  if (!showWireframe) return;

  ctx.font = "11px 'Courier New', monospace";
  ctx.fillStyle = "#69f0ae";

  // Sun label
  ctx.fillText("SUN", sun.x + sun.radius + 6, sun.y - 4);

  // show planet screen position
  ctx.fillText(
    `PLANET  x:${planet.wx.toFixed(0)} y:${planet.wy.toFixed(0)}`,
    planet.wx + planet.radius + 6,
    planet.wy + 4
  );

  // Comet label
  ctx.fillStyle = "#ff6b35";
  ctx.fillText(
    `COMET  x:${comet.x.toFixed(0)} y:${comet.y.toFixed(0)}`,
    comet.x + comet.radius + 6,
    comet.y - 10
  );
}

// MAIN LOOP — application, geometry, rasterization in order

function frame(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05); // seconds, capped
  lastTime = timestamp;

  const wf = wireframeCheck.checked;

  // APPLICATION stage: update scene state
  updateScene(dt);

  // GEOMETRY stage: compute positions for drawing
  computeTransforms();

  // RASTERIZATION stage: paint the scene to the canvas
  rasterizeBackground();
  rasterizeSun();
  rasterizeOrbit(wf);
  rasterizePlanet(wf);
  rasterizeComet(wf);
  rasterizeLabels(wf);

  requestAnimationFrame(frame);
}

requestAnimationFrame(ts => { lastTime = ts; requestAnimationFrame(frame); });
