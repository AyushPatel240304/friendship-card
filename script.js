const scenes = document.querySelectorAll('.scene');
const app = document.querySelector('.app');
const scenesWrap = document.getElementById('scenes-wrap');

const SCENE_COLOR = {
  notif: '#f2a8cc', door: '#c7c2f0', museum: '#ffc61a', donotpress: '#f6f0e2',
  emergency: '#f6f0e2', diagnostic: '#f6f0e2', result: '#f6f0e2', transition2: '#f6f0e2',
  envelope: '#f6f0e2', letter: '#faf6ea', wordsearch: '#f6f0e2', renewal: '#7c83fd', ending: '#ffc61a',
};

// ---- sound effects: synthesized with Web Audio API, no external audio files ----
let actx;
function getCtx() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function tone({ freq = 440, freqEnd, dur = 0.15, type = 'sine', vol = 0.18, delay = 0 }) {
  const ctx = getCtx();
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}
function noiseBurst({ dur = 0.2, vol = 0.15, filterFreq = 1000, delay = 0 }) {
  const ctx = getCtx();
  const t0 = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  noise.connect(filter).connect(gain).connect(ctx.destination);
  noise.start(t0);
}
const sfx = {
  click: () => tone({ freq: 600, dur: 0.06, type: 'square', vol: 0.12 }),
  toggle: () => tone({ freq: 500, freqEnd: 800, dur: 0.08, vol: 0.14 }),
  unlock: () => { tone({ freq: 420, freqEnd: 900, dur: 0.25, vol: 0.18 }); tone({ freq: 900, dur: 0.15, vol: 0.12, delay: 0.15 }); },
  knock: () => { tone({ freq: 110, dur: 0.09, vol: 0.3 }); tone({ freq: 110, dur: 0.09, vol: 0.3, delay: 0.2 }); },
  whoosh: () => noiseBurst({ dur: 0.4, vol: 0.12, filterFreq: 500 }),
  tear: () => noiseBurst({ dur: 0.45, vol: 0.16, filterFreq: 2600 }),
  stamp: () => { tone({ freq: 90, dur: 0.15, type: 'square', vol: 0.28 }); noiseBurst({ dur: 0.08, vol: 0.1, filterFreq: 1500 }); },
  alarm: () => { tone({ freq: 700, freqEnd: 900, dur: 0.3, type: 'sawtooth', vol: 0.14 }); tone({ freq: 900, freqEnd: 700, dur: 0.3, type: 'sawtooth', vol: 0.14, delay: 0.3 }); },
  beep: () => tone({ freq: 880, dur: 0.08, vol: 0.13 }),
  pop: () => tone({ freq: 300, freqEnd: 650, dur: 0.12, vol: 0.16 }),
  chime: () => { tone({ freq: 660, dur: 0.3, vol: 0.14 }); tone({ freq: 880, dur: 0.4, vol: 0.14, delay: 0.08 }); },
  deny: () => { tone({ freq: 200, freqEnd: 140, dur: 0.2, type: 'triangle', vol: 0.16 }); },
};

function restartReveals(scope) {
  scope.querySelectorAll('.reveal').forEach(el => {
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animationDelay = `${el.dataset.delay || 0}ms`;
    el.style.animation = '';
  });
}

const themeColorMeta = document.getElementById('theme-color-meta');
function goTo(name) {
  scenes.forEach(s => s.classList.toggle('active', s.dataset.scene === name));
  const scene = document.querySelector(`[data-scene="${name}"]`);
  if (scene) restartReveals(scene);
  if (SCENE_COLOR[name] && themeColorMeta) themeColorMeta.setAttribute('content', SCENE_COLOR[name]);
}

// color-wipe transition used between major sections
const wipe = document.getElementById('wipe');
function wipeTo(name) {
  const color = SCENE_COLOR[name] || '#f6f0e2';
  wipe.style.background = color;
  wipe.style.transition = 'none';
  wipe.style.transform = 'translateX(-100%)';
  void wipe.offsetWidth;
  wipe.style.transition = 'transform .5s cubic-bezier(.6,0,.4,1)';
  wipe.style.transform = 'translateX(0%)';
  setTimeout(() => {
    goTo(name);
    wipe.style.transition = 'none';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        wipe.style.transition = 'transform .5s cubic-bezier(.6,0,.4,1)';
        wipe.style.transform = 'translateX(100%)';
      });
    });
  }, 520);
}

