import "./style.css";

const canvas = document.querySelector<HTMLCanvasElement>("#canvas")!;
const video = document.querySelector<HTMLVideoElement>("#video")!;

const ctx = canvas.getContext("2d", { alpha: false })!;

const W = 960;
const H = 540;

canvas.width = W;
canvas.height = H;

const NAME = "SARANYA";
const LETTERS = "SARANYA";

const CELL_W = 6;
const CELL_H = 8;

const COLS = Math.floor(W / CELL_W);
const ROWS = Math.floor(H / CELL_H);
const TOTAL = COLS * ROWS;

const GATHER_DURATION = 2.2;
const NAME_HOLD = 1.8;
const TRANSITION_DURATION = 1.6;
const DISSOLVE_DURATION = 1.5;

const TAU = Math.PI * 2;

const random = (min: number, max: number) =>
  min + Math.random() * (max - min);

const clamp = (v: number) =>
  Math.max(0, Math.min(1, v));

const mix = (a: number, b: number, t: number) =>
  a + (b - a) * t;

function smooth(v: number) {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
}

function smoother(v: number) {
  const t = clamp(v);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

// ========================================
// CINEMATIC BACKGROUND
// ========================================

const background = document.createElement("canvas");
background.width = W;
background.height = H;

const bg = background.getContext("2d")!;

bg.fillStyle = "#08060f";
bg.fillRect(0, 0, W, H);

function glow(
  x: number,
  y: number,
  radius: number,
  color: string
) {
  const gradient = bg.createRadialGradient(
    x, y, 0,
    x, y, radius
  );

  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "rgba(8,6,15,0)");

  bg.fillStyle = gradient;
  bg.fillRect(0, 0, W, H);
}

glow(W * 0.24, H * 0.42, 480, "rgba(95,48,133,0.38)");
glow(W * 0.78, H * 0.65, 420, "rgba(145,52,91,0.25)");

const vignette = document.createElement("canvas");
vignette.width = W;
vignette.height = H;

const vctx = vignette.getContext("2d")!;

const vg = vctx.createRadialGradient(
  W / 2, H / 2, H * 0.25,
  W / 2, H / 2, W * 0.65
);

vg.addColorStop(0, "rgba(8,6,15,0)");
vg.addColorStop(1, "rgba(8,6,15,0.75)");

vctx.fillStyle = vg;
vctx.fillRect(0, 0, W, H);

// ========================================
// AMBIENT STARS
// ========================================

const stars = Array.from({ length: 95 }, () => ({
  x: random(0, W),
  y: random(0, H),
  size: random(0.5, 1.5),
  phase: random(0, TAU),
  speed: random(0.4, 1.2),
  pink: Math.random() > 0.5,
}));

function drawStars(t: number) {
  for (const s of stars) {
    ctx.globalAlpha =
      0.12 + 0.35 *
      (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));

    const x = s.x + Math.sin(t * 0.22 + s.phase) * 5;
    const y = s.y + Math.cos(t * 0.19 + s.phase) * 7;

    ctx.fillStyle = s.pink ? "#f7b8d7" : "#b7a1ff";

    ctx.beginPath();
    ctx.arc(x, y, s.size, 0, TAU);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
}

// ========================================
// LETTER ATLAS
// ========================================

const PALETTE = [
  [100, 78, 150],
  [151, 116, 212],
  [196, 153, 239],
  [240, 184, 218],
  [255, 215, 197],
  [255, 239, 222],
  [112, 153, 212],
  [153, 209, 230],
  [151, 191, 153],
  [223, 172, 123],
  [205, 111, 150],
  [235, 235, 250],
];

const atlas = document.createElement("canvas");

atlas.width = LETTERS.length * CELL_W;
atlas.height = PALETTE.length * CELL_H;

const actx = atlas.getContext("2d")!;

actx.font = "bold 8px monospace";
actx.textAlign = "center";
actx.textBaseline = "middle";

PALETTE.forEach(([r, g, b], p) => {
  actx.fillStyle = `rgb(${r},${g},${b})`;

  for (let i = 0; i < LETTERS.length; i++) {
    actx.fillText(
      LETTERS[i],
      i * CELL_W + CELL_W / 2,
      p * CELL_H + CELL_H / 2
    );
  }
});

const colorCache = new Uint8Array(4096);

