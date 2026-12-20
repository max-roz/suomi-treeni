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
  eye: svg('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>', 'icon-md'),
  bulb: svg('<path d="M12 2a6.5 6.5 0 0 0-3.8 11.8V16h7.6v-2.2A6.5 6.5 0 0 0 12 2z"/><path d="M9.5 19h5"/><path d="M11.5 22h1"/>', 'icon-md'),
  trophy: svg('<circle cx="12" cy="8" r="6"/><path d="M8.21 13.89L7 23l5-3 5 3-1.21-9.12"/>', 'icon-lg')
};


const OK_CIRCLE = '<svg class="opt-icon" viewBox="0 0 24 24" fill="none" stroke="var(--success-text)" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="8 12 11 15 16 9"/></svg>';
const BAD_CIRCLE = '<svg class="opt-icon" viewBox="0 0 24 24" fill="none" stroke="var(--error-text)" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
const SUN_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
const MOON_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

// --- Хранилище (безопасное чтение глобальных настроек и прогресса) ---
function loadStorage() {
  try {
    isMuted = localStorage.getItem(MUTE_KEY) === '1';
    isDark = localStorage.getItem(THEME_KEY) !== 'light';

    if (typeof STORAGE_KEY !== 'undefined' && STORAGE_KEY) {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (typeof learnedSet !== 'undefined') learnedSet = new Set(saved);
      if (typeof learnedTasks !== 'undefined') learnedTasks = new Set(saved);
      if (typeof learnedWords !== 'undefined') learnedWords = new Set(saved);
    }
  } catch (e) {}
}

function saveStorage() {
  try {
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

function toggleTheme() {
  isDark = !isDark;
  saveStorage();
  applyTheme();
}

function updateMuteBtn() {
  const svgHtml = isMuted
    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>'
    : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';

  document.querySelectorAll('#muteBtnIcon, .mute-btn-icon').forEach(btn => {
    btn.innerHTML = svgHtml;
    btn.title = isMuted ? 'Включить звук' : 'Выключить звук';
    btn.style.opacity = isMuted ? '0.45' : '1';
  });
}

function toggleMute() {
  isMuted = !isMuted;
  saveStorage();
  updateMuteBtn();
}

loadStorage();
applyTheme();

function syncUIState() {
  loadStorage();
  applyTheme();
  updateMuteBtn();
}

document.addEventListener('DOMContentLoaded', syncUIState);
window.addEventListener('pageshow', syncUIState);

window.addEventListener('storage', (e) => {
  if (e.key === MUTE_KEY) {
    isMuted = e.newValue === '1';
    updateMuteBtn();
  }
  if (e.key === THEME_KEY) {
    isDark = e.newValue !== 'light';
    applyTheme();
  }
});

function toggleModal(id, show) {
  const el = $(id);
  if (el) el.classList.toggle('open', show);
}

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
    if (ok === 'fanfare') {
      // Фильтр для благородного тембра духовых фанфар
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.linearRampToValueAtTime(2600, now + 0.22); // «раскрытие» звука на аккорде
      filter.frequency.exponentialRampToValueAtTime(900, now + 1.5);
      filter.connect(audioCtx.destination);

      const voices = [
        // 1. Затакт «Та-» (доминанта Соль — создаёт торжественное ожидание)
        [196.00, 0.00, 0.14, 0.22, 'triangle'], // Соль3
        [392.00, 0.00, 0.14, 0.20, 'sawtooth'], // Соль4
        [493.88, 0.00, 0.14, 0.18, 'sawtooth'], // Си4

        // 2. Разрешение в мощный аккорд «-даааа!» (0.15с, 1.45с)
        [130.81, 0.15, 1.45, 0.34, 'sine'],     // До3 (глубокий оркестровый бас)
        [261.63, 0.15, 1.45, 0.26, 'triangle'], // До4
        [329.63, 0.15, 1.45, 0.20, 'sawtooth'], // Ми4 (духовой тембр)
        [392.00, 0.15, 1.45, 0.20, 'sawtooth'], // Соль4
        [523.25, 0.15, 1.45, 0.22, 'sawtooth'], // До5
        [525.50, 0.15, 1.45, 0.14, 'triangle'], // До5 хорус (объём зала)
        [659.25, 0.15, 1.45, 0.16, 'triangle']  // Ми5 (яркая верхушка)
      ];

      voices.forEach(([freq, start, dur, vol, type]) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = type;
        o.connect(g);
        g.connect(filter);
        o.frequency.setValueAtTime(freq, now + start);
        g.gain.setValueAtTime(0.001, now + start);
        g.gain.linearRampToValueAtTime(vol, now + start + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
        o.start(now + start);
        o.stop(now + start + dur + 0.04);
      });
    } else if (ok) {

      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.11);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.65, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.34);
    } else {

      osc.frequency.setValueAtTime(165, now);
      osc.frequency.linearRampToValueAtTime(135, now + 0.22);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.45, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.26);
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
  if (fb && !fb.querySelector('.wrong')) {
    fb.innerHTML = '';
    const btn = document.querySelector('#typeBtns .btn-explain');
    if (btn) btn.classList.remove('active');
  }
}


