import "./style.css";

const canvas =
  document.querySelector<HTMLCanvasElement>("#canvas")!;

const video =
  document.querySelector<HTMLVideoElement>("#video")!;

const song =
  document.querySelector<HTMLAudioElement>("#song")!;

const startScreen =
  document.querySelector<HTMLDivElement>("#start-screen")!;

const startButton =
  document.querySelector<HTMLButtonElement>("#start-button")!;

const status =
  document.querySelector<HTMLParagraphElement>("#status")!;

const ctx = canvas.getContext("2d", {
  alpha: false,
})!;

// ========================================
// CONFIGURATION
// ========================================

const W = 960;
const H = 540;

canvas.width = W;
canvas.height = H;

const NAME = "ANANYA";
const LETTERS = "ANANYA";

const CELL_W = 5;
const CELL_H = 6;

const COLS = Math.floor(W / CELL_W);
const ROWS = Math.floor(H / CELL_H);
const TOTAL = COLS * ROWS;

// ========================================
// ANIMATION AND MUSIC TIMING
// ========================================

const GATHER_DURATION = 1.8;
const NAME_HOLD = 0.35;
const TRANSITION_DURATION = 2.8;
const DISSOLVE_DURATION = 2.2;

const MUSIC_VOLUME = 0.7;
const MUSIC_FADE_IN = 2.5;
const MUSIC_FADE_OUT = 2.2;

const TAU = Math.PI * 2;

// ========================================
// UTILITY FUNCTIONS
// ========================================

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
// MUSIC CONTROLS
// ========================================

let musicStarted = false;

async function startMusic() {
  try {
    song.pause();

    song.currentTime = 0;
    song.volume = 0;

    await song.play();

    musicStarted = true;

    console.log("Music playing successfully");
  } catch (error) {
    musicStarted = false;

    console.error("Music playback failed:", error);

    throw error;
  }
}

function updateMusic(
  elapsed: number,
  dissolve: number
) {
  if (!musicStarted || song.paused) return;

  const fadeIn = smoother(
    elapsed / MUSIC_FADE_IN
  );

  const fadeOut = 1 - smoother(dissolve);

  song.volume = clamp(
    MUSIC_VOLUME * fadeIn * fadeOut
  );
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
  gradient.addColorStop(
    1,
    "rgba(8,6,15,0)"
  );

  bg.fillStyle = gradient;
  bg.fillRect(0, 0, W, H);
}

glow(
  W * 0.24,
  H * 0.42,
  480,
  "rgba(95,48,133,0.38)"
);

glow(
  W * 0.78,
  H * 0.65,
  420,
  "rgba(145,52,91,0.25)"
);

// ========================================
// VIGNETTE
// ========================================

const vignette = document.createElement("canvas");

vignette.width = W;
vignette.height = H;

const vctx = vignette.getContext("2d")!;

const vg = vctx.createRadialGradient(
  W / 2,
  H / 2,
  H * 0.25,

  W / 2,
  H / 2,
  W * 0.65
);

vg.addColorStop(0, "rgba(8,6,15,0)");
vg.addColorStop(1, "rgba(8,6,15,0.75)");

vctx.fillStyle = vg;
vctx.fillRect(0, 0, W, H);

// ========================================
// AMBIENT STARS
// ========================================

const stars = Array.from(
  { length: 75 },
  () => ({
    x: random(0, W),
    y: random(0, H),

    size: random(0.5, 1.5),

    phase: random(0, TAU),
    speed: random(0.4, 1.2),

    pink: Math.random() > 0.5,
  })
);

