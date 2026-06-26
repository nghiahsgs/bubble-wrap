(() => {
  "use strict";

  const sheet = document.getElementById("sheet");
  const poppedEl = document.getElementById("popped");
  const remainingEl = document.getElementById("remaining");
  const comboEl = document.getElementById("combo");
  const celebrateEl = document.getElementById("celebrate");
  const resetBtn = document.getElementById("reset");
  const popAllBtn = document.getElementById("popall");
  const soundBtn = document.getElementById("sound");
  const sizeSelect = document.getElementById("size");

  const SIZES = {
    small: { cols: 8, rows: 8 },
    medium: { cols: 12, rows: 14 },
    large: { cols: 16, rows: 20 },
  };

  let total = 0;
  let popped = 0;
  let combo = 0;
  let comboTimer = null;
  let soundOn = true;

  // ---- Web Audio: tiếng "pop" tổng hợp, không cần file ----
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }

  function playPop() {
    if (!soundOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    // dao động tần số cao đi xuống nhanh + envelope ngắn => "pop"
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const base = 420 + Math.random() * 280;
    osc.type = "sine";
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.4, now + 0.06);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.6, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  function vibrate(ms) {
    if (navigator.vibrate) navigator.vibrate(ms);
  }

  function updateStats() {
    poppedEl.textContent = popped;
    remainingEl.textContent = total - popped;
    comboEl.textContent = combo;
  }

  function bumpCombo() {
    combo++;
    updateStats();
    clearTimeout(comboTimer);
    comboTimer = setTimeout(() => { combo = 0; updateStats(); }, 900);
  }

  function popBubble(btn) {
    if (btn.classList.contains("popped")) return;
    ensureAudio();
    btn.classList.add("popped");
    btn.setAttribute("aria-pressed", "true");
    popped++;
    bumpCombo();
    playPop();
    vibrate(18);
    updateStats();
    if (popped === total) {
      celebrateEl.hidden = false;
      vibrate([30, 40, 30, 40, 80]);
    }
  }

  function buildSheet() {
    const { cols, rows } = SIZES[sizeSelect.value] || SIZES.medium;
    total = cols * rows;
    popped = 0;
    combo = 0;
    celebrateEl.hidden = true;
    sheet.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    sheet.innerHTML = "";
    const frag = document.createDocumentFragment();
    for (let i = 0; i < total; i++) {
      const b = document.createElement("button");
      b.className = "bubble";
      b.type = "button";
      b.setAttribute("aria-label", "bong bóng");
      b.setAttribute("aria-pressed", "false");
      frag.appendChild(b);
    }
    sheet.appendChild(frag);
    updateStats();
  }

  // Click + kéo (lướt) để bóp nhiều cái — desktop & mobile
  let dragging = false;

  sheet.addEventListener("pointerdown", (e) => {
    const b = e.target.closest(".bubble");
    if (!b) return;
    dragging = true;
    popBubble(b);
  });

  sheet.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (el && el.classList.contains("bubble")) popBubble(el);
  });

  window.addEventListener("pointerup", () => { dragging = false; });
  window.addEventListener("pointercancel", () => { dragging = false; });

  resetBtn.addEventListener("click", () => { ensureAudio(); buildSheet(); });
  sizeSelect.addEventListener("change", buildSheet);

  popAllBtn.addEventListener("click", () => {
    ensureAudio();
    const bubbles = [...sheet.querySelectorAll(".bubble:not(.popped)")];
    bubbles.forEach((b, i) => {
      setTimeout(() => popBubble(b), i * 12);
    });
  });

  soundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.textContent = soundOn ? "🔊 Âm thanh" : "🔇 Tắt tiếng";
    if (soundOn) ensureAudio();
  });

  buildSheet();
})();