let toastTimer;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

// confetti burst
function confettiBurst() {
  const layer = document.getElementById('confetti-layer');
  const colors = ['#ff8fc7', '#7c83fd', '#5cd6bd', '#ffc61a', '#ef4136'];
  const centerX = app.getBoundingClientRect().left + app.offsetWidth / 2;
  for (let i = 0; i < 28; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    p.style.left = `${centerX + (Math.random() - 0.5) * 220}px`;
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = `${Math.random() * 0.3}s`;
    p.style.animationDuration = `${1.2 + Math.random() * 0.8}s`;
    layer.appendChild(p);
    setTimeout(() => p.remove(), 2200);
  }
}

// generic pointer-drag-to-unlock handle
// listens on window (not the small handle) for move/up, so it doesn't depend on
// pointer capture behaving correctly across browsers -- the drag keeps tracking
// even once the cursor/finger drifts off the little circular handle.
function makeDraggable(track, handle, onComplete) {
  let dragging = false;
  let trackWidth = 0;
  function setPos(px) {
    handle.style.left = `${px}px`;
  }
  function start(e) {
    dragging = true;
    trackWidth = track.clientWidth - handle.offsetWidth - 6;
    e.preventDefault();
  }
  function move(e) {
    if (!dragging) return;
    const trackRect = track.getBoundingClientRect();
    const x = Math.min(Math.max(e.clientX - trackRect.left - handle.offsetWidth / 2, 0), trackWidth);
    setPos(x);
  }
  function end() {
    if (!dragging) return;
    dragging = false;
    handle.classList.add('snapped');
    const current = parseFloat(handle.style.left) || 0;
    if (current / trackWidth > 0.82) {
      setPos(trackWidth);
      onComplete();
    } else {
      setPos(0);
    }
    setTimeout(() => handle.classList.remove('snapped'), 320);
  }
  handle.addEventListener('pointerdown', start);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}

// ---- 1. notification -> door ----
document.getElementById('btn-open').addEventListener('click', () => { getCtx(); sfx.click(); wipeTo('door'); });

// ---- 2. door ----
const doorWrap = document.querySelector('.door-wrap');
const doorContentA = document.getElementById('door-content-a');
const doorContentB = document.getElementById('door-content-b');
document.getElementById('btn-rule').addEventListener('click', () => {
  sfx.click();
  doorContentA.hidden = true;
  doorContentB.hidden = false;
  restartReveals(doorContentB);
  doorContentB.querySelector('.rule-reveal').style.animation = 'revealIn .5s ease forwards';
});
document.getElementById('btn-fine').addEventListener('click', () => {
  sfx.whoosh();
  doorWrap.classList.add('open');
  setTimeout(() => wipeTo('museum'), 550);
});
document.getElementById('btn-no').addEventListener('click', () => {
  sfx.deny();
  showToast("There's no absolutely-not-ing your way out of this. 😊");
});

// ---- 3. museum ----
const exhibits = ['ex1', 'ex2', 'ex3'].map(id => document.getElementById(id));
document.querySelectorAll('.exhibit').forEach(btn => {
  btn.addEventListener('click', () => { sfx.click(); goTo(btn.dataset.target); });
});
document.querySelectorAll('[data-back]').forEach(btn => {
  btn.addEventListener('click', () => { sfx.click(); goTo(btn.dataset.back); });
});

function markUnlocked(exhibitId) {
  document.getElementById(exhibitId).classList.add('unlocked');
  sfx.unlock();
  checkMuseumComplete();
}
function checkMuseumComplete() {
  const allDone = exhibits.every(e => e.classList.contains('unlocked'));
  document.getElementById('btn-museum-continue').hidden = !allDone;
}

// ---- exhibit 1: swipe-to-clear dust ----
const dustCanvas = document.getElementById('dust-canvas');
const dustBox = document.getElementById('ex1-box');
const dustHint = document.getElementById('dust-hint');
const dustCtx = dustCanvas.getContext('2d');
let dustDrawing = false;
let dustDone = false;

