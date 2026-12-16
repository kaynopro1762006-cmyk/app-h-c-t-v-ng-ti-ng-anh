/**
 * quiz.js — 6 OpenQuiz-style vocabulary testing & practice modes:
 * 1. mc (Trắc nghiệm 4 đáp án)
 * 2. typing (Gõ từ vựng)
 * 3. listening (Nghe & Kiểm tra)
 * 4. flashcard (Flashcard lật thẻ Active Recall)
 * 5. match (Ghép cặp nhanh)
 * 6. exam (Bài thi tổng hợp OpenQuiz Test)
 */
(function (global) {
  'use strict';

  const MODE_NAMES = {
    mc: 'Trắc nghiệm 4 đáp án',
    typing: 'Gõ từ vựng',
    listening: 'Nghe & Kiểm tra',
    flashcard: 'Flashcard lật thẻ',
    match: 'Ghép cặp nhanh',
    exam: 'Bài thi tổng hợp',
    ai_coach: 'AI Hỏi đáp SVO & Chấm bài',
    grammar_tenses: '12 Thì Tiếng Anh',
    grammar_irregular: 'Động từ Bất quy tắc',
    grammar: '12 Thì Tiếng Anh'
  };

  function isGrammarMode(m) {
    return m === 'grammar_tenses' || m === 'grammar_irregular' || m === 'grammar';
  }

  let activeSession = null;
  let currentAudioObj = null;
  let onSessionFinishCallback = null;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function normalizeAnswer(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/[.,!?;:()\[\]"]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function speakWord(wordOrText, rateOverride) {
    const settings = global.VocabStorage.getSettings();
    const wordText = typeof wordOrText === 'string' ? wordOrText : (wordOrText && wordOrText.word) || '';
    const audioUrl = typeof wordOrText === 'object' && wordOrText ? wordOrText.audioUrl : '';
    const rate = rateOverride || settings.ttsRate || 1.0;

    if (currentAudioObj) {
      try {
        currentAudioObj.pause();
      } catch (_) {}
      currentAudioObj = null;
    }

    if (audioUrl && Math.abs(rate - 1.0) < 0.05) {
      try {
        const audio = new Audio(audioUrl);
        currentAudioObj = audio;
        audio.play().catch(() => speakWithTts(wordText, settings.ttsAccent, rate));
        return;
      } catch (_) {}
    }

    speakWithTts(wordText, settings.ttsAccent, rate);
  }

  function speakWithTts(text, accent, rate) {
    if (!text || !global.speechSynthesis) return;
    try {
      global.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = accent || 'en-US';
      utter.rate = rate || 1.0;
      const voices = global.speechSynthesis.getVoices();
      if (voices && voices.length) {
        const exact = voices.find((v) => v.lang === utter.lang) || voices.find((v) => v.lang && v.lang.startsWith('en'));
        if (exact) utter.voice = exact;
      }
      global.speechSynthesis.speak(utter);
    } catch (_) {}
  }

  function bindInlineTranslateBtn(btnEl, slotEl, textToTranslate, preTranslatedVi) {
    if (!btnEl || !slotEl || !textToTranslate) return;
    const presetVi = String(preTranslatedVi || '').trim();
    btnEl.addEventListener('click', async (e) => {
      e.stopPropagation();
      const isOpen = !slotEl.classList.contains('hidden');
      if (isOpen && slotEl.dataset.loaded === '1') {
        slotEl.classList.add('hidden');
        btnEl.classList.remove('is-active');
        return;
      }
      if (slotEl.dataset.loaded === '1') {
        slotEl.classList.remove('hidden');
        btnEl.classList.add('is-active');
        return;
      }
      if (presetVi) {
        btnEl.classList.add('is-active');
        slotEl.classList.remove('hidden', 'is-loading');
        slotEl.textContent = presetVi;
        slotEl.dataset.loaded = '1';
        return;
      }
      if (btnEl.dataset.busy === '1') return;
      btnEl.dataset.busy = '1';
      btnEl.classList.add('is-active');
      slotEl.classList.remove('hidden');
      slotEl.classList.add('is-loading');
      slotEl.textContent = 'Đang dịch...';
      try {
        const vi = global.VocabExtractor && global.VocabExtractor.translateEnToVi
          ? await global.VocabExtractor.translateEnToVi(textToTranslate)
          : '';
        if (!vi) throw new Error('Không có bản dịch');
        slotEl.classList.remove('is-loading');
        slotEl.textContent = vi;
        slotEl.dataset.loaded = '1';
      } catch (_) {
        slotEl.classList.remove('is-loading');
        slotEl.textContent = 'Không dịch được lúc này, bấm thử lại.';
        btnEl.classList.remove('is-active');
      } finally {
        btnEl.dataset.busy = '0';
      }
    });
  }

  function buildCharDiffHtml(typed, target) {
    const a = String(typed || '').trim();
    const b = String(target || '').trim();
    const maxLen = Math.max(a.length, b.length);
    let html = '';
    for (let i = 0; i < maxLen; i++) {
      const ca = a[i] || '';
      const cb = b[i] || '';
      if (ca.toLowerCase() === cb.toLowerCase() && ca !== '') {
        html += '<span class="diff-ok">' + escapeHtml(ca) + '</span>';
      } else if (ca !== '') {
        html += '<span class="diff-err">' + escapeHtml(ca) + '</span>';
      } else {
        html += '<span class="diff-err">_</span>';
      }
    }
    return html;
  }

  function buildDistractors(targetWord, allPool, direction, count) {
    const targetVal = direction === 'vi-en' ? targetWord.word : targetWord.meaning;
    const normTarget = normalizeAnswer(targetVal);

    // Combine current pool + full word bank if pool is small
    const fullPool = global.VocabStorage.getWords('all');
    const combined = shuffle(allPool).concat(shuffle(fullPool));

    const options = [];
    const seenVals = new Set([normTarget]);

    for (let i = 0; i < combined.length && options.length < (count || 3); i++) {
      const w = combined[i];
      if (!w || w.id === targetWord.id) continue;
      const val = direction === 'vi-en' ? w.word : w.meaning;
      const norm = normalizeAnswer(val);
      if (!val || seenVals.has(norm)) continue;
      seenVals.add(norm);
      options.push({ text: val, isCorrect: false, wordObj: w });
    }

    // Fallback placeholders if deck has very few words overall
    const fallbacks = direction === 'vi-en'
      ? ['perspective', 'coherent', 'momentum', 'subtle']
      : ['không xác định', 'đặc biệt', 'phát triển', 'tích cực'];

    for (let j = 0; j < fallbacks.length && options.length < (count || 3); j++) {
      if (!seenVals.has(normalizeAnswer(fallbacks[j]))) {
        seenVals.add(normalizeAnswer(fallbacks[j]));
        options.push({ text: fallbacks[j], isCorrect: false, wordObj: null });
      }
    }

    options.push({ text: targetVal, isCorrect: true, wordObj: targetWord });
    return shuffle(options);
  }

  function getFilteredPool(config) {
    let words = global.VocabStorage.getWords(config.deckId);
    if (config.filterStatus === 'unmastered') {
      words = words.filter((w) => w.status !== 'mastered');
    } else if (config.filterStatus === 'wrong') {
      const withWrong = words.filter((w) => (w.wrongCount || 0) > 0);
      if (withWrong.length > 0) {
        words = withWrong.sort((a, b) => (b.wrongCount || 0) - (a.wrongCount || 0));
      } else {
        words = words.filter((w) => w.status !== 'mastered');
      }
    }

    if (config.shuffle !== false) {
      words = shuffle(words);
    }

    if (config.count && config.count !== 'all') {
      const limit = parseInt(config.count, 10);
      if (!isNaN(limit) && limit > 0) {
        words = words.slice(0, limit);
      }
    }
    return words;
  }

  function startQuiz(mode, config, customWords, onFinish) {
    onSessionFinishCallback = onFinish || null;

    let pool = [];
    let grammarQuestions = null;
    const isIrregMode = mode === 'grammar_irregular';
    const defaultGrammarTopic = isIrregMode ? 'irregular_common' : 'tenses_all';
    const defaultIrregForm = 'mix';

    if (isGrammarMode(mode)) {
      if (!global.VocabGrammar) {
        return { ok: false, reason: 'Chưa tải được ngân hàng ngữ pháp. Hãy tải lại trang (Ctrl+F5).' };
      }
      if (customWords && customWords.length && customWords[0] && customWords[0]._grammarQ) {
        grammarQuestions = customWords.map((w) => w._grammarQ);
      } else {
        const gCount = config && config.count === 'all' ? 100 : (parseInt(config && config.count, 10) || 10);
        grammarQuestions = global.VocabGrammar.buildGrammarQuizPool({
          topic: defaultGrammarTopic,
          count: gCount,
          askForm: defaultIrregForm
        });
      }
      pool = grammarQuestions.map((q) => ({
        id: 'gram_' + Math.random().toString(36).slice(2, 8),
        word: q.badge || (isIrregMode ? 'Bất quy tắc' : '12 Thì'),
        ipa: q.verbInfo || '',
        meaning: q.prompt,
        _grammarQ: q
      }));
    } else {
      pool = customWords && customWords.length ? customWords.slice() : getFilteredPool(config);
      if (!pool.length) {
        return { ok: false, reason: 'Không có từ vựng nào phù hợp với bộ lọc hiện tại.' };
      }
    }

    const bodyEl = document.getElementById('quiz-body');
    const modeBadge = document.getElementById('quiz-mode-badge');
    const progressLabel = document.getElementById('quiz-progress-label');
    const scoreLabel = document.getElementById('quiz-score-label');
    const progressFill = document.getElementById('quiz-progress-fill');

    activeSession = {
      mode,
      config: Object.assign({}, config),
      words: pool,
      index: 0,
      correctCount: 0,
      wrongCount: 0,
      results: [],
      startedAt: Date.now(),
      answeredCurrent: false,
      listeningSubMode: 'type', // 'type' | 'choice'
      hintLevel: 0,
      flipped: false,
      matchState: null,
      examQuestions: null,
      aiQuestionType: 'svo_qa',
      aiLevel: 'B1-B2',
      aiUseWebSearch: true,
      lastAiActualType: '',
      currentAiQuestion: null,
      aiBusy: false,
      grammarTopic: defaultGrammarTopic,
      grammarIrregForm: defaultIrregForm,
      grammarCount: grammarQuestions ? grammarQuestions.length : 10,
      grammarQuestions: grammarQuestions,
      grammarCheatOpen: false,
      grammarCheatTab: isIrregMode ? 'verbs' : 'tenses',
      grammarCheatVerbTier: 'all',
      dom: { bodyEl, modeBadge, progressLabel, scoreLabel, progressFill }
    };

    modeBadge.textContent = MODE_NAMES[mode] || mode;
    bindKeyboardHandlers();

    if (mode === 'mc') renderMcqQuestion();
    else if (mode === 'typing') renderTypingQuestion();
    else if (mode === 'listening') renderListeningQuestion();
    else if (mode === 'flashcard') renderFlashcardQuestion();
    else if (mode === 'match') initMatchRound(0);
    else if (mode === 'exam') renderExamMode();
    else if (mode === 'ai_coach') renderAiCoachQuestion();
    else if (isGrammarMode(mode)) renderGrammarQuestion();

    return { ok: true };
  }

  function stopQuiz() {
    unbindKeyboardHandlers();
    if (currentAudioObj) {
      try { currentAudioObj.pause(); } catch (_) {}
      currentAudioObj = null;
    }
    if (activeSession && activeSession.matchState && activeSession.matchState.timerId) {
      clearInterval(activeSession.matchState.timerId);
    }
    activeSession = null;
  }

  function updateHeaderProgress(current, total, scoreText) {
    if (!activeSession) return;
    const { progressLabel, scoreLabel, progressFill } = activeSession.dom;
    progressLabel.textContent = current + ' / ' + total;
    scoreLabel.textContent = scoreText != null ? scoreText : ('Đúng: ' + activeSession.correctCount);
    const pct = total > 0 ? Math.round((current / total) * 100) : 0;
    progressFill.style.width = Math.min(100, pct) + '%';
  }

  function finishSession() {
    if (!activeSession) return;
    const elapsedMs = Date.now() - activeSession.startedAt;
    let streakEvent = null;
    if (activeSession.results && activeSession.results.length > 0 && global.VocabStorage && global.VocabStorage.recordStudyActivity) {
      streakEvent = global.VocabStorage.recordStudyActivity(0, { completeGoalNow: true });
    }
    const snapshot = {
      mode: activeSession.mode,
      config: activeSession.config,
      words: activeSession.words,
      correctCount: activeSession.correctCount,
      wrongCount: activeSession.wrongCount,
      results: activeSession.results,
      elapsedMs,
      streakEvent
    };
    stopQuiz();
    if (onSessionFinishCallback) {
      onSessionFinishCallback(snapshot);
    }
  }

  // ==================== 1. MULTIPLE CHOICE ====================
  function renderMcqQuestion() {
    const s = activeSession;
    if (s.index >= s.words.length) return finishSession();

    s.answeredCurrent = false;
    const word = s.words[s.index];
    const dir = s.config.direction || 'en-vi';
    const options = buildDistractors(word, s.words, dir, 3);
    s.currentOptions = options;

    updateHeaderProgress(s.index + 1, s.words.length);

    const promptMain = dir === 'vi-en' ? word.meaning : word.word;
    const showEnMeta = dir !== 'vi-en';

    s.dom.bodyEl.innerHTML =
      '<div class="quiz-prompt-card">' +
      '  <div class="prompt-overline">' +
      '    <span>' + (dir === 'vi-en' ? 'Chọn từ tiếng Anh tương ứng' : 'Chọn nghĩa tiếng Việt đúng') + '</span>' +
      '    <span>Phím 1–4 để chọn</span>' +
      '  </div>' +
      '  <div class="prompt-word">' + escapeHtml(promptMain) + '</div>' +
      '  <div class="prompt-sub">' +
      (showEnMeta && word.ipa ? '<span>' + escapeHtml(word.ipa) + '</span>' : '') +
      (word.pos ? '<span class="pos-tag">' + escapeHtml(word.pos) + '</span>' : '') +
      (showEnMeta ? '<button type="button" class="btn btn-secondary btn-sm" id="quiz-speak-btn">🔊 Nghe (R)</button>' : '') +
      '  </div>' +
      '  <div class="mcq-options">' +
      options
        .map(
          (opt, idx) =>
            '<button type="button" class="mcq-btn" data-opt-idx="' + idx + '">' +
            '  <span class="mcq-key">' + (idx + 1) + '</span>' +
            '  <span>' + escapeHtml(opt.text) + '</span>' +
            '</button>'
        )
        .join('') +
      '  </div>' +
      '  <div id="quiz-feedback-slot"></div>' +
      '</div>';

    if (showEnMeta) {
      const speakBtn = document.getElementById('quiz-speak-btn');
      if (speakBtn) speakBtn.addEventListener('click', () => speakWord(word));
      if (s.config.autoSpeak) speakWord(word);
    }

    s.dom.bodyEl.querySelectorAll('.mcq-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-opt-idx'), 10);
        handleMcqPick(idx);
      });
    });
  }

  function handleMcqPick(idx) {
    const s = activeSession;
    if (!s || s.answeredCurrent) return;
    const opt = s.currentOptions && s.currentOptions[idx];
    if (!opt) return;

    s.answeredCurrent = true;
    const word = s.words[s.index];
    const isCorrect = Boolean(opt.isCorrect);

    if (isCorrect) s.correctCount++;
    else s.wrongCount++;

    global.VocabStorage.recordQuizResult(word.id, isCorrect);
    s.results.push({
      wordObj: word,
      isCorrect,
      userAnswer: opt.text,
      correctAnswer: (s.config.direction === 'vi-en' ? word.word : word.meaning)
    });

    if (s.config.direction === 'vi-en' && s.config.autoSpeak) {
      speakWord(word);
    }

    s.dom.bodyEl.querySelectorAll('.mcq-btn').forEach((btn, bIdx) => {
      btn.disabled = true;
      if (s.currentOptions[bIdx].isCorrect) btn.classList.add('is-correct');
      else if (bIdx === idx && !isCorrect) btn.classList.add('is-wrong');
    });

    const slot = document.getElementById('quiz-feedback-slot');
    slot.innerHTML =
      '<div class="quiz-feedback-bar ' + (isCorrect ? 'feedback-ok' : 'feedback-err') + '">' +
      '  <div>' +
      '    <strong>' + (isCorrect ? 'Chính xác!' : 'Chưa đúng!') + '</strong> ' +
      '    <span>' + escapeHtml(word.word) + (word.ipa ? ' ' + escapeHtml(word.ipa) : '') + ' — ' + escapeHtml(word.meaning) + '</span>' +
      (word.example ? '<div class="word-example mt-8">' + escapeHtml(word.example) + '</div>' : '') +
      '  </div>' +
      '  <button type="button" class="btn btn-primary btn-sm" id="btn-quiz-next">Tiếp theo (Enter) →</button>' +
      '</div>';

    s.dom.scoreLabel.textContent = 'Đúng: ' + s.correctCount;
    document.getElementById('btn-quiz-next').addEventListener('click', () => {
      s.index++;
      renderMcqQuestion();
    });
  }

  // ==================== 2. TYPING (WRITE MODE) ====================
  function buildHintText(wordText, level) {
    const chars = wordText.split('');
    return chars
      .map((ch, idx) => {
        if (ch === ' ' || ch === '-' || ch === "'") return ch;
        if (idx < level) return ch;
        return '_';
      })
      .join(' ');
  }

  function renderTypingQuestion() {
    const s = activeSession;
    if (s.index >= s.words.length) return finishSession();

    s.answeredCurrent = false;
    s.hintLevel = 0;
    const word = s.words[s.index];
    updateHeaderProgress(s.index + 1, s.words.length);

    s.dom.bodyEl.innerHTML =
      '<div class="quiz-prompt-card">' +
      '  <div class="prompt-overline">' +
      '    <span>Gõ từ tiếng Anh tương ứng</span>' +
      '    <span>Enter để kiểm tra</span>' +
      '  </div>' +
      '  <div class="prompt-word">' + escapeHtml(word.meaning) + '</div>' +
      '  <div class="prompt-sub">' +
      (word.pos ? '<span class="pos-tag">' + escapeHtml(word.pos) + '</span>' : '') +
      (word.ipa ? '<span>Phiên âm: ' + escapeHtml(word.ipa) + '</span>' : '') +
      '  </div>' +
      '  <form id="typing-form" class="typing-input-row">' +
      '    <input type="text" id="typing-answer-input" class="input-control" placeholder="Nhập từ tiếng Anh..." autocomplete="off" autocapitalize="none" spellcheck="false" />' +
      '    <button type="submit" class="btn btn-primary" id="btn-typing-submit">Kiểm tra</button>' +
      '    <button type="button" class="btn btn-secondary" id="btn-typing-hint" title="Gợi ý chữ cái">Gợi ý</button>' +
      '  </form>' +
      '  <div id="typing-hint-slot" class="hint-box hidden"></div>' +
      '  <div id="quiz-feedback-slot"></div>' +
      '</div>';

    const inputEl = document.getElementById('typing-answer-input');
    inputEl.focus();

    document.getElementById('btn-typing-hint').addEventListener('click', () => {
      if (s.answeredCurrent) return;
      s.hintLevel = Math.min(word.word.length, s.hintLevel + 1);
      const hintEl = document.getElementById('typing-hint-slot');
      hintEl.textContent = buildHintText(word.word, s.hintLevel);
      hintEl.classList.remove('hidden');
      inputEl.focus();
    });

    document.getElementById('typing-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (s.answeredCurrent) {
        s.index++;
        renderTypingQuestion();
        return;
      }
      evaluateTypedWord(word, inputEl.value, () => {
        s.index++;
        renderTypingQuestion();
      });
    });
  }

  function evaluateTypedWord(word, rawInput, onNext) {
    const s = activeSession;
    const userRaw = String(rawInput || '').trim();
    const isCorrect = normalizeAnswer(userRaw) === normalizeAnswer(word.word);

    s.answeredCurrent = true;
    if (isCorrect) s.correctCount++;
    else s.wrongCount++;

    global.VocabStorage.recordQuizResult(word.id, isCorrect);
    const resultEntry = {
      wordObj: word,
      isCorrect,
      userAnswer: userRaw || '(bỏ trống)',
      correctAnswer: word.word
    };
    s.results.push(resultEntry);

    if (s.config.autoSpeak) speakWord(word);

    const inputEl = document.getElementById('typing-answer-input');
    if (inputEl) inputEl.readOnly = true;

    const slot = document.getElementById('quiz-feedback-slot');
    slot.innerHTML =
      '<div class="quiz-feedback-bar ' + (isCorrect ? 'feedback-ok' : 'feedback-err') + '">' +
      '  <div>' +
      (isCorrect
        ? '<strong>Tuyệt vời! Chính xác.</strong>'
        : '<strong>Chưa chính xác.</strong> Bạn gõ: ' + buildCharDiffHtml(userRaw, word.word) +
          ' <span style="margin-left:8px">Đáp án: <strong>' + escapeHtml(word.word) + '</strong></span>') +
      (word.example ? '<div class="word-example mt-8">' + escapeHtml(word.example) + '</div>' : '') +
      '  </div>' +
      '  <div style="display:flex;gap:8px;flex-wrap:wrap">' +
      (!isCorrect
        ? '<button type="button" class="btn btn-secondary btn-sm" id="btn-typing-override">Tôi nhớ đúng (Bỏ qua lỗi)</button>'
        : '') +
      '    <button type="button" class="btn btn-primary btn-sm" id="btn-quiz-next">Tiếp theo (Enter) →</button>' +
      '  </div>' +
      '</div>';

    s.dom.scoreLabel.textContent = 'Đúng: ' + s.correctCount;

    const overrideBtn = document.getElementById('btn-typing-override');
    if (overrideBtn) {
      overrideBtn.addEventListener('click', () => {
        if (resultEntry.isCorrect) return;
        resultEntry.isCorrect = true;
        s.wrongCount = Math.max(0, s.wrongCount - 1);
        s.correctCount++;
        global.VocabStorage.recordQuizResult(word.id, true);
        onNext();
      });
    }

    document.getElementById('btn-quiz-next').addEventListener('click', onNext);
  }

  // ==================== 3. LISTENING MODE ====================
  function renderListeningQuestion() {
    const s = activeSession;
    if (s.index >= s.words.length) return finishSession();

    s.answeredCurrent = false;
    s.hintLevel = 0;
    const word = s.words[s.index];
    updateHeaderProgress(s.index + 1, s.words.length);

    const subMode = s.listeningSubMode || 'type';
    let interactionHtml = '';

    if (subMode === 'choice') {
      const options = buildDistractors(word, s.words, 'en-vi', 3);
      s.currentOptions = options;
      interactionHtml =
        '<div class="mcq-options">' +
        options
          .map(
            (opt, idx) =>
              '<button type="button" class="mcq-btn" data-opt-idx="' + idx + '">' +
              '  <span class="mcq-key">' + (idx + 1) + '</span>' +
              '  <span>' + escapeHtml(opt.text) + '</span>' +
              '</button>'
          )
          .join('') +
        '</div>';
    } else {
      interactionHtml =
        '<form id="typing-form" class="typing-input-row">' +
        '  <input type="text" id="typing-answer-input" class="input-control" placeholder="Nghe và gõ lại từ tiếng Anh..." autocomplete="off" autocapitalize="none" spellcheck="false" />' +
        '  <button type="submit" class="btn btn-primary">Kiểm tra</button>' +
        '  <button type="button" class="btn btn-secondary" id="btn-typing-hint">Gợi ý</button>' +
        '</form>' +
        '<div id="typing-hint-slot" class="hint-box hidden"></div>';
    }

    s.dom.bodyEl.innerHTML =
      '<div class="quiz-prompt-card">' +
      '  <div class="prompt-overline">' +
      '    <span>Nghe phát âm và trả lời</span>' +
      '    <span>Phím R: Nghe lại • S: Nghe chậm</span>' +
      '  </div>' +
      '  <div class="listening-mode-switch">' +
      '    <button type="button" class="btn btn-sm ' + (subMode === 'type' ? 'btn-primary' : 'btn-secondary') + '" data-lmode="type">Nghe &amp; Gõ từ</button>' +
      '    <button type="button" class="btn btn-sm ' + (subMode === 'choice' ? 'btn-primary' : 'btn-secondary') + '" data-lmode="choice">Nghe &amp; Chọn nghĩa</button>' +
      '  </div>' +
      '  <div class="audio-hero-row">' +
      '    <button type="button" class="btn btn-primary btn-audio-big" id="btn-listen-normal">🔊 Nghe chuẩn (1.0x)</button>' +
      '    <button type="button" class="btn btn-secondary" id="btn-listen-slow">🐢 Nghe chậm (0.7x)</button>' +
      (subMode === 'type' ? '<span class="hint-pill">Nghĩa: ' + escapeHtml(word.meaning) + '</span>' : '') +
      '  </div>' +
      interactionHtml +
      '  <div id="quiz-feedback-slot"></div>' +
      '</div>';

    document.getElementById('btn-listen-normal').addEventListener('click', () => speakWord(word, 1.0));
    document.getElementById('btn-listen-slow').addEventListener('click', () => speakWord(word, 0.7));

    s.dom.bodyEl.querySelectorAll('[data-lmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (s.answeredCurrent) return;
        s.listeningSubMode = btn.getAttribute('data-lmode');
        renderListeningQuestion();
      });
    });

    speakWord(word, 1.0);

    if (subMode === 'choice') {
      s.dom.bodyEl.querySelectorAll('.mcq-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-opt-idx'), 10);
          handleListeningChoice(idx);
        });
      });
    } else {
      const inputEl = document.getElementById('typing-answer-input');
      inputEl.focus();
      document.getElementById('btn-typing-hint').addEventListener('click', () => {
        if (s.answeredCurrent) return;
        s.hintLevel = Math.min(word.word.length, s.hintLevel + 1);
        const hintEl = document.getElementById('typing-hint-slot');
        hintEl.textContent = buildHintText(word.word, s.hintLevel);
        hintEl.classList.remove('hidden');
        inputEl.focus();
      });
      document.getElementById('typing-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (s.answeredCurrent) {
          s.index++;
          renderListeningQuestion();
          return;
        }
        evaluateTypedWord(word, inputEl.value, () => {
          s.index++;
          renderListeningQuestion();
        });
      });
    }
  }

  function handleListeningChoice(idx) {
    const s = activeSession;
    if (!s || s.answeredCurrent) return;
    const opt = s.currentOptions && s.currentOptions[idx];
    if (!opt) return;

    s.answeredCurrent = true;
    const word = s.words[s.index];
    const isCorrect = Boolean(opt.isCorrect);

    if (isCorrect) s.correctCount++;
    else s.wrongCount++;

    global.VocabStorage.recordQuizResult(word.id, isCorrect);
    s.results.push({
      wordObj: word,
      isCorrect,
      userAnswer: opt.text,
      correctAnswer: word.meaning
    });

    s.dom.bodyEl.querySelectorAll('.mcq-btn').forEach((btn, bIdx) => {
      btn.disabled = true;
      if (s.currentOptions[bIdx].isCorrect) btn.classList.add('is-correct');
      else if (bIdx === idx && !isCorrect) btn.classList.add('is-wrong');
    });

    const slot = document.getElementById('quiz-feedback-slot');
    slot.innerHTML =
      '<div class="quiz-feedback-bar ' + (isCorrect ? 'feedback-ok' : 'feedback-err') + '">' +
      '  <div><strong>' + (isCorrect ? 'Chính xác!' : 'Chưa đúng!') + '</strong> ' +
      escapeHtml(word.word) + (word.ipa ? ' ' + escapeHtml(word.ipa) : '') + ' — ' + escapeHtml(word.meaning) + '</div>' +
      '  <button type="button" class="btn btn-primary btn-sm" id="btn-quiz-next">Tiếp theo (Enter) →</button>' +
      '</div>';

    s.dom.scoreLabel.textContent = 'Đúng: ' + s.correctCount;
    document.getElementById('btn-quiz-next').addEventListener('click', () => {
      s.index++;
      renderListeningQuestion();
    });
  }

  // ==================== 4. FLASHCARD MODE ====================
  function renderFlashcardQuestion() {
    const s = activeSession;
    if (s.index >= s.words.length) return finishSession();

    s.flipped = false;
    const word = s.words[s.index];
    const dir = s.config.direction || 'en-vi';
    updateHeaderProgress(s.index + 1, s.words.length, 'Đã thuộc: ' + s.correctCount);

    const frontMain = dir === 'vi-en' ? word.meaning : word.word;
    const frontSub = dir === 'vi-en'
      ? (word.pos ? '<span class="pos-tag">' + escapeHtml(word.pos) + '</span>' : '')
      : ((word.ipa ? '<span>' + escapeHtml(word.ipa) + '</span>' : '') +
         (word.pos ? '<span class="pos-tag">' + escapeHtml(word.pos) + '</span>' : ''));

    const backMain = dir === 'vi-en' ? word.word : word.meaning;

    s.dom.bodyEl.innerHTML =
      '<div class="flashcard-scene">' +
      '  <div class="flashcard-card" id="flashcard-el">' +
      '    <div class="flashcard-face flashcard-front">' +
      '      <div class="flashcard-word">' + escapeHtml(frontMain) + '</div>' +
      '      <div class="prompt-sub" style="margin-bottom:0">' + frontSub + '</div>' +
      (dir !== 'vi-en'
        ? '<button type="button" class="btn btn-secondary btn-sm mt-8" id="fc-speak-front">🔊 Nghe (R)</button>'
        : '') +
      '      <div class="flashcard-hint">Bấm vào thẻ hoặc nhấn Space để lật</div>' +
      '    </div>' +
      '    <div class="flashcard-face flashcard-back">' +
      '      <div class="flashcard-meaning">' + escapeHtml(backMain) + '</div>' +
      (dir === 'vi-en' && word.ipa ? '<div class="word-ipa">' + escapeHtml(word.ipa) + '</div>' : '') +
      (word.example
        ? '<div class="word-example-wrap" style="max-width:520px">' +
          '  <div class="word-example">' + escapeHtml(word.example) +
          '    <button type="button" class="mini-btn mini-trans-btn" id="btn-fc-trans-ex" title="Dịch câu ví dụ">Dịch</button>' +
          '  </div>' +
          '  <div id="fc-trans-ex-slot" class="inline-translation hidden"></div>' +
          '</div>'
        : '') +
      '      <button type="button" class="btn btn-secondary btn-sm mt-8" id="fc-speak-back">🔊 Phát âm (R)</button>' +
      '      <div class="flashcard-hint">1: Chưa nhớ • 2: Đã thuộc</div>' +
      '    </div>' +
      '  </div>' +
      '</div>' +
      '<div class="flashcard-controls">' +
      '  <button type="button" class="btn btn-forgot" id="btn-fc-forgot">Chưa nhớ (1)</button>' +
      '  <button type="button" class="btn btn-secondary" id="btn-fc-flip">Lật thẻ (Space)</button>' +
      '  <button type="button" class="btn btn-know" id="btn-fc-know">Đã thuộc (2)</button>' +
      '</div>';

    const cardEl = document.getElementById('flashcard-el');
    const toggleFlip = () => {
      s.flipped = !s.flipped;
      cardEl.classList.toggle('is-flipped', s.flipped);
      if (s.flipped && dir === 'vi-en' && s.config.autoSpeak) {
        speakWord(word);
      }
    };

    cardEl.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      toggleFlip();
    });

    document.getElementById('btn-fc-flip').addEventListener('click', toggleFlip);

    const sf = document.getElementById('fc-speak-front');
    if (sf) sf.addEventListener('click', () => speakWord(word));
    const sb = document.getElementById('fc-speak-back');
    if (sb) sb.addEventListener('click', () => speakWord(word));
    if (word.example) {
      bindInlineTranslateBtn(
        document.getElementById('btn-fc-trans-ex'),
        document.getElementById('fc-trans-ex-slot'),
        word.example
      );
    }

    if (dir !== 'vi-en' && s.config.autoSpeak) speakWord(word);

    document.getElementById('btn-fc-forgot').addEventListener('click', () => markFlashcard(false));
    document.getElementById('btn-fc-know').addEventListener('click', () => markFlashcard(true));
  }

  function markFlashcard(known) {
    const s = activeSession;
    if (!s || s.mode !== 'flashcard' || s.index >= s.words.length) return;
    const word = s.words[s.index];
    if (known) s.correctCount++;
    else s.wrongCount++;

    global.VocabStorage.recordQuizResult(word.id, known, known ? 'mastered' : 'learning');
    s.results.push({
      wordObj: word,
      isCorrect: known,
      userAnswer: known ? 'Đã thuộc' : 'Chưa nhớ',
      correctAnswer: word.meaning
    });

    s.index++;
    renderFlashcardQuestion();
  }

  // ==================== 5. MATCH PAIRS GAME ====================
  function initMatchRound(startOffset) {
    const s = activeSession;
    const chunkSize = 6;
    const roundWords = s.words.slice(startOffset, startOffset + chunkSize);
    if (!roundWords.length) return finishSession();

    const tiles = [];
    roundWords.forEach((w) => {
      tiles.push({ uid: 'en_' + w.id, wordId: w.id, side: 'en', text: w.word, matched: false, wordObj: w });
      tiles.push({ uid: 'vi_' + w.id, wordId: w.id, side: 'vi', text: w.meaning, matched: false, wordObj: w });
    });

    const totalRounds = Math.ceil(s.words.length / chunkSize);
    const currentRound = Math.floor(startOffset / chunkSize) + 1;

    if (s.matchState && s.matchState.timerId) {
      clearInterval(s.matchState.timerId);
    }

    s.matchState = {
      startOffset,
      roundWords,
      tiles: shuffle(tiles),
      selectedIdx: null,
      matchedPairs: 0,
      mistakesInRound: 0,
      wrongIds: new Set(),
      timerId: null
    };

    updateHeaderProgress(currentRound, totalRounds, 'Ghép cặp • Vòng ' + currentRound + '/' + totalRounds);
    renderMatchBoard();

    s.matchState.timerId = setInterval(() => {
      const timerEl = document.getElementById('match-timer-el');
      if (timerEl && activeSession) {
        const sec = ((Date.now() - activeSession.startedAt) / 1000).toFixed(1);
        timerEl.textContent = sec + 's';
      }
    }, 100);
  }

  function renderMatchBoard() {
    const s = activeSession;
    const ms = s.matchState;
    const bestMs = global.VocabStorage.getBestMatchTimeMs();

    s.dom.bodyEl.innerHTML =
      '<div class="quiz-prompt-card">' +
      '  <div class="match-header-bar">' +
      '    <span>Chọn 1 thẻ Tiếng Anh và 1 thẻ Nghĩa tương ứng</span>' +
      '    <span style="display:flex;gap:14px">' +
      (bestMs ? '<span style="color:var(--text-muted);font-weight:500">Kỷ lục: ' + (bestMs / 1000).toFixed(1) + 's</span>' : '') +
      '      <span id="match-timer-el" style="color:var(--primary)">' + ((Date.now() - s.startedAt) / 1000).toFixed(1) + 's</span>' +
      '    </span>' +
      '  </div>' +
      '  <div class="match-grid">' +
      ms.tiles
        .map(
          (t, idx) =>
            '<button type="button" class="match-tile' +
            (t.matched ? ' is-matched' : '') +
            (ms.selectedIdx === idx ? ' is-selected' : '') +
            '" data-tile-idx="' + idx + '" ' + (t.matched ? 'disabled' : '') + '>' +
            escapeHtml(t.text) +
            '</button>'
        )
        .join('') +
      '  </div>' +
      '</div>';

    s.dom.bodyEl.querySelectorAll('.match-tile').forEach((btn) => {
      btn.addEventListener('click', () => handleMatchClick(parseInt(btn.getAttribute('data-tile-idx'), 10)));
    });
  }

  function handleMatchClick(idx) {
    const s = activeSession;
    if (!s || !s.matchState) return;
    const ms = s.matchState;
    const tile = ms.tiles[idx];
    if (!tile || tile.matched) return;

    if (tile.side === 'en' && s.config.autoSpeak) {
      speakWord(tile.wordObj);
    }

    if (ms.selectedIdx === null) {
      ms.selectedIdx = idx;
      renderMatchBoard();
      return;
    }

    if (ms.selectedIdx === idx) {
      ms.selectedIdx = null;
      renderMatchBoard();
      return;
    }

    const first = ms.tiles[ms.selectedIdx];
    const firstIdx = ms.selectedIdx;
    ms.selectedIdx = null;

    if (first.wordId === tile.wordId && first.side !== tile.side) {
      first.matched = true;
      tile.matched = true;
      ms.matchedPairs++;

      const hadMistake = ms.wrongIds.has(tile.wordId);
      if (!hadMistake) s.correctCount++;
      else s.wrongCount++;

      global.VocabStorage.recordQuizResult(tile.wordId, !hadMistake);
      s.results.push({
        wordObj: tile.wordObj,
        isCorrect: !hadMistake,
        userAnswer: hadMistake ? 'Ghép nhầm trước đó' : 'Ghép chuẩn',
        correctAnswer: tile.wordObj.meaning
      });

      renderMatchBoard();

      if (ms.matchedPairs >= ms.roundWords.length) {
        const nextOffset = ms.startOffset + ms.roundWords.length;
        setTimeout(() => {
          if (!activeSession) return;
          if (nextOffset < s.words.length) {
            initMatchRound(nextOffset);
          } else {
            const totalMs = Date.now() - s.startedAt;
            if (s.words.length <= 6) {
              global.VocabStorage.updateBestMatchTimeMs(totalMs);
            }
            finishSession();
          }
        }, 380);
      }
    } else {
      ms.mistakesInRound++;
      ms.wrongIds.add(first.wordId);
      ms.wrongIds.add(tile.wordId);
      renderMatchBoard();
      const btnA = s.dom.bodyEl.querySelector('[data-tile-idx="' + firstIdx + '"]');
      const btnB = s.dom.bodyEl.querySelector('[data-tile-idx="' + idx + '"]');
      if (btnA) btnA.classList.add('is-error');
      if (btnB) btnB.classList.add('is-error');
      setTimeout(() => {
        if (btnA) btnA.classList.remove('is-error');
        if (btnB) btnB.classList.remove('is-error');
      }, 360);
    }
  }

  // ==================== 6. OPENQUIZ MIXED EXAM ====================
  function renderExamMode() {
    const s = activeSession;
    const dir = s.config.direction || 'en-vi';
    const questions = s.words.map((word, idx) => {
      const mod = idx % 3;
      if (mod === 0) {
        return {
          type: 'mc',
          word,
          options: buildDistractors(word, s.words, dir, 3),
          answer: null
        };
      }
      if (mod === 1) {
        // True/False question
        const isTruePair = Math.random() >= 0.45 || s.words.length < 2;
        let shownMeaning = word.meaning;
        if (!isTruePair) {
          const others = s.words.filter((w) => w.id !== word.id && normalizeAnswer(w.meaning) !== normalizeAnswer(word.meaning));
          if (others.length) {
            shownMeaning = others[Math.floor(Math.random() * others.length)].meaning;
          } else {
            const all = global.VocabStorage.getWords('all').filter((w) => w.id !== word.id);
            if (all.length) shownMeaning = all[Math.floor(Math.random() * all.length)].meaning;
          }
        }
        return {
          type: 'tf',
          word,
          shownMeaning,
          expectedBool: normalizeAnswer(shownMeaning) === normalizeAnswer(word.meaning),
          answer: null
        };
      }
      return {
        type: 'written',
        word,
        answer: ''
      };
    });

    s.examQuestions = questions;
    updateHeaderProgress(questions.length, questions.length, 'Đề thi ' + questions.length + ' câu');

    const html =
      '<div class="exam-list">' +
      questions
        .map((q, idx) => {
          const num = idx + 1;
          if (q.type === 'mc') {
            const prompt = dir === 'vi-en' ? q.word.meaning : q.word.word;
            return (
              '<div class="exam-item" data-q-idx="' + idx + '">' +
              '  <div class="exam-item-head"><span>Câu ' + num + ' • Trắc nghiệm</span>' +
              (dir !== 'vi-en' ? '<button type="button" class="btn btn-ghost btn-sm exam-speak-btn" data-w-idx="' + idx + '">🔊 Nghe</button>' : '') +
              '</div>' +
              '  <div class="prompt-word" style="font-size:1.35rem">' + escapeHtml(prompt) + '</div>' +
              '  <div class="mcq-options mt-8">' +
              q.options
                .map(
                  (opt, oIdx) =>
                    '<button type="button" class="mcq-btn exam-opt-btn" data-q-idx="' + idx + '" data-o-idx="' + oIdx + '">' +
                    '  <span class="mcq-key">' + String.fromCharCode(65 + oIdx) + '</span>' +
                    '  <span>' + escapeHtml(opt.text) + '</span>' +
                    '</button>'
                )
                .join('') +
              '  </div>' +
              '</div>'
            );
          }
          if (q.type === 'tf') {
            return (
              '<div class="exam-item" data-q-idx="' + idx + '">' +
              '  <div class="exam-item-head"><span>Câu ' + num + ' • Đúng / Sai</span>' +
              '<button type="button" class="btn btn-ghost btn-sm exam-speak-btn" data-w-idx="' + idx + '">🔊 Nghe</button></div>' +
              '  <div style="font-size:1.1rem;font-weight:600;margin-bottom:12px">' +
              '    Từ <strong>' + escapeHtml(q.word.word) + '</strong> có nghĩa là: <span style="color:var(--primary)">"' + escapeHtml(q.shownMeaning) + '"</span>' +
              '  </div>' +
              '  <div class="mcq-options">' +
              '    <button type="button" class="mcq-btn exam-tf-btn" data-q-idx="' + idx + '" data-tf="true"><span class="mcq-key">✓</span><span>Đúng</span></button>' +
              '    <button type="button" class="mcq-btn exam-tf-btn" data-q-idx="' + idx + '" data-tf="false"><span class="mcq-key">✕</span><span>Sai</span></button>' +
              '  </div>' +
              '</div>'
            );
          }
          return (
            '<div class="exam-item" data-q-idx="' + idx + '">' +
            '  <div class="exam-item-head"><span>Câu ' + num + ' • Tự luận (Gõ từ tiếng Anh)</span></div>' +
            '  <div style="font-size:1.15rem;font-weight:700;margin-bottom:10px">' + escapeHtml(q.word.meaning) +
            (q.word.pos ? ' <span class="pos-tag">' + escapeHtml(q.word.pos) + '</span>' : '') +
            '</div>' +
            '  <input type="text" class="input-control exam-written-input" data-q-idx="' + idx + '" placeholder="Nhập từ tiếng Anh..." autocomplete="off" autocapitalize="none" spellcheck="false" />' +
            '</div>'
          );
        })
        .join('') +
      '</div>' +
      '<div class="exam-submit-bar">' +
      '  <button type="button" class="btn btn-primary" id="btn-submit-exam" style="padding:12px 28px;font-size:1rem">Nộp bài &amp; Chấm điểm</button>' +
      '</div>';

    s.dom.bodyEl.innerHTML = html;

    s.dom.bodyEl.querySelectorAll('.exam-speak-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qIdx = parseInt(btn.getAttribute('data-w-idx'), 10);
        speakWord(questions[qIdx].word);
      });
    });

    s.dom.bodyEl.querySelectorAll('.exam-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qIdx = parseInt(btn.getAttribute('data-q-idx'), 10);
        const oIdx = parseInt(btn.getAttribute('data-o-idx'), 10);
        questions[qIdx].answer = oIdx;
        s.dom.bodyEl.querySelectorAll('.exam-opt-btn[data-q-idx="' + qIdx + '"]').forEach((b) => {
          b.style.borderColor = '';
          b.style.background = '';
        });
        btn.style.borderColor = 'var(--primary)';
        btn.style.background = 'var(--primary-soft)';
      });
    });

    s.dom.bodyEl.querySelectorAll('.exam-tf-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qIdx = parseInt(btn.getAttribute('data-q-idx'), 10);
        questions[qIdx].answer = btn.getAttribute('data-tf') === 'true';
        s.dom.bodyEl.querySelectorAll('.exam-tf-btn[data-q-idx="' + qIdx + '"]').forEach((b) => {
          b.style.borderColor = '';
          b.style.background = '';
        });
        btn.style.borderColor = 'var(--primary)';
        btn.style.background = 'var(--primary-soft)';
      });
    });

    s.dom.bodyEl.querySelectorAll('.exam-written-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const qIdx = parseInt(inp.getAttribute('data-q-idx'), 10);
        questions[qIdx].answer = inp.value;
      });
    });

    document.getElementById('btn-submit-exam').addEventListener('click', () => {
      gradeExam(questions);
    });
  }

  function gradeExam(questions) {
    const s = activeSession;
    if (!s) return;

    s.correctCount = 0;
    s.wrongCount = 0;
    s.results = [];

    questions.forEach((q) => {
      let isCorrect = false;
      let userAnswer = '(chưa trả lời)';
      let correctAnswer = q.word.meaning;

      if (q.type === 'mc') {
        const picked = q.answer !== null ? q.options[q.answer] : null;
        isCorrect = Boolean(picked && picked.isCorrect);
        userAnswer = picked ? picked.text : '(chưa chọn)';
        correctAnswer = s.config.direction === 'vi-en' ? q.word.word : q.word.meaning;
      } else if (q.type === 'tf') {
        isCorrect = q.answer === q.expectedBool;
        userAnswer = q.answer === null ? '(chưa chọn)' : (q.answer ? 'Đúng' : 'Sai');
        correctAnswer = (q.expectedBool ? 'Đúng' : 'Sai') + ' (' + q.word.meaning + ')';
      } else {
        userAnswer = String(q.answer || '').trim() || '(bỏ trống)';
        isCorrect = normalizeAnswer(q.answer) === normalizeAnswer(q.word.word);
        correctAnswer = q.word.word;
      }

      if (isCorrect) s.correctCount++;
      else s.wrongCount++;

      global.VocabStorage.recordQuizResult(q.word.id, isCorrect);
      s.results.push({
        wordObj: q.word,
        isCorrect,
        userAnswer,
        correctAnswer
      });
    });

    finishSession();
  }

  // ==================== 7. AI ENGLISH COACH (MINIMALIST QUESTIONS + AI REASONING) ====================
  const AI_QUESTION_TYPES = ['svo_qa', 'sentence', 'translate', 'context_fill'];

  function pickAiQuestionType(requested, lastActual) {
    if (requested && requested !== 'random') return requested;
    const pool = AI_QUESTION_TYPES.filter((t) => t !== lastActual);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function hasAiKeyConfigured() {
    const s = global.VocabStorage.getSettings();
    return Boolean((s.aiApiKey || s.geminiApiKey || '').trim());
  }

  function stripVerbosePromptSuffix(text) {
    let s = String(text || '').trim();
    if (!s) return '';
    // Remove verbose instruction sentences appended after the actual question
    s = s.replace(/\s+(?:Give your answer|Answer in|Answer using|Write your answer|Please answer|Use S[\-–]V[\-–]O|Use SVO|Try to use)[\s\S]*$/i, '').trim();
    return s;
  }

  function buildOfflineSvoFrame(word) {
    const w = word.word;
    const pos = word.pos || '';
    if (pos === 'v') return 'S (I / We / People) + V (' + w + ') + O (tân ngữ)';
    if (pos === 'adj') return 'S (My friend / This) + V (is / feels) + C (' + w + ')';
    if (pos === 'adv') return 'S (She / They) + Adv (' + w + ') + V + O';
    return 'S (I / My family / People) + V (động từ) + O (... ' + w + ' ...)';
  }

  function classifyWordRole(word) {
    const w = String(word.word || '').trim().toLowerCase();
    const pos = String(word.pos || '').trim().toLowerCase();

    if (/^(?:a lot of|lots of|plenty of|a great deal of|much)$/.test(w)) return 'quant_uncount';
    if (/^(?:a few|many|several|a number of|dozens of|hundreds of)$/.test(w)) return 'quant_plural';
    if (/^(?:a little|some|enough|any|most of)$/.test(w)) return 'quant_small';

    if (pos === 'prep' || pos === 'conj' || pos === 'adv') return 'function_phrase';
    if (
      /^(?:because of|instead of|in spite of|despite|in front of|next to|due to|thanks to|such as|as well as|even though|as soon as|in order to|however|although|though|therefore|moreover|furthermore|nevertheless|otherwise|meanwhile|actually|usually|often|always|never|sometimes|rarely|already|yet|still|used to|no longer|on time|in time|at least|at first|at last|by chance|for example|for instance|in fact|in general|of course|all of a sudden|no matter|even if|so that)$/.test(w) ||
      /^(?:in|on|at|by|for|of|to|with|without|from|about|after|before|during|until|since|because|instead|as|even|too|very|so|more|most|less|not|no)\s+/.test(w)
    ) {
      return 'function_phrase';
    }

    if (/^(?:wake up|get up|hang out|work out|go out|eat out|grow up|calm down|show up|break down|stay up|sit down|stand up|come back|move on|slow down|hurry up|sleep in|check in|check out|drop by|settle down|give in)$/.test(w)) {
      return 'verb_intrans';
    }

    if (/^(?:look after|take care of|wait for|rely on|depend on|listen to|deal with|focus on|belong to|agree with|care about|think about|talk about|look for|look forward to|get along with|run out of|come up with|put up with|apologize for|believe in|consist of|participate in)$/.test(w)) {
      return 'verb_prep';
    }

    if (
      pos === 'v' ||
      /^(?:give|take|look|wake|get|hang|find|put|turn|run|carry|work|check|set|pick|make|come|keep|show|break|calm|go|eat|grow|bring|cut|fill|hand|hold|join|pass|pay|point|pull|push|save|send|sit|stand|stay|talk|think|try|use|wait|walk|watch|write|clean|throw)\s+(?:up|down|out|in|on|off|over|away|back|after|for|into|along|through|around|care|part|place)\b/.test(w)
    ) {
      return 'verb_trans';
    }

    if (pos === 'adj') return 'adj';
    return 'noun';
  }

  function buildOfflineRandomQuestion(word, actualType) {
    const w = word.word;
    const m = word.meaning;
    const shortM = String(m || '').split(/[,;]/)[0].trim() || w;
    const ex = word.example || '';
    const svoFrame = buildOfflineSvoFrame(word);
    const role = classifyWordRole(word);

    if (actualType === 'context_fill' && ex) {
      const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp('\\b' + escaped + '(?:s|es|ed|ing|d)?\\b', 'i');
      if (regex.test(ex)) {
        const blanked = ex.replace(regex, '_______');
        return {
          actualType,
          typeLabel: 'Điền từ',
          promptEn: blanked,
          promptVi: '',
          translationVi: '',
          svoFrame,
          hint: 'Điền đúng dạng của "' + w + '" (' + m + ').',
          sampleAnswer: ex,
          generatedByAi: false
        };
      }
    }

    if (actualType === 'svo_qa') {
      let templates;
      if (role === 'quant_uncount') {
        templates = [
          { en: 'What do you spend ' + w + ' time doing on weekends?', vi: 'Cuối tuần bạn thường dành ' + shortM + ' thời gian làm gì?' },
          { en: 'What do you have ' + w + ' at home?', vi: 'Ở nhà bạn có ' + shortM + ' thứ gì?' }
        ];
      } else if (role === 'quant_plural') {
        templates = [
          { en: 'What are ' + w + ' things you use every day?', vi: 'Kể ' + shortM + ' thứ bạn dùng mỗi ngày?' },
          { en: 'What are ' + w + ' places you want to visit?', vi: 'Kể ' + shortM + ' nơi bạn muốn ghé thăm?' }
        ];
      } else if (role === 'quant_small') {
        templates = [
          { en: 'What do you do when you have ' + w + ' free time?', vi: 'Bạn làm gì khi có ' + shortM + ' thời gian rảnh?' },
          { en: 'What do you usually eat when you have ' + w + ' time for breakfast?', vi: 'Bạn thường ăn gì khi có ' + shortM + ' thời gian ăn sáng?' }
        ];
      } else if (role === 'function_phrase') {
        templates = [
          { en: 'What do you usually do on a free weekend?', vi: 'Bạn thường làm gì vào một ngày cuối tuần rảnh rỗi?' },
          { en: 'What is a hobby you enjoy with friends or family?', vi: 'Bạn thích làm sở thích nào cùng bạn bè hoặc gia đình?' },
          { en: 'Tell me about a typical day in your life.', vi: 'Hãy kể về một ngày bình thường trong cuộc sống của bạn.' },
          { en: 'What is something you changed recently in your routine?', vi: 'Gần đây bạn có thay đổi điều gì trong thói quen hằng ngày không?' }
        ];
      } else if (role === 'verb_intrans') {
        templates = [
          { en: 'What time or when do you usually ' + w + '?', vi: 'Bạn thường ' + shortM + ' vào lúc nào?' },
          { en: 'How often do you ' + w + ' during the week?', vi: 'Trong tuần bạn ' + shortM + ' thường xuyên như thế nào?' }
        ];
      } else if (role === 'verb_prep') {
        templates = [
          { en: 'Who or what do you usually ' + w + ' in daily life?', vi: 'Trong cuộc sống hằng ngày bạn thường ' + shortM + ' ai hoặc điều gì?' },
          { en: 'Tell me about someone or something you ' + w + '.', vi: 'Hãy kể về một người hoặc một điều mà bạn ' + shortM + '.' }
        ];
      } else if (role === 'verb_trans') {
        templates = [
          { en: 'What is something you often ' + w + ' in your daily life?', vi: 'Có điều gì bạn thường ' + shortM + ' trong cuộc sống hằng ngày không?' },
          { en: 'When was the last time you had to ' + w + ' something?', vi: 'Lần gần nhất bạn phải ' + shortM + ' một thứ gì đó là khi nào?' }
        ];
      } else if (role === 'adj') {
        templates = [
          { en: 'When do you feel ' + w + '?', vi: 'Khi nào bạn cảm thấy ' + shortM + '?' },
          { en: 'What is something or someone you find ' + w + '?', vi: 'Điều gì hoặc ai khiến bạn thấy ' + shortM + '?' }
        ];
      } else {
        templates = [
          { en: 'Tell me one thing about ' + w + ' in your life.', vi: 'Hãy kể một điều về ' + shortM + ' trong cuộc sống của bạn.' },
          { en: 'What do you like or dislike about ' + w + '?', vi: 'Bạn thích hay không thích điều gì về ' + shortM + '?' },
          { en: 'Share a short experience with ' + w + '.', vi: 'Hãy chia sẻ một trải nghiệm ngắn liên quan đến ' + shortM + '.' }
        ];
      }
      const picked = templates[Math.floor(Math.random() * templates.length)];
      return {
        actualType: 'svo_qa',
        typeLabel: 'Hỏi đáp SVO',
        promptEn: picked.en,
        promptVi: '',
        translationVi: picked.vi,
        svoFrame,
        hint: ex ? ('Ví dụ: ' + ex) : ('Khung SVO: ' + svoFrame),
        sampleAnswer: ex || ('I often use ' + w + ' in my daily life.'),
        generatedByAi: false
      };
    }

    if (actualType === 'translate') {
      return {
        actualType: 'translate',
        typeLabel: 'Dịch Việt → Anh',
        promptEn: '',
        promptVi: 'Viết 1 câu tiếng Anh về "' + shortM + '" (dùng từ "' + w + '").',
        translationVi: '',
        svoFrame,
        hint: ex ? ('Ví dụ: ' + ex) : ('Khung SVO: ' + svoFrame),
        sampleAnswer: ex || '',
        generatedByAi: false
      };
    }

    const topics = [
      { en: 'your weekend', vi: 'cuối tuần của bạn' },
      { en: 'your family or friends', vi: 'gia đình hoặc bạn bè' },
      { en: 'school or work', vi: 'học tập hoặc công việc' },
      { en: 'your daily routine', vi: 'thói quen hằng ngày' }
    ];
    const topic = topics[Math.floor(Math.random() * topics.length)];
    return {
      actualType: 'sentence',
      typeLabel: 'Đặt câu',
      promptEn: 'Write a simple sentence about ' + topic.en + ' using "' + w + '".',
      promptVi: '',
      translationVi: 'Viết một câu đơn giản về ' + topic.vi + ' có sử dụng "' + w + '" (' + shortM + ').',
      svoFrame,
      hint: ex ? ('Ví dụ: ' + ex) : ('Khung SVO: ' + svoFrame),
      sampleAnswer: ex || '',
      generatedByAi: false
    };
  }

  async function generateAiCoachQuestion(word, actualType, level, relatedWords) {
    if (!global.VocabExtractor || !global.VocabExtractor.callAiTextJson) {
      return buildOfflineRandomQuestion(word, actualType);
    }

    const typeInstruction = {
      svo_qa:
        'Ask ONE short, complete, natural everyday English question (7–14 words, like IELTS Speaking Part 1) where the learner naturally uses the target word/phrase in their answer. ' +
        'STRICT RULES: ' +
        '(1) NEVER ask robotic meta-questions like "How is \'X\' connected to your daily life?" or put quotes around phrases. ' +
        '(2) For transitive verbs/phrasal verbs (like "pick up", "give up", "look after"), ALWAYS include a clear, natural object (e.g. "What do you usually pick up on your way home?" or "Who do you pick up from school?") — NEVER leave a transitive verb hanging without an object like "When do you usually pick up?". ' +
        '(3) Put the English question in "promptEn", its exact natural Vietnamese translation (matching the intended meaning of the word) in "translationVi", and set "promptVi" to "".',
      sentence:
        'Write ONE short, clear everyday English prompt (6–12 words) asking to write a sentence using the target word about a concrete familiar topic. Put it in "promptEn", its Vietnamese translation in "translationVi", and set "promptVi" to "".',
      translate:
        'Write ONE short, natural everyday Vietnamese sentence (max 15 words) whose English translation naturally uses the target word. Put ONLY that Vietnamese sentence in "promptVi", and set "promptEn" and "translationVi" to "".',
      context_fill:
        'Write ONE simple, natural everyday English sentence with a single blank "_______" where the target word (or its inflected form) fits. Put it in "promptEn", its Vietnamese translation (with "___" for the blank) in "translationVi", and set "promptVi" to "".'
    }[actualType] || '';

    const prompt =
      'Create ONE simple, complete, unambiguous everyday English practice question for a Vietnamese learner.\n' +
      'Target: "' + word.word + '" (' + (word.pos || 'word/phrase') + ') = "' + word.meaning + '"\n' +
      'Level: ' + level + ' (use plain, easy-to-understand everyday words)\n' +
      'Task (' + actualType + '): ' + typeInstruction + '\n' +
      'Seed: ' + Math.floor(Math.random() * 100000) + '\n' +
      'Return ONLY raw valid JSON (no markdown fences):\n' +
      '{"promptEn":"","promptVi":"","translationVi":"Exact natural Vietnamese translation of promptEn","hint":"1 short Vietnamese tip","sampleAnswer":"1 short natural English answer"}';

    try {
      const data = await global.VocabExtractor.callAiTextJson(prompt, {
        temperature: 0.75,
        timeoutMs: hasAiKeyConfigured() ? 10000 : 5000
      });
      const cleanEn = actualType === 'translate' ? '' : stripVerbosePromptSuffix(data.promptEn || '');
      const cleanVi = actualType === 'translate' ? String(data.promptVi || '').trim() : '';
      const looksRobotic =
        cleanEn &&
        (/(?:connected to your daily life|appear in your daily life|care about "|role does ")/i.test(cleanEn) ||
          /\b(?:pick|give|take|put|turn|bring|set|make|fill|hand|clean|throw|cut)\s+(?:up|down|off|on|out|in|away|over)\?$/i.test(cleanEn));
      if ((!cleanEn && !cleanVi) || looksRobotic) {
        return buildOfflineRandomQuestion(word, actualType);
      }
      return {
        actualType,
        typeLabel: actualType === 'translate' ? 'Dịch Việt → Anh' : actualType === 'context_fill' ? 'Điền từ' : 'Hỏi đáp SVO',
        promptEn: cleanEn,
        promptVi: cleanVi,
        translationVi: actualType === 'translate' ? '' : String(data.translationVi || '').trim(),
        svoFrame: buildOfflineSvoFrame(word),
        hint: String(data.hint || ('Khung SVO: ' + buildOfflineSvoFrame(word))),
        sampleAnswer: String(data.sampleAnswer || word.example || ''),
        generatedByAi: true
      };
    } catch (_) {
      return buildOfflineRandomQuestion(word, actualType);
    }
  }

  // ---- Local English Linguistic & SVO Reasoning Engine (fallback when cloud AI is offline/throttled) ----
  let cachedLocalGrammarTables = null;
  function getLocalGrammarTables() {
    if (cachedLocalGrammarTables) return cachedLocalGrammarTables;
    const verbSet = new Set([
      'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
      'do', 'does', 'did', 'done', 'doing',
      'have', 'has', 'had', 'having',
      'will', 'would', 'can', 'could', 'should', 'shall', 'may', 'might', 'must',
      'don\'t', 'doesn\'t', 'didn\'t', 'won\'t', 'can\'t', 'cannot', 'couldn\'t', 'shouldn\'t', 'wouldn\'t',
      'haven\'t', 'hasn\'t', 'hadn\'t', 'isn\'t', 'aren\'t', 'wasn\'t', 'weren\'t'
    ]);
    const v2ToV1 = {};
    const v2NeqV3 = {};

    const commonRegular = [
      'like', 'love', 'hate', 'want', 'need', 'help', 'care', 'live', 'work', 'study', 'play', 'use',
      'visit', 'enjoy', 'share', 'support', 'gather', 'celebrate', 'talk', 'learn', 'practice', 'believe',
      'seem', 'look', 'stay', 'try', 'start', 'finish', 'watch', 'listen', 'travel', 'cook', 'clean',
      'call', 'ask', 'answer', 'explain', 'remember', 'happen', 'exist', 'include', 'create', 'protect',
      'respect', 'connect', 'matter', 'prefer', 'hope', 'plan', 'decide', 'agree', 'disagree', 'depend',
      'improve', 'develop', 'affect', 'cause', 'solve', 'allow', 'encourage', 'provide', 'offer', 'value',
      'trust', 'miss', 'open', 'close', 'change', 'move', 'walk', 'wait', 'follow', 'join', 'prepare',
      'check', 'save', 'waste', 'reduce', 'increase', 'avoid', 'accept', 'refuse', 'expect', 'imagine',
      'consider', 'compare', 'suggest', 'recommend', 'require', 'contain', 'produce', 'continue', 'remain',
      'appear', 'disappear', 'belong', 'consist', 'focus', 'rely', 'contribute', 'participate', 'communicate',
      'express', 'achieve', 'reach', 'return', 'arrive', 'visit', 'invite', 'thank', 'wish', 'appreciate',
      'admire', 'blame', 'carry', 'clean', 'climb', 'collect', 'complete', 'control', 'copy', 'count',
      'cover', 'cry', 'dance', 'deliver', 'describe', 'design', 'destroy', 'discover', 'discuss', 'divide',
      'drop', 'earn', 'enter', 'exercise', 'experience', 'face', 'fail', 'fill', 'fix', 'form', 'gain',
      'guess', 'handle', 'hurry', 'identify', 'influence', 'inform', 'introduce', 'invest', 'laugh', 'lift',
      'limit', 'manage', 'mark', 'match', 'measure', 'mention', 'notice', 'observe', 'obtain', 'occur',
      'order', 'organize', 'own', 'pack', 'paint', 'pass', 'perform', 'pick', 'point', 'pour', 'praise',
      'predict', 'present', 'press', 'prevent', 'print', 'promise', 'prove', 'pull', 'push', 'raise',
      'realize', 'receive', 'recognize', 'record', 'reflect', 'refuse', 'regret', 'relax', 'release', 'remove',
      'rent', 'repair', 'repeat', 'replace', 'reply', 'report', 'represent', 'request', 'research', 'respond',
      'rest', 'result', 'review', 'risk', 'roll', 'rush', 'satisfy', 'search', 'select', 'separate', 'serve',
      'settle', 'shout', 'sign', 'smile', 'smoke', 'sound', 'stare', 'step', 'stop', 'store', 'stretch',
      'succeed', 'suffer', 'suit', 'supply', 'suppose', 'surprise', 'survive', 'switch', 'taste', 'tend',
      'test', 'tie', 'touch', 'train', 'transfer', 'translate', 'treat', 'turn', 'type', 'unite', 'update',
      'view', 'vote', 'warn', 'wash', 'wonder', 'worry'
    ];

    commonRegular.forEach((v) => {
      verbSet.add(v);
      verbSet.add(v.endsWith('y') && !/[aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : /(?:s|sh|ch|x|z|o)$/.test(v) ? v + 'es' : v + 's');
      verbSet.add(v.endsWith('e') ? v + 'd' : v.endsWith('y') && !/[aeiou]y$/.test(v) ? v.slice(0, -1) + 'ied' : v + 'ed');
      verbSet.add(v.endsWith('e') && !v.endsWith('ee') ? v.slice(0, -1) + 'ing' : v + 'ing');
    });

    if (global.VocabGrammar && Array.isArray(global.VocabGrammar.IRREGULAR_VERBS)) {
      global.VocabGrammar.IRREGULAR_VERBS.forEach((row) => {
        const v1 = String(row[0] || '').toLowerCase();
        const v2List = String(row[1] || '').toLowerCase().split('/');
        const v3List = String(row[2] || '').toLowerCase().split('/');
        if (v1) {
          verbSet.add(v1);
          verbSet.add(v1.endsWith('y') && !/[aeiou]y$/.test(v1) ? v1.slice(0, -1) + 'ies' : /(?:s|sh|ch|x|z|o)$/.test(v1) ? v1 + 'es' : v1 + 's');
          verbSet.add(v1.endsWith('e') && !v1.endsWith('ee') ? v1.slice(0, -1) + 'ing' : v1 + 'ing');
        }
        v2List.forEach((v2) => {
          if (!v2) return;
          verbSet.add(v2);
          if (v2 !== v1 && !v3List.includes(v2)) {
            v2NeqV3[v2] = { v1, v3: v3List[0] };
          }
          if (v2 !== v1) {
            v2ToV1[v2] = v1;
          }
        });
        v3List.forEach((v3) => {
          if (v3) verbSet.add(v3);
        });
      });
    }

    const participialAdjs = new Set([
      'extended', 'married', 'excited', 'interested', 'tired', 'bored', 'worried', 'crowded', 'polluted',
      'educated', 'experienced', 'talented', 'advanced', 'detailed', 'balanced', 'related', 'united',
      'limited', 'fixed', 'closed', 'broken', 'frozen', 'written', 'spoken', 'known', 'interesting',
      'amazing', 'exciting', 'boring', 'tiring', 'surprising', 'growing', 'living', 'developing', 'modern'
    ]);

    const strictTransitive = new Set([
      'like', 'likes', 'liked', 'love', 'loves', 'loved', 'want', 'wants', 'wanted',
      'need', 'needs', 'needed', 'have', 'has', 'had', 'make', 'makes', 'made',
      'take', 'takes', 'took', 'give', 'gives', 'gave', 'use', 'uses', 'used',
      'enjoy', 'enjoys', 'enjoyed', 'support', 'supports', 'supported', 'visit', 'visits', 'visited',
      'respect', 'respects', 'respected', 'value', 'values', 'valued', 'bring', 'brings', 'brought',
      'buy', 'buys', 'bought', 'find', 'finds', 'found', 'create', 'creates', 'created'
    ]);

    cachedLocalGrammarTables = { verbSet, v2ToV1, v2NeqV3, participialAdjs, strictTransitive };
    return cachedLocalGrammarTables;
  }

  function matchTargetWordInAnswer(normAns, rawWord) {
    const cleanW = normalizeAnswer(rawWord);
    if (!cleanW) return false;
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const variants = new Set([cleanW]);

    const parts = cleanW.split(/\s+/).filter(Boolean);
    if (parts.length > 1) {
      const last = parts[parts.length - 1];
      const prefix = parts.slice(0, -1).join(' ') + ' ';
      const first = parts[0];
      const suffix = ' ' + parts.slice(1).join(' ');
      // Pluralize last noun (e.g. extended family -> extended families)
      variants.add(prefix + last + 's');
      variants.add(prefix + last + 'es');
      if (last.endsWith('y') && last.length > 2) variants.add(prefix + last.slice(0, -1) + 'ies');
      // Inflect first verb in phrasal verb (e.g. take care -> takes/took/taking care)
      variants.add(first + 's' + suffix);
      variants.add(first + 'ed' + suffix);
      variants.add(first + 'ing' + suffix);
      if (first.endsWith('e')) variants.add(first.slice(0, -1) + 'ing' + suffix);
      if (global.VocabGrammar && Array.isArray(global.VocabGrammar.IRREGULAR_VERBS)) {
        global.VocabGrammar.IRREGULAR_VERBS.forEach((row) => {
          if (String(row[0] || '').toLowerCase() === first) {
            String(row[1] || '').toLowerCase().split('/').forEach((v2) => variants.add(v2 + suffix));
            String(row[2] || '').toLowerCase().split('/').forEach((v3) => variants.add(v3 + suffix));
          }
        });
      }
    } else {
      variants.add(cleanW + 's');
      variants.add(cleanW + 'es');
      variants.add(cleanW + 'ed');
      variants.add(cleanW + 'd');
      variants.add(cleanW + 'ing');
      if (cleanW.endsWith('e') && cleanW.length > 2) variants.add(cleanW.slice(0, -1) + 'ing');
      if (cleanW.endsWith('y') && cleanW.length > 2) {
        variants.add(cleanW.slice(0, -1) + 'ies');
        variants.add(cleanW.slice(0, -1) + 'ied');
      }
      if (global.VocabGrammar && Array.isArray(global.VocabGrammar.IRREGULAR_VERBS)) {
        global.VocabGrammar.IRREGULAR_VERBS.forEach((row) => {
          const allForms = [row[0], ...String(row[1] || '').split('/'), ...String(row[2] || '').split('/')]
            .map((x) => String(x || '').toLowerCase());
          if (allForms.includes(cleanW)) {
            allForms.forEach((f) => { if (f) variants.add(f); });
          }
        });
      }
    }

    for (const v of variants) {
      if (new RegExp('(?:^|\\s)' + esc(v) + '(?:$|\\s)', 'i').test(normAns)) return true;
    }
    return false;
  }

  function evaluateAnswerOffline(question, word, userAnswer, webEvidence) {
    const cleanAns = String(userAnswer || '').trim();
    const normAns = normalizeAnswer(cleanAns);
    const isCommonFaq = Boolean(question && question.isCommonFaq);
    const usedTarget = isCommonFaq ? true : matchTargetWordInAnswer(normAns, word ? word.word : '');
    const alphaTokens = cleanAns.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) || [];
    const lowerTokens = alphaTokens.map((t) => t.toLowerCase());

    const makeResult = (opts) => ({
      isCorrect: Boolean(opts.isCorrect),
      unverified: Boolean(opts.unverified),
      score: opts.score === null || typeof opts.score === 'undefined' ? null : Math.round(Math.max(0, Math.min(10, opts.score)) * 10) / 10,
      verdict: opts.verdict || '',
      usedTargetWord: usedTarget,
      svoValid: Boolean(opts.svoValid),
      svoBreakdown: opts.svoBreakdown || '',
      aiReasoning: opts.aiReasoning || '',
      grammarFeedback: opts.grammarFeedback || '',
      vocabularyFeedback: opts.vocabularyFeedback || '',
      correctedSentence: opts.correctedSentence || '',
      naturalUpgrade: '',
      webSearchUsed: false,
      thinkingUsed: false,
      engineLabel: 'Kiểm tra cục bộ',
      webSearchQueries: [],
      webSources: (webEvidence && webEvidence.sources) || [],
      gradedByAi: false
    });

    // 1. Reject Vietnamese diacritics
    if (/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(cleanAns)) {
      return makeResult({
        isCorrect: false,
        score: 0,
        verdict: 'Chưa đúng (Nhập tiếng Việt)',
        svoValid: false,
        aiReasoning: 'Bạn đang nhập câu trả lời có dấu tiếng Việt. Hãy viết câu trả lời bằng tiếng Anh.'
      });
    }

    // 2. Reject empty / gibberish
    if (!alphaTokens.length) {
      return makeResult({
        isCorrect: false,
        score: 0,
        verdict: 'Chưa đúng',
        svoValid: false,
        aiReasoning: 'Câu trả lời không chứa từ tiếng Anh hợp lệ.'
      });
    }

    const gibberishTokens = lowerTokens.filter((t) => {
      const bare = t.replace(/'/g, '');
      if (/(.)\1{3,}/.test(bare)) return true;
      if (bare.length >= 4 && !/[aeiouy]/.test(bare)) return true;
      return false;
    });
    if (gibberishTokens.length / lowerTokens.length > 0.3) {
      return makeResult({
        isCorrect: false,
        score: 1,
        verdict: 'Chưa đúng (Từ vô nghĩa)',
        svoValid: false,
        aiReasoning: 'Phát hiện chuỗi ký tự không phải từ tiếng Anh hợp lệ (' + gibberishTokens.slice(0, 3).join(', ') + ').'
      });
    }

    // 3. Reject verbatim copy of the prompt
    if (question.promptEn && question.actualType !== 'context_fill') {
      const qTokens = (question.promptEn.match(/[A-Za-z]+/g) || []).map((t) => t.toLowerCase());
      if (qTokens.length >= 5 && lowerTokens.length >= 4) {
        const qSet = new Set(qTokens);
        const overlap = lowerTokens.filter((t) => qSet.has(t)).length / lowerTokens.length;
        const lenRatio = Math.min(lowerTokens.length, qTokens.length) / Math.max(lowerTokens.length, qTokens.length);
        if (overlap >= 0.85 && lenRatio >= 0.8) {
          return makeResult({
            isCorrect: false,
            score: 1.5,
            verdict: 'Chưa đúng (Chép lại câu hỏi)',
            svoValid: false,
            aiReasoning: 'Bạn đang chép lại gần như nguyên văn câu hỏi thay vì tự diễn đạt câu trả lời.'
          });
        }
      }
    }

    // 4. Short fill-in-the-blank answer for context_fill
    if (question.actualType === 'context_fill' && lowerTokens.length <= 3) {
      return makeResult({
        isCorrect: usedTarget,
        score: usedTarget ? 9 : 2,
        verdict: usedTarget ? 'Đúng!' : 'Chưa đúng từ cần điền',
        svoValid: usedTarget,
        aiReasoning: usedTarget
          ? 'Bạn đã điền đúng dạng của từ "' + word.word + '" vào chỗ trống.'
          : 'Từ bạn điền chưa khớp với "' + word.word + '" (' + word.meaning + ').'
      });
    }

    // 5. Real Clause SVO Parsing
    const tables = getLocalGrammarTables();
    const firstClauseRaw = cleanAns.split(/[.!?;]/)[0] || cleanAns;
    const rawClauseTokens = firstClauseRaw.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) || alphaTokens;

    // Expand common leading Subject+Verb contractions (I'm -> I am, They're -> They are...)
    const contractionMap = {
      "i'm": ['I', 'am'], "you're": ['You', 'are'], "we're": ['We', 'are'], "they're": ['They', 'are'],
      "he's": ['He', 'is'], "she's": ['She', 'is'], "it's": ['It', 'is'], "that's": ['That', 'is'],
      "there's": ['There', 'is'], "i've": ['I', 'have'], "you've": ['You', 'have'], "we've": ['We', 'have'],
      "they've": ['They', 'have'], "i'll": ['I', 'will'], "you'll": ['You', 'will'], "we'll": ['We', 'will'],
      "they'll": ['They', 'will'], "he'll": ['He', 'will'], "she'll": ['She', 'will'], "it'll": ['It', 'will'],
      "i'd": ['I', 'would'], "we'd": ['We', 'would'], "they'd": ['They', 'would']
    };
    const clauseTokens = [];
    rawClauseTokens.forEach((tok) => {
      const exp = contractionMap[tok.toLowerCase()];
      if (exp) {
        clauseTokens.push(exp[0], exp[1]);
      } else {
        clauseTokens.push(tok);
      }
    });
    const clauseLower = clauseTokens.map((t) => t.toLowerCase());

    // Identify indices belonging to non-verb target phrase (e.g. "extended" in "extended family" is NOT main verb)
    const protectedTargetIdx = new Set();
    if (!isCommonFaq && word && word.pos !== 'v') {
      const targetParts = normalizeAnswer(word.word).split(/\s+/).filter(Boolean);
      if (targetParts.length > 1) {
        for (let i = 0; i <= clauseLower.length - targetParts.length; i++) {
          if (clauseLower[i] === targetParts[0]) {
            for (let k = 0; k < targetParts.length; k++) protectedTargetIdx.add(i + k);
          }
        }
      }
    }

    const extraVerbSet = new Set(tables.verbSet);
    if (!isCommonFaq && word && word.pos === 'v') {
      const baseV = normalizeAnswer(word.word).split(/\s+/)[0];
      if (baseV) {
        extraVerbSet.add(baseV);
        extraVerbSet.add(baseV + 's');
        extraVerbSet.add(baseV + 'es');
        extraVerbSet.add(baseV + 'ed');
        extraVerbSet.add(baseV + 'ing');
      }
    }

    const auxModals = new Set([
      'am', 'is', 'are', 'was', 'were', 'do', 'does', 'did', 'have', 'has', 'had',
      'will', 'would', 'can', 'could', 'should', 'shall', 'may', 'might', 'must',
      "don't", "doesn't", "didn't", "won't", "can't", 'cannot', "couldn't", "shouldn't", "wouldn't",
      "haven't", "hasn't", "hadn't", "isn't", "aren't", "wasn't", "weren't"
    ]);
    const freqAdverbs = new Set(['not', 'always', 'often', 'usually', 'sometimes', 'never', 'really', 'also', 'still', 'just', 'already', 'ever']);

    let verbStart = -1;
    let verbEnd = -1;
    for (let i = 0; i < clauseLower.length; i++) {
      if (protectedTargetIdx.has(i)) continue;
      const tok = clauseLower[i];
      if (auxModals.has(tok) || extraVerbSet.has(tok)) {
        verbStart = i;
        verbEnd = i;
        break;
      }
      // Heuristic for regular verbs not in dictionary (only after a subject token)
      if (i > 0 && !tables.participialAdjs.has(tok) && /^[a-z]{3,}(?:ed|ize|ise|ify)$/.test(tok)) {
        verbStart = i;
        verbEnd = i;
        break;
      }
    }

    // Expand verb phrase if auxiliary + adverb + main verb (e.g. "often gather", "can really help")
    if (verbStart >= 0) {
      let cur = verbEnd + 1;
      while (cur < clauseLower.length && freqAdverbs.has(clauseLower[cur])) {
        cur++;
      }
      if (cur < clauseLower.length && auxModals.has(clauseLower[verbStart]) && !protectedTargetIdx.has(cur)) {
        const nextTok = clauseLower[cur];
        if (extraVerbSet.has(nextTok) || (!tables.participialAdjs.has(nextTok) && /^[a-z]{3,}(?:ed|ing)$/.test(nextTok))) {
          verbEnd = cur;
        }
      }
    }

    const subjTokens = verbStart > 0 ? clauseTokens.slice(0, verbStart) : [];
    const verbTokens = verbStart >= 0 ? clauseTokens.slice(verbStart, verbEnd + 1) : [];
    const objTokens = verbStart >= 0 ? clauseTokens.slice(verbEnd + 1) : [];

    const hasSubject = subjTokens.length > 0;
    const hasVerb = verbTokens.length > 0;
    const mainVerbLower = verbTokens.length ? verbTokens[verbTokens.length - 1].toLowerCase() : '';
    const missingObject = hasVerb && objTokens.length === 0 && tables.strictTransitive.has(mainVerbLower);
    const svoValid = hasSubject && hasVerb && !missingObject;

    // 6. Real Grammar Error Checks
    const grammarErrors = [];
    const minorNotes = [];
    const fullLower = ' ' + cleanAns.toLowerCase() + ' ';

    // Subject-verb agreement
    if (/\bi\s+(is|are|has|does|doesn't)\b/.test(fullLower)) {
      grammarErrors.push('Chia động từ sai với "I" (dùng I am / I have / I do / I don\'t).');
    }
    if (/\b(he|she|it)\s+(are|were|have|don't)\b/.test(fullLower)) {
      grammarErrors.push('Chia động từ sai với ngôi thứ 3 số ít He/She/It (dùng is / was / has / doesn\'t).');
    }
    if (/\b(they|we|you|people)\s+(is|was|has|doesn't)\b/.test(fullLower)) {
      grammarErrors.push('Chia động từ sai với chủ ngữ số nhiều They/We/You/People (dùng are / were / have / don\'t).');
    }

    // Modal / Aux + V2 or V-ed
    const auxVerbRe = /\b(did|didn't|does|doesn't|don't|will|won't|can|can't|cannot|should|shouldn't|must|would|could|might|may)\s+([a-z]+)\b/gi;
    let mAux;
    while ((mAux = auxVerbRe.exec(cleanAns)) !== null) {
      const auxW = mAux[1];
      const nextW = mAux[2].toLowerCase();
      if (tables.v2ToV1[nextW]) {
        grammarErrors.push('Sau "' + auxW + '" phải dùng động từ nguyên mẫu V1: sửa "' + auxW + ' ' + mAux[2] + '" → "' + auxW + ' ' + tables.v2ToV1[nextW] + '".');
      } else if (nextW.endsWith('ed') && nextW.length > 4 && !tables.participialAdjs.has(nextW)) {
        grammarErrors.push('Sau "' + auxW + '" không chia quá khứ "-ed" ở "' + mAux[2] + '", hãy đưa về nguyên mẫu V1.');
      }
    }

    // Modal + "to"
    const modalToMatch = cleanAns.match(/\b(can|could|will|would|should|must|might|may)\s+to\s+([a-z]+)\b/i);
    if (modalToMatch) {
      grammarErrors.push('Sau động từ khuyết thiếu "' + modalToMatch[1] + '" không dùng "to" (sửa thành "' + modalToMatch[1] + ' ' + modalToMatch[2] + '").');
    }

    // Perfect have/has/had + V2 (when V2 != V3)
    const perfRe = /\b(have|has|had)\s+([a-z]+)\b/gi;
    let mPerf;
    while ((mPerf = perfRe.exec(cleanAns)) !== null) {
      const pNext = mPerf[2].toLowerCase();
      if (tables.v2NeqV3[pNext]) {
        grammarErrors.push('Sau "' + mPerf[1] + '" phải dùng V3: sửa "' + mPerf[1] + ' ' + mPerf[2] + '" → "' + mPerf[1] + ' ' + tables.v2NeqV3[pNext].v3 + '".');
      }
    }

    // Missing linking verb "be" before very/so/really + adj (when no verb detected)
    if (!hasVerb && /\b(i|he|she|it|we|they|you)\s+(very|so|really|too|quite)\s+[a-z]+\b/i.test(cleanAns)) {
      grammarErrors.push('Thiếu động từ to-be (am / is / are) đứng trước tính từ.');
    }

    // a / an article check
    const aVowel = cleanAns.match(/\ba\s+([aeiou][a-z]+)\b/i);
    if (aVowel && !/^(?:uni|use|usa|user|unit|eu|one|once)/i.test(aVowel[1])) {
      grammarErrors.push('Dùng mạo từ "an" trước nguyên âm: sửa "a ' + aVowel[1] + '" → "an ' + aVowel[1] + '".');
    }
    const anCons = cleanAns.match(/\ban\s+([bcdfgjklmnpqrstvwxyz][a-z]+)\b/i);
    if (anCons && !/^(?:hour|honest|honor|honour|heir)/i.test(anCons[1])) {
      grammarErrors.push('Dùng mạo từ "a" trước phụ âm: sửa "an ' + anCons[1] + '" → "a ' + anCons[1] + '".');
    }

    // There is/are mismatch
    if (/\bthere\s+is\s+(many|two|three|four|five|several)\b/i.test(cleanAns)) {
      grammarErrors.push('Với danh từ số nhiều hãy dùng "There are" thay vì "There is".');
    }
    if (/\bthere\s+are\s+(?:a|an)\s+/i.test(cleanAns)) {
      grammarErrors.push('Với danh từ số ít "a/an" hãy dùng "There is" thay vì "There are".');
    }

    // Duplicate word
    const dupWord = cleanAns.match(/\b([a-z]{2,})\s+\1\b/i);
    if (dupWord) {
      grammarErrors.push('Bị lặp từ "' + dupWord[1] + ' ' + dupWord[1] + '".');
    }

    // Past-time question tense check
    if (question.promptEn && /\b(?:when was|when did|last time|yesterday)\b/i.test(question.promptEn)) {
      const hasPastMarker = lowerTokens.some(
        (t) =>
          t === 'was' || t === 'were' || t === 'did' || t === "didn't" || t === 'had' || t === "hadn't" ||
          t === 'used' || t === 'spelt' || t === 'learnt' || t === 'dreamt' ||
          Boolean(tables.v2ToV1[t]) ||
          (/^[a-z]{3,}ed$/.test(t) && !tables.participialAdjs.has(t))
      );
      if (!hasPastMarker) {
        grammarErrors.push('Câu hỏi đang hỏi về quá khứ, bạn cần chia động từ ở thì Quá khứ đơn (V2/V-ed).');
      }
    }

    // Common unnatural Vietnamese-to-English time expressions
    if (/\b(?:in before|before time|in yesterday|in last\s+\w+)\b/i.test(cleanAns)) {
      grammarErrors.push('Cụm chỉ thời gian chưa tự nhiên trong tiếng Anh (không dùng "in before / before time / in yesterday", hãy dùng "before", "earlier", "yesterday", "last week"...).');
    }

    // Lowercase standalone "i"
    if (/(?:^|\s)i(?:\s|$|[.,!?])/.test(cleanAns)) {
      minorNotes.push('Đại từ "I" trong tiếng Anh luôn viết hoa.');
    }

    // 7. Honest Local Check (NEVER falsely claim "9.5/10 Đúng!" without real AI semantic verification)
    let score = 10;
    const reasons = [];

    if (!usedTarget) {
      score -= 3.5;
      reasons.push('Chưa sử dụng từ khóa "' + word.word + '".');
    }
    if (!hasVerb) {
      score -= 4;
      reasons.push('Thiếu Động từ (V) chính trong câu.');
    } else if (!hasSubject) {
      score -= 3;
      reasons.push('Thiếu Chủ ngữ (S) đứng trước động từ "' + verbTokens.join(' ') + '".');
    } else if (missingObject) {
      score -= 2;
      reasons.push('Động từ "' + verbTokens.join(' ') + '" cần có Tân ngữ (O) đi kèm phía sau.');
    }
    if (clauseTokens.length < 3) {
      score -= 2.5;
      reasons.push('Câu còn quá ngắn (' + clauseTokens.length + ' từ), chưa thành câu hoàn chỉnh.');
    }
    if (grammarErrors.length) {
      score -= Math.min(5, grammarErrors.length * 2.5);
    }
    if (minorNotes.length) {
      score -= 0.5;
    }

    score = Math.max(0, Math.min(10, Math.round(score * 2) / 2));
    const hasHardError = !usedTarget || !svoValid || grammarErrors.length > 0 || clauseTokens.length < 3;

    const svoBreakdown = hasVerb
      ? 'S = "' + (subjTokens.join(' ') || '(thiếu)') + '" · V = "' + verbTokens.join(' ') + '"' +
        (objTokens.length ? ' · O/C = "' + objTokens.join(' ') + '"' : ' · O/C = (trống)')
      : 'Chưa nhận diện được Động từ (V) chính trong câu.';

    if (hasHardError) {
      const allIssues = reasons.concat(grammarErrors).concat(minorNotes);
      return makeResult({
        isCorrect: false,
        unverified: false,
        score: Math.min(5.5, score),
        verdict: 'Phát hiện lỗi cơ bản',
        svoValid,
        svoBreakdown,
        aiReasoning: allIssues.join(' ') + ' (AI miễn phí đang tạm bận — bấm "Thử chấm lại bằng AI" để AI sửa câu chuẩn đầy đủ.)',
        grammarFeedback: '',
        vocabularyFeedback: '',
        correctedSentence: ''
      });
    }

    // Do NOT falsely mark as "Đúng" without real AI semantic checking!
    return makeResult({
      isCorrect: false,
      unverified: true,
      score: null,
      verdict: 'AI tạm bận · Chưa chấm được ngữ nghĩa',
      svoValid,
      svoBreakdown,
      aiReasoning:
        'Máy chủ AI miễn phí đang tạm quá tải nên chưa thể suy luận ngữ nghĩa & độ tự nhiên của câu trả lời.' +
        (minorNotes.length ? ' Lưu ý nhanh: ' + minorNotes.join(' ') : '') +
        ' Hãy bấm "Thử chấm lại bằng AI" sau vài giây, hoặc dán Gemini API Key miễn phí trong ⚙️ Cài đặt để chấm cực chuẩn không giới hạn.',
      grammarFeedback: '',
      vocabularyFeedback: '',
      correctedSentence: ''
    });
  }

  async function evaluateAnswerWithAI(question, word, userAnswer, level, useWebSearch) {
    const isCommonFaq = Boolean(question && question.isCommonFaq);
    // Run web dictionary lookup in parallel so it NEVER delays AI grading
    const evidencePromise =
      !isCommonFaq && word && word.word && global.VocabExtractor && global.VocabExtractor.fetchWebWordEvidence
        ? global.VocabExtractor.fetchWebWordEvidence(word.word).catch(() => ({ summary: '', sources: [] }))
        : Promise.resolve({ summary: '', sources: [] });

    const getEvidenceQuick = async () => {
      try {
        return await Promise.race([
          evidencePromise,
          new Promise((resolve) => setTimeout(() => resolve({ summary: '', sources: [] }), 450))
        ]);
      } catch (_) {
        return { summary: '', sources: [] };
      }
    };

    if (!global.VocabExtractor || !global.VocabExtractor.callAiTextJsonDetailed) {
      return evaluateAnswerOffline(question, word, userAnswer, await getEvidenceQuick());
    }

    const questionText = question.promptEn || question.promptVi || '';
    const prompt = isCommonFaq
      ? 'You are a strict, helpful English teacher grading a Vietnamese learner\'s SVO answer to a common everyday English conversation question.\n' +
        'Conversation topic: ' + (question.topicVi || 'Everyday English') + ' (level ' + level + ')\n' +
        'Question: ' + questionText + '\n' +
        'Learner answer: "' + userAnswer + '"\n\n' +
        'Reason carefully and honestly to decide if the learner\'s answer is RIGHT or WRONG:\n' +
        '1. Relevance & Meaning: Does it directly, logically answer the conversation question in English (not gibberish, not Vietnamese, not copying the question)?\n' +
        '2. SVO & Grammar: Identify S, V, O/C. Check tense, irregular verbs, subject-verb agreement, articles, prepositions, word order, and spelling.\n' +
        '3. Be honest: mark "isCorrect": true ONLY if the sentence makes sense, answers the question appropriately, has valid English grammar/SVO, and scores >= 6/10; otherwise false.\n' +
        'Keep every Vietnamese feedback field concise (1–2 crisp sentences, no filler).\n' +
        'Return ONLY a raw valid JSON object (no markdown fences) with exact keys:\n' +
        '{\n' +
        '  "isCorrect": true or false,\n' +
        '  "score": number from 0 to 10,\n' +
        '  "verdict": "Short Vietnamese verdict e.g. Xuất sắc / Đúng / Có lỗi ngữ pháp / Chưa đúng",\n' +
        '  "usedTargetWord": true,\n' +
        '  "svoValid": true or false,\n' +
        '  "svoBreakdown": "Concise S = ... · V = ... · O = ... analysis in Vietnamese",\n' +
        '  "aiReasoning": "Clear, direct Vietnamese reasoning explaining WHY the answer is right or wrong (mention specific grammar/meaning errors if any)",\n' +
        '  "grammarFeedback": "Short Vietnamese note on grammar/spelling errors ONLY if not already covered, else empty string",\n' +
        '  "correctedSentence": "The learner\'s answer corrected into clean accurate English",\n' +
        '  "correctedVi": "Natural Vietnamese translation of correctedSentence",\n' +
        '  "naturalUpgrade": "One more natural native-like alternative answer to this question (empty string if correctedSentence is already natural)",\n' +
        '  "upgradeVi": "Natural Vietnamese translation of naturalUpgrade (empty string if naturalUpgrade is empty)"\n' +
        '}'
      : 'You are a strict, accurate English teacher grading a Vietnamese learner\'s answer.\n' +
        'Target keyword: "' + word.word + '" (' + (word.pos || 'word') + ') — meaning: "' + word.meaning + '"\n' +
        'Question (' + question.actualType + ', level ' + level + '): ' + questionText + '\n' +
        'Learner answer: "' + userAnswer + '"\n\n' +
        'Reason carefully and honestly to decide if the learner\'s answer is RIGHT or WRONG:\n' +
        '1. Relevance & Meaning: Does it genuinely answer the question in English (not gibberish, not Vietnamese, not copying the question)?\n' +
        '2. SVO & Grammar: Identify S, V, O/C. Check tense, irregular verbs, subject-verb agreement, articles, prepositions, word order, and spelling.\n' +
        '3. Keyword: Did they use "' + word.word + '" (valid inflections accepted) accurately and naturally?\n' +
        '4. Be honest: mark "isCorrect": true ONLY if the sentence makes sense, answers the prompt, uses the keyword properly, has valid grammar/SVO, and scores >= 6/10; otherwise false.\n' +
        'Keep every Vietnamese feedback field concise (1–2 crisp sentences, no filler).\n' +
        'Return ONLY a raw valid JSON object (no markdown fences) with exact keys:\n' +
        '{\n' +
        '  "isCorrect": true or false,\n' +
        '  "score": number from 0 to 10,\n' +
        '  "verdict": "Short Vietnamese verdict e.g. Xuất sắc / Đúng / Có lỗi ngữ pháp / Chưa đúng",\n' +
        '  "usedTargetWord": true or false,\n' +
        '  "svoValid": true or false,\n' +
        '  "svoBreakdown": "Concise S = ... · V = ... · O = ... analysis in Vietnamese",\n' +
        '  "aiReasoning": "Clear, direct Vietnamese reasoning explaining WHY the answer is right or wrong (mention specific grammar/meaning errors if any)",\n' +
        '  "grammarFeedback": "Short Vietnamese note on grammar/spelling errors ONLY if not already covered, else empty string",\n' +
        '  "correctedSentence": "The learner\'s answer corrected into clean accurate English",\n' +
        '  "correctedVi": "Natural Vietnamese translation of correctedSentence",\n' +
        '  "naturalUpgrade": "One more natural native-like alternative (empty string if correctedSentence is already natural)",\n' +
        '  "upgradeVi": "Natural Vietnamese translation of naturalUpgrade (empty string if naturalUpgrade is empty)"\n' +
        '}';

    try {
      const detailed = await global.VocabExtractor.callAiTextJsonDetailed(prompt, {
        temperature: 0.15,
        useWebSearch: Boolean(useWebSearch),
        useThinking: true,
        timeoutMs: hasAiKeyConfigured() ? 16000 : 14000
      });
      const res = detailed.data || {};
      if (typeof res !== 'object' || Array.isArray(res) || (typeof res.score === 'undefined' && typeof res.isCorrect !== 'boolean' && !res.aiReasoning)) {
        throw new Error('AI response missing grading fields');
      }
      const scoreNum = Math.max(0, Math.min(10, Number(res.score) || 0));
      const webEvidence = await getEvidenceQuick();

      const combinedSources = [];
      const seenUri = new Set();
      (detailed.webSources || []).concat(webEvidence.sources || []).forEach((src) => {
        if (src && src.uri && !seenUri.has(src.uri)) {
          seenUri.add(src.uri);
          combinedSources.push(src);
        }
      });

      return {
        isCorrect: typeof res.isCorrect === 'boolean' ? res.isCorrect : scoreNum >= 6,
        score: Math.round(scoreNum * 10) / 10,
        verdict: String(res.verdict || (scoreNum >= 8 ? 'Xuất sắc!' : scoreNum >= 6 ? 'Đúng' : 'Chưa đúng')),
        usedTargetWord: Boolean(res.usedTargetWord),
        svoValid: typeof res.svoValid === 'boolean' ? res.svoValid : scoreNum >= 6,
        svoBreakdown: String(res.svoBreakdown || ''),
        aiReasoning: String(res.aiReasoning || ''),
        grammarFeedback: String(res.grammarFeedback || ''),
        vocabularyFeedback: '',
        correctedSentence: String(res.correctedSentence || '').trim(),
        correctedVi: String(res.correctedVi || '').trim(),
        naturalUpgrade: String(res.naturalUpgrade || ''),
        upgradeVi: String(res.upgradeVi || '').trim(),
        webSearchUsed: Boolean(detailed.webSearchUsed),
        thinkingUsed: Boolean(detailed.thinkingUsed),
        engineLabel: String(detailed.engineLabel || 'AI Suy luận'),
        webSearchQueries: detailed.webSearchQueries || [],
        webSources: combinedSources.slice(0, 5),
        gradedByAi: true
      };
    } catch (_) {
      return evaluateAnswerOffline(question, word, userAnswer, await getEvidenceQuick());
    }
  }

  function pickCommonFaqQuestion(session) {
    const allFaqs =
      global.VocabStarterData && Array.isArray(global.VocabStarterData.COMMON_FAQ_QUESTIONS)
        ? global.VocabStarterData.COMMON_FAQ_QUESTIONS
        : [];
    const topicId = (session && session.aiFaqTopic) || 'all';
    const filtered = topicId === 'all' ? allFaqs : allFaqs.filter((q) => q.topicId === topicId);
    const pool = filtered.length ? filtered : allFaqs;
    if (!pool.length) {
      return {
        actualType: 'common_faq',
        isCommonFaq: true,
        topicId: 'job',
        topicVi: 'Giao tiếp cơ bản',
        promptEn: 'What do you like doing in your spare time?',
        translationVi: 'Bạn thích làm gì trong thời gian rỗi?',
        hint: 'Gợi ý trả lời SVO: In my spare time, I enjoy + V-ing...',
        sampleAnswer: 'In my spare time, I enjoy reading books and listening to music.'
      };
    }
    if (!session.faqDeck || session.faqDeckTopic !== topicId || session.faqCursor >= session.faqDeck.length) {
      session.faqDeck = shuffle(pool);
      session.faqDeckTopic = topicId;
      session.faqCursor = 0;
    }
    const item = session.faqDeck[session.faqCursor++];
    return {
      actualType: 'common_faq',
      isCommonFaq: true,
      topicId: item.topicId,
      topicVi: item.topicVi,
      promptEn: item.en,
      translationVi: item.vi,
      hint: 'Gợi ý trả lời SVO: ' + item.hint,
      sampleAnswer: item.hint
    };
  }

  function prefetchNextAiQuestion(session, nextIdx) {
    // Only prefetch in background when user has a personal API key (saves anonymous free AI quota for grading!)
    if (!hasAiKeyConfigured()) return;
    if (!session || session.mode !== 'ai_coach' || nextIdx >= session.words.length) return;
    const reqType = session.aiQuestionType || 'svo_qa';
    if (reqType === 'common_faq') return;
    if (!session.aiQuestionCache) session.aiQuestionCache = new Map();
    const nextWord = session.words[nextIdx];
    const level = session.aiLevel || 'B1-B2';
    const key = nextWord.id + '|' + reqType + '|' + level;
    if (session.aiQuestionCache.has(key)) return;

    const actualType = pickAiQuestionType(reqType, session.lastAiActualType);
    const entry = { done: false, value: null, promise: null };
    entry.promise = generateAiCoachQuestion(nextWord, actualType, level, session.words)
      .then((q) => {
        entry.done = true;
        entry.value = q;
        return q;
      })
      .catch(() => {
        const fb = buildOfflineRandomQuestion(nextWord, actualType);
        entry.done = true;
        entry.value = fb;
        return fb;
      });
    session.aiQuestionCache.set(key, entry);
  }

  async function renderAiCoachQuestion(forceRegenerate) {
    const s = activeSession;
    if (!s || s.mode !== 'ai_coach') return;
    if (s.index >= s.words.length) return finishSession();

    try {
      const word = s.words[s.index];
      const reqType = s.aiQuestionType || 'svo_qa';
      const isCommonFaqMode = reqType === 'common_faq';
      const faqTopic = s.aiFaqTopic || 'all';
      const level = s.aiLevel || 'B1-B2';
      if (!s.aiQuestionCache) s.aiQuestionCache = new Map();
      const cacheKey = isCommonFaqMode
        ? ('faq|' + s.index + '|' + faqTopic)
        : (word.id + '|' + reqType + '|' + level);
      if (forceRegenerate) s.aiQuestionCache.delete(cacheKey);
      const cached = !forceRegenerate ? s.aiQuestionCache.get(cacheKey) : null;

      const actualType = isCommonFaqMode
        ? 'common_faq'
        : (cached && cached.value
          ? cached.value.actualType
          : pickAiQuestionType(reqType, forceRegenerate ? '' : s.lastAiActualType));
      s.lastAiActualType = actualType;
      s.answeredCurrent = false;
      s.aiBusy = true;

      updateHeaderProgress(s.index + 1, s.words.length, 'Đạt: ' + s.correctCount);

      const faqTopicsList =
        global.VocabStarterData && Array.isArray(global.VocabStarterData.COMMON_FAQ_TOPICS)
          ? global.VocabStarterData.COMMON_FAQ_TOPICS
          : [{ id: 'all', label: '💬 Tất cả chủ đề thường gặp' }];
      const faqCountTotal =
        global.VocabStarterData && Array.isArray(global.VocabStarterData.COMMON_FAQ_QUESTIONS)
          ? global.VocabStarterData.COMMON_FAQ_QUESTIONS.length
          : 0;

      const renderToolbarHtml = (disabled) =>
        '  <div class="ai-coach-toolbar">' +
        '    <select id="ai-qtype-select" class="select-control select-sm"' + (disabled ? ' disabled' : '') + '>' +
        '      <option value="svo_qa"' + (reqType === 'svo_qa' ? ' selected' : '') + '>🎯 Hỏi đáp từ vựng</option>' +
        '      <option value="common_faq"' + (reqType === 'common_faq' ? ' selected' : '') + '>💬 Câu hỏi thường gặp' + (faqCountTotal ? ' (' + faqCountTotal + ' câu)' : '') + '</option>' +
        '      <option value="random"' + (reqType === 'random' ? ' selected' : '') + '>🎲 Ngẫu nhiên</option>' +
        '      <option value="sentence"' + (reqType === 'sentence' ? ' selected' : '') + '>✍️ Đặt câu</option>' +
        '      <option value="translate"' + (reqType === 'translate' ? ' selected' : '') + '>🔄 Dịch Việt–Anh</option>' +
        '      <option value="context_fill"' + (reqType === 'context_fill' ? ' selected' : '') + '>🧩 Điền từ</option>' +
        '    </select>' +
        (isCommonFaqMode
          ? '    <select id="ai-faq-topic-select" class="select-control select-sm"' + (disabled ? ' disabled' : '') + '>' +
            faqTopicsList
              .map(
                (t) =>
                  '<option value="' + escapeHtml(t.id) + '"' + (faqTopic === t.id ? ' selected' : '') + '>' +
                  escapeHtml(t.label) +
                  '</option>'
              )
              .join('') +
            '    </select>'
          : '    <select id="ai-level-select" class="select-control select-sm"' + (disabled ? ' disabled' : '') + '>' +
            '      <option value="A2-B1"' + (level === 'A2-B1' ? ' selected' : '') + '>A2–B1</option>' +
            '      <option value="B1-B2"' + (level === 'B1-B2' ? ' selected' : '') + '>B1–B2</option>' +
            '      <option value="C1"' + (level === 'C1' ? ' selected' : '') + '>IELTS C1</option>' +
            '    </select>') +
        '    <button type="button" class="btn btn-secondary btn-sm" id="btn-ai-regen"' + (disabled ? ' disabled' : '') + '>🎲 Đổi câu</button>' +
        '  </div>';

      let question;
      if (isCommonFaqMode) {
        if (cached && cached.done && cached.value) {
          question = cached.value;
        } else {
          question = pickCommonFaqQuestion(s);
          s.aiQuestionCache.set(cacheKey, { done: true, value: question, promise: null });
        }
      } else if (cached && cached.done && cached.value) {
        // Instant 0ms load from background prefetch!
        question = cached.value;
      } else {
        const loadingMiniHtml =
          '  <div class="ai-keyword-mini">' +
          '    <span>Từ khóa: <strong>' + escapeHtml(word.word) + '</strong>' +
          (word.meaning ? ' · ' + escapeHtml(word.meaning) : '') + '</span>' +
          '    <button type="button" class="mini-btn" id="btn-ai-speak-word" title="Nghe phát âm từ khóa">🔊</button>' +
          '  </div>';
        s.dom.bodyEl.innerHTML =
          '<div class="quiz-prompt-card">' +
          renderToolbarHtml(true) +
          '  <div class="ai-question-box ai-question-minimal">' +
          loadingMiniHtml +
          '    <div class="ai-loading-box" style="padding:14px 0">' +
          '      <div class="ai-spinner"></div>' +
          '      <span>Đang tạo câu hỏi...</span>' +
          '    </div>' +
          '  </div>' +
          '</div>';

        question = cached && cached.promise
          ? await cached.promise
          : await generateAiCoachQuestion(word, actualType, level, s.words);
      }

      if (!activeSession || activeSession !== s || (!isCommonFaqMode && s.words[s.index] !== word)) return;

      s.currentAiQuestion = question;
      s.lastAiActualType = question.actualType || actualType;
      s.aiBusy = false;

      // Immediately prefetch the NEXT question silently while user answers this one!
      if (!isCommonFaqMode) prefetchNextAiQuestion(s, s.index + 1);

      const keywordMiniHtml = isCommonFaqMode
        ? '  <div class="ai-keyword-mini">' +
          '    <span>💬 Câu hỏi thường gặp · Chủ đề: <strong>' + escapeHtml(question.topicVi || 'Giao tiếp') + '</strong></span>' +
          '  </div>'
        : '  <div class="ai-keyword-mini">' +
          '    <span>Từ khóa: <strong>' + escapeHtml(word.word) + '</strong>' +
          (word.meaning ? ' · ' + escapeHtml(word.meaning) : '') + '</span>' +
          '    <button type="button" class="mini-btn" id="btn-ai-speak-word" title="Nghe phát âm từ khóa">🔊</button>' +
          '  </div>';

      const mainQuestionText = question.promptEn || question.promptVi || ('Write a sentence using "' + word.word + '".');
      const canSpeakQuestion = Boolean(question.promptEn);

      s.dom.bodyEl.innerHTML =
        '<div class="quiz-prompt-card">' +
        renderToolbarHtml(false) +
        '  <div class="ai-question-box ai-question-minimal">' +
        keywordMiniHtml +
        '    <div class="ai-question-en">' + escapeHtml(mainQuestionText) +
        (canSpeakQuestion
          ? ' <span class="sentence-actions">' +
            '   <button type="button" class="mini-btn" id="btn-ai-speak-q" title="Nghe câu hỏi">🔊</button>' +
            '   <button type="button" class="mini-btn mini-trans-btn" id="btn-ai-trans-q" title="Dịch nghĩa câu hỏi">Dịch</button>' +
            ' </span>'
          : '') +
        '    </div>' +
        (canSpeakQuestion ? '    <div id="ai-trans-q-slot" class="inline-translation hidden"></div>' : '') +
        '  </div>' +
        '  <form id="ai-answer-form" class="mt-8">' +
        '    <textarea id="ai-answer-input" class="textarea-control" rows="3" placeholder="Nhập câu trả lời tiếng Anh của bạn theo cấu trúc SVO... (Ctrl + Enter để chấm)"></textarea>' +
        '    <div id="ai-hint-slot" class="alert-banner hidden" style="margin-top:8px">' +
        escapeHtml(question.hint || ('Khung SVO: ' + buildOfflineSvoFrame(word))) +
        '    </div>' +
        '    <div class="form-actions-row">' +
        '      <button type="button" class="btn btn-ghost btn-sm" id="btn-ai-skip">Bỏ qua</button>' +
        '      <button type="button" class="btn btn-secondary btn-sm" id="btn-ai-hint">💡 Gợi ý</button>' +
        '      <button type="submit" class="btn btn-primary" id="btn-ai-grade">🤖 AI Chấm bài</button>' +
        '    </div>' +
        '  </form>' +
        '  <div id="quiz-feedback-slot"></div>' +
        '</div>';

      const inputEl = document.getElementById('ai-answer-input');
      inputEl.focus();

      if (s.config.autoSpeak) {
        if (isCommonFaqMode && question.promptEn) speakWord(question.promptEn);
        else speakWord(word);
      }

      const speakWordBtn = document.getElementById('btn-ai-speak-word');
      if (speakWordBtn) speakWordBtn.addEventListener('click', () => speakWord(word));
      const speakQBtn = document.getElementById('btn-ai-speak-q');
      if (speakQBtn && question.promptEn) {
        speakQBtn.addEventListener('click', () => speakWord(question.promptEn.replace(/_{2,}/g, 'blank')));
      }
      if (canSpeakQuestion) {
        bindInlineTranslateBtn(
          document.getElementById('btn-ai-trans-q'),
          document.getElementById('ai-trans-q-slot'),
          question.promptEn,
          question.translationVi
        );
      }

      document.getElementById('ai-qtype-select').addEventListener('change', (e) => {
        s.aiQuestionType = e.target.value;
        renderAiCoachQuestion(true);
      });
      const faqTopicSelect = document.getElementById('ai-faq-topic-select');
      if (faqTopicSelect) {
        faqTopicSelect.addEventListener('change', (e) => {
          s.aiFaqTopic = e.target.value;
          s.faqDeck = null;
          renderAiCoachQuestion(true);
        });
      }
      const levelSelect = document.getElementById('ai-level-select');
      if (levelSelect) {
        levelSelect.addEventListener('change', (e) => {
          s.aiLevel = e.target.value;
          renderAiCoachQuestion(true);
        });
      }
      document.getElementById('btn-ai-regen').addEventListener('click', () => {
        if (!s.aiBusy) renderAiCoachQuestion(true);
      });
      document.getElementById('btn-ai-hint').addEventListener('click', () => {
        document.getElementById('ai-hint-slot').classList.toggle('hidden');
      });
      document.getElementById('btn-ai-skip').addEventListener('click', () => {
        if (s.aiBusy) return;
        if (!s.answeredCurrent) {
          s.wrongCount++;
          if (!isCommonFaqMode) global.VocabStorage.recordQuizResult(word.id, false);
          s.results.push({
            wordObj: isCommonFaqMode
              ? { id: 'faq_' + s.index, word: question.topicVi || 'Giao tiếp', ipa: '', meaning: question.promptEn }
              : word,
            isCorrect: false,
            userAnswer: '(bỏ qua)',
            correctAnswer: question.sampleAnswer || (isCommonFaqMode ? '' : word.word)
          });
        }
        s.index++;
        renderAiCoachQuestion();
      });

      inputEl.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          document.getElementById('ai-answer-form').requestSubmit();
        }
      });

      let committedLocalResult = false;
      const runGradeFlow = async () => {
        if (s.aiBusy) return;
        const answer = inputEl.value.trim();
        if (!answer) {
          inputEl.focus();
          return;
        }

        s.aiBusy = true;
        const gradeBtn = document.getElementById('btn-ai-grade');
        const retryBtnPrev = document.getElementById('btn-ai-retry-grade');
        if (gradeBtn) {
          gradeBtn.disabled = true;
          gradeBtn.textContent = '🧠 AI đang suy luận chấm bài...';
        }
        if (retryBtnPrev) {
          retryBtnPrev.disabled = true;
          retryBtnPrev.textContent = '🧠 Đang gọi lại AI...';
        }

        const report = await evaluateAnswerWithAI(question, word, answer, level, true);
        if (!activeSession || activeSession !== s) return;

        s.aiBusy = false;
        if (gradeBtn) gradeBtn.classList.add('hidden');

        const resultWordObj = isCommonFaqMode
          ? { id: 'faq_' + s.index, word: question.topicVi || 'Giao tiếp', ipa: '', meaning: question.promptEn }
          : word;
        if (!report.unverified) {
          // If retrying over an earlier local-only result, replace that tentative entry cleanly
          if (committedLocalResult && s.results.length && s.results[s.results.length - 1].wordObj && s.results[s.results.length - 1].wordObj.id === resultWordObj.id) {
            const prev = s.results.pop();
            if (prev.isCorrect) s.correctCount = Math.max(0, s.correctCount - 1);
            else s.wrongCount = Math.max(0, s.wrongCount - 1);
          }
          s.answeredCurrent = true;
          committedLocalResult = !report.gradedByAi;
          inputEl.readOnly = report.gradedByAi;

          if (report.isCorrect) s.correctCount++;
          else s.wrongCount++;

          if (isCommonFaqMode) {
            if (global.VocabStorage && global.VocabStorage.recordStudyActivity) {
              global.VocabStorage.recordStudyActivity(1);
            }
          } else {
            global.VocabStorage.recordQuizResult(word.id, report.isCorrect);
          }
          s.results.push({
            wordObj: resultWordObj,
            isCorrect: report.isCorrect,
            userAnswer: answer + (report.score !== null ? ' (' + report.score + '/10)' : ''),
            correctAnswer: report.correctedSentence || question.sampleAnswer || (isCommonFaqMode ? '' : word.word)
          });

          s.dom.scoreLabel.textContent = 'Đạt: ' + s.correctCount;
        } else {
          inputEl.readOnly = false;
        }

        const showUpgrade =
          report.naturalUpgrade &&
          normalizeAnswer(report.naturalUpgrade) !== normalizeAnswer(report.correctedSentence || '');
        const showGrammarExtra =
          report.grammarFeedback &&
          report.grammarFeedback.trim() !== report.aiReasoning.trim();

        const sourcesHtml =
          report.webSources && report.webSources.length
            ? '<details class="ai-sources-details">' +
              '  <summary>🌐 Nguồn tham khảo (' + report.webSources.length + ')</summary>' +
              '  <div class="ai-sources-list">' +
              report.webSources
                .map(
                  (src) =>
                    '<a class="ai-source-chip" href="' + escapeHtml(src.uri) + '" target="_blank" rel="noopener noreferrer">↗ ' +
                    escapeHtml(src.title) +
                    '</a>'
                )
                .join('') +
              '  </div>' +
              '</details>'
            : '';

        const statusCore = report.unverified ? '' : (report.isCorrect ? 'Đúng' : 'Chưa đúng');
        const statusPrefix = report.unverified ? '⏳ Chưa chấm được bằng AI' : (report.isCorrect ? '✅ Đúng' : '❌ Chưa đúng');
        const cleanVerdict = String(report.verdict || '').trim();
        const showExtraVerdict =
          !report.unverified &&
          cleanVerdict &&
          cleanVerdict.toLowerCase() !== statusCore.toLowerCase() &&
          cleanVerdict.toLowerCase() !== (statusCore + '!').toLowerCase();
        const engineBadge = report.gradedByAi
          ? '🤖 ' + escapeHtml(report.engineLabel || 'AI Suy luận')
          : '⚡ ' + escapeHtml(report.engineLabel || 'Kiểm tra cục bộ');
        const cardToneClass = report.unverified ? 'feedback-warn' : (report.isCorrect ? 'feedback-ok' : 'feedback-err');

        const slot = document.getElementById('quiz-feedback-slot');
        slot.innerHTML =
          '<div class="ai-grade-card ' + cardToneClass + '">' +
          '  <div class="ai-grade-head">' +
          '    <div class="ai-grade-verdict-row">' +
          (report.score !== null ? '      <span class="ai-score-badge">' + escapeHtml(String(report.score)) + ' / 10</span>' : '') +
          '      <strong>' + statusPrefix + (showExtraVerdict ? ' · ' + escapeHtml(cleanVerdict) : '') + '</strong>' +
          '    </div>' +
          '    <div style="display:flex;gap:6px;flex-wrap:wrap">' +
          '      <span class="hint-pill">' + engineBadge + '</span>' +
          (!report.unverified ? '      <span class="hint-pill">' + (report.svoValid ? '✓ SVO' : '✕ SVO') + '</span>' : '') +
          (!isCommonFaqMode ? '      <span class="hint-pill">' + (report.usedTargetWord ? '✓ Từ khóa' : '✕ Từ khóa') + '</span>' : '') +
          '    </div>' +
          '  </div>' +
          (report.aiReasoning
            ? '<div class="ai-grade-row"><strong>' + (report.gradedByAi ? 'Suy luận:' : 'Thông báo:') + '</strong> ' + escapeHtml(report.aiReasoning) + '</div>'
            : '') +
          (report.svoBreakdown && !report.unverified
            ? '<div class="ai-grade-row"><strong>SVO:</strong> ' + escapeHtml(report.svoBreakdown) + '</div>'
            : '') +
          (showGrammarExtra
            ? '<div class="ai-grade-row"><strong>Ngữ pháp:</strong> ' + escapeHtml(report.grammarFeedback) + '</div>'
            : '') +
          (report.correctedSentence
            ? '<div class="ai-grade-row">' +
              '  <div class="ai-sample-line">' +
              '    <div><strong>Câu chuẩn:</strong> <span class="text-emerald" style="font-weight:600">' + escapeHtml(report.correctedSentence) + '</span></div>' +
              '    <span class="sentence-actions">' +
              '      <button type="button" class="mini-btn" id="btn-ai-speak-corrected" title="Nghe câu chuẩn">🔊</button>' +
              '      <button type="button" class="mini-btn mini-trans-btn" id="btn-ai-trans-corrected" title="Dịch câu chuẩn">Dịch</button>' +
              '    </span>' +
              '  </div>' +
              '  <div id="ai-trans-corrected-slot" class="inline-translation hidden"></div>' +
              '</div>'
            : '') +
          (showUpgrade
            ? '<div class="ai-grade-row">' +
              '  <div class="ai-sample-line">' +
              '    <div><strong>Tự nhiên hơn:</strong> <span style="color:var(--primary);font-weight:600">' + escapeHtml(report.naturalUpgrade) + '</span></div>' +
              '    <span class="sentence-actions">' +
              '      <button type="button" class="mini-btn" id="btn-ai-speak-upgrade" title="Nghe câu nâng cao">🔊</button>' +
              '      <button type="button" class="mini-btn mini-trans-btn" id="btn-ai-trans-upgrade" title="Dịch câu nâng cao">Dịch</button>' +
              '    </span>' +
              '  </div>' +
              '  <div id="ai-trans-upgrade-slot" class="inline-translation hidden"></div>' +
              '</div>'
            : '') +
          sourcesHtml +
          '  <div class="form-actions-row">' +
          (!report.gradedByAi
            ? '<button type="button" class="btn btn-ghost btn-sm" id="btn-ai-open-settings">⚙️ Nhập Gemini Key</button>' +
              '<button type="button" class="btn ' + (report.unverified ? 'btn-primary' : 'btn-secondary') + ' btn-sm" id="btn-ai-retry-grade">🔄 Thử chấm lại bằng AI</button>'
            : '') +
          '    <button type="button" class="btn ' + (report.unverified ? 'btn-secondary' : 'btn-primary') + ' btn-sm" id="btn-quiz-next">Câu tiếp theo →</button>' +
          '  </div>' +
          '</div>';

        const scBtn = document.getElementById('btn-ai-speak-corrected');
        if (scBtn) scBtn.addEventListener('click', () => speakWord(report.correctedSentence));
        const suBtn = document.getElementById('btn-ai-speak-upgrade');
        if (suBtn) suBtn.addEventListener('click', () => speakWord(report.naturalUpgrade));
        if (report.correctedSentence) {
          bindInlineTranslateBtn(
            document.getElementById('btn-ai-trans-corrected'),
            document.getElementById('ai-trans-corrected-slot'),
            report.correctedSentence,
            report.correctedVi
          );
        }
        if (showUpgrade) {
          bindInlineTranslateBtn(
            document.getElementById('btn-ai-trans-upgrade'),
            document.getElementById('ai-trans-upgrade-slot'),
            report.naturalUpgrade,
            report.upgradeVi
          );
        }
        const retryAiBtn = document.getElementById('btn-ai-retry-grade');
        if (retryAiBtn) retryAiBtn.addEventListener('click', runGradeFlow);
        const openSetBtn = document.getElementById('btn-ai-open-settings');
        if (openSetBtn) {
          openSetBtn.addEventListener('click', () => {
            const topSetBtn = document.getElementById('btn-settings');
            if (topSetBtn) topSetBtn.click();
          });
        }

        document.getElementById('btn-quiz-next').addEventListener('click', () => {
          s.index++;
          renderAiCoachQuestion();
        });
      };

      document.getElementById('ai-answer-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (s.aiBusy) return;
        if (s.answeredCurrent && !committedLocalResult) {
          s.index++;
          renderAiCoachQuestion();
          return;
        }
        await runGradeFlow();
      });
    } catch (fatalErr) {
      s.aiBusy = false;
      s.dom.bodyEl.innerHTML =
        '<div class="quiz-prompt-card">' +
        '  <div class="alert-banner" style="margin-top:0">Không thể hiển thị câu hỏi AI: ' + escapeHtml(fatalErr.message || String(fatalErr)) + '</div>' +
        '  <div class="form-actions-row"><button type="button" class="btn btn-primary btn-sm" id="btn-ai-retry-fatal">Thử lại</button></div>' +
        '</div>';
      const retryBtn = document.getElementById('btn-ai-retry-fatal');
      if (retryBtn) retryBtn.addEventListener('click', () => renderAiCoachQuestion(true));
    }
  }

  // ==================== 8. 12 TENSES & IRREGULAR VERBS (MCQ) ====================
  function getTenseTagClass(tag) {
    if (tag === '+') return 'tag-pos';
    if (tag === '-') return 'tag-neg';
    if (tag === '?') return 'tag-q';
    return 'tag-note';
  }

  function renderTenseFormsHtml(t) {
    if (!t) return '';
    if (Array.isArray(t.forms) && t.forms.length) {
      return (
        '<div class="tense-forms-list">' +
        t.forms
          .map(
            (f) =>
              '<div class="tense-form-line">' +
              '  <span class="tense-tag ' + getTenseTagClass(f.tag) + '">' + escapeHtml(f.tag) + '</span>' +
              (f.label ? '<span class="tense-form-label">' + escapeHtml(f.label) + '</span>' : '') +
              '  <code class="tense-form-code">' + escapeHtml(f.text) + '</code>' +
              '</div>'
          )
          .join('') +
        '</div>'
      );
    }
    return '<code class="tense-form-code">' + escapeHtml(t.formula || '') + '</code>';
  }

  function renderTenseUsageHtml(t) {
    if (!t || !Array.isArray(t.usage) || !t.usage.length) return '';
    return (
      '<ul class="tense-usage-list">' +
      t.usage.map((u) => '<li>' + escapeHtml(u) + '</li>').join('') +
      '</ul>'
    );
  }

  function buildGrammarCheatSheetHtml() {
    if (!global.VocabGrammar) return '';
    const groupMeta = {
      present: { label: 'Hiện tại', cls: 'group-present' },
      past: { label: 'Quá khứ', cls: 'group-past' },
      future: { label: 'Tương lai', cls: 'group-future' }
    };
    const activeGroup = (activeSession && activeSession.grammarCheatGroup) || 'all';

    const tensesCards = global.VocabGrammar.TENSES.map((t, i) => {
      const gm = groupMeta[t.group] || { label: '', cls: '' };
      const searchHay = [
        t.nameVi,
        t.nameEn,
        t.formula || '',
        (t.forms || []).map((f) => (f.label || '') + ' ' + f.text).join(' '),
        (t.usage || []).join(' '),
        t.signals || '',
        t.example || ''
      ]
        .join(' ')
        .toLowerCase();
      const hiddenByGroup = activeGroup !== 'all' && t.group !== activeGroup;
      return (
        '<article class="tense-ref-card' + (hiddenByGroup ? ' hidden' : '') + '" data-tense-group="' + escapeHtml(t.group || '') + '" data-tense-search="' + escapeHtml(searchHay) + '">' +
        '  <div class="tense-ref-head">' +
        '    <div class="tense-ref-title-wrap">' +
        '      <strong class="tense-ref-name">' + (i + 1) + '. ' + escapeHtml(t.nameVi) + '</strong>' +
        '      <span class="tense-ref-en">' + escapeHtml(t.nameEn) + '</span>' +
        '    </div>' +
        (gm.label ? '<span class="tense-group-badge ' + gm.cls + '">' + gm.label + '</span>' : '') +
        '  </div>' +
        '  <div class="tense-ref-block">' +
        '    <div class="tense-ref-label">Công thức đầy đủ</div>' +
        renderTenseFormsHtml(t) +
        '  </div>' +
        (Array.isArray(t.usage) && t.usage.length
          ? '  <div class="tense-ref-block">' +
            '    <div class="tense-ref-label">Cách dùng</div>' +
            renderTenseUsageHtml(t) +
            '  </div>'
          : '') +
        '  <div class="tense-ref-meta">' +
        '    <div class="tense-ref-meta-line"><strong>Dấu hiệu:</strong> <span>' + escapeHtml(t.signals || '') + '</span></div>' +
        (t.example ? '    <div class="tense-ref-meta-line tense-example"><strong>Ví dụ:</strong> <em>' + escapeHtml(t.example) + '</em></div>' : '') +
        '  </div>' +
        '</article>'
      );
    }).join('');

    const verbCounts = global.VocabGrammar.getIrregularCounts
      ? global.VocabGrammar.getIrregularCounts()
      : { total: global.VocabGrammar.IRREGULAR_VERBS.length, common: global.VocabGrammar.IRREGULAR_VERBS.length, rare: 0 };
    const activeVerbTier = (activeSession && activeSession.grammarCheatVerbTier) || 'all';

    const verbsRows = global.VocabGrammar.IRREGULAR_VERBS.map((v) => {
      const tier = v[5] === 'rare' ? 'rare' : 'common';
      const hiddenByTier = activeVerbTier !== 'all' && tier !== activeVerbTier;
      const tierTag =
        tier === 'common'
          ? '<span class="tense-group-badge group-present">⭐ Thông dụng</span>'
          : '<span class="tense-group-badge group-future">📚 Ít dùng</span>';
      return (
        '<tr class="' + (hiddenByTier ? 'hidden' : '') + '" data-verb-tier="' + tier + '" data-verb-search="' + escapeHtml((v[0] + ' ' + v[1] + ' ' + v[2] + ' ' + v[3]).toLowerCase()) + '">' +
        '  <td><strong>' + escapeHtml(v[0]) + '</strong></td>' +
        '  <td>' + escapeHtml(v[1]) + '</td>' +
        '  <td>' + escapeHtml(v[2]) + '</td>' +
        '  <td>' + escapeHtml(v[3]) + '</td>' +
        '  <td>' + tierTag + '</td>' +
        '</tr>'
      );
    }).join('');

    const showVerbsTab = activeSession && activeSession.grammarCheatTab === 'verbs';
    const groupButtons = [
      { id: 'all', label: 'Tất cả (12)' },
      { id: 'present', label: 'Hiện tại (4)' },
      { id: 'past', label: 'Quá khứ (4)' },
      { id: 'future', label: 'Tương lai (4)' }
    ]
      .map(
        (g) =>
          '<button type="button" class="tense-filter-pill' + (activeGroup === g.id ? ' active' : '') + '" data-cheat-group="' + g.id + '">' + g.label + '</button>'
      )
      .join('');

    const verbTierButtons = [
      { id: 'all', label: 'Tất cả (' + verbCounts.total + ')' },
      { id: 'common', label: '⭐ Thông dụng (' + verbCounts.common + ')' },
      { id: 'rare', label: '📚 Ít dùng (' + verbCounts.rare + ')' }
    ]
      .map(
        (t) =>
          '<button type="button" class="tense-filter-pill' + (activeVerbTier === t.id ? ' active' : '') + '" data-cheat-verb-tier="' + t.id + '">' + t.label + '</button>'
      )
      .join('');

    return (
      '<div id="grammar-cheat-panel" class="grammar-cheat-panel' + (activeSession && activeSession.grammarCheatOpen ? '' : ' hidden') + '">' +
      '  <div class="grammar-cheat-tabs">' +
      '    <button type="button" class="btn btn-sm ' + (showVerbsTab ? 'btn-secondary' : 'btn-primary') + '" id="btn-cheat-tenses">12 Thì Tiếng Anh</button>' +
      '    <button type="button" class="btn btn-sm ' + (showVerbsTab ? 'btn-primary' : 'btn-secondary') + '" id="btn-cheat-verbs">Bảng V1–V2–V3 (' + verbCounts.total + ' từ)</button>' +
      '    <input type="search" id="input-cheat-tense-search" class="input-control input-sm' + (showVerbsTab ? ' hidden' : '') + '" placeholder="Tìm tên thì, công thức, dấu hiệu..." style="max-width:240px;margin-left:auto" />' +
      '    <input type="search" id="input-cheat-verb-search" class="input-control input-sm' + (showVerbsTab ? '' : ' hidden') + '" placeholder="Tìm động từ bất quy tắc (V1, V2, V3, nghĩa)..." style="max-width:240px;margin-left:auto" />' +
      '  </div>' +
      '  <div id="cheat-pane-tenses" class="' + (showVerbsTab ? 'hidden' : '') + '">' +
      '    <div class="tense-filter-bar">' + groupButtons + '</div>' +
      '    <div id="cheat-tenses-list" class="tense-ref-list">' +
      tensesCards +
      '      <div id="cheat-tenses-empty" class="tense-ref-empty hidden">Không tìm thấy thì phù hợp với từ khóa.</div>' +
      '    </div>' +
      '  </div>' +
      '  <div id="cheat-pane-verbs" class="' + (showVerbsTab ? '' : 'hidden') + '">' +
      '    <div class="tense-filter-bar">' + verbTierButtons + '</div>' +
      '    <div class="table-wrap" style="max-height:320px;overflow:auto">' +
      '      <table class="review-table" style="min-width:520px"><thead><tr><th>V1 (Nguyên mẫu)</th><th>V2 (Quá khứ đơn)</th><th>V3 (Quá khứ phân từ)</th><th>Nghĩa</th><th>Nhóm</th></tr></thead><tbody id="cheat-verbs-tbody">' +
      verbsRows +
      '      </tbody></table>' +
      '      <div id="cheat-verbs-empty" class="tense-ref-empty hidden">Không tìm thấy động từ phù hợp với từ khóa.</div>' +
      '    </div>' +
      '  </div>' +
      '</div>'
    );
  }

  async function generateAiGrammarExtras(topic, askForm) {
    if (!global.VocabExtractor || !global.VocabExtractor.callAiTextJson) {
      throw new Error('Không tìm thấy bộ AI tạo câu hỏi.');
    }
    const isIrregularOnly = String(topic || '').startsWith('irregular');

    let prompt = '';
    if (isIrregularOnly) {
      const tierDesc =
        topic === 'irregular_common'
          ? 'COMMON high-frequency English irregular verbs (everyday & exam essentials like arise, bear, bind, bleed, burst, creep, deal, dig, forbid, forgive, freeze, kneel, lay, lie, sew, shrink, sink, slide, split, spread, swear, sweep, swell, tear, weave, weep, withdraw)'
          : topic === 'irregular_rare'
            ? 'LESS-COMMON / ADVANCED / LITERARY English irregular verbs from the 360 irregular verbs list (e.g. abide, alight, befall, beget, behold, bereave, beseech, beset, bespeak, cleave, crow, dwell, fling, forbear, forsake, gild, gird, hew, lade, rend, shred, slay, sling, slink, smite, strew, stride, strive, thrust, tread, wreak, wring)'
            : 'ALL 360 English irregular verbs (mixing both common and less-common verbs)';

      const formDesc =
        {
          v2: 'ONLY ask for the Past Simple (V2) form of a given V1 verb',
          v3: 'ONLY ask for the Past Participle (V3) form of a given V1 verb',
          pair: 'ONLY ask for the exact "V2 – V3" pair of a given V1 verb (options formatted like "broke – broken")',
          v1: 'ONLY ask for the base infinitive (V1) from given V2–V3 forms',
          mix: 'Mix questions asking for V2, V3, "V2 – V3" pair, and base V1'
        }[askForm || 'mix'] || 'Mix questions asking for V2, V3, "V2 – V3" pair, and base V1';

      prompt =
        'Create 5 fresh, crystal-clear multiple-choice questions strictly testing the V1 – V2 – V3 forms of ' + tierDesc + ' for a Vietnamese learner.\n' +
        'Question style: ' + formDesc + '.\n' +
        'STRICT RULES:\n' +
        '- NEVER create fill-in-the-blank tense sentences (do NOT test Present Perfect, Past Continuous, or any 12-tense grammar).\n' +
        '- Ask DIRECTLY in Vietnamese for V2, V3, V2–V3 pair, or V1 (e.g., "Dạng Quá khứ phân từ (cột V3) của động từ \\"forsake\\" (bỏ rơi) là gì?").\n' +
        '- Every question MUST have exactly 1 unambiguously correct answer and 3 plausible wrong distractors (NEVER include an alternative valid spelling as a distractor).\n' +
        'Return ONLY a valid JSON array of 5 objects with exact keys:\n' +
        '[\n' +
        '  {\n' +
        '    "badge": "e.g. ⭐ Thông dụng • Cột V3 or 📚 Ít dùng • Cặp V2 – V3",\n' +
        '    "verbInfo": "v1 – v2 – v3 (nghĩa tiếng Việt)",\n' +
        '    "verbSpeak": "v1, v2, v3",\n' +
        '    "prompt": "Direct Vietnamese question asking for V2, V3, V2–V3 pair, or V1",\n' +
        '    "options": ["opt A", "opt B", "opt C", "opt D"],\n' +
        '    "correctIndex": 0,\n' +
        '    "explanation": "Bảng động từ bất quy tắc: v1 (V1) → v2 (V2) → v3 (V3) — nghĩa tiếng Việt"\n' +
        '  }\n' +
        ']';
    } else {
      const singleTense = global.VocabGrammar && global.VocabGrammar.getTenseById(topic);
      const topicLabel =
        (singleTense && (singleTense.nameEn + ' tense (' + singleTense.nameVi + ') ONLY')) ||
        {
          tenses_all: 'all 12 English tenses (fill-in-the-blank verb conjugation sentences, NOT standalone V2/V3 trivia)',
          ielts_tenses: 'IELTS-level mixed 12 English tenses (tricky multi-clause time coordination, stative verbs, near future vs will, perfect continuous)',
          present: '4 Present tenses (Present Simple, Continuous, Perfect, Perfect Continuous)',
          past: '4 Past tenses (Past Simple, Continuous, Perfect, Perfect Continuous)',
          future: '4 Future tenses (Future Simple, Continuous, Perfect, Perfect Continuous)'
        }[topic] ||
        '12 English tenses';

      prompt =
        'Create 5 fresh, crystal-clear, unambiguous multiple-choice English grammar questions for a Vietnamese learner about: ' + topicLabel + '.\n' +
        'Each question MUST have exactly 1 unambiguously correct answer and 3 plausible distractors.\n' +
        'Return ONLY a valid JSON array of 5 objects with exact keys:\n' +
        '[\n' +
        '  {\n' +
        '    "badge": "Short Vietnamese tense name e.g. Quá khứ hoàn thành",\n' +
        '    "verbInfo": "V1 – V2 – V3 if irregular verb used, else empty string",\n' +
        '    "prompt": "Natural English fill-in-the-blank exam sentence with _______ (base verb) ONLY. NEVER write Vietnamese instructions like \\"Chia động từ...\\" and NEVER mention the tense name in the prompt.",\n' +
        '    "options": ["opt A", "opt B", "opt C", "opt D"],\n' +
        '    "correctIndex": 0,\n' +
        '    "explanation": "Clear Vietnamese explanation of tense rule, signal words, and verb form"\n' +
        '  }\n' +
        ']';
    }

    const arr = await global.VocabExtractor.callAiTextJson(prompt, { temperature: 0.75 });
    if (!Array.isArray(arr) || !arr.length) throw new Error('AI không trả về danh sách câu hỏi hợp lệ.');
    return arr
      .filter((q) => q && q.prompt && Array.isArray(q.options) && q.options.length >= 2)
      .map((q) => {
        const idx = Math.max(0, Math.min(q.options.length - 1, Number(q.correctIndex) || 0));
        const correctText = q.options[idx];
        const shuffled = shuffle(q.options.slice(0, 4));
        const vInfo = String(q.verbInfo || '');
        const vSpeak = String(q.verbSpeak || '') || (isIrregularOnly && vInfo ? vInfo.replace(/\([^)]*\)/g, '').replace(/[–—-]+/g, ', ').trim() : '');
        return {
          tenseId: isIrregularOnly ? null : 'ai_custom',
          group: topic,
          isIrregularDrill: isIrregularOnly,
          badge: '🤖 AI • ' + String(q.badge || (isIrregularOnly ? 'Bất quy tắc V1–V2–V3' : '12 Thì')),
          verbInfo: vInfo,
          verbSpeak: vSpeak,
          prompt: String(q.prompt),
          options: shuffled,
          correctIndex: shuffled.indexOf(correctText),
          explanation: String(q.explanation || '')
        };
      });
  }

  function renderGrammarQuestion() {
    const s = activeSession;
    if (!s || !isGrammarMode(s.mode)) return;
    if (!s.grammarQuestions || s.index >= s.grammarQuestions.length) return finishSession();

    const q = s.grammarQuestions[s.index];
    s.answeredCurrent = false;
    updateHeaderProgress(s.index + 1, s.grammarQuestions.length, 'Đúng: ' + s.correctCount);

    const isIrregMode = s.mode === 'grammar_irregular';
    const irregCounts =
      global.VocabGrammar && global.VocabGrammar.getIrregularCounts
        ? global.VocabGrammar.getIrregularCounts()
        : { total: 360, common: 150, rare: 210 };
    const topic = s.grammarTopic || (isIrregMode ? 'irregular_common' : 'tenses_all');
    const irregForm = s.grammarIrregForm || 'mix';
    const gCount = s.grammarCount || 10;
    const isSentencePrompt = !q.isIrregularDrill && q.prompt.includes('_______');

    const topicOptionsHtml = isIrregMode
      ? '      <option value="irregular_common"' + (topic === 'irregular_common' ? ' selected' : '') + '>⭐ Từ thông dụng (' + irregCounts.common + ' từ)</option>' +
        '      <option value="irregular_rare"' + (topic === 'irregular_rare' ? ' selected' : '') + '>📚 Từ ít dùng / Nâng cao (' + irregCounts.rare + ' từ)</option>' +
        '      <option value="irregular_all"' + (topic === 'irregular_all' ? ' selected' : '') + '>⚡ Tất cả bảng 360+ (' + irregCounts.total + ' từ)</option>'
      : '      <option value="tenses_all"' + (topic === 'tenses_all' ? ' selected' : '') + '>⏱️ Tất cả 12 thì (220 câu: Cơ bản + IELTS)</option>' +
        '      <option value="ielts_tenses"' + (topic === 'ielts_tenses' ? ' selected' : '') + '>📘 Đề ôn IELTS — Chuyên đề Thì (100 câu)</option>' +
        '      <option value="present"' + (topic === 'present' ? ' selected' : '') + '>🟢 4 thì Hiện tại (Present)</option>' +
        '      <option value="past"' + (topic === 'past' ? ' selected' : '') + '>🟠 4 thì Quá khứ (Past)</option>' +
        '      <option value="future"' + (topic === 'future' ? ' selected' : '') + '>🔵 4 thì Tương lai (Future)</option>' +
        '      <optgroup label="Chọn riêng 1 thì cụ thể">' +
        (global.VocabGrammar
          ? global.VocabGrammar.TENSES.map(
              (t, idx) =>
                '<option value="' + escapeHtml(t.id) + '"' + (topic === t.id ? ' selected' : '') + '>' +
                (idx + 1) + '. ' + escapeHtml(t.nameVi) + ' (' + escapeHtml(t.nameEn) + ')' +
                '</option>'
            ).join('')
          : '') +
        '      </optgroup>';

    const irregFormSelectHtml = isIrregMode
      ? '    <select id="grammar-irreg-form-select" class="select-control select-sm" style="max-width:185px">' +
        '      <option value="mix"' + (irregForm === 'mix' ? ' selected' : '') + '>🔀 Tổng hợp V1–V2–V3</option>' +
        '      <option value="v2"' + (irregForm === 'v2' ? ' selected' : '') + '>2️⃣ Chỉ hỏi cột V2</option>' +
        '      <option value="v3"' + (irregForm === 'v3' ? ' selected' : '') + '>3️⃣ Chỉ hỏi cột V3</option>' +
        '      <option value="pair"' + (irregForm === 'pair' ? ' selected' : '') + '>🔗 Hỏi cả cặp V2 – V3</option>' +
        '      <option value="v1"' + (irregForm === 'v1' ? ' selected' : '') + '>1️⃣ Tìm gốc V1</option>' +
        '    </select>'
      : '';

    s.dom.bodyEl.innerHTML =
      '<div class="quiz-prompt-card">' +
      '  <div class="ai-coach-toolbar">' +
      '    <select id="grammar-topic-select" class="select-control select-sm">' +
      topicOptionsHtml +
      '    </select>' +
      irregFormSelectHtml +
      '    <select id="grammar-count-select" class="select-control select-sm" style="max-width:115px">' +
      '      <option value="10"' + (gCount === 10 ? ' selected' : '') + '>10 câu</option>' +
      '      <option value="30"' + (gCount === 30 ? ' selected' : '') + '>30 câu</option>' +
      '      <option value="50"' + (gCount === 50 ? ' selected' : '') + '>50 câu</option>' +
      '      <option value="100"' + (gCount === 100 ? ' selected' : '') + '>100 câu</option>' +
      '    </select>' +
      '    <button type="button" class="btn btn-secondary btn-sm" id="btn-grammar-cheat">' +
      (isIrregMode ? '📖 Tra bảng (' + irregCounts.total + ' từ)' : '📖 Tra công thức 12 thì') +
      '    </button>' +
      '    <button type="button" class="btn btn-secondary btn-sm" id="btn-grammar-ai-more">✨ AI +5 câu mới</button>' +
      '  </div>' +
      buildGrammarCheatSheetHtml() +
      '  <div class="grammar-question-text">' + escapeHtml(q.prompt) +
      (isSentencePrompt
        ? ' <span class="sentence-actions">' +
          '   <button type="button" class="mini-btn" id="btn-gram-speak-q" title="Nghe câu hỏi">🔊</button>' +
          '   <button type="button" class="mini-btn mini-trans-btn" id="btn-gram-trans-q" title="Dịch câu tiếng Anh">Dịch</button>' +
          ' </span>'
        : '') +
      '  </div>' +
      (isSentencePrompt ? '  <div id="gram-trans-q-slot" class="inline-translation hidden" style="margin:-8px 0 12px"></div>' : '') +
      '  <div class="mcq-options mt-8">' +
      q.options
        .map(
          (opt, idx) =>
            '<button type="button" class="mcq-btn" data-gram-idx="' + idx + '">' +
            '  <span class="mcq-key">' + String.fromCharCode(65 + idx) + '</span>' +
            '  <span>' + escapeHtml(opt) + '</span>' +
            '</button>'
        )
        .join('') +
      '  </div>' +
      '  <div id="quiz-feedback-slot"></div>' +
      '</div>';

    const restartGrammarDeck = () => {
      const newTopic = document.getElementById('grammar-topic-select').value;
      const newCount = parseInt(document.getElementById('grammar-count-select').value, 10) || 10;
      const formSel = document.getElementById('grammar-irreg-form-select');
      const newAskForm = formSel ? formSel.value : (s.grammarIrregForm || 'mix');
      s.grammarTopic = newTopic;
      s.grammarIrregForm = newAskForm;
      s.grammarCount = newCount;
      s.grammarQuestions = global.VocabGrammar.buildGrammarQuizPool({
        topic: newTopic,
        count: newCount,
        askForm: newAskForm
      });
      s.words = s.grammarQuestions.map((item) => ({
        id: 'gram_' + Math.random().toString(36).slice(2, 8),
        word: item.badge || (isIrregMode ? 'Bất quy tắc' : '12 Thì'),
        ipa: item.verbInfo || '',
        meaning: item.prompt,
        _grammarQ: item
      }));
      s.index = 0;
      s.correctCount = 0;
      s.wrongCount = 0;
      s.results = [];
      s.startedAt = Date.now();
      renderGrammarQuestion();
    };

    document.getElementById('grammar-topic-select').addEventListener('change', restartGrammarDeck);
    document.getElementById('grammar-count-select').addEventListener('change', restartGrammarDeck);
    const irregFormSelectEl = document.getElementById('grammar-irreg-form-select');
    if (irregFormSelectEl) {
      irregFormSelectEl.addEventListener('change', restartGrammarDeck);
    }

    const cheatBtn = document.getElementById('btn-grammar-cheat');
    const cheatPanel = document.getElementById('grammar-cheat-panel');
    if (cheatBtn && cheatPanel) {
      cheatBtn.addEventListener('click', () => {
        s.grammarCheatOpen = !s.grammarCheatOpen;
        cheatPanel.classList.toggle('hidden', !s.grammarCheatOpen);
      });
    }
    const btnCheatTenses = document.getElementById('btn-cheat-tenses');
    const btnCheatVerbs = document.getElementById('btn-cheat-verbs');
    const paneTenses = document.getElementById('cheat-pane-tenses');
    const paneVerbs = document.getElementById('cheat-pane-verbs');
    const searchTenseInput = document.getElementById('input-cheat-tense-search');
    const searchVerbInput = document.getElementById('input-cheat-verb-search');

    function applyTenseCheatFilter() {
      const grp = s.grammarCheatGroup || 'all';
      const kw = searchTenseInput ? searchTenseInput.value.trim().toLowerCase() : '';
      let visibleCount = 0;
      document.querySelectorAll('#cheat-tenses-list .tense-ref-card').forEach((card) => {
        const cardGrp = card.getAttribute('data-tense-group') || '';
        const hay = card.getAttribute('data-tense-search') || '';
        const matchGrp = grp === 'all' || cardGrp === grp;
        const matchKw = !kw || hay.includes(kw);
        const show = matchGrp && matchKw;
        card.classList.toggle('hidden', !show);
        if (show) visibleCount++;
      });
      const emptyEl = document.getElementById('cheat-tenses-empty');
      if (emptyEl) emptyEl.classList.toggle('hidden', visibleCount > 0);
    }

    if (btnCheatTenses && btnCheatVerbs) {
      btnCheatTenses.addEventListener('click', () => {
        s.grammarCheatTab = 'tenses';
        btnCheatTenses.className = 'btn btn-primary btn-sm';
        btnCheatVerbs.className = 'btn btn-secondary btn-sm';
        paneTenses.classList.remove('hidden');
        paneVerbs.classList.add('hidden');
        if (searchTenseInput) searchTenseInput.classList.remove('hidden');
        if (searchVerbInput) searchVerbInput.classList.add('hidden');
      });
      btnCheatVerbs.addEventListener('click', () => {
        s.grammarCheatTab = 'verbs';
        btnCheatVerbs.className = 'btn btn-primary btn-sm';
        btnCheatTenses.className = 'btn btn-secondary btn-sm';
        paneVerbs.classList.remove('hidden');
        paneTenses.classList.add('hidden');
        if (searchTenseInput) searchTenseInput.classList.add('hidden');
        if (searchVerbInput) {
          searchVerbInput.classList.remove('hidden');
          searchVerbInput.focus();
        }
      });
    }
    if (searchTenseInput) {
      searchTenseInput.addEventListener('input', applyTenseCheatFilter);
    }
    document.querySelectorAll('[data-cheat-group]').forEach((btn) => {
      btn.addEventListener('click', () => {
        s.grammarCheatGroup = btn.getAttribute('data-cheat-group') || 'all';
        document.querySelectorAll('[data-cheat-group]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        applyTenseCheatFilter();
      });
    });
    function applyVerbCheatFilter() {
      const tier = s.grammarCheatVerbTier || 'all';
      const kw = searchVerbInput ? searchVerbInput.value.trim().toLowerCase() : '';
      let visibleCount = 0;
      document.querySelectorAll('#cheat-verbs-tbody tr').forEach((tr) => {
        const rowTier = tr.getAttribute('data-verb-tier') || 'common';
        const hay = tr.getAttribute('data-verb-search') || '';
        const matchTier = tier === 'all' || rowTier === tier;
        const matchKw = !kw || hay.includes(kw);
        const show = matchTier && matchKw;
        tr.classList.toggle('hidden', !show);
        if (show) visibleCount++;
      });
      const emptyEl = document.getElementById('cheat-verbs-empty');
      if (emptyEl) emptyEl.classList.toggle('hidden', visibleCount > 0);
    }

    if (searchVerbInput) {
      searchVerbInput.addEventListener('input', applyVerbCheatFilter);
    }
    document.querySelectorAll('[data-cheat-verb-tier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        s.grammarCheatVerbTier = btn.getAttribute('data-cheat-verb-tier') || 'all';
        document.querySelectorAll('[data-cheat-verb-tier]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        applyVerbCheatFilter();
      });
    });

    const aiMoreBtn = document.getElementById('btn-grammar-ai-more');
    if (aiMoreBtn) {
      aiMoreBtn.addEventListener('click', async () => {
        aiMoreBtn.disabled = true;
        aiMoreBtn.textContent = '⏳ AI đang tạo...';
        try {
          const extras = await generateAiGrammarExtras(
            s.grammarTopic || (isIrregMode ? 'irregular_common' : 'tenses_all'),
            s.grammarIrregForm || 'mix'
          );
          s.grammarQuestions.splice(s.index + 1, 0, ...extras);
          s.words = s.grammarQuestions.map((item) => ({
            id: 'gram_' + Math.random().toString(36).slice(2, 8),
            word: item.badge || (isIrregMode ? 'Bất quy tắc' : '12 Thì'),
            ipa: item.verbInfo || '',
            meaning: item.prompt,
            _grammarQ: item
          }));
          updateHeaderProgress(s.index + 1, s.grammarQuestions.length, 'Đúng: ' + s.correctCount);
          aiMoreBtn.textContent = '✓ Đã thêm +' + extras.length + ' câu AI';
        } catch (err) {
          aiMoreBtn.textContent = '⚠️ Lỗi AI';
          aiMoreBtn.title = err.message || '';
        }
      });
    }

    if (isSentencePrompt) {
      const spQ = document.getElementById('btn-gram-speak-q');
      if (spQ) spQ.addEventListener('click', () => speakWord(q.prompt.replace(/_{2,}/g, 'blank')));
      bindInlineTranslateBtn(
        document.getElementById('btn-gram-trans-q'),
        document.getElementById('gram-trans-q-slot'),
        q.prompt
      );
    }
    s.dom.bodyEl.querySelectorAll('[data-gram-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        handleGrammarPick(parseInt(btn.getAttribute('data-gram-idx'), 10), isSentencePrompt);
      });
    });
  }

  function handleGrammarPick(optIdx, isSentencePrompt) {
    const s = activeSession;
    if (!s || !isGrammarMode(s.mode) || s.answeredCurrent) return;
    const q = s.grammarQuestions[s.index];
    if (!q || optIdx < 0 || optIdx >= q.options.length) return;

    s.answeredCurrent = true;
    const isCorrect = optIdx === q.correctIndex;
    const pickedText = q.options[optIdx];
    const correctText = q.options[q.correctIndex];

    if (isCorrect) s.correctCount++;
    else s.wrongCount++;

    if (global.VocabStorage && global.VocabStorage.recordStudyActivity) {
      global.VocabStorage.recordStudyActivity(1);
    }

    s.results.push({
      wordObj: {
        id: 'gram_' + s.index,
        word: q.badge || '12 Thì',
        ipa: q.verbInfo || '',
        meaning: q.prompt,
        _grammarQ: q
      },
      isCorrect,
      userAnswer: pickedText,
      correctAnswer: correctText
    });

    s.dom.bodyEl.querySelectorAll('[data-gram-idx]').forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === q.correctIndex) btn.classList.add('is-correct');
      else if (idx === optIdx && !isCorrect) btn.classList.add('is-wrong');
    });

    s.dom.scoreLabel.textContent = 'Đúng: ' + s.correctCount;

    const tenseMeta = global.VocabGrammar ? global.VocabGrammar.getTenseById(q.tenseId) : null;
    let fullSentence = '';
    if (isSentencePrompt) {
      const parts = correctText.includes(' / ') ? correctText.split(' / ') : [correctText];
      let partIdx = 0;
      fullSentence = q.prompt.replace(/_{3,}\s*(?:\([^)]*\))?/g, () => {
        const rep = parts[partIdx] !== undefined ? parts[partIdx] : parts[parts.length - 1];
        partIdx++;
        return rep;
      });
    }

    const slot = document.getElementById('quiz-feedback-slot');
    slot.innerHTML =
      '<div class="ai-grade-card ' + (isCorrect ? 'feedback-ok' : 'feedback-err') + '">' +
      '  <div class="ai-grade-head">' +
      '    <div>' +
      '      <strong>' + (isCorrect ? '✓ Chính xác!' : '✕ Chưa đúng!') + '</strong>' +
      (!isCorrect ? ' • Đáp án đúng: <strong class="text-emerald">' + escapeHtml(correctText) + '</strong>' : '') +
      '    </div>' +
      '    <div style="display:flex;gap:6px;flex-wrap:wrap">' +
      (q.badge ? '<span class="hint-pill">' + escapeHtml(q.badge) + '</span>' : '') +
      (q.verbInfo ? '<span class="hint-pill">V1–V2–V3: ' + escapeHtml(q.verbInfo) + '</span>' : '') +
      '    </div>' +
      '  </div>' +
      (q.explanation ? '<div class="ai-grade-row"><strong>Giải thích:</strong> ' + escapeHtml(q.explanation) + '</div>' : '') +
      (tenseMeta
        ? '<div class="ai-grade-row">' +
          '  <strong>Công thức ' + escapeHtml(tenseMeta.nameVi) + ' (' + escapeHtml(tenseMeta.nameEn) + '):</strong>' +
          renderTenseFormsHtml(tenseMeta) +
          '</div>' +
          (Array.isArray(tenseMeta.usage) && tenseMeta.usage.length
            ? '<div class="ai-grade-row"><strong>Cách dùng:</strong>' + renderTenseUsageHtml(tenseMeta) + '</div>'
            : '')
        : '') +
      (fullSentence
        ? '<div class="ai-grade-row">' +
          '  <div class="ai-sample-line">' +
          '    <div><strong>Câu hoàn chỉnh:</strong> <span class="text-emerald" style="font-weight:600">' + escapeHtml(fullSentence) + '</span></div>' +
          '    <span class="sentence-actions">' +
          '      <button type="button" class="mini-btn" id="btn-gram-speak" title="Nghe phát âm câu">🔊</button>' +
          '      <button type="button" class="mini-btn mini-trans-btn" id="btn-gram-trans-full" title="Dịch câu hoàn chỉnh">Dịch</button>' +
          '    </span>' +
          '  </div>' +
          '  <div id="gram-trans-full-slot" class="inline-translation hidden"></div>' +
          '</div>'
        : q.verbSpeak
          ? '<div class="ai-grade-row">' +
            '  <div class="ai-sample-line">' +
            '    <div><strong>Phát âm 3 cột (V1 → V2 → V3):</strong> <span class="text-emerald" style="font-weight:600">' + escapeHtml(q.verbSpeak.replace(/,\s*/g, ' → ')) + '</span></div>' +
            '    <span class="sentence-actions">' +
            '      <button type="button" class="mini-btn" id="btn-gram-speak-verb" title="Nghe phát âm V1 – V2 – V3">🔊</button>' +
            '    </span>' +
            '  </div>' +
            '</div>'
          : '') +
      '  <div class="form-actions-row">' +
      '    <button type="button" class="btn btn-primary btn-sm" id="btn-quiz-next">Câu tiếp theo →</button>' +
      '  </div>' +
      '</div>';

    if (fullSentence) {
      if (s.config.autoSpeak) speakWord(fullSentence);
      const spBtn = document.getElementById('btn-gram-speak');
      if (spBtn) spBtn.addEventListener('click', () => speakWord(fullSentence));
      bindInlineTranslateBtn(
        document.getElementById('btn-gram-trans-full'),
        document.getElementById('gram-trans-full-slot'),
        fullSentence
      );
    } else if (q.verbSpeak) {
      if (s.config.autoSpeak) speakWord(q.verbSpeak);
      const spVerbBtn = document.getElementById('btn-gram-speak-verb');
      if (spVerbBtn) spVerbBtn.addEventListener('click', () => speakWord(q.verbSpeak));
    }

    document.getElementById('btn-quiz-next').addEventListener('click', () => {
      s.index++;
      renderGrammarQuestion();
    });
  }

  // ==================== KEYBOARD SHORTCUTS ====================
  let keyListener = null;

  function bindKeyboardHandlers() {
    unbindKeyboardHandlers();
    keyListener = function (e) {
      const s = activeSession;
      if (!s) return;
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      const isInput = tag === 'input' || tag === 'textarea' || tag === 'select';

      if (s.mode === 'mc' && !isInput) {
        if (['1', '2', '3', '4'].includes(e.key) && !s.answeredCurrent) {
          e.preventDefault();
          handleMcqPick(parseInt(e.key, 10) - 1);
          return;
        }
        if ((e.key === 'Enter' || e.key === ' ') && s.answeredCurrent) {
          e.preventDefault();
          s.index++;
          renderMcqQuestion();
          return;
        }
        if (e.key.toLowerCase() === 'r') {
          e.preventDefault();
          speakWord(s.words[s.index]);
        }
      } else if (s.mode === 'typing' && !isInput) {
        if (e.key === 'Enter' && s.answeredCurrent) {
          e.preventDefault();
          const nextBtn = document.getElementById('btn-quiz-next');
          if (nextBtn) nextBtn.click();
        }
      } else if (s.mode === 'listening') {
        if (!isInput && e.key.toLowerCase() === 'r') {
          e.preventDefault();
          speakWord(s.words[s.index], 1.0);
          return;
        }
        if (!isInput && e.key.toLowerCase() === 's') {
          e.preventDefault();
          speakWord(s.words[s.index], 0.7);
          return;
        }
        if (!isInput && e.key === 'Enter' && s.answeredCurrent) {
          e.preventDefault();
          const nextBtn = document.getElementById('btn-quiz-next');
          if (nextBtn) nextBtn.click();
          return;
        }
        if (s.listeningSubMode === 'choice' && !isInput) {
          if (['1', '2', '3', '4'].includes(e.key) && !s.answeredCurrent) {
            e.preventDefault();
            handleListeningChoice(parseInt(e.key, 10) - 1);
          }
        }
      } else if (isGrammarMode(s.mode) && !isInput) {
        if (['1', '2', '3', '4'].includes(e.key) && !s.answeredCurrent) {
          e.preventDefault();
          const q = s.grammarQuestions && s.grammarQuestions[s.index];
          handleGrammarPick(parseInt(e.key, 10) - 1, Boolean(q && !q.isIrregularDrill && q.prompt && q.prompt.includes('_______')));
          return;
        }
        if ((e.key === 'Enter' || e.key === ' ') && s.answeredCurrent) {
          e.preventDefault();
          s.index++;
          renderGrammarQuestion();
          return;
        }
      } else if (s.mode === 'flashcard' && !isInput) {
        if (e.key === ' ') {
          e.preventDefault();
          const btnFlip = document.getElementById('btn-fc-flip');
          if (btnFlip) btnFlip.click();
        } else if (e.key === '1' || e.key === 'ArrowLeft') {
          e.preventDefault();
          markFlashcard(false);
        } else if (e.key === '2' || e.key === 'ArrowRight') {
          e.preventDefault();
          markFlashcard(true);
        } else if (e.key.toLowerCase() === 'r') {
          e.preventDefault();
          speakWord(s.words[s.index]);
        }
      }
    };
    document.addEventListener('keydown', keyListener);
  }

  function unbindKeyboardHandlers() {
    if (keyListener) {
      document.removeEventListener('keydown', keyListener);
      keyListener = null;
    }
  }

  global.VocabQuiz = {
    MODE_NAMES,
    startQuiz,
    stopQuiz,
    speakWord,
    getFilteredPool,
    escapeHtml
  };
})(window);