for (let r = 0; r < 16; r++) {
  for (let g = 0; g < 16; g++) {
    for (let b = 0; b < 16; b++) {
      let best = 0;
      let distance = Infinity;

      PALETTE.forEach(([pr, pg, pb], index) => {
        const d =
          (r * 17 - pr) ** 2 +
          (g * 17 - pg) ** 2 +
          (b * 17 - pb) ** 2;

        if (d < distance) {
          distance = d;
          best = index;
        }
      });

      colorCache[(r << 8) | (g << 4) | b] = best;
    }
  }
}

function paletteIndex(r: number, g: number, b: number) {
  return colorCache[
    ((r >> 4) << 8) |
    ((g >> 4) << 4) |
    (b >> 4)
  ];
}

function drawLetter(
  x: number,
  y: number,
  letter: number,
  color: number
) {
  ctx.drawImage(
    atlas,
    letter * CELL_W,
    color * CELL_H,
    CELL_W,
    CELL_H,
    x,
    y,
    CELL_W,
    CELL_H
  );
}

// ========================================
// NAME SHAPE MASK
// ========================================

// The large text is drawn ONLY on an invisible
// sampling canvas. It is never displayed directly.

const mask = document.createElement("canvas");
mask.width = W;
mask.height = H;

const mctx = mask.getContext("2d")!;

mctx.font = "bold 132px monospace";
mctx.textAlign = "center";
mctx.textBaseline = "middle";
mctx.fillStyle = "#ffffff";

mctx.fillText(NAME, W / 2, H / 2);

const maskData = mctx.getImageData(0, 0, W, H).data;

// ========================================
// NAME PARTICLES
// ========================================

type NameParticle = {
  originX: number;
  originY: number;

  targetX: number;
  targetY: number;

  exitX: number;
  exitY: number;

  letter: string;
  color: string;
  size: number;
  phase: number;
  delay: number;
};

const nameParticles: NameParticle[] = [];

const nameColors = [
  "#e7c7ff",
  "#c7a2ff",
  "#f4b8dc",
  "#ffdbca",
  "#d2c4ff",
];

const NAME_STEP = 5;

for (let y = 0; y < H; y += NAME_STEP) {
  for (let x = 0; x < W; x += NAME_STEP) {
    const index = (y * W + x) * 4;

    if (maskData[index + 3] < 120) continue;

    const angle = random(0, TAU);
    const radius = random(140, 520);

    nameParticles.push({
      originX: W / 2 + Math.cos(angle) * radius,
      originY: H / 2 + Math.sin(angle) * radius * 0.65,

      targetX: x,
      targetY: y,

      exitX: random(-100, 100),
      exitY: random(-80, 80),

      letter: LETTERS[Math.floor(random(0, LETTERS.length))],

      color: nameColors[
        Math.floor(random(0, nameColors.length))
      ],

      size: random(5, 8),
      phase: random(0, TAU),
      delay: random(0, 0.18),
    });
  }
}

// Additional floating letters around the name.

const floatingLetters = Array.from({ length: 110 }, () => ({
  x: random(0, W),
  y: random(0, H),
  phase: random(0, TAU),
  size: random(7, 12),
  letter: LETTERS[Math.floor(random(0, LETTERS.length))],
  color: nameColors[Math.floor(random(0, nameColors.length))],
}));

function drawFloatingLetters(t: number, opacity: number) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const p of floatingLetters) {
    const x = p.x + Math.sin(t * 0.5 + p.phase) * 12;
    const y = p.y + Math.cos(t * 0.4 + p.phase) * 15;

    ctx.globalAlpha =
      opacity * (0.2 + 0.15 * Math.sin(t + p.phase));

    ctx.fillStyle = p.color;
    ctx.font = `${p.size}px monospace`;
    ctx.fillText(p.letter, x, y);
  }

  ctx.globalAlpha = 1;
}

