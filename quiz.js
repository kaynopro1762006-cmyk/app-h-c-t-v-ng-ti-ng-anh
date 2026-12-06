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
    exam: 'Bài thi tổng hợp'
  };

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
    const pool = customWords && customWords.length ? customWords.slice() : getFilteredPool(config);
    if (!pool.length) {
      return { ok: false, reason: 'Không có từ vựng nào phù hợp với bộ lọc hiện tại.' };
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
    const snapshot = {
      mode: activeSession.mode,
      config: activeSession.config,
      words: activeSession.words,
      correctCount: activeSession.correctCount,
      wrongCount: activeSession.wrongCount,
      results: activeSession.results,
      elapsedMs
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
      (word.example ? '<div class="word-example" style="max-width:520px">' + escapeHtml(word.example) + '</div>' : '') +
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