function drawStars(
  t: number,
  opacity = 1
) {
  for (const s of stars) {
    ctx.globalAlpha =
      opacity *
      (
        0.12 +
        0.3 *
        (
          0.5 +
          0.5 * Math.sin(t * s.speed + s.phase)
        )
      );

    const x =
      s.x + Math.sin(t * 0.22 + s.phase) * 5;

    const y =
      s.y + Math.cos(t * 0.19 + s.phase) * 7;

    ctx.fillStyle = s.pink
      ? "#f7b8d7"
      : "#b7a1ff";

    ctx.beginPath();
    ctx.arc(x, y, s.size, 0, TAU);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
}

// ========================================
// NAME SHAPE MASK
// ========================================

const mask = document.createElement("canvas");

mask.width = W;
mask.height = H;

const mctx = mask.getContext("2d")!;

mctx.font = "bold 132px monospace";
mctx.textAlign = "center";
mctx.textBaseline = "middle";
mctx.fillStyle = "#ffffff";

mctx.fillText(
  NAME,
  W / 2,
  H / 2
);

const maskData = mctx.getImageData(
  0, 0, W, H
).data;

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

function pickLetter() {
  return LETTERS[
    Math.floor(random(0, LETTERS.length))
  ];
}

function pickNameColor() {
  return nameColors[
    Math.floor(random(0, nameColors.length))
  ];
}

for (let y = 0; y < H; y += NAME_STEP) {
  for (let x = 0; x < W; x += NAME_STEP) {
    const index = (y * W + x) * 4;

    if (maskData[index + 3] < 120) {
      continue;
    }

    const angle = random(0, TAU);
    const radius = random(140, 520);

    nameParticles.push({
      originX:
        W / 2 + Math.cos(angle) * radius,

      originY:
        H / 2 + Math.sin(angle) * radius * 0.65,

      targetX: x,
      targetY: y,

      exitX: random(-100, 100),
      exitY: random(-80, 80),

      letter: pickLetter(),
      color: pickNameColor(),

      size: random(5, 8),
      phase: random(0, TAU),
      delay: random(0, 0.18),
    });
  }
}

// ========================================
// FLOATING LETTERS
// ========================================

const floatingLetters = Array.from(
  { length: 90 },
  () => ({
    x: random(0, W),
    y: random(0, H),

    phase: random(0, TAU),
    size: random(7, 12),

    letter: pickLetter(),
    color: pickNameColor(),
  })
);

function drawFloatingLetters(
  t: number,
  opacity: number
) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const p of floatingLetters) {
    const x =
      p.x + Math.sin(t * 0.5 + p.phase) * 12;

    const y =
      p.y + Math.cos(t * 0.4 + p.phase) * 15;

    ctx.globalAlpha =
      opacity *
      (0.2 + 0.15 * Math.sin(t + p.phase));

    ctx.fillStyle = p.color;
    ctx.font = `${p.size}px monospace`;

    ctx.fillText(p.letter, x, y);
  }

  ctx.globalAlpha = 1;
}

// ========================================
// NAME FORMATION
// ========================================

function drawName(
  elapsed: number,
  transition: number
) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const p of nameParticles) {
    const gather = smoother(
      (elapsed / GATHER_DURATION - p.delay) /
      (1 - p.delay)
    );

    const dx = p.targetX - p.originX;
    const dy = p.targetY - p.originY;

    const curve =
      Math.sin(gather * Math.PI) * 0.24;

    let x =
      mix(p.originX, p.targetX, gather) -
      dy * curve;

    let y =
      mix(p.originY, p.targetY, gather) +
      dx * curve;

    x +=
      Math.sin(elapsed * 1.5 + p.phase) *
      8 * (1 - gather);

    y +=
      Math.cos(elapsed * 1.2 + p.phase) *
      8 * (1 - gather);

    x +=
      Math.sin(elapsed * 1.3 + p.phase) *
      0.35 * gather;

    y +=
      Math.cos(elapsed * 1.1 + p.phase) *
      0.35 * gather;

    const exit = smooth(
      (transition - p.delay * 0.5) /
      (1 - p.delay * 0.5)
    );

    x += p.exitX * exit;
    y += p.exitY * exit;

    const shimmer =
      0.9 +
      0.1 * Math.sin(elapsed * 2 + p.phase);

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

      letter: Math.floor(
        random(0, LETTERS.length)
      ),

      r: 0,
      g: 0,
      b: 0,

      brightness: 0,

      reveal: clamp(
        distance * 0.7 + random(0, 0.3)
      ),

      dissolve: random(0, 1),
    };
  }
);

let lastVideoTime = -1;
let videoReady = false;

// ========================================
// ORIGINAL RGB COLOR SAMPLING
// ========================================

