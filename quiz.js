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
    const defaultGrammarTopic = isIrregMode ? 'irregular_all' : 'tenses_all';

    if (isGrammarMode(mode)) {
      if (!global.VocabGrammar) {
        return { ok: false, reason: 'Chưa tải được ngân hàng ngữ pháp. Hãy tải lại trang (Ctrl+F5).' };
      }
      if (customWords && customWords.length && customWords[0] && customWords[0]._grammarQ) {
        grammarQuestions = customWords.map((w) => w._grammarQ);
      } else {
        const gCount = config && config.count === 'all' ? 100 : (parseInt(config && config.count, 10) || 10);
        grammarQuestions = global.VocabGrammar.buildGrammarQuizPool({ topic: defaultGrammarTopic, count: gCount });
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
      grammarCount: grammarQuestions ? grammarQuestions.length : 10,
      grammarQuestions: grammarQuestions,
      grammarCheatOpen: false,
      grammarCheatTab: isIrregMode ? 'verbs' : 'tenses',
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

  // ==================== 7. AI ENGLISH COACH (SVO QUESTIONS + AI REASONING + WEB VERIFICATION) ====================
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

  function buildOfflineSvoFrame(word) {
    const w = word.word;
    const pos = word.pos || '';
    if (pos === 'v') return 'S (I / We / People) + V (' + w + ') + O (tân ngữ phù hợp)';
    if (pos === 'adj') return 'S (My friend / This thing) + V (is / feels / becomes) + O/C (' + w + ' ...)';
    if (pos === 'adv') return 'S (She / They) + Adv (' + w + ') + V (động từ) + O (tân ngữ)';
    return 'S (I / My family / People) + V (động từ) + O (... ' + w + ' ...)';
  }

  function buildOfflineRandomQuestion(word, actualType) {
    const w = word.word;
    const m = word.meaning;
    const ex = word.example || '';
    const svoFrame = buildOfflineSvoFrame(word);

    if (actualType === 'context_fill' && ex) {
      const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp('\\b' + escaped + '(?:s|es|ed|ing|d)?\\b', 'i');
      if (regex.test(ex)) {
        const blanked = ex.replace(regex, '_______');
        return {
          actualType,
          typeLabel: 'Điền từ vào ngữ cảnh SVO',
          promptEn: blanked,
          promptVi: 'Điền đúng dạng của từ "' + w + '" (' + m + ') hoặc viết lại cả câu hoàn chỉnh theo cấu trúc S – V – O.',
          svoFrame,
          hint: 'Gợi ý: Từ gốc là "' + w + '" (' + (word.pos || 'từ vựng') + '). Chú ý chia thì & số ít/nhiều.',
          sampleAnswer: ex,
          generatedByAi: false
        };
      }
    }

    if (actualType === 'svo_qa') {
      const templates = [
        'How does "' + w + '" appear in your daily life or studies? Answer in a full S–V–O sentence.',
        'What can you or your family do related to "' + w + '"? Answer using Subject + Verb + Object.',
        'Why do people care about "' + w + '" today? Give your answer in 1–2 complete S–V–O sentences.'
      ];
      return {
        actualType: 'svo_qa',
        typeLabel: 'Hỏi đáp vận dụng cấu trúc SVO',
        promptEn: templates[Math.floor(Math.random() * templates.length)],
        promptVi: 'Trả lời câu hỏi trên bằng 1–2 câu tiếng Anh đầy đủ cấu trúc Chủ ngữ (S) + Động từ (V) + Tân ngữ (O) và có sử dụng từ "' + w + '" (' + m + ').',
        svoFrame,
        hint: ex ? ('Tham khảo cấu trúc: ' + ex) : ('Khung gợi ý: ' + svoFrame),
        sampleAnswer: ex || ('I often practice using "' + w + '" in my daily English sentences.'),
        generatedByAi: false
      };
    }

    if (actualType === 'translate') {
      return {
        actualType: 'translate',
        typeLabel: 'Dịch Việt → Anh theo cấu trúc SVO',
        promptEn: '',
        promptVi: 'Viết 1 câu tiếng Anh đầy đủ S + V + O diễn đạt ý liên quan đến "' + m + '" (bắt buộc dùng từ "' + w + '").',
        svoFrame,
        hint: ex ? ('Ví dụ tham khảo: ' + ex) : ('Khung SVO: ' + svoFrame),
        sampleAnswer: ex || ('People value "' + w + '" in everyday life.'),
        generatedByAi: false
      };
    }

    const topics = ['cuộc sống hằng ngày', 'gia đình hoặc bạn bè', 'học tập hoặc công việc', 'trải nghiệm cá nhân của bạn'];
    const topic = topics[Math.floor(Math.random() * topics.length)];
    return {
      actualType: 'sentence',
      typeLabel: 'Đặt câu SVO với từ vựng',
      promptEn: 'Write a complete S–V–O English sentence using "' + w + '" about: ' + topic + '.',
      promptVi: 'Đặt 1 câu tiếng Anh đúng cấu trúc S + V + O về chủ đề "' + topic + '" có dùng từ "' + w + '" (' + m + ').',
      svoFrame,
      hint: ex ? ('Ví dụ tham khảo: ' + ex) : ('Khung SVO: ' + svoFrame),
      sampleAnswer: ex || '',
      generatedByAi: false
    };
  }

  async function generateAiCoachQuestion(word, actualType, level, relatedWords) {
    if (!hasAiKeyConfigured() || !global.VocabExtractor || !global.VocabExtractor.callAiTextJson) {
      return buildOfflineRandomQuestion(word, actualType);
    }

    const extraVocab = (relatedWords || [])
      .filter((x) => x.id !== word.id)
      .slice(0, 4)
      .map((x) => x.word + ' (' + x.meaning + ')')
      .join(', ');

    const typeInstruction = {
      svo_qa:
        'Ask ONE practical, natural real-life English question directly related to the target vocabulary so the learner must answer in 1–2 complete English sentences using clear SVO (Subject + Verb + Object) structure and incorporating the target word.',
      sentence:
        'Give a lively everyday scenario asking the learner to write 1–2 complete SVO (Subject + Verb + Object) English sentences using the target word.',
      translate:
        'Write ONE natural Vietnamese sentence (following clear S–V–O meaning) whose English translation naturally requires the target word. Put it in "promptVi" prefixed with "Dịch sang tiếng Anh (dùng S–V–O): " and leave "promptEn" empty.',
      context_fill:
        'Write ONE natural SVO English sentence with a blank "_______" where the target word (possibly conjugated/inflected) fits. Put that sentence in "promptEn" and instruct in "promptVi" to fill the blank or rewrite the complete SVO sentence.'
    }[actualType] || '';

    const prompt =
      'You are an expert English tutor designing a randomized SVO (Subject–Verb–Object) practice question for a Vietnamese learner.\n' +
      'Target vocabulary being studied: "' + word.word + '" (' + (word.pos || 'word') + ') — Vietnamese meaning: "' + word.meaning + '"\n' +
      (extraVocab ? 'Other words in their active study deck (optional thematic context): ' + extraVocab + '\n' : '') +
      'Difficulty level: ' + level + '\n' +
      'Question format (' + actualType + '): ' + typeInstruction + '\n' +
      'Random seed: ' + Math.floor(Math.random() * 100000) + '\n' +
      'Return ONLY a valid JSON object (no markdown fences) with exact keys:\n' +
      '{\n' +
      '  "typeLabel": "Short Vietnamese title for this question type",\n' +
      '  "promptEn": "Natural English question or fill-in-the-blank sentence (empty string if translate)",\n' +
      '  "promptVi": "Clear Vietnamese guidance telling the learner how to answer using SVO structure and the target word",\n' +
      '  "svoFrame": "Short SVO scaffold hint like: S (I / My family) + V (...) + O (...)",\n' +
      '  "hint": "Helpful Vietnamese grammar/collocation tip without revealing the entire answer",\n' +
      '  "sampleAnswer": "One natural, accurate model SVO English answer"\n' +
      '}';

    try {
      const data = await global.VocabExtractor.callAiTextJson(prompt, { temperature: 0.8 });
      return {
        actualType,
        typeLabel: String(data.typeLabel || 'Hỏi đáp SVO cùng AI'),
        promptEn: String(data.promptEn || ''),
        promptVi: String(data.promptVi || ('Trả lời câu hỏi bằng cấu trúc S + V + O có dùng từ "' + word.word + '".')),
        svoFrame: String(data.svoFrame || buildOfflineSvoFrame(word)),
        hint: String(data.hint || ''),
        sampleAnswer: String(data.sampleAnswer || word.example || ''),
        generatedByAi: true
      };
    } catch (err) {
      const fallback = buildOfflineRandomQuestion(word, actualType);
      fallback.aiNotice = 'Không gọi được AI tạo câu hỏi (' + err.message + '), đang dùng câu hỏi SVO mẫu tự động.';
      return fallback;
    }
  }

  function evaluateAnswerOffline(question, word, userAnswer, webEvidence) {
    const cleanAns = String(userAnswer || '').trim();
    const normAns = normalizeAnswer(cleanAns);
    const normWord = normalizeAnswer(word.word);
    const stem = normWord.length > 4 ? normWord.slice(0, normWord.length - 1) : normWord;

    const usedTarget = normAns.includes(normWord) || (stem.length >= 4 && normAns.includes(stem));
    const tokens = cleanAns.split(/\s+/).filter(Boolean);
    const looksSvo = tokens.length >= 3;

    let isCorrect = false;
    let score = 0;
    if (question.actualType === 'context_fill') {
      isCorrect = usedTarget;
      score = isCorrect ? 8 : 2;
    } else {
      isCorrect = usedTarget && looksSvo;
      score = isCorrect ? 7.5 : (usedTarget ? 5 : 2);
    }

    return {
      isCorrect,
      score,
      verdict: isCorrect ? 'Đạt kiểm tra cơ bản (Chưa bật AI suy luận)' : 'Chưa đạt yêu cầu cơ bản',
      usedTargetWord: usedTarget,
      svoValid: looksSvo,
      svoBreakdown: looksSvo
        ? 'Câu có đủ độ dài cơ bản (' + tokens.length + ' từ). Hãy bật API Key AI trong Cài đặt để AI phân tích chính xác từng thành phần S – V – O.'
        : 'Câu quá ngắn (' + tokens.length + ' từ), chưa đủ thành phần Chủ ngữ (S) + Động từ (V) + Tân ngữ (O).',
      aiReasoning: hasAiKeyConfigured()
        ? 'Không kết nối được AI để phân tích sâu lúc này.'
        : 'Bạn chưa nhập API Key AI nên hệ thống mới kiểm tra cơ bản. Vào ⚙️ Cài đặt dán Gemini API Key miễn phí để AI vừa suy luận SVO vừa tra cứu Web kiểm chứng!',
      grammarFeedback: webEvidence && webEvidence.summary ? ('Định nghĩa từ điển web tham khảo: ' + webEvidence.summary) : '',
      vocabularyFeedback: usedTarget
        ? 'Bạn đã sử dụng từ mục tiêu "' + word.word + '" trong câu trả lời.'
        : 'Câu trả lời của bạn chưa có từ mục tiêu "' + word.word + '".',
      correctedSentence: question.sampleAnswer || word.example || '',
      naturalUpgrade: '',
      webSearchUsed: false,
      thinkingUsed: false,
      webSearchQueries: [],
      webSources: (webEvidence && webEvidence.sources) || [],
      gradedByAi: false
    };
  }

  async function evaluateAnswerWithAI(question, word, userAnswer, level, useWebSearch) {
    const webEvidence =
      global.VocabExtractor && global.VocabExtractor.fetchWebWordEvidence
        ? await global.VocabExtractor.fetchWebWordEvidence(word.word)
        : { summary: '', sources: [] };

    if (!hasAiKeyConfigured() || !global.VocabExtractor || !global.VocabExtractor.callAiTextJsonDetailed) {
      return evaluateAnswerOffline(question, word, userAnswer, webEvidence);
    }

    const prompt =
      'You are an expert English teacher, linguistics examiner, and web-verified fact/usage checker grading a Vietnamese learner\'s English answer.\n' +
      'Target vocabulary: "' + word.word + '" (' + (word.pos || 'word') + ') — Vietnamese meaning: "' + word.meaning + '"\n' +
      (webEvidence.summary ? 'Web dictionary usage evidence: ' + webEvidence.summary + '\n' : '') +
      'Question type: ' + question.actualType + ' (Level: ' + level + ')\n' +
      'Question (EN): ' + (question.promptEn || '(none)') + '\n' +
      'Instruction (VI): ' + (question.promptVi || '') + '\n' +
      'Reference sample: ' + (question.sampleAnswer || word.example || '(none)') + '\n' +
      'Learner\'s answer: "' + userAnswer + '"\n\n' +
      'Carefully reason step-by-step (and verify real-world collocations, idioms, or factual claims via Google Search if helpful):\n' +
      '1. SVO Structure Check: Identify Subject (S), Verb (V), and Object/Complement (O/C) in the learner\'s sentence. Explain clearly if S, V, or O is missing, misplaced, or wrong.\n' +
      '2. Target Vocabulary Check: Did the learner use "' + word.word + '" accurately (valid inflections like plural, past tense, -ing, comparative are fully acceptable) with natural collocations?\n' +
      '3. Grammar & Meaning Check: Check verb tense, irregular verb form, subject-verb agreement, prepositions, articles, spelling, and whether the answer truly answers the question.\n' +
      '4. Mark "isCorrect": true if the answer makes sense, uses the target word appropriately, follows valid sentence/SVO structure, and scores >= 6 out of 10; false otherwise.\n' +
      'Return ONLY a single raw valid JSON object (no extra text outside JSON) with exact keys:\n' +
      '{\n' +
      '  "isCorrect": true or false,\n' +
      '  "score": number from 0 to 10 (e.g. 8.5),\n' +
      '  "verdict": "Short Vietnamese verdict like Xuất sắc / Đúng (có lỗi nhỏ) / Chưa chính xác",\n' +
      '  "usedTargetWord": true or false,\n' +
      '  "svoValid": true or false,\n' +
      '  "svoBreakdown": "Vietnamese breakdown explicitly showing S = ..., V = ..., O = ... and SVO feedback",\n' +
      '  "aiReasoning": "Thoughtful Vietnamese analysis of logic, naturalness, and web-verified usage/facts",\n' +
      '  "grammarFeedback": "Clear Vietnamese explanation of tense/grammar/spelling errors (or praise if error-free)",\n' +
      '  "vocabularyFeedback": "Clear Vietnamese feedback on vocabulary accuracy and collocations",\n' +
      '  "correctedSentence": "The learner\'s sentence corrected into clean, accurate SVO English",\n' +
      '  "naturalUpgrade": "One even more natural native-like SVO English version"\n' +
      '}';

    try {
      const detailed = await global.VocabExtractor.callAiTextJsonDetailed(prompt, {
        temperature: 0.15,
        useWebSearch: Boolean(useWebSearch),
        useThinking: true
      });
      const res = detailed.data || {};
      const scoreNum = Math.max(0, Math.min(10, Number(res.score) || 0));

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
        verdict: String(res.verdict || (scoreNum >= 8 ? 'Xuất sắc!' : scoreNum >= 6 ? 'Đạt' : 'Cần cải thiện')),
        usedTargetWord: Boolean(res.usedTargetWord),
        svoValid: typeof res.svoValid === 'boolean' ? res.svoValid : scoreNum >= 6,
        svoBreakdown: String(res.svoBreakdown || ''),
        aiReasoning: String(res.aiReasoning || ''),
        grammarFeedback: String(res.grammarFeedback || ''),
        vocabularyFeedback: String(res.vocabularyFeedback || ''),
        correctedSentence: String(res.correctedSentence || question.sampleAnswer || ''),
        naturalUpgrade: String(res.naturalUpgrade || ''),
        webSearchUsed: Boolean(detailed.webSearchUsed),
        thinkingUsed: Boolean(detailed.thinkingUsed),
        webSearchQueries: detailed.webSearchQueries || [],
        webSources: combinedSources.slice(0, 6),
        gradedByAi: true
      };
    } catch (err) {
      const fallback = evaluateAnswerOffline(question, word, userAnswer, webEvidence);
      fallback.aiReasoning = 'Lỗi gọi AI chấm bài (' + err.message + '). Đã chuyển sang kiểm tra cơ bản.';
      return fallback;
    }
  }

  async function renderAiCoachQuestion(forceRegenerate) {
    const s = activeSession;
    if (!s || s.mode !== 'ai_coach') return;
    if (s.index >= s.words.length) return finishSession();

    try {
      const word = s.words[s.index];
      const reqType = s.aiQuestionType || 'svo_qa';
      const level = s.aiLevel || 'B1-B2';
      const actualType = pickAiQuestionType(reqType, forceRegenerate ? '' : s.lastAiActualType);
      s.lastAiActualType = actualType;
      s.answeredCurrent = false;
      s.aiBusy = true;

      updateHeaderProgress(s.index + 1, s.words.length, 'Đạt: ' + s.correctCount);

      const hasKey = hasAiKeyConfigured();
      const renderToolbarHtml = (disabled) =>
        '  <div class="ai-coach-toolbar">' +
        '    <select id="ai-qtype-select" class="select-control select-sm"' + (disabled ? ' disabled' : '') + '>' +
        '      <option value="svo_qa"' + (reqType === 'svo_qa' ? ' selected' : '') + '>🎯 Hỏi đáp cấu trúc SVO</option>' +
        '      <option value="random"' + (reqType === 'random' ? ' selected' : '') + '>🎲 Ngẫu nhiên mọi dạng</option>' +
        '      <option value="sentence"' + (reqType === 'sentence' ? ' selected' : '') + '>✍️ Đặt câu SVO với từ</option>' +
        '      <option value="translate"' + (reqType === 'translate' ? ' selected' : '') + '>🔄 Dịch Việt → Anh (SVO)</option>' +
        '      <option value="context_fill"' + (reqType === 'context_fill' ? ' selected' : '') + '>🧩 Điền &amp; chia từ</option>' +
        '    </select>' +
        '    <select id="ai-level-select" class="select-control select-sm"' + (disabled ? ' disabled' : '') + '>' +
        '      <option value="A2-B1"' + (level === 'A2-B1' ? ' selected' : '') + '>Cơ bản (A2–B1)</option>' +
        '      <option value="B1-B2"' + (level === 'B1-B2' ? ' selected' : '') + '>Trung cấp (B1–B2)</option>' +
        '      <option value="C1"' + (level === 'C1' ? ' selected' : '') + '>Nâng cao (IELTS C1)</option>' +
        '    </select>' +
        '    <label class="checkbox-inline ai-web-toggle" title="Cho phép Gemini AI vừa suy luận vừa tìm kiếm Google Web để kiểm chứng ngữ pháp &amp; cách dùng từ">' +
        '      <input type="checkbox" id="chk-ai-web-search"' + (s.aiUseWebSearch ? ' checked' : '') + (disabled ? ' disabled' : '') + ' />' +
        '      <span>🌐 Tìm kiếm Web</span>' +
        '    </label>' +
        '    <button type="button" class="btn btn-secondary btn-sm" id="btn-ai-regen"' + (disabled ? ' disabled' : '') + '>🎲 Đổi câu</button>' +
        '  </div>';

      s.dom.bodyEl.innerHTML =
        '<div class="quiz-prompt-card">' +
        renderToolbarHtml(true) +
        '  <div class="ai-target-pill">' +
        '    <span>Từ đang học: <strong>' + escapeHtml(word.word) + '</strong>' +
        (word.ipa ? ' <span class="word-ipa">' + escapeHtml(word.ipa) + '</span>' : '') +
        (word.pos ? ' <span class="pos-tag">' + escapeHtml(word.pos) + '</span>' : '') +
        ' — ' + escapeHtml(word.meaning) + '</span>' +
        '    <button type="button" class="btn btn-ghost btn-sm" id="btn-ai-speak-word">🔊 Nghe từ</button>' +
        '  </div>' +
        '  <div class="ai-loading-box">' +
        '    <div class="ai-spinner"></div>' +
        '    <span>' + (hasKey ? 'AI chuyên tiếng Anh đang tạo câu hỏi SVO liên quan đến từ bạn học...' : 'Đang tạo câu hỏi luyện tập SVO...') + '</span>' +
        '  </div>' +
        '</div>';

      const question = await generateAiCoachQuestion(word, actualType, level, s.words);
      if (!activeSession || activeSession !== s || s.words[s.index] !== word) return;

      s.currentAiQuestion = question;
      s.aiBusy = false;

      s.dom.bodyEl.innerHTML =
        '<div class="quiz-prompt-card">' +
        renderToolbarHtml(false) +
        (!hasKey
          ? '<div class="alert-banner" style="margin-top:0;margin-bottom:10px">' +
            '  <strong>Mẹo bật AI suy luận &amp; tra cứu Web:</strong> Bạn chưa nhập API Key AI trên thiết bị này. Vào <strong>⚙️ Cài đặt</strong> dán Gemini API Key miễn phí để AI tự tạo câu hỏi SVO thông minh, suy luận chấm bài và tìm kiếm Web kiểm chứng!' +
            '</div>'
          : '') +
        (question.aiNotice
          ? '<div class="alert-banner" style="margin-top:0;margin-bottom:10px">' + escapeHtml(question.aiNotice) + '</div>'
          : '') +
        '  <div class="ai-target-pill">' +
        '    <span>Từ đang học: <strong>' + escapeHtml(word.word) + '</strong>' +
        (word.ipa ? ' <span class="word-ipa">' + escapeHtml(word.ipa) + '</span>' : '') +
        (word.pos ? ' <span class="pos-tag">' + escapeHtml(word.pos) + '</span>' : '') +
        ' — ' + escapeHtml(word.meaning) + '</span>' +
        '    <button type="button" class="btn btn-ghost btn-sm" id="btn-ai-speak-word">🔊 Nghe từ</button>' +
        '  </div>' +
        '  <div class="ai-question-box">' +
        '    <div class="prompt-overline" style="margin-bottom:6px">' +
        '      <span>' + escapeHtml(question.typeLabel) + ' • ' + escapeHtml(level) + '</span>' +
        '      <span>' + (question.generatedByAi ? '🤖 AI Tạo theo bộ từ của bạn' : '⚡ Câu hỏi SVO mẫu') + '</span>' +
        '    </div>' +
        (question.promptEn
          ? '<div class="ai-question-en">' + escapeHtml(question.promptEn) +
            ' <button type="button" class="mini-btn" id="btn-ai-speak-q" style="display:inline-grid;vertical-align:middle" title="Nghe câu hỏi">🔊</button></div>'
          : '') +
        '    <div class="ai-question-vi">' + escapeHtml(question.promptVi) + '</div>' +
        '    <div class="svo-guide-strip">' +
        '      <span class="svo-chip"><strong>S</strong> Chủ ngữ</span>' +
        '      <span>+</span>' +
        '      <span class="svo-chip"><strong>V</strong> Động từ</span>' +
        '      <span>+</span>' +
        '      <span class="svo-chip"><strong>O</strong> Tân ngữ</span>' +
        (question.svoFrame ? '<span class="svo-frame-hint">• ' + escapeHtml(question.svoFrame) + '</span>' : '') +
        '    </div>' +
        '  </div>' +
        '  <form id="ai-answer-form" class="mt-8">' +
        '    <textarea id="ai-answer-input" class="textarea-control" rows="3" placeholder="Trả lời bằng 1–2 câu tiếng Anh đầy đủ cấu trúc S + V + O... (Ctrl + Enter để AI chấm)"></textarea>' +
        '    <div id="ai-hint-slot" class="alert-banner hidden" style="margin-top:8px">' + escapeHtml(question.hint || 'Hãy viết rõ Chủ ngữ (S) + Động từ chia đúng thì (V) + Tân ngữ (O).') + '</div>' +
        '    <div class="form-actions-row">' +
        '      <button type="button" class="btn btn-ghost btn-sm" id="btn-ai-skip">Bỏ qua</button>' +
        '      <button type="button" class="btn btn-secondary btn-sm" id="btn-ai-hint">💡 Gợi ý</button>' +
        '      <button type="submit" class="btn btn-primary" id="btn-ai-grade">🤖 AI Suy luận &amp; Chấm bài</button>' +
        '    </div>' +
        '  </form>' +
        '  <div id="quiz-feedback-slot"></div>' +
        '</div>';

      const inputEl = document.getElementById('ai-answer-input');
      inputEl.focus();

      if (s.config.autoSpeak) speakWord(word);

      document.getElementById('btn-ai-speak-word').addEventListener('click', () => speakWord(word));
      const speakQBtn = document.getElementById('btn-ai-speak-q');
      if (speakQBtn && question.promptEn) {
        speakQBtn.addEventListener('click', () => speakWord(question.promptEn.replace(/_{2,}/g, 'blank')));
      }

      document.getElementById('ai-qtype-select').addEventListener('change', (e) => {
        s.aiQuestionType = e.target.value;
        renderAiCoachQuestion(true);
      });
      document.getElementById('ai-level-select').addEventListener('change', (e) => {
        s.aiLevel = e.target.value;
        renderAiCoachQuestion(true);
      });
      document.getElementById('chk-ai-web-search').addEventListener('change', (e) => {
        s.aiUseWebSearch = e.target.checked;
      });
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
          global.VocabStorage.recordQuizResult(word.id, false);
          s.results.push({
            wordObj: word,
            isCorrect: false,
            userAnswer: '(bỏ qua)',
            correctAnswer: question.sampleAnswer || word.word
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

      document.getElementById('ai-answer-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (s.aiBusy) return;
        if (s.answeredCurrent) {
          s.index++;
          renderAiCoachQuestion();
          return;
        }

        const answer = inputEl.value.trim();
        if (!answer) {
          inputEl.focus();
          return;
        }

        s.aiBusy = true;
        const gradeBtn = document.getElementById('btn-ai-grade');
        gradeBtn.disabled = true;
        gradeBtn.textContent = s.aiUseWebSearch
          ? '🌐 AI đang suy luận & tìm kiếm Web chấm bài...'
          : '🧠 AI đang suy luận chấm bài...';

        const report = await evaluateAnswerWithAI(question, word, answer, level, s.aiUseWebSearch);
        if (!activeSession || activeSession !== s) return;

        s.aiBusy = false;
        s.answeredCurrent = true;
        inputEl.readOnly = true;
        gradeBtn.classList.add('hidden');

        if (report.isCorrect) s.correctCount++;
        else s.wrongCount++;

        global.VocabStorage.recordQuizResult(word.id, report.isCorrect);
        s.results.push({
          wordObj: word,
          isCorrect: report.isCorrect,
          userAnswer: answer + ' (' + report.score + '/10)',
          correctAnswer: report.correctedSentence || question.sampleAnswer || word.word
        });

        s.dom.scoreLabel.textContent = 'Đạt: ' + s.correctCount;

        const sourcesHtml =
          report.webSources && report.webSources.length
            ? '<div class="ai-grade-row">' +
              '  <strong>🌐 Nguồn Web đối chiếu &amp; tham khảo:</strong>' +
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
              '</div>'
            : '';

        const slot = document.getElementById('quiz-feedback-slot');
        slot.innerHTML =
          '<div class="ai-grade-card ' + (report.isCorrect ? 'feedback-ok' : 'feedback-err') + '">' +
          '  <div class="ai-grade-head">' +
          '    <div>' +
          '      <span class="ai-score-badge">' + escapeHtml(String(report.score)) + ' / 10</span>' +
          '      <strong style="margin-left:8px">' + escapeHtml(report.verdict) + '</strong>' +
          '    </div>' +
          '    <div style="display:flex;gap:6px;flex-wrap:wrap">' +
          '      <span class="hint-pill">' + (report.svoValid ? '✓ Chuẩn SVO' : '✕ Lỗi cấu trúc SVO') + '</span>' +
          '      <span class="hint-pill">' + (report.usedTargetWord ? '✓ Đúng từ mục tiêu' : '✕ Thiếu từ mục tiêu') + '</span>' +
          (report.webSearchUsed ? '<span class="hint-pill">🌐 Đã tra Google Web</span>' : '') +
          (report.thinkingUsed ? '<span class="hint-pill">🧠 AI Suy luận</span>' : '') +
          '    </div>' +
          '  </div>' +
          (report.svoBreakdown
            ? '<div class="ai-grade-row"><strong>Phân tích cấu trúc SVO:</strong> ' + escapeHtml(report.svoBreakdown) + '</div>'
            : '') +
          (report.aiReasoning
            ? '<div class="ai-grade-row"><strong>Nhận xét &amp; Suy luận AI:</strong> ' + escapeHtml(report.aiReasoning) + '</div>'
            : '') +
          (report.grammarFeedback
            ? '<div class="ai-grade-row"><strong>Ngữ pháp &amp; Chính tả:</strong> ' + escapeHtml(report.grammarFeedback) + '</div>'
            : '') +
          (report.vocabularyFeedback
            ? '<div class="ai-grade-row"><strong>Cách dùng từ:</strong> ' + escapeHtml(report.vocabularyFeedback) + '</div>'
            : '') +
          (report.correctedSentence
            ? '<div class="ai-grade-row ai-sample-line">' +
              '  <div><strong>Câu chuẩn SVO:</strong> <span class="text-emerald" style="font-weight:600">' + escapeHtml(report.correctedSentence) + '</span></div>' +
              '  <button type="button" class="mini-btn" id="btn-ai-speak-corrected" title="Nghe câu chuẩn">🔊</button>' +
              '</div>'
            : '') +
          (report.naturalUpgrade
            ? '<div class="ai-grade-row ai-sample-line">' +
              '  <div><strong>Diễn đạt tự nhiên hơn:</strong> <span style="color:var(--primary);font-weight:600">' + escapeHtml(report.naturalUpgrade) + '</span></div>' +
              '  <button type="button" class="mini-btn" id="btn-ai-speak-upgrade" title="Nghe câu nâng cao">🔊</button>' +
              '</div>'
            : '') +
          sourcesHtml +
          '  <div class="form-actions-row">' +
          '    <button type="button" class="btn btn-primary btn-sm" id="btn-quiz-next">Câu tiếp theo →</button>' +
          '  </div>' +
          '</div>';

        const scBtn = document.getElementById('btn-ai-speak-corrected');
        if (scBtn) scBtn.addEventListener('click', () => speakWord(report.correctedSentence));
        const suBtn = document.getElementById('btn-ai-speak-upgrade');
        if (suBtn) suBtn.addEventListener('click', () => speakWord(report.naturalUpgrade));

        document.getElementById('btn-quiz-next').addEventListener('click', () => {
          s.index++;
          renderAiCoachQuestion();
        });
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
  function buildGrammarCheatSheetHtml() {
    if (!global.VocabGrammar) return '';
    const tensesRows = global.VocabGrammar.TENSES.map(
      (t, i) =>
        '<tr>' +
        '  <td><strong>' + (i + 1) + '. ' + escapeHtml(t.nameVi) + '</strong><br><span style="font-size:0.75rem;color:var(--text-muted)">' + escapeHtml(t.nameEn) + '</span></td>' +
        '  <td><code>' + escapeHtml(t.formula) + '</code></td>' +
        '  <td style="font-size:0.8rem;color:var(--text-muted)">' + escapeHtml(t.signals) + '</td>' +
        '</tr>'
    ).join('');

    const verbsRows = global.VocabGrammar.IRREGULAR_VERBS.map(
      (v) =>
        '<tr data-verb-search="' + escapeHtml((v[0] + ' ' + v[1] + ' ' + v[2] + ' ' + v[3]).toLowerCase()) + '">' +
        '  <td><strong>' + escapeHtml(v[0]) + '</strong></td>' +
        '  <td>' + escapeHtml(v[1]) + '</td>' +
        '  <td>' + escapeHtml(v[2]) + '</td>' +
        '  <td>' + escapeHtml(v[3]) + '</td>' +
        '</tr>'
    ).join('');

    const showVerbsTab = activeSession && activeSession.grammarCheatTab === 'verbs';
    return (
      '<div id="grammar-cheat-panel" class="grammar-cheat-panel' + (activeSession && activeSession.grammarCheatOpen ? '' : ' hidden') + '">' +
      '  <div class="grammar-cheat-tabs">' +
      '    <button type="button" class="btn btn-sm ' + (showVerbsTab ? 'btn-secondary' : 'btn-primary') + '" id="btn-cheat-tenses">12 Thì Tiếng Anh</button>' +
      '    <button type="button" class="btn btn-sm ' + (showVerbsTab ? 'btn-primary' : 'btn-secondary') + '" id="btn-cheat-verbs">Bảng V1–V2–V3 (' + global.VocabGrammar.IRREGULAR_VERBS.length + ' từ)</button>' +
      '    <input type="search" id="input-cheat-verb-search" class="input-control input-sm' + (showVerbsTab ? '' : ' hidden') + '" placeholder="Tìm động từ bất quy tắc..." style="max-width:210px;margin-left:auto" />' +
      '  </div>' +
      '  <div id="cheat-pane-tenses" class="table-wrap' + (showVerbsTab ? ' hidden' : '') + '" style="max-height:260px;overflow:auto">' +
      '    <table class="review-table" style="min-width:520px"><thead><tr><th>Thì</th><th>Công thức</th><th>Dấu hiệu nhận biết</th></tr></thead><tbody>' +
      tensesRows +
      '    </tbody></table>' +
      '  </div>' +
      '  <div id="cheat-pane-verbs" class="table-wrap' + (showVerbsTab ? '' : ' hidden') + '" style="max-height:260px;overflow:auto">' +
      '    <table class="review-table" style="min-width:440px"><thead><tr><th>V1 (Nguyên mẫu)</th><th>V2 (Quá khứ đơn)</th><th>V3 (Quá khứ phân từ)</th><th>Nghĩa</th></tr></thead><tbody id="cheat-verbs-tbody">' +
      verbsRows +
      '    </tbody></table>' +
      '  </div>' +
      '</div>'
    );
  }

  async function generateAiGrammarExtras(topic) {
    if (!hasAiKeyConfigured() || !global.VocabExtractor || !global.VocabExtractor.callAiTextJson) {
      throw new Error('Hãy nhập API Key AI trong ⚙️ Cài đặt để AI tạo thêm câu hỏi mới!');
    }
    const singleTense = global.VocabGrammar && global.VocabGrammar.getTenseById(topic);
    const topicLabel =
      (singleTense && (singleTense.nameEn + ' tense (' + singleTense.nameVi + ') ONLY')) ||
      {
        tenses_all: 'all 12 English tenses (fill-in-the-blank verb conjugation sentences, NOT standalone V2/V3 trivia)',
        present: '4 Present tenses (Present Simple, Continuous, Perfect, Perfect Continuous)',
        past: '4 Past tenses (Past Simple, Continuous, Perfect, Perfect Continuous)',
        future: '4 Future tenses (Future Simple, Continuous, Perfect, Perfect Continuous)',
        irregular_all: 'English irregular verbs (V1, V2, V3 conjugation and usage)',
        irregular_v2: 'Past Simple (V2) forms of English irregular verbs ONLY',
        irregular_v3: 'Past Participle (V3) forms of English irregular verbs ONLY',
        irregular_context: 'Filling English irregular verbs (V2/V3) into short sentences'
      }[topic] ||
      '12 English tenses';

    const prompt =
      'Create 5 fresh, crystal-clear, unambiguous multiple-choice English grammar questions for a Vietnamese learner about: ' + topicLabel + '.\n' +
      'Each question MUST have exactly 1 unambiguously correct answer and 3 plausible distractors.\n' +
      'Return ONLY a valid JSON array of 5 objects with exact keys:\n' +
      '[\n' +
      '  {\n' +
      '    "badge": "Short Vietnamese tense name e.g. Quá khứ hoàn thành",\n' +
      '    "verbInfo": "V1 – V2 – V3 if irregular verb used, else empty string",\n' +
      '    "prompt": "English sentence with _______ (base verb) or concise Vietnamese question",\n' +
      '    "options": ["opt A", "opt B", "opt C", "opt D"],\n' +
      '    "correctIndex": 0,\n' +
      '    "explanation": "Clear Vietnamese explanation of tense rule, signal words, and verb form"\n' +
      '  }\n' +
      ']';

    const arr = await global.VocabExtractor.callAiTextJson(prompt, { temperature: 0.75 });
    if (!Array.isArray(arr) || !arr.length) throw new Error('AI không trả về danh sách câu hỏi hợp lệ.');
    return arr
      .filter((q) => q && q.prompt && Array.isArray(q.options) && q.options.length >= 2)
      .map((q) => {
        const idx = Math.max(0, Math.min(q.options.length - 1, Number(q.correctIndex) || 0));
        const correctText = q.options[idx];
        const shuffled = shuffle(q.options.slice(0, 4));
        return {
          tenseId: 'ai_custom',
          group: topic,
          badge: '🤖 AI • ' + String(q.badge || '12 Thì & Bất quy tắc'),
          verbInfo: String(q.verbInfo || ''),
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
    const topic = s.grammarTopic || (isIrregMode ? 'irregular_all' : 'tenses_all');
    const gCount = s.grammarCount || 10;
    const isSentencePrompt = q.prompt.includes('_______');

    const topicOptionsHtml = isIrregMode
      ? '      <option value="irregular_all"' + (topic === 'irregular_all' ? ' selected' : '') + '>⚡ Tất cả dạng (V2 + V3 + Điền câu)</option>' +
        '      <option value="irregular_v2"' + (topic === 'irregular_v2' ? ' selected' : '') + '>2️⃣ Chỉ kiểm tra cột V2 (Quá khứ đơn)</option>' +
        '      <option value="irregular_v3"' + (topic === 'irregular_v3' ? ' selected' : '') + '>3️⃣ Chỉ kiểm tra cột V3 (Quá khứ phân từ)</option>' +
        '      <option value="irregular_context"' + (topic === 'irregular_context' ? ' selected' : '') + '>📝 Điền động từ bất quy tắc vào câu</option>'
      : '      <option value="tenses_all"' + (topic === 'tenses_all' ? ' selected' : '') + '>⏱️ Tất cả 12 thì tiếng Anh</option>' +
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

    s.dom.bodyEl.innerHTML =
      '<div class="quiz-prompt-card">' +
      '  <div class="ai-coach-toolbar">' +
      '    <select id="grammar-topic-select" class="select-control select-sm">' +
      topicOptionsHtml +
      '    </select>' +
      '    <select id="grammar-count-select" class="select-control select-sm" style="max-width:115px">' +
      '      <option value="10"' + (gCount === 10 ? ' selected' : '') + '>10 câu</option>' +
      '      <option value="30"' + (gCount === 30 ? ' selected' : '') + '>30 câu</option>' +
      '      <option value="50"' + (gCount === 50 ? ' selected' : '') + '>50 câu</option>' +
      '      <option value="100"' + (gCount === 100 ? ' selected' : '') + '>100 câu</option>' +
      '    </select>' +
      '    <button type="button" class="btn btn-secondary btn-sm" id="btn-grammar-cheat">' +
      (isIrregMode ? '📖 Tra bảng V1–V2–V3' : '📖 Tra công thức 12 thì') +
      '    </button>' +
      (hasAiKeyConfigured()
        ? '<button type="button" class="btn btn-secondary btn-sm" id="btn-grammar-ai-more">✨ AI +5 câu mới</button>'
        : '') +
      '  </div>' +
      buildGrammarCheatSheetHtml() +
      '  <div class="prompt-overline" style="margin-top:4px">' +
      '    <span>' + escapeHtml(q.badge || (isIrregMode ? 'Động từ Bất quy tắc' : '12 Thì Tiếng Anh')) + '</span>' +
      '    <span>Chọn đáp án đúng (phím 1–4)</span>' +
      '  </div>' +
      '  <div class="grammar-question-text">' + escapeHtml(q.prompt) + '</div>' +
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
      s.grammarTopic = newTopic;
      s.grammarCount = newCount;
      s.grammarQuestions = global.VocabGrammar.buildGrammarQuizPool({ topic: newTopic, count: newCount });
      s.words = s.grammarQuestions.map((item) => ({
        id: 'gram_' + Math.random().toString(36).slice(2, 8),
        word: item.badge || '12 Thì',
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
    const searchVerbInput = document.getElementById('input-cheat-verb-search');

    if (btnCheatTenses && btnCheatVerbs) {
      btnCheatTenses.addEventListener('click', () => {
        s.grammarCheatTab = 'tenses';
        btnCheatTenses.className = 'btn btn-primary btn-sm';
        btnCheatVerbs.className = 'btn btn-secondary btn-sm';
        paneTenses.classList.remove('hidden');
        paneVerbs.classList.add('hidden');
        searchVerbInput.classList.add('hidden');
      });
      btnCheatVerbs.addEventListener('click', () => {
        s.grammarCheatTab = 'verbs';
        btnCheatVerbs.className = 'btn btn-primary btn-sm';
        btnCheatTenses.className = 'btn btn-secondary btn-sm';
        paneVerbs.classList.remove('hidden');
        paneTenses.classList.add('hidden');
        searchVerbInput.classList.remove('hidden');
        searchVerbInput.focus();
      });
    }
    if (searchVerbInput) {
      searchVerbInput.addEventListener('input', () => {
        const kw = searchVerbInput.value.trim().toLowerCase();
        document.querySelectorAll('#cheat-verbs-tbody tr').forEach((tr) => {
          const hay = tr.getAttribute('data-verb-search') || '';
          tr.classList.toggle('hidden', Boolean(kw && !hay.includes(kw)));
        });
      });
    }

    const aiMoreBtn = document.getElementById('btn-grammar-ai-more');
    if (aiMoreBtn) {
      aiMoreBtn.addEventListener('click', async () => {
        aiMoreBtn.disabled = true;
        aiMoreBtn.textContent = '⏳ AI đang tạo...';
        try {
          const extras = await generateAiGrammarExtras(s.grammarTopic || 'all');
          s.grammarQuestions.splice(s.index + 1, 0, ...extras);
          s.words = s.grammarQuestions.map((item) => ({
            id: 'gram_' + Math.random().toString(36).slice(2, 8),
            word: item.badge || '12 Thì',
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
    const fullSentence = isSentencePrompt
      ? q.prompt.replace(/_{3,}\s*(?:\([^)]*\))?/, correctText)
      : '';

    const slot = document.getElementById('quiz-feedback-slot');
    slot.innerHTML =
      '<div class="ai-grade-card ' + (isCorrect ? 'feedback-ok' : 'feedback-err') + '">' +
      '  <div class="ai-grade-head">' +
      '    <div>' +
      '      <strong>' + (isCorrect ? '✓ Chính xác!' : '✕ Chưa đúng!') + '</strong>' +
      (!isCorrect ? ' • Đáp án đúng: <strong class="text-emerald">' + escapeHtml(correctText) + '</strong>' : '') +
      '    </div>' +
      (q.verbInfo ? '<span class="hint-pill">V1–V2–V3: ' + escapeHtml(q.verbInfo) + '</span>' : '') +
      '  </div>' +
      (q.explanation ? '<div class="ai-grade-row"><strong>Giải thích:</strong> ' + escapeHtml(q.explanation) + '</div>' : '') +
      (tenseMeta
        ? '<div class="ai-grade-row"><strong>Công thức ' + escapeHtml(tenseMeta.nameVi) + ':</strong> <code>' + escapeHtml(tenseMeta.formula) + '</code></div>'
        : '') +
      (fullSentence
        ? '<div class="ai-grade-row ai-sample-line">' +
          '  <div><strong>Câu hoàn chỉnh:</strong> <span class="text-emerald" style="font-weight:600">' + escapeHtml(fullSentence) + '</span></div>' +
          '  <button type="button" class="mini-btn" id="btn-gram-speak" title="Nghe phát âm câu">🔊</button>' +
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
          handleGrammarPick(parseInt(e.key, 10) - 1, Boolean(q && q.prompt && q.prompt.includes('_______')));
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
