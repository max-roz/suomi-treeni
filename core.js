// === core.js — Общее ядро тренажера Suomi Treeni ===
const $ = id => document.getElementById(id);
const isAndroid = /Android/i.test(navigator.userAgent);
const MUTE_KEY = 'sm1_global_mute_v1';
const THEME_KEY = 'sm1_new_theme_v1';

let isDark = true;
let isMuted = false;
let isSpeaking = false;
let currentAudio = null;
let audioCtx = null;

// --- Иконки ---
const svg = (p, c = 'icon') => `<svg class="${c}" viewBox="0 0 24 24">${p}</svg>`;
const ICONS = {
  cards: svg('<rect x="3" y="5" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>'),
  quiz: svg('<polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
  type: svg('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 16h10M6 8h.01M10 8h.01M14 8h.01M18 8h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01"/>'),
  volOn: svg('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>'),
  volOff: svg('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>'),
  speak: svg('<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/><path d="M9 10h.01M12 10h.01M15 10h.01"/>', 'icon-md'),
  check: svg('<polyline points="20 6 9 17 4 12"/>'),
  x: svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'),
  trophy: svg('<circle cx="12" cy="8" r="6"/><path d="M8.21 13.89L7 23l5-3 5 3-1.21-9.12"/>', 'icon-lg')
};

const OK_CIRCLE = '<svg class="opt-icon" viewBox="0 0 24 24" fill="none" stroke="var(--success-text)" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="8 12 11 15 16 9"/></svg>';
const BAD_CIRCLE = '<svg class="opt-icon" viewBox="0 0 24 24" fill="none" stroke="var(--error-text)" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
const SUN_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
const MOON_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

// --- Хранилище (работает с STORAGE_KEY и learnedSet/learnedTasks текущей страницы) ---
function loadStorage() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (typeof learnedSet !== 'undefined') learnedSet = new Set(saved);
    if (typeof learnedTasks !== 'undefined') learnedTasks = new Set(saved);
    if (typeof learnedWords !== 'undefined') learnedWords = new Set(saved);
    isMuted = localStorage.getItem(MUTE_KEY) === '1';
    isDark = localStorage.getItem(THEME_KEY) !== 'light';
  } catch (e) {}
}

function saveStorage() {
  try {
    const set = typeof learnedSet !== 'undefined' ? learnedSet :
                (typeof learnedTasks !== 'undefined' ? learnedTasks :
                (typeof learnedWords !== 'undefined' ? learnedWords : null));
    if (set) localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
    localStorage.setItem(MUTE_KEY, isMuted ? '1' : '0');
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  } catch (e) {}
}


// --- Тема, звук и модальные окна ---
function applyTheme() {
  document.documentElement.classList.toggle('light', !isDark);
  if (document.body) document.body.classList.toggle('light', !isDark);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', isDark ? '#111317' : '#EFEFEF');
  const icon = isDark ? SUN_ICON : MOON_ICON;
  const title = isDark ? 'Включить светлую тему' : 'Включить тёмную тему';
  document.querySelectorAll('#themeBtn, #themeBtnLand').forEach(btn => {
    btn.innerHTML = icon;
    btn.title = title;
  });
}

function toggleTheme() { isDark = !isDark; saveStorage(); applyTheme(); }

function updateMuteBtn() {
  const b = $("muteBtn");
  if (!b) return;
  b.innerHTML = (isMuted ? ICONS.volOff : ICONS.volOn) + ' Звук';
  b.classList.toggle('muted', isMuted);
}

function toggleMute() { isMuted = !isMuted; saveStorage(); updateMuteBtn(); }
function toggleModal(id, show) { const el = $(id); if (el) el.classList.toggle('open', show); }

// --- Аудио и озвучка ---
document.addEventListener('touchstart', () => {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const buf = audioCtx.createBuffer(1, 1, 22050);
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.connect(audioCtx.destination);
    src.start(0);
  } catch (e) {}
}, { once: true });

function playTone(ok) {
  if (isMuted) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'triangle';
    if (ok) {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.11);
      gain.gain.setValueAtTime(0.75, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.32);
      osc.start(now); osc.stop(now + 0.32);
    } else {
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.setValueAtTime(145, now + 0.11);
      gain.gain.setValueAtTime(0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.09);
      gain.gain.setValueAtTime(0.5, now + 0.11);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.24);
      osc.start(now); osc.stop(now + 0.24);
    }
  } catch (e) {}
}

function speak(text, manual = false, onDone = null) {
  const finish = () => { if (onDone) { const cb = onDone; onDone = null; cb(); } };
  if (!isAndroid || (isMuted && !manual) || isSpeaking) { finish(); return; }
  const btn = $("speakBtn");
  const reset = () => {
    isSpeaking = false;
    if (btn) { btn.disabled = false; btn.innerHTML = ICONS.speak; }
    finish();
  };
  isSpeaking = true;
  if (btn) btn.disabled = true;
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const fi = window.speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('fi'));
    if (fi) { u.voice = fi; u.lang = fi.lang; } else { u.lang = 'fi-FI'; }
    u.rate = 0.9;
    u.onend = reset; u.onerror = reset;
    window.speechSynthesis.speak(u);
  } else { reset(); }
  setTimeout(() => { if (isSpeaking) reset(); }, 3500);
}

// --- Общие утилиты для карточек и ввода ---
function addChar(c) {
  const i = $("typeInput");
  if (i && !i.disabled) { i.value += c; i.focus(); }
}

function clearHint() {
  const fb = $("typeFeedback");
  if (fb && !fb.querySelector('.wrong')) fb.innerHTML = '';
}

function makeMask(ans) {
  return ans.length <= 2 ? ans : [ans.at(0), ...Array(ans.length - 2).fill('_'), ans.at(-1)].join(' ');
}

const hl = (full, ans) => full.replace(
  new RegExp(`(^|[^A-Za-zÄÖÅäöå-])(${ans.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=$|[^A-Za-zÄÖÅäöå-])`, 'i'),
  '$1<span style="color:var(--word-accent);font-weight:700">$2</span>'
);

window.addEventListener('pageshow', () => {
  loadStorage();
  applyTheme();
  updateMuteBtn();
});

function clearHintOnEdit() {
  clearHint();
};

function showHint() {
  const item = pool.at(0);
  const ans = item.answer || item.form || item.fi;
  $("typeFeedback").innerHTML = `<div class="feedback-box correct" style="letter-spacing:1px;"><b>${makeMask(ans)}</b></div>`;
};

// --- Автоматическая стрелка для кнопок «Дальше» ---
const ARROW_SVG = '<svg style="position:absolute; right:12px; top:50%; transform:translateY(-50%); pointer-events:none;" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';

function markNextButtons() {
  document.querySelectorAll('.btn-primary').forEach(btn => {
    if (btn.querySelector('svg')) return;
    const txt = btn.textContent.trim();
    if (txt === 'Дальше' || txt === 'Следующее слово' || txt === 'Следующий глагол') {
      btn.style.position = 'relative';
      btn.insertAdjacentHTML('beforeend', ARROW_SVG);
    }
  });
}
new MutationObserver(markNextButtons).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', markNextButtons);