function drawDust() {
  const rect = dustBox.getBoundingClientRect();
  dustCanvas.width = rect.width;
  dustCanvas.height = rect.height;
  dustCtx.fillStyle = '#cdc4b2';
  dustCtx.fillRect(0, 0, dustCanvas.width, dustCanvas.height);
  for (let i = 0; i < 900; i++) {
    dustCtx.fillStyle = `rgba(90,78,58,${(Math.random() * 0.25).toFixed(2)})`;
    dustCtx.beginPath();
    dustCtx.arc(Math.random() * dustCanvas.width, Math.random() * dustCanvas.height, Math.random() * 1.6 + 0.4, 0, Math.PI * 2);
    dustCtx.fill();
  }
}

function resetDust() {
  dustDone = false;
  dustCanvas.classList.remove('cleared');
  dustHint.classList.remove('hide');
  drawDust();
  // the scene's .pop entrance animation scales up over ~450ms; getBoundingClientRect()
  // reflects that transform, so re-measure once it's settled to avoid sizing the
  // canvas off the mid-animation (smaller) box.
  setTimeout(() => { if (!dustDrawing && !dustDone) drawDust(); }, 500);
}

function eraseDustAt(clientX, clientY) {
  const rect = dustCanvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  dustCtx.globalCompositeOperation = 'destination-out';
  const grad = dustCtx.createRadialGradient(x, y, 0, x, y, 32);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  dustCtx.fillStyle = grad;
  dustCtx.beginPath();
  dustCtx.arc(x, y, 32, 0, Math.PI * 2);
  dustCtx.fill();
  dustCtx.globalCompositeOperation = 'source-over';
}

function checkDustCleared() {
  if (dustDone) return;
  const { data } = dustCtx.getImageData(0, 0, dustCanvas.width, dustCanvas.height);
  let cleared = 0, sampled = 0;
  for (let i = 3; i < data.length; i += 40) { sampled++; if (data[i] < 40) cleared++; }
  if (cleared / sampled > 0.4) {
    dustDone = true;
    dustCanvas.classList.add('cleared');
    markUnlocked('ex1');
  }
}

dustCanvas.addEventListener('pointerdown', (e) => {
  dustDrawing = true;
  dustHint.classList.add('hide');
  eraseDustAt(e.clientX, e.clientY);
  e.preventDefault();
});
window.addEventListener('pointermove', (e) => {
  if (!dustDrawing) return;
  eraseDustAt(e.clientX, e.clientY);
  checkDustCleared();
});
window.addEventListener('pointerup', () => { dustDrawing = false; });

const dragTrack = document.getElementById('drag-track');
const dragHandle = document.getElementById('drag-handle');
const lockbox = document.getElementById('ex2-lockbox');
const revealed = document.getElementById('ex2-revealed');
makeDraggable(dragTrack, dragHandle, () => {
  lockbox.hidden = true;
  revealed.hidden = false;
  markUnlocked('ex2');
});

const curtainStage = document.getElementById('curtain-stage');
curtainStage.addEventListener('click', () => {
  if (curtainStage.classList.contains('open')) return;
  sfx.whoosh();
  curtainStage.classList.add('open');
  setTimeout(() => markUnlocked('ex3'), 500);
});

document.getElementById('btn-museum-continue').addEventListener('click', () => { sfx.click(); wipeTo('donotpress'); });

// ---- 3d. do not press ----
const donotBtn = document.getElementById('btn-donot');
const seriouslyText = document.getElementById('seriously-text');
let donotStage = 0;
donotBtn.addEventListener('click', () => {
  donotStage++;
  if (donotStage === 1) {
    sfx.click();
    donotBtn.classList.add('morphed');
    donotBtn.textContent = '⏺';
    seriouslyText.hidden = false;
    restartReveals(document.getElementById('s-donotpress'));
  } else {
    sfx.alarm();
    wipeTo('emergency');
  }
});

// ---- 4/5/6: emergency -> diagnostic -> result ----
document.getElementById('btn-fate').addEventListener('click', () => { sfx.click(); wipeTo('transition2'); });

// ---- 7. transition -> envelope ----
// (auto-advance handled in sceneEnterActions)

// ---- 7b. envelope ----
const tearTrack = document.getElementById('tear-track');
const tearHandle = document.getElementById('tear-handle');
const envelopeFlap = document.getElementById('envelope-flap');
makeDraggable(tearTrack, tearHandle, () => {
  sfx.tear();
  envelopeFlap.classList.add('torn');
  setTimeout(() => wipeTo('letter'), 550);
});