function sampleVideo() {
  if (
    video.readyState < 2 ||
    !video.videoWidth ||
    !video.videoHeight
  ) {
    return;
  }

  if (video.currentTime === lastVideoTime) {
    return;
  }

  const delta =
    lastVideoTime < 0
      ? 0
      : Math.max(
          0,
          video.currentTime - lastVideoTime
        );

  lastVideoTime = video.currentTime;

  const scale = Math.min(
    W / video.videoWidth,
    H / video.videoHeight
  );

  const sw =
    video.videoWidth * scale / CELL_W;

  const sh =
    video.videoHeight * scale / CELL_H;

  sampleCtx.fillStyle = "#000000";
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

  const blend = videoReady
    ? 1 - Math.exp(-Math.max(delta, 1 / 60) * 80)
    : 1;

  for (let i = 0; i < TOTAL; i++) {
    const offset = i * 4;
    const p = pixels[i];

    p.r += (data[offset] - p.r) * blend;

    p.g += (data[offset + 1] - p.g) * blend;

    p.b += (data[offset + 2] - p.b) * blend;

    p.brightness = (
      p.r * 0.2126 +
      p.g * 0.7152 +
      p.b * 0.0722
    ) / 255;
  }

  videoReady = true;
}

// ========================================
// ORIGINAL COLOR LETTER RENDERING
// ========================================

function drawLetter(p: Pixel) {
  ctx.fillStyle =
    `rgb(${Math.round(p.r)},` +
    `${Math.round(p.g)},` +
    `${Math.round(p.b)})`;

  ctx.fillText(
    LETTERS[p.letter],
    p.x + CELL_W / 2,
    p.y + CELL_H / 2
  );
}

// ========================================
// LETTER-ONLY VIDEO
// ========================================

function drawLetterVideo(
  reveal: number,
  dissolve: number
) {
  if (!videoReady) return;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `bold ${CELL_H}px monospace`;

  for (const p of pixels) {
    if (p.brightness < 0.015) {
      continue;
    }

    const revealAlpha = smooth(
      (reveal - p.reveal + 0.12) / 0.12
    );

    const dissolveAlpha = 1 - smooth(
      (dissolve - p.dissolve + 0.12) / 0.12
    );

    const opacity =
      revealAlpha * dissolveAlpha;

    if (opacity <= 0) continue;

    ctx.globalAlpha = opacity;

    drawLetter(p);
  }

  ctx.globalAlpha = 1;
}

// ========================================
// ORBITAL PARTICLES
// ========================================

const orbitParticles = Array.from(
  { length: 24 },
  () => ({
    angle: random(0, TAU),
    radius: random(100, 330),

    speed: random(0.04, 0.12),
    size: random(0.6, 1.4),
  })
);

function drawOrbit(
  t: number,
  opacity = 1
) {
  ctx.globalAlpha = 0.3 * opacity;
  ctx.fillStyle = "#e7bbff";

  for (const p of orbitParticles) {
    const a = p.angle + t * p.speed;

    const x =
      W / 2 + Math.cos(a) * p.radius;

    const y =
      H / 2 + Math.sin(a) * p.radius * 0.55;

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
  | "idle"
  | "gather"
  | "hold"
  | "transition"
  | "playing"
  | "dissolve"
  | "finished";

let phase: Phase = "idle";

let phaseStart = performance.now();
let cycleStart = phaseStart;

let videoRequested = false;
let transitionStarted = false;

function changePhase(
  next: Phase,
  now: number
) {
  phase = next;
  phaseStart = now;
}

// ========================================
// VIDEO PLAYBACK
// ========================================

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
    console.error(
      "Video playback failed:",
      error
    );

    videoRequested = false;

    showError(
      "Video could not play. Check the video file."
    );
  }
}

// ========================================
// ERROR AND REPLAY SCREEN
// ========================================

function showError(message: string) {
  song.pause();
  video.pause();

  musicStarted = false;

  phase = "idle";

  startScreen.classList.remove("started");

  startButton.disabled = false;

  startButton.innerHTML =
    '<span class="play-icon">▶</span> Try Again';

  status.textContent = message;
}

function finishExperience(now: number) {
  song.pause();
  song.volume = 0;

  video.pause();

  musicStarted = false;

  changePhase("finished", now);

  startButton.disabled = false;

  startButton.innerHTML =
    '<span class="play-icon">↻</span> Replay';

  status.textContent = "Experience complete";

  startScreen.classList.remove("started");
}

// ========================================
// START EXPERIENCE
// ========================================

