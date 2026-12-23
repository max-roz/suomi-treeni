// === 1. БЫСТРЫЙ ОБХОД ЧИПСОВ И РЕЖИМОВ ===
async function auditUI() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const errors = [];
  const onError = e => errors.push(e.message);
  window.addEventListener('error', onError);

  const getChips = () => [...document.querySelectorAll('#lessonsContainer .chip, #topicBar .chip')];

  async function testChipsGroup(groupName = 'основные чипсы') {
    const count = getChips().length;
    const initialActive = getChips().filter(c => c.classList.contains('active'));
    console.log(`[${groupName}] Чипсов: ${count}, активно при старте: ${initialActive.length}`);

    if (initialActive.length !== 1) {
      console.warn(`⚠️ [${groupName}] Ожидался 1 активный чипс при старте, а активно: ${initialActive.length}`);
    }

    if (initialActive.length === 1) {
      initialActive[0].click();
      await sleep(100);
      if (getChips().filter(c => c.classList.contains('active')).length !== 1) {
        console.error(`❌ [${groupName}] БАГ: Удалось отжать последний активный чипс!`);
      } else {
        console.log(`✅ [${groupName}] Защита от снятия последнего чипса работает`);
      }
    }

    for (let i = 1; i < count; i++) {
      getChips()[i].click();
      await sleep(100);
      getChips()[i - 1].click();
      await sleep(150);

      const currentChip = getChips()[i];
      const isActive = currentChip?.classList.contains('active');
      const cardText = document.querySelector('#gameArea .word-main')?.textContent.trim();

      if (!isActive || !cardText) {
        console.error(`❌ [${groupName}] БАГ на чипсе "${currentChip?.textContent}": active=${isActive}, карточка="${cardText}"`);
      } else {
        console.log(`✅ [${groupName}] Чипс "${currentChip.textContent}" ОК (карточка: "${cardText}")`);
      }
    }

    if (count > 1) {
      getChips()[0].click();
      await sleep(100);
      getChips()[count - 1].click();
      await sleep(100);
    }
  }

  console.group('🤖 auditUI: ' + document.title);
  const groupSwitchBtns = [...document.querySelectorAll('.group-switch-btn')];
  if (groupSwitchBtns.length > 0) {
    for (const swBtn of groupSwitchBtns) {
      swBtn.click();
      await sleep(150);
      await testChipsGroup(swBtn.textContent.trim());
    }
    groupSwitchBtns[0].click();
    await sleep(150);
  } else {
    await testChipsGroup();
  }

  const modeBtns = [...document.querySelectorAll('#modesBar .mode-btn, #modesBar .tab-btn')];
  for (const btn of modeBtns) {
    btn.click();
    await sleep(150);
    const modeName = btn.textContent.trim();

    if (modeName.includes('Карточки')) {
      document.querySelector('#gameArea .btn-primary')?.click();
      await sleep(100);
      document.querySelector('#gameArea .btn-primary')?.click();
      await sleep(100);
    } else if (modeName.includes('Тест')) {
      document.querySelector('#gameArea .opt-btn')?.click();
      await sleep(150);
      document.querySelector('#typeBtns .btn-primary')?.click();
      await sleep(100);
    } else if (modeName.includes('Ввод')) {
      const inp = document.querySelector('#typeInput');
      if (inp) {
        inp.value = 'test';
        document.querySelector('#typeBtns .btn-primary')?.click();
        await sleep(150);
        document.querySelector('#typeBtns .btn-primary')?.click();
        await sleep(100);
      }
    }
    console.log(`✅ Режим "${modeName}" ОК`);
  }

  const dirBtn = document.querySelector('#dirBtn');
  if (dirBtn) {
    dirBtn.click();
    await sleep(150);
    console.log('✅ Смена направления ОК');
  }

  window.removeEventListener('error', onError);
  console.log(errors.length === 0 ? '🎉 Ошибок JS нет!' : '❌ Ошибки JS:', errors);
  console.groupEnd();
}

// === 2. ВАЛИДАТОР БАЗ ДАННЫХ И ОБЪЯСНЕНИЙ ===
function auditData() {
  console.group('🔍 auditData: ' + document.title);
  let issues = 0;

  if (typeof dictionary !== 'undefined') {
    const seenFi = new Map();
    dictionary.forEach((w, idx) => {
      if (!w.fi || !w.ru) { console.error(`❌ [dictionary #${idx}] Пустое поле:`, w); issues++; }
      const key = w.fi.toLowerCase().trim();
      if (seenFi.has(key)) console.warn(`⚠️ Дубликат "${w.fi}" (уроки ${seenFi.get(key)} и ${w.k})`);
      else seenFi.set(key, w.k);
      if (!w.k || !Array.isArray(w.topics) || !w.topics.length) { console.error(`❌ Нет урока/темы у "${w.fi}"`); issues++; }
    });
    console.log(`Проверено в dictionary: ${dictionary.length}`);
  }

  if (typeof verbsDB !== 'undefined') {
    const seenInf = new Set();
    verbsDB.forEach((v, idx) => {
      if (!v.inf || !v.ru || !v.s1 || !v.v3 || !v.v6) { console.error(`❌ [verbsDB #${idx}] Не хватает полей:`, v); issues++; }
      if (seenInf.has(v.inf)) console.warn(`⚠️ Дубликат глагола "${v.inf}"`);
      seenInf.add(v.inf);

      if (typeof PERSONS !== 'undefined' && typeof buildForm === 'function') {
        PERSONS.forEach(p => {
          const form = buildForm(v, p);
          if (!form || form.includes('undefined') || form.includes('NaN')) {
            console.error(`❌ Ошибка спряжения "${v.inf}" (${p.key}): "${form}"`);
            issues++;
          }
        });
      }
    });
    console.log(`Проверено в verbsDB: ${verbsDB.length}`);
  }

  if (typeof trainer !== 'undefined' && Array.isArray(trainer.db)) {
    const seenKeys = new Set();
    trainer.db.forEach((item, idx) => {
      if (typeof getKey === 'function') {
        const k = getKey(item);
        if (seenKeys.has(k)) console.warn(`⚠️ Дубликат ключа: "${k}"`);
        seenKeys.add(k);
      }
      if (typeof getQuizOptions === 'function') {
        const opts = getQuizOptions(item);
        if (new Set(opts.map(o => String(o).toLowerCase().trim())).size < 4) {
          console.error(`❌ Меньше 4 уникальных вариантов:`, opts, item);
          issues++;
        }
      }
      if (typeof getExplanation === 'function') {
        const exp = getExplanation(item);
        if (typeof exp === 'string' && (exp.includes('undefined') || exp.includes('NaN'))) {
          console.error(`❌ Сломанное объяснение:`, exp, item);
          issues++;
        }
      }
    });
    console.log(`Проверено в trainer.db: ${trainer.db.length}`);
  }

  console.log(issues === 0 ? '🎉 Ошибок в данных нет!' : `❌ Проблем найдено: ${issues}`);
  console.groupEnd();
}