// ---- 8. letter: reveal-on-scroll ----
const letterPaper = document.getElementById('letter-paper');
const letterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      letterObserver.unobserve(entry.target);
    }
  });
}, { root: letterPaper, threshold: 0.4 });
document.querySelectorAll('#letter-paper [data-p]').forEach(el => letterObserver.observe(el));

document.getElementById('btn-not-crying').addEventListener('click', () => {
  sfx.alarm();
  scenesWrap.classList.add('desaturate');
  document.getElementById('sys-modal').hidden = false;
});
document.getElementById('btn-fix').addEventListener('click', () => {
  sfx.click();
  scenesWrap.classList.remove('desaturate');
  document.getElementById('sys-modal').hidden = true;
  wipeTo('wordsearch');
});

// ---- 9. word search ----
// grid rows verified so each word's cell path actually spells the word
const WS_ROWS = [
  'MINIATURE',
  'TOVYGUKWL',
  'ELVCKSDEX',
  'CHAOSBDIR',
  'GLUYARBRT',
  'UOKMNDSDI',
  'SYEBTIEKO',
  'PARLOVEYU',
  'BLESTIEND',
];
const WS_WORDS = [
  { cls: 'found-chaos', cells: [[3,0],[3,1],[3,2],[3,3],[3,4]] },
  { cls: 'found-weird', cells: [[1,7],[2,7],[3,7],[4,7],[5,7]] },
  { cls: 'found-loyal', cells: [[4,1],[5,1],[6,1],[7,1],[8,1]] },
  { cls: 'found-miniature', cells: [[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7],[0,8]] },
];
function buildWordSearch() {
  const grid = document.getElementById('ws-grid');
  grid.innerHTML = '';
  WS_ROWS.forEach((row, r) => {
    [...row].forEach((letter, c) => {
      const cell = document.createElement('div');
      cell.className = 'ws-cell';
      cell.textContent = letter;
      cell.dataset.r = r;
      cell.dataset.c = c;
      grid.appendChild(cell);
    });
  });
}
buildWordSearch();

document.getElementById('btn-reveal-ws').addEventListener('click', (e) => {
  sfx.click();
  e.target.disabled = true;
  WS_WORDS.forEach((word, i) => {
    setTimeout(() => {
      sfx.chime();
      word.cells.forEach(([r, c]) => {
        document.querySelector(`.ws-cell[data-r="${r}"][data-c="${c}"]`)?.classList.add(word.cls);
      });
    }, 500 * (i + 1));
  });
  setTimeout(() => {
    sfx.pop();
    confettiBurst();
    document.getElementById('ws-hint').hidden = true;
    e.target.hidden = true;
    document.getElementById('ws-result').hidden = false;
  }, 500 * (WS_WORDS.length + 1));
});
document.getElementById('btn-ws-continue').addEventListener('click', () => { sfx.click(); wipeTo('renewal'); });

// ---- 10. renewal ----
const renewalItems = document.querySelectorAll('#renewal-list li');
const acceptBtn = document.getElementById('btn-accept');
function playRenewal() {
  renewalItems.forEach(li => li.classList.remove('checked'));
  acceptBtn.disabled = true;
  document.getElementById('stamp-overlay').classList.remove('show');
  renewalItems.forEach((li, i) => {
    setTimeout(() => { sfx.toggle(); li.classList.add('checked'); }, 500 * (i + 1));
  });
  setTimeout(() => { acceptBtn.disabled = false; }, 500 * renewalItems.length + 400);
}
acceptBtn.addEventListener('click', () => {
  sfx.stamp();
  document.getElementById('stamp-overlay').classList.add('show');
  confettiBurst();
  setTimeout(() => wipeTo('ending'), 1700);
});

// ---- 11. ending ----
function spawnHearts() {
  const field = document.getElementById('hearts-field');
  field.innerHTML = '';
  for (let i = 0; i < 14; i++) {
    const h = document.createElement('div');
    h.className = 'heart-particle';
    h.textContent = ['🤍', '💛', '✨'][i % 3];
    h.style.left = `${Math.random() * 100}%`;
    h.style.animationDelay = `${Math.random() * 6}s`;
    h.style.animationDuration = `${7 + Math.random() * 5}s`;
    field.appendChild(h);
  }
}