function drawName(
  elapsed: number,
  transition: number
) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const t = elapsed;

  for (const p of nameParticles) {
    const gather = smoother(
      (elapsed / GATHER_DURATION - p.delay) /
      (1 - p.delay)
    );

    // Curved movement into the actual name shape.

    const dx = p.targetX - p.originX;
    const dy = p.targetY - p.originY;

    const curve = Math.sin(gather * Math.PI) * 0.24;

    let x =
      mix(p.originX, p.targetX, gather) - dy * curve;

    let y =
      mix(p.originY, p.targetY, gather) + dx * curve;

    // Gentle motion while the letters are scattered.

    x += Math.sin(t * 1.5 + p.phase) * 8 * (1 - gather);
    y += Math.cos(t * 1.2 + p.phase) * 8 * (1 - gather);

    // Very subtle shimmer while holding the name.

    x += Math.sin(t * 1.3 + p.phase) * 0.35 * gather;
    y += Math.cos(t * 1.1 + p.phase) * 0.35 * gather;

    // Disperse into the video.

    const exit = smooth(
      (transition - p.delay * 0.5) / (1 - p.delay * 0.5)
    );

    x += p.exitX * exit;
    y += p.exitY * exit;

    const shimmer =
      0.9 + 0.1 * Math.sin(t * 2 + p.phase);

    ctx.globalAlpha =
      (0.45 + gather * 0.55) *
      shimmer *
      (1 - exit);

    ctx.fillStyle = p.color;
    ctx.font = `bold ${p.size}px monospace`;

    ctx.fillText(p.letter, x, y);
  }

  ctx.globalAlpha = 1;
}

// ========================================
// VIDEO SAMPLING
// ========================================

const sample = document.createElement("canvas");
sample.width = COLS;
sample.height = ROWS;

const sampleCtx = sample.getContext("2d", {
  willReadFrequently: true,
})!;

type Pixel = {
  x: number;
  y: number;
  letter: number;
  color: number;
  r: number;
  g: number;
  b: number;
  brightness: number;
  reveal: number;
  dissolve: number;
};

const pixels: Pixel[] = Array.from(
  { length: TOTAL },
  (_, i) => {
    const col = i % COLS;
    const row = Math.floor(i / COLS);

    const distance = Math.hypot(
      (col - COLS / 2) / (COLS / 2),
      (row - ROWS / 2) / (ROWS / 2)
    );

    return {
      x: col * CELL_W,
      y: row * CELL_H,

      letter: Math.floor(random(0, LETTERS.length)),

      color: 0,
      r: 0,
      g: 0,
      b: 0,
      brightness: 0,

      reveal: clamp(distance * 0.7 + random(0, 0.3)),
      dissolve: random(0, 1),
    };
  }
);

let lastVideoTime = -1;
let videoReady = false;

function sampleVideo() {
  if (video.readyState < 2 || !video.videoWidth) return;

  if (video.currentTime === lastVideoTime) return;

  const delta = lastVideoTime < 0
    ? 0
    : Math.max(0, video.currentTime - lastVideoTime);

  lastVideoTime = video.currentTime;

  const scale = Math.min(
    W / video.videoWidth,
    H / video.videoHeight
  );

  const sw = video.videoWidth * scale / CELL_W;
  const sh = video.videoHeight * scale / CELL_H;

  sampleCtx.fillStyle = "#000";
  sampleCtx.fillRect(0, 0, COLS, ROWS);

  sampleCtx.drawImage(
    video,
    (COLS - sw) / 2,
    (ROWS - sh) / 2,
    sw,
    sh
  );

  const data = sampleCtx.getImageData(
    0, 0, COLS, ROWS
  ).data;

  // Time-based smoothing, rather than frame-based.
  // Fast motion remains responsive.

  const blend = videoReady
    ? 1 - Math.exp(-Math.max(delta, 1 / 60) * 45)
    : 1;

  for (let i = 0; i < TOTAL; i++) {
    const offset = i * 4;
    const p = pixels[i];

    p.r += (data[offset] - p.r) * blend;
    p.g += (data[offset + 1] - p.g) * blend;
    p.b += (data[offset + 2] - p.b) * blend;

    p.brightness =
      (p.r * 0.2126 + p.g * 0.7152 + p.b * 0.0722) / 255;

    p.color = paletteIndex(
      Math.round(p.r),
      Math.round(p.g),
      Math.round(p.b)
    );
  }

  videoReady = true;
}

// ========================================
// LETTER-ONLY VIDEO
// ========================================

