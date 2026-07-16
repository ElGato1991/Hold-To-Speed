// Geschwindigkeit, solange die Maustaste gedrueckt bleibt
const SPEED = 2;
// So lange (ms) muss gehalten werden, bevor beschleunigt wird —
// kuerzere Klicks bleiben normale Klicks (Play/Pause etc.)
const HOLD_DELAY_MS = 250;
// Bereich (px) am unteren Videorand, der bei nativen Controls ignoriert
// wird, damit Scrubben auf der Fortschrittsleiste kein Speedup ausloest
const NATIVE_CONTROLS_HEIGHT = 56;
// So viele Sekunden spult ein Klick mit der mittleren Maustaste zurueck
const REWIND_SECONDS = 5;

let holdTimer = null;
let activeVideo = null;
let originalRate = 1;
let suppressNextClick = false;
let indicator = null;

function findVideoAt(x, y) {
  for (const video of document.querySelectorAll("video")) {
    const rect = video.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom)
      continue;
    if (video.controls && y > rect.bottom - NATIVE_CONTROLS_HEIGHT) continue;
    return video;
  }
  return null;
}

function showBadge(video, text) {
  const parent =
    document.fullscreenElement && document.fullscreenElement !== video
      ? document.fullscreenElement
      : document.body;
  const badge = document.createElement("div");
  badge.textContent = text;
  badge.style.cssText = `
        position: fixed;
        background-color: rgba(0, 0, 0, 0.7);
        color: #fff;
        padding: 4px 10px;
        border-radius: 14px;
        font: 13px/1.4 sans-serif;
        z-index: 2147483647;
        pointer-events: none;
    `;
  parent.appendChild(badge);
  const rect = video.getBoundingClientRect();
  badge.style.top = `${rect.top + 12}px`;
  badge.style.left = `${rect.left + rect.width / 2 - badge.offsetWidth / 2}px`;
  return badge;
}

function startHold(video) {
  activeVideo = video;
  originalRate = video.playbackRate;
  video.playbackRate = SPEED;
  indicator = showBadge(video, `▶▶ ${SPEED}×`);
}

function endHold() {
  clearTimeout(holdTimer);
  holdTimer = null;
  if (activeVideo) {
    activeVideo.playbackRate = originalRate;
    activeVideo = null;
    // Den auf das Loslassen folgenden Klick schlucken, damit die Seite
    // das Video nicht pausiert
    suppressNextClick = true;
    setTimeout(() => {
      suppressNextClick = false;
    }, 100);
  }
  if (indicator) {
    indicator.remove();
    indicator = null;
  }
}

document.addEventListener(
  "pointerdown",
  (e) => {
    if (e.button !== 0) return;
    endHold();
    const video = findVideoAt(e.clientX, e.clientY);
    if (!video) return;
    holdTimer = setTimeout(() => startHold(video), HOLD_DELAY_MS);
  },
  true
);

document.addEventListener(
  "pointerup",
  (e) => {
    if (e.button !== 0) return;
    endHold();
  },
  true
);

document.addEventListener("pointercancel", endHold, true);
window.addEventListener("blur", endHold);

document.addEventListener(
  "mousedown",
  (e) => {
    if (e.button !== 1) return;
    const video = findVideoAt(e.clientX, e.clientY);
    if (!video) return;
    video.currentTime = Math.max(0, video.currentTime - REWIND_SECONDS);
    const badge = showBadge(video, `⏪ −${REWIND_SECONDS} s`);
    setTimeout(() => badge.remove(), 600);
    // Autoscroll-Modus des Browsers bei mittlerer Maustaste unterdruecken
    e.preventDefault();
    e.stopImmediatePropagation();
  },
  true
);

document.addEventListener(
  "auxclick",
  (e) => {
    // Folgeaktionen der mittleren Maustaste unterdruecken
    // (z. B. "Link in neuem Tab oeffnen", falls das Video verlinkt ist)
    if (e.button === 1 && findVideoAt(e.clientX, e.clientY)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true
);

document.addEventListener(
  "click",
  (e) => {
    if (suppressNextClick) {
      suppressNextClick = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true
);