document.getElementById('btn-send').addEventListener('click', () => {
  sfx.click();
  document.getElementById('reply-panel').hidden = false;
});
document.getElementById('reply-cancel').addEventListener('click', () => {
  sfx.click();
  document.getElementById('reply-panel').hidden = true;
});
document.getElementById('reply-send').addEventListener('click', () => {
  const text = document.getElementById('reply-text').value.trim();
  sfx.chime();
  document.getElementById('reply-panel').hidden = true;
  document.getElementById('reply-text').value = '';
  showToast(text ? 'Sent to Ayush 💌' : 'Write something first!');
});
document.getElementById('btn-restart').addEventListener('click', () => { sfx.click(); playFromStart(); });

// ---- scene-entry hooks ----
const sceneEnterActions = {
  ex1: resetDust,
  door: () => sfx.knock(),
  museum: () => {
    checkMuseumComplete();
    document.getElementById('museum-sub-a').hidden = false;
    document.getElementById('museum-sub-b').hidden = true;
    setTimeout(() => {
      document.getElementById('museum-sub-a').hidden = true;
      document.getElementById('museum-sub-b').hidden = false;
      restartReveals(document.getElementById('s-museum'));
    }, 1600);
  },
  emergency: () => { sfx.alarm(); setTimeout(() => goTo('diagnostic'), 1800); },
  diagnostic: () => {
    document.getElementById('diag-progress').style.width = '0';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.getElementById('diag-progress').style.width = '100%';
    }));
    [300, 1200, 2100, 3000].forEach(t => setTimeout(sfx.beep, t));
    setTimeout(() => goTo('result'), 4200);
  },
  result: () => {
    const stamp = document.getElementById('result-stamp');
    const btn = document.getElementById('btn-fate');
    stamp.classList.remove('show');
    btn.hidden = true;
    setTimeout(() => { sfx.stamp(); stamp.classList.add('show'); }, 500);
    setTimeout(() => { btn.hidden = false; restartReveals(document.getElementById('s-result')); }, 1100);
  },
  transition2: () => setTimeout(() => wipeTo('envelope'), 2400),
  renewal: playRenewal,
};

const observer = new MutationObserver(muts => {
  muts.forEach(m => {
    const el = m.target;
    if (el.classList.contains('active') && sceneEnterActions[el.dataset.scene]) {
      sceneEnterActions[el.dataset.scene]();
    }
  });
});
scenes.forEach(s => observer.observe(s, { attributes: true, attributeFilter: ['class'] }));

function playFromStart() {
  document.getElementById('reply-panel').hidden = true;

  // door
  doorWrap.classList.remove('open');
  doorContentA.hidden = false;
  doorContentB.hidden = true;

  // museum
  exhibits.forEach(e => e.classList.remove('unlocked'));
  document.getElementById('btn-museum-continue').hidden = true;
  dragHandle.style.left = '0px';
  lockbox.hidden = false;
  revealed.hidden = true;
  curtainStage.classList.remove('open');
  tearHandle.style.left = '0px';

  // do not press
  donotStage = 0;
  donotBtn.classList.remove('morphed');
  donotBtn.textContent = '⚠ DO NOT PRESS';
  seriouslyText.hidden = true;

  // result stamp
  document.getElementById('result-stamp').classList.remove('show');

  // envelope
  envelopeFlap.classList.remove('torn');

  // letter
  document.querySelectorAll('#letter-paper [data-p]').forEach(el => {
    el.classList.remove('in-view');
    letterObserver.observe(el);
  });
  scenesWrap.classList.remove('desaturate');
  document.getElementById('sys-modal').hidden = true;

  // word search
  buildWordSearch();
  document.getElementById('btn-reveal-ws').disabled = false;
  document.getElementById('btn-reveal-ws').hidden = false;
  document.getElementById('ws-hint').hidden = false;
  document.getElementById('ws-result').hidden = true;

  // renewal
  renewalItems.forEach(li => li.classList.remove('checked'));
  acceptBtn.disabled = true;
  document.getElementById('stamp-overlay').classList.remove('show');

  wipeTo('notif');
}

// respawn hearts whenever ending becomes active
const heartsObserver = new MutationObserver(muts => {
  muts.forEach(m => {
    if (m.target.dataset.scene === 'ending' && m.target.classList.contains('active')) {
      spawnHearts();
    }
  });
});
heartsObserver.observe(document.getElementById('s-ending'), { attributes: true, attributeFilter: ['class'] });