function makeMask(ans) {
  return ans.length <= 2 ? ans : [ans.at(0), ...Array(ans.length - 2).fill('_'), ans.at(-1)].join(' ');
}

const hl = (full, ans) => full.replace(
  new RegExp(`(^|[^A-Za-zÄÖÅäöå-])(${ans.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=$|[^A-Za-zÄÖÅäöå-])`, 'i'),
  '$1<span style="color:var(--word-accent);font-weight:700">$2</span>'
);

function clearHintOnEdit() {
  clearHint();
}

function showHint() {
  if (window.trainer && typeof window.trainer.showHint === 'function') {
    return window.trainer.showHint();
  }
}



// --- Автоматическая стрелка для кнопок «Дальше» ---
const ARROW_SVG = '<svg style="position:absolute; right:12px; top:50%; transform:translateY(-50%); pointer-events:none;" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';

function fitWordSize() {
  document.querySelectorAll('.word-main').forEach(el => {
    if (el.dataset.fitted) return;
    el.dataset.fitted = '1';

    // Не трогаем карточки, где размер уже задан вручную (например, в «Числах»)
    if (el.style.fontSize) return;

    const text = el.textContent.trim();
    const len = text.length;
    const longestWord = Math.max(...text.split(/\s+/).map(w => w.length), 0);

    // Если одно длинное слово (например, kahdeskymmenesensimmäinen) или длинная фраза
    if (longestWord >= 20 || len > 32) {
      el.style.fontSize = '19px';
      el.style.lineHeight = '1.3';
    } else if (longestWord >= 15 || len > 22) {
      el.style.fontSize = '22px';
      el.style.lineHeight = '1.3';
    }
  });
}

function onDomMutate() {
  markNextButtons();
  fitWordSize();
}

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
new MutationObserver(onDomMutate).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', onDomMutate);

// ==================== УНИВЕРСАЛЬНЫЙ ДВИЖОК ТРЕНАЖЁРА ====================