function drawLetterVideo(
  reveal: number,
  dissolve: number
) {
  if (!videoReady) return;

  for (const p of pixels) {
    if (p.brightness < 0.035) continue;

    // Soft reveal instead of abrupt cell switching.

    const revealAlpha = smooth(
      (reveal - p.reveal + 0.12) / 0.12
    );

    const dissolveAlpha = 1 - smooth(
      (dissolve - p.dissolve + 0.12) / 0.12
    );

    const opacity = revealAlpha * dissolveAlpha;

    if (opacity <= 0) continue;

    ctx.globalAlpha = opacity;

    drawLetter(
      p.x,
      p.y,
      p.letter,
      p.color
    );
  }

  ctx.globalAlpha = 1;
}

// ========================================
// ORBITAL PARTICLES
// ========================================

const orbitParticles = Array.from({ length: 28 }, () => ({
  angle: random(0, TAU),
  radius: random(100, 330),
  speed: random(0.04, 0.12),
  size: random(0.6, 1.4),
}));

function drawOrbit(t: number) {
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = "#e7bbff";

  for (const p of orbitParticles) {
    const a = p.angle + t * p.speed;

    const x = W / 2 + Math.cos(a) * p.radius;
    const y = H / 2 + Math.sin(a) * p.radius * 0.55;

    ctx.beginPath();
    ctx.arc(x, y, p.size, 0, TAU);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
}

// ========================================
// ANIMATION TIMELINE
// ========================================

type Phase =
  | "gather"
  | "hold"
  | "transition"
  | "playing"
  | "dissolve";

let phase: Phase = "gather";
let phaseStart = performance.now();

let videoRequested = false;
let transitionStarted = false;

function changePhase(next: Phase, now: number) {
  phase = next;
  phaseStart = now;
}

async function startVideo() {
  if (videoRequested) return;

  videoRequested = true;

  try {
    video.muted = true;
    video.playsInline = true;
    video.currentTime = 0;

    await video.play();

    lastVideoTime = -1;
    transitionStarted = true;

  } catch (error) {
    console.error("Video playback failed:", error);
    videoRequested = false;
  }
}

function reset(now: number) {
  video.pause();
  video.currentTime = 0;

  videoReady = false;
  lastVideoTime = -1;

  videoRequested = false;
  transitionStarted = false;

  changePhase("gather", now);
}

// ========================================
// MAIN RENDER LOOP
// ========================================

function render(now: number) {
  const t = now / 1000;
  const elapsed = (now - phaseStart) / 1000;

  ctx.globalAlpha = 1;
  ctx.drawImage(background, 0, 0);

  drawStars(t);

  // 01. Scattered letters form SARANYA.

  if (phase === "gather") {
    drawFloatingLetters(t, 1);
    drawName(elapsed, 0);
    drawOrbit(t);

    if (elapsed >= GATHER_DURATION) {
      changePhase("hold", now);
    }
  }

  // 02. Keep the complete name visible.

  else if (phase === "hold") {
    drawFloatingLetters(t, 0.65);

    drawName(
      GATHER_DURATION + elapsed,
      0
    );

    drawOrbit(t);

    if (elapsed >= NAME_HOLD) {
      void startVideo();

      if (transitionStarted) {
        changePhase("transition", now);
      }
    }
  }

  // 03. The name disperses into the video.

  else if (phase === "transition") {
    sampleVideo();

    const progress = smooth(
      elapsed / TRANSITION_DURATION
    );

    drawLetterVideo(progress, 0);

    drawName(
      GATHER_DURATION + NAME_HOLD + elapsed,
      progress
    );

    drawFloatingLetters(t, 1 - progress);
    drawOrbit(t);

    if (progress >= 1) {
      changePhase("playing", now);
    }
  }

  // 04. Smooth moving portrait made of letters.

  else if (phase === "playing") {
    sampleVideo();
    drawLetterVideo(1, 0);
    drawOrbit(t);

    if (
      video.ended ||
      (
        Number.isFinite(video.duration) &&
        video.duration - video.currentTime <= DISSOLVE_DURATION
      )
    ) {
      changePhase("dissolve", now);
    }
  }

  // 05. Dissolve and restart.

  else if (phase === "dissolve") {
    sampleVideo();

    const progress = smooth(
      elapsed / DISSOLVE_DURATION
    );

    drawLetterVideo(1, progress);
    drawOrbit(t);

    if (progress >= 1) {
      reset(now);
    }
  }

  ctx.globalAlpha = 1;
  ctx.drawImage(vignette, 0, 0);

  requestAnimationFrame(render);
}

video.loop = false;
video.muted = true;
video.playsInline = true;
video.pause();

requestAnimationFrame(render);