async function startExperience() {
  if (
    phase !== "idle" &&
    phase !== "finished"
  ) {
    return;
  }

  startButton.disabled = true;
  status.textContent = "Starting experience...";

  try {
    video.pause();
    video.currentTime = 0;

    videoReady = false;
    lastVideoTime = -1;

    videoRequested = false;
    transitionStarted = false;

    // Called directly from the user's click.
    await startMusic();

    const now = performance.now();

    cycleStart = now;

    changePhase("gather", now);

    startScreen.classList.add("started");

    startButton.disabled = false;

  } catch (error) {
    console.error("Experience failed:", error);

    showError(
      "Music could not play. Check the audio file and try again."
    );
  }
}

startButton.addEventListener("click", () => {
  void startExperience();
});

// ========================================
// MAIN RENDER LOOP
// ========================================

function render(now: number) {
  const t = now / 1000;

  const elapsed =
    (now - phaseStart) / 1000;

  const cycleElapsed =
    (now - cycleStart) / 1000;

  ctx.globalAlpha = 1;

  // Background selection
  if (
    phase === "playing" ||
    phase === "dissolve" ||
    phase === "finished"
  ) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.drawImage(background, 0, 0);
  }

  // ----------------------------------------
  // 00. Idle screen
  // ----------------------------------------

  if (phase === "idle") {
    drawStars(t);
    drawOrbit(t);
  }

  // ----------------------------------------
  // 01. Name formation
  // ----------------------------------------

  else if (phase === "gather") {
    drawStars(t);

    drawFloatingLetters(t, 1);
    drawName(elapsed, 0);
    drawOrbit(t);

    if (elapsed >= GATHER_DURATION) {
      changePhase("hold", now);
    }
  }

  // ----------------------------------------
  // 02. Name hold
  // ----------------------------------------

  else if (phase === "hold") {
    drawStars(t);

    drawFloatingLetters(t, 0.65);

    drawName(
      GATHER_DURATION + elapsed,
      0
    );

    drawOrbit(t);

    if (elapsed >= NAME_HOLD) {
      if (!videoRequested) {
        void startVideo();
      }

      if (transitionStarted) {
        changePhase("transition", now);
      }
    }
  }

  // ----------------------------------------
  // 03. Name transforms into video
  // ----------------------------------------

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
    drawOrbit(t, 1 - progress);

    if (progress >= 1) {
      changePhase("playing", now);
    }
  }

  // ----------------------------------------
  // 04. Original-color ASCII video
  // ----------------------------------------

  else if (phase === "playing") {
    sampleVideo();
    drawLetterVideo(1, 0);

    if (
      video.ended ||
      (
        Number.isFinite(video.duration) &&
        video.duration - video.currentTime
          <= DISSOLVE_DURATION
      )
    ) {
      changePhase("dissolve", now);
    }
  }

  // ----------------------------------------
  // 05. Dissolve
  // ----------------------------------------

  else if (phase === "dissolve") {
    sampleVideo();

    const progress = smooth(
      elapsed / DISSOLVE_DURATION
    );

    drawLetterVideo(1, progress);

    if (progress >= 1) {
      finishExperience(now);
    }
  }

  // ----------------------------------------
  // 06. Music synchronization
  // ----------------------------------------

  const dissolveProgress =
    phase === "dissolve"
      ? clamp(elapsed / MUSIC_FADE_OUT)
      : 0;

  updateMusic(
    cycleElapsed,
    dissolveProgress
  );

  // Opening vignette
  if (
    phase === "idle" ||
    phase === "gather" ||
    phase === "hold"
  ) {
    ctx.globalAlpha = 1;
    ctx.drawImage(vignette, 0, 0);
  }

  ctx.globalAlpha = 1;

  requestAnimationFrame(render);
}

// ========================================
// INITIALIZATION
// ========================================

video.loop = false;
video.muted = true;
video.playsInline = true;
video.preload = "auto";

song.loop = false;
song.preload = "auto";
song.volume = 0;

video.pause();
song.pause();

// Report missing or unsupported media files.
song.addEventListener("error", () => {
  console.error(
    "Audio file error:",
    song.error
  );

  status.textContent =
    "Audio file could not be loaded.";
});

video.addEventListener("error", () => {
  console.error(
    "Video file error:",
    video.error
  );

  status.textContent =
    "Video file could not be loaded.";
});

requestAnimationFrame(render);