// === 3. ГЛУБОКАЯ ПРОВЕРКА РАУНДА, ПОДСКАЗОК И ВЁРСТКИ ===
async function auditDeep() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const errors = [];
  const onError = e => errors.push(e.message);
  window.addEventListener('error', onError);

  console.group('🚀 auditDeep: ' + document.title);

  const themeBtn = document.querySelector('#themeBtn');
  if (themeBtn) {
    const wasLight = document.documentElement.classList.contains('light');
    themeBtn.click(); await sleep(100);
    console.log(wasLight !== document.documentElement.classList.contains('light') ? '✅ Смена темы ОК' : '❌ Смена темы не сработала');
    themeBtn.click(); await sleep(100);
  }

  const rulesBtn = document.querySelector('.footer-rules-btn');
  const modal = document.querySelector('#rulesModal');
  if (rulesBtn && modal) {
    rulesBtn.click(); await sleep(150);
    if (modal.classList.contains('open')) {
      modal.querySelector('.rules-toggle')?.click(); await sleep(100);
      modal.querySelector('.modal-close')?.click(); await sleep(150);
      console.log('✅ Модальное окно и аккордеон ОК');
    } else console.error('❌ Модальное окно не открылось');
  }

  const typingBtn = [...document.querySelectorAll('#modesBar button')].find(b => b.textContent.includes('Ввод'));
  if (typingBtn) {
    typingBtn.click(); await sleep(150);
    const eyeBtn = document.querySelector('#typeBtns .btn-explain');
    if (eyeBtn) {
      eyeBtn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await sleep(150);
      const hintShown = document.querySelector('#typeFeedback')?.textContent.trim().length > 0;
      eyeBtn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); await sleep(100);
      console.log(hintShown ? '✅ Подсказка (глаз) ОК' : '⚠️ Подсказка (глаз) пустая');
    }
    const umlautBtns = [...document.querySelectorAll('.umlaut-btn')];
    const inp = document.querySelector('#typeInput');
    if (umlautBtns.length && inp) {
      inp.value = '';
      umlautBtns.forEach(b => b.click()); await sleep(100);
      console.log(inp.value.length === umlautBtns.length ? `✅ Умлауты ОК ("${inp.value}")` : '❌ Ошибка умлаутов');
      inp.value = '';
    }
  }

  const quizBtn = [...document.querySelectorAll('#modesBar button')].find(b => b.textContent.includes('Тест'));
  if (quizBtn) {
    quizBtn.click(); await sleep(150);
    let steps = 0;
    while (document.querySelector('#gameArea .opt-btn') && steps < 25) {
      document.querySelector('#gameArea .opt-btn').click(); await sleep(100);
      if (steps === 0) {
        const bulbBtn = document.querySelector('#typeBtns .btn-explain');
        if (bulbBtn) {
          bulbBtn.click(); await sleep(100);
          if (document.querySelector('#explainBox')) console.log('✅ Лампочка объяснения ОК');
        }
      }
      document.querySelector('#typeBtns .btn-primary')?.click(); await sleep(100);
      steps++;
    }
    if (document.querySelector('#gameArea .word-main')?.textContent.trim() === 'Hyvää työtä!') {
      console.log(`✅ Финал раунда достигнут (${steps} шагов)`);
      const fixBtn = document.querySelector('#gameArea .btn-wrong');
      if (fixBtn) { fixBtn.click(); await sleep(150); console.log('✅ Кнопка «Исправить» ОК'); }
    }
  }

  if (document.documentElement.scrollWidth > window.innerWidth) {
    console.error(`❌ Горизонтальный скролл: ${document.documentElement.scrollWidth}px > ${window.innerWidth}px`);
  } else {
    console.log('✅ Вёрстка без горизонтального скролла');
  }

  window.removeEventListener('error', onError);
  console.log(errors.length === 0 ? '🎉 Ошибок JS нет!' : '❌ Ошибки JS:', errors);
  console.groupEnd();
}
// Автозапуск всех проверок подряд:
(async () => { auditData(); await auditUI(); await auditDeep(); })();

<FeedbackBlock>
  <FeedbackQuestion
    question="Удобно ли такое объединение скриптов?"
    options="Нужна помощь со Snippets|Всё отлично, сохраню"
  />
  <FeedbackQuestion
    question="Нужны ли ещё проверки для тренажёров?"
    options="Добавить проверку озвучки|Пока достаточно"
  />
</FeedbackBlock>