function createTrainer(config) {
  const {
    storageKey,
    db,
    getKey,
    getTopics = () => [],
    defaultTopics = null,
    enableFlashcards = false,
    defaultMode = enableFlashcards ? 'flashcards' : 'quiz',
    defaultRoundLimit = 10,
    renderPrompt,
    getQuizOptions,
    checkAnswer,
    formatFeedback,
    onInit = () => {},
    extraButtons = '',
  } = config;

  // --- Состояние ---
  let learnedSet = new Set();
  let selectedTopics = new Set(defaultTopics || db.map(x => x.g || x.type || x.k).filter(Boolean));
  let currentMode = defaultMode;
  let roundLimit = defaultRoundLimit;
  let pool = [];
  let totalInRound = 0;
  let learnedCount = 0;
  let errorCount = 0;
  let answered = false;
  let sessionMistakes = new Map();
  let direction = config.defaultDirection || null;

  // --- Хранилище ---
  function load() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) learnedSet = new Set(JSON.parse(raw));
    } catch (e) {}
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...learnedSet]));
    } catch (e) {}
  }

  // --- Основные методы ---
    function clearProgress() {
    const relevant = config.db.filter(item => {
      const groups = typeof config.getGroups === 'function'
        ? config.getGroups(item)
        : [item.g || item.type || item.k].filter(Boolean);
      return groups.some(g => selectedTopics.has(g));
    });
    relevant.forEach(item => learnedSet.delete(getKey(item)));
    save();
    resetSession();
  }


  function toggleTopic(id, el) {
    if (selectedTopics.has(id)) {
      if (selectedTopics.size > 1) {
        selectedTopics.delete(id);
        el.classList.remove('active');
      }
    } else {
      selectedTopics.add(id);
      el.classList.add('active');
    }
    resetSession();
  }

  function selectAllTopics(all) {
    const chips = document.querySelectorAll('#topicBar .chip, #lessonsContainer .chip');
    const allTopicIds = [...new Set(
      config.db.flatMap(x =>
        typeof config.getGroups === 'function'
          ? config.getGroups(x)
          : [x.g || x.type || x.k].filter(Boolean)
      )
    )];

    if (all) {
      selectedTopics = new Set(allTopicIds);
      chips.forEach(c => c.classList.add('active'));
    } else {
      const firstId = allTopicIds[0];
      selectedTopics = new Set(firstId ? [firstId] : []);
      chips.forEach((c, i) => c.classList.toggle('active', i === 0));
    }
    resetSession();
  }

  let cardsStarted = false;

  function setMode(m) {
    currentMode = m;
    window.__flashFlipped = false;
    cardsStarted = false;

    const buttons = {
      flashcards: $('btnFlash'),
      quiz: $('btnQuiz'),
      typing: $('btnTyping')
    };

    Object.entries(buttons).forEach(([mode, btn]) => {
      if (btn) btn.classList.toggle('active', mode === m);
    });

    if (typeof window.onModeChange === 'function') {
      window.onModeChange(m);
    }

    resetSession();
  }

  function toggleRoundSize() {
    roundLimit = roundLimit === 10 ? 20 : roundLimit === 20 ? 0 : 10;
    const btn = $('sizeBtn');
    if (btn) btn.textContent = roundLimit ? roundLimit + ' слов' : 'Все слова';
    resetSession();
  }
  function resetSession(onlyMistakes = false, all = false) {
    if (onlyMistakes && sessionMistakes.size > 0) {
      pool = [...sessionMistakes.values()].sort(() => Math.random() - 0.5);
    } else {
      let inTopics = config.db.filter(item => {
        const groups = typeof config.getGroups === 'function'
          ? config.getGroups(item)
          : [item.g || item.type || item.k].filter(Boolean);
        return groups.some(g => selectedTopics.has(g));
      });

      if (currentMode === 'flashcards') {
        const seenInf = new Set();
        inTopics = inTopics.filter(item => {
          if (!item.inf) return true;
          if (seenInf.has(item.inf)) return false;
          seenInf.add(item.inf);
          return true;
        });
      }

      const unlearned = (all || currentMode === 'flashcards')
        ? inTopics
        : inTopics.filter(item => !learnedSet.has(getKey(item)));
      const shuffled = unlearned.sort(() => Math.random() - 0.5);
      const limit = currentMode === 'flashcards' ? 0 : roundLimit;
      pool = limit ? shuffled.slice(0, limit) : shuffled;
    }
    totalInRound = pool.length;
    learnedCount = 0;
    errorCount = 0;
    sessionMistakes.clear();
    answered = false;
    renderCard();
  }

  function renderCard() {
    let inTopics = config.db.filter(item => {
      const groups = typeof config.getGroups === 'function'
        ? config.getGroups(item)
        : [item.g || item.type || item.k].filter(Boolean);
      return groups.some(g => selectedTopics.has(g));
    });

    const done = inTopics.filter(item => learnedSet.has(getKey(item))).length;

    const globalStat = $('globalStatText');
    if (globalStat) {
      globalStat.innerHTML = `Освоено: <b>${done}</b> из <b>${inTopics.length}</b>`;
    }

    const area = $('gameArea');
    if (!area) return;

    const statsBar = document.querySelector('.stats');
    if (statsBar) {
      if (currentMode === 'flashcards') {
        statsBar.style.display = 'none';
      } else {
        statsBar.style.display = '';
        const progressText = $('progressText');
        if (progressText) progressText.textContent = pool.length ? `Осталось: ${pool.length}` : 'Готово!';

        const learnedText = $('learnedText');
        if (learnedText) {
          learnedText.innerHTML = `Ответы: <span style="color:var(--success-text)">${learnedCount}</span> / <span style="color:var(--error-text)">${errorCount}</span>`;
        }
      }
    }

    // ========== РЕЖИМ КАРТОЧЕК ==========
    if (currentMode === 'flashcards') {
      if (!pool.length) {
        area.innerHTML = `
          <div class="word-box">
            <div style="color:var(--success-text)">${ICONS.trophy || '🏆'}</div>
            <div class="word-main" style="color:var(--success-text)">Hyvää työtä!</div>
            <div class="word-trans" style="border:none">Все карточки просмотрены!</div>
          </div>
          <div class="buttons">
            <button class="btn-primary" onclick="trainer.resetSession(false, true)">Дальше</button>
          </div>`;
        return;
      }

      const item = pool[0];
      const isFlipped = window.__flashFlipped || false;
      const dir = window.direction || direction || null;
      const isFi = dir !== 'form-to-inf';

      const fiWord = item.inf || item.base || item.prompt || '';
      const ruWord = item.v?.ru || item.ru || item.fullSentence || item.form || '';

      const front = isFi ? fiWord : ruWord;
      const back = isFi ? ruWord : fiWord;

      const rawSpeak = item.inf || item.fullSentence || item.form || '';
      const speakText = rawSpeak.replace(/'/g, "\\'");
      const speakBtn = isAndroid
        ? `<button type="button" class="btn-speak" id="speakBtn" onclick="speak('${speakText}', true)" title="Произнести">${ICONS.speak}</button>`
        : '';

      const tagText = item.v ? `Тип ${item.v.t}` : (item.tag || '');

      let btnHTML = '';
      if (!cardsStarted) {
        btnHTML = `<button class="btn-primary" onclick="trainer.startCards()">Начать</button>`;
      } else if (!isFlipped) {
        btnHTML = `<button class="btn-primary" onclick="window.__flashFlipped=true; trainer.renderCard()">Показать перевод</button>`;
      } else {
        btnHTML = `<button class="btn-primary" onclick="window.__flashFlipped=false; trainer.nextItem(true, true)">Следующее слово</button>`;
      }

      area.innerHTML = `
        <div class="header-row">
          <span class="tag">${tagText}</span>
          ${speakBtn}
        </div>
        <div class="word-box fixed-card">
          <div class="word-main">${front}</div>
          <div class="word-trans">${isFlipped ? back : ''}</div>
        </div>
        <div class="buttons">${btnHTML}</div>`;

      if (cardsStarted && ((isFi && !isFlipped) || (!isFi && isFlipped))) {
        speak(rawSpeak, false);
      }
      return;
    }

    // Конец раунда
    if (!pool.length) {
      if (totalInRound === 0) {
        area.innerHTML = `
          <div class="word-box">
            <div style="color:var(--success-text)">${ICONS.trophy}</div>
            <div class="word-main" style="color:var(--success-text)">Всё пройдено!</div>
          </div>
          <div class="buttons">
            <button class="btn-secondary" onclick="trainer.resetSession(false, true)">Повторить вразброс</button>
            <button class="btn-wrong" onclick="trainer.clearProgress()">Сбросить прогресс</button>
          </div>`;
        return;
      }

     const mArr = [...sessionMistakes.values()];
      const mHTML = mArr.length
        ? `<div class="mistakes-list">
             ${mArr.map(m => {
               const fi = m.full || m.form || m.fi || m.answer || '';
               const ru = m.v?.ru || m.ru || m.translation || m.sub || '';
               return `<div><b>${fi}</b>${ru ? ` - ${ru}` : ''}</div>`;
             }).join('')}
           </div>`
        : '';

      playTone('fanfare');
      area.innerHTML = `
        <div class="word-box">
          <div style="color:var(--success-text)">${ICONS.trophy}</div>
          <div class="word-main" style="color:var(--success-text)">Hyvää työtä!</div>
          <div class="word-trans" style="border:none"><b>${errorCount}</b> ошибок ${mHTML}</div>
        </div>
        <div class="buttons">
          ${mArr.length ? `<button class="btn-wrong" onclick="trainer.resetSession(true)">Исправить</button>` : ''}
          <button class="btn-primary" onclick="trainer.resetSession(false)">Дальше</button>
        </div>`;
      return;

    }

    const item = pool[0];
    const prompt = renderPrompt(item, direction);
    const speakText = prompt.speakText || item.form || item.answer || item.fi || item.full;

    const umlauts = currentMode === 'typing'
      ? `<div class="umlauts">
           <button type="button" class="umlaut-btn" onclick="addChar('ä')">ä</button>
           <button type="button" class="umlaut-btn" onclick="addChar('ö')">ö</button>
         </div>`
      : '';

    const speakBtn = isAndroid
      ? `<button type="button" class="btn-speak" id="speakBtn" onclick="speak('${speakText.replace(/'/g, "\\'")}', true)" title="Произнести">${ICONS.speak}</button>`
      : '';

    const hdr = `<div class="header-row">
                   <span class="tag">${item.tag || ''}</span>
                   ${umlauts}${speakBtn}
                 </div>`;

    if (currentMode === 'quiz') {
      const opts = getQuizOptions(item);
      const gridClass = config.singleCol ? 'options-grid single-col' : 'options-grid';
      area.innerHTML = hdr +
        `<div class="word-box">
           <div class="word-main">${prompt.html}</div>
           ${prompt.sub ? `<div class="word-sub">${prompt.sub}</div>` : ''}
         </div>
         <div class="${gridClass}">
           ${opts.map(o => `<button class="opt-btn" onclick="trainer.checkQuiz(this, '${o.replace(/'/g, "\\'")}')">${o}</button>`).join('')}
         </div>
         <div id="typeFeedback"></div>
         <div class="buttons" id="typeBtns" style="display:none;"></div>`;
    } else {
      area.innerHTML = hdr +
        `<div class="word-box">
           <div class="word-main">${prompt.html}</div>
           ${prompt.sub ? `<div class="word-sub">${prompt.sub}</div>` : ''}
         </div>
         <input type="search" id="typeInput" class="answer-input" placeholder="Введите ответ..." readonly
                autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false"
                onfocus="this.removeAttribute('readonly');clearHint()" oninput="clearHint()"
                onkeydown="if(event.key==='Enter')(trainer.answered?trainer.nextItem(false):trainer.checkTyping())">
            <div id="typeFeedback"></div>
         <div class="buttons" id="typeBtns">
           <button type="button" class="btn-secondary btn-explain"
                   onpointerdown="trainer.toggleHint(true, this)"
                   onpointerup="trainer.toggleHint(false, this)"
                   onpointerleave="trainer.toggleHint(false, this)"
                   onpointercancel="trainer.toggleHint(false, this)"
                   oncontextmenu="return false"
                   title="Удерживайте для подсказки">${ICONS.eye}</button>
           <button type="button" class="btn-primary" onclick="trainer.checkTyping()">Проверить</button>
         </div>`;




    }
  }
  function checkQuiz(btn, chosen) {
    if (answered) return;
    answered = true;
    document.querySelectorAll('.opt-btn').forEach(b => b.disabled = true);

    const item = pool[0];
    const ok = checkAnswer(item, chosen);
    const btns = $('typeBtns');
    const feedback = formatFeedback(item, ok);

    const okCircle = `<svg class="opt-icon" viewBox="0 0 24 24" fill="none" stroke="var(--success-text)" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="8 12 11 15 16 9"/></svg>`;
    const badCircle = `<svg class="opt-icon" viewBox="0 0 24 24" fill="none" stroke="var(--error-text)" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;

    if (ok) {
      btn.classList.add('correct');
      btn.insertAdjacentHTML('beforeend', okCircle);
            if (!config.hideQuizFeedback) {
        $('typeFeedback').innerHTML = `<div class="feedback-box wrong"><div>${feedback}</div></div>`;
      }

    } else {
      btn.classList.add('wrong');
      btn.insertAdjacentHTML('beforeend', badCircle);
      document.querySelectorAll('.opt-btn').forEach(b => {
        if (checkAnswer(item, b.textContent)) {
          b.classList.add('correct');
          b.insertAdjacentHTML('beforeend', okCircle);
        }
      });
      if (!config.hideQuizFeedback) {
        $('typeFeedback').innerHTML = `<div class="feedback-box wrong"><div>${feedback}</div></div>`;
      }
    }

    const promptData = renderPrompt(item, direction);
    const audioPhrase = promptData.speakText || item.form || item.answer || item.fi || item.full;

        const explainBtn = `<button type="button" class="btn-secondary btn-explain"
                                onclick="trainer.showExplain(this)"
                                title="Как образовано?">${ICONS.bulb}</button>`;

    btns.innerHTML = explainBtn + `<button class="btn-primary" onclick="trainer.nextItem(${ok})">Дальше</button>`;
    btns.style.display = 'flex';
    playTone(ok);
    setTimeout(() => speak(audioPhrase, false), isAndroid && !isMuted ? 120 : 0);
  }

  function checkTyping() {
    if (answered) return;
    const inp = $('typeInput');
    const raw = inp?.value.trim();
    if (!raw) { inp?.focus(); return; }

    inp.blur();
    answered = true;
    inp.disabled = true;

    const item = pool[0];
    const ok = checkAnswer(item, raw);
    const feedback = formatFeedback(item, ok);

    $('typeFeedback').innerHTML = `<div class="feedback-box ${ok ? 'correct' : 'wrong'}"><div>${feedback}</div></div>`;

    inp.classList.add(ok ? 'correct' : 'wrong');

    const promptData = renderPrompt(item, direction);
    const audioPhrase = promptData.speakText || item.form || item.answer || item.fi || item.full;

      let explainBtn = '';
    if (typeof config.getExplanation === 'function') {
      explainBtn = `<button type="button" class="btn-secondary btn-explain"
                            onpointerdown="trainer.toggleExplain(true, this)"
                            onpointerup="trainer.toggleExplain(false, this)"
                            onpointerleave="trainer.toggleExplain(false, this)"
                            onpointercancel="trainer.toggleExplain(false, this)"
                            oncontextmenu="return false"
                            title="Удерживайте для объяснения">${ICONS.bulb}</button>`;
    }




    $('typeBtns').innerHTML = explainBtn + `<button class="btn-primary" onclick="trainer.nextItem(${ok})">Дальше</button>`;
    playTone(ok);
    setTimeout(() => speak(audioPhrase, false), isAndroid && !isMuted ? 120 : 0);
  }

  function nextItem(ok, studyOnly = false) {
    window.__flashFlipped = false;
    const c = pool.shift();
    if (!c) { answered = false; renderCard(); return; }
    if (studyOnly) {
      learnedCount++;
    } else if (ok) {
      learnedCount++;
      learnedSet.add(getKey(c));
      save();
    } else {
      errorCount++;
      sessionMistakes.set(getKey(c), c);
    }
    answered = false;
    renderCard();
  }

  function toggleHint(show, btnEl = null) {
    const btn = btnEl || document.querySelector('#typeBtns .btn-explain');
    const feedback = $('typeFeedback');
    if (!feedback) return;

    if (!show) {
      feedback.innerHTML = '';
      if (btn) {
        btn.classList.remove('active');
        btn.blur();
      }
      return;
    }

       const item = pool[0];
    if (!item) return;
    if (typeof config.showHint === 'function') {
      config.showHint(item);
      if (btn) btn.classList.add('active');
      return;
    }


    let content = '';
    if (typeof config.getExplanation === 'function') {
      content = config.getExplanation(item);
    } else {
      const ans = (direction === 'form-to-inf' && item.inf) ? item.inf : (item.form || item.answer || item.fi);
      content = ans.length <= 2 ? ans : [ans[0], ...Array(ans.length - 2).fill('_'), ans.at(-1)].join(' ');
    }

    if (content) {
      feedback.innerHTML = `<div id="hintBox" class="explain-box"><div>${content}</div></div>`;
      if (btn) btn.classList.add('active');
    }
  }

   function toggleExplain(show, btnEl = null) {
    const btn = btnEl || document.querySelector('#typeBtns .btn-explain');
    const feedback = $('typeFeedback');
    if (!feedback) return;

    if (!show) {
      if (feedback.dataset.original !== undefined) {
        feedback.innerHTML = feedback.dataset.original;
        delete feedback.dataset.original;
      }
      if (btn) {
        btn.classList.remove('active');
        btn.blur();
      }
      return;
    }

    const item = pool[0];
    if (!item) return;

    let html = '';
    if (typeof config.getExplanation === 'function') {
      html = config.getExplanation(item);
    } else {
      const ans = (direction === 'form-to-inf' && item.inf) ? item.inf : (item.form || item.answer || item.fi);
      if (ans) {
        const masked = ans.length <= 2 ? ans : [ans[0], ...Array(ans.length - 2).fill('_'), ans.at(-1)].join(' ');
        html = `<span style="font-size:17px;letter-spacing:1.5px"><b>${masked}</b></span>`;
      }
    }

    if (!html) return;

    if (!feedback.querySelector('#explainBox') && feedback.dataset.original === undefined) {
      feedback.dataset.original = feedback.innerHTML;
    }
    feedback.innerHTML = `<div id="explainBox" class="explain-box"><div>${html}</div></div>`;
    if (btn) btn.classList.add('active');
  }




    function showExplain(btnEl = null) {
    const isOpen = !!$('explainBox');
    toggleExplain(!isOpen, btnEl);
  }



  function renderModesBar() {
    const bar = $('modesBar');
    if (!bar) return;

    let html = '';
    if (enableFlashcards) {
      html += `<button class="mode-btn ${currentMode === 'flashcards' ? 'active' : ''}" id="btnFlash" onclick="trainer.setMode('flashcards')">${ICONS.cards || '🃏'} Карточки</button>`;
    }
    html += `
      <button class="mode-btn ${currentMode === 'quiz' ? 'active' : ''}" id="btnQuiz" onclick="trainer.setMode('quiz')">${ICONS.quiz} Тест</button>
      <button class="mode-btn ${currentMode === 'typing' ? 'active' : ''}" id="btnTyping" onclick="trainer.setMode('typing')">${ICONS.type} Ввод</button>`;
    bar.innerHTML = html;
  }

  // --- Публичный API ---
  const api = {
    init() {
      load();
      renderModesBar();
      syncUIState();
      onInit();
      window.trainer = api;
      setMode(currentMode);
    },
    startCards() {
      cardsStarted = true;
      renderCard();
    },
    resetSession,
    clearProgress,
    setMode,
    toggleRoundSize,
    toggleTopic,
    selectAllTopics,
    checkQuiz,
    checkTyping,
   nextItem,
    toggleHint,
    toggleExplain,
    showExplain,
    renderCard,
    get answered() { return answered; },
    get currentMode() { return currentMode; },
    get db() { return config.db; },
    set db(newDb) { config.db = newDb; },
  };

  return api;
}
