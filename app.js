/**
 * app.js — Main UI controller for OpenVocab
 */
(function (global) {
  'use strict';

  const Storage = global.VocabStorage;
  const Auth = global.VocabAuth;
  const Extractor = global.VocabExtractor;
  const Quiz = global.VocabQuiz;
  const esc = Quiz.escapeHtml;

  let reviewItems = [];
  let lastQuizSnapshot = null;
  let authPasswordIsRegister = false;
  let authLinkingFromLocal = false;

  // ==================== TOAST & MODALS ====================
  function showToast(message, type) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' toast-' + type : '');
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3400);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  // ==================== THEME ====================
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
  }

  // ==================== NAVIGATION (2 CORE VIEWS) ====================
  function switchMainTab(tabName) {
    if (tabName !== 'quiz') {
      Quiz.stopQuiz();
    }
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });
    document.getElementById('view-vocab').classList.toggle('active', tabName === 'vocab');
    document.getElementById('view-quiz').classList.toggle('active', tabName === 'quiz');

    if (tabName === 'quiz') {
      showQuizLobby();
    }
  }

  function switchAddMode(mode) {
    document.querySelectorAll('.seg-btn[data-add-mode]').forEach((btn) => {
      const isActive = btn.getAttribute('data-add-mode') === mode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    ['manual', 'image', 'file'].forEach((m) => {
      const panel = document.getElementById('panel-add-' + m);
      if (panel) panel.classList.toggle('active', m === mode);
    });
  }

  // ==================== DECK SELECTORS & WORD BANK ====================
  function renderDeckSelectors() {
    const decks = Storage.getDecks();
    const activeDeckId = Storage.getActiveDeckId();

    const activeSelect = document.getElementById('active-deck-select');
    const reviewDeckSelect = document.getElementById('review-target-deck');
    const editWordDeck = document.getElementById('edit-word-deck');
    const quizSourceDeck = document.getElementById('quiz-source-deck');

    const prevQuizDeck = quizSourceDeck.value;

    const optionsHtml = decks
      .map((d) => {
        const count = Storage.getWords(d.id).length;
        return '<option value="' + esc(d.id) + '">' + esc(d.name) + ' (' + count + ' từ)</option>';
      })
      .join('');

    activeSelect.innerHTML = optionsHtml;
    activeSelect.value = activeDeckId;

    reviewDeckSelect.innerHTML = optionsHtml;
    reviewDeckSelect.value = activeDeckId;

    editWordDeck.innerHTML = optionsHtml;

    const allCount = Storage.getWords('all').length;
    quizSourceDeck.innerHTML =
      '<option value="all">Tất cả các bộ từ (' + allCount + ' từ)</option>' + optionsHtml;
    if (prevQuizDeck && (prevQuizDeck === 'all' || decks.some((d) => d.id === prevQuizDeck))) {
      quizSourceDeck.value = prevQuizDeck;
    } else {
      quizSourceDeck.value = activeDeckId;
    }

    document.getElementById('total-words-badge').textContent = allCount;
    updateQuizEligibleBadge();
  }

  function statusLabel(status) {
    if (status === 'mastered') return 'Đã thuộc';
    if (status === 'learning') return 'Đang ôn';
    return 'Từ mới';
  }

  function nextStatus(status) {
    if (status === 'new') return 'learning';
    if (status === 'learning') return 'mastered';
    return 'new';
  }

  let openedDeckId = null;

  function renderDeckBoxes() {
    const grid = document.getElementById('deck-boxes-grid');
    if (!grid) return;
    const decks = Storage.getDecks();
    const activeDeckId = Storage.getActiveDeckId();

    const countEl = document.getElementById('deck-boxes-count');
    if (countEl) countEl.textContent = String(decks.length);

    // If opened deck was deleted, close drawer cleanly
    if (openedDeckId && !decks.some((d) => d.id === openedDeckId)) {
      openedDeckId = null;
    }

    const cardsHtml = decks
      .map((d) => {
        const words = Storage.getWords(d.id);
        const total = words.length;
        const newC = words.filter((w) => w.status === 'new').length;
        const learnC = words.filter((w) => w.status === 'learning').length;
        const mastC = words.filter((w) => w.status === 'mastered').length;
        const pct = total ? Math.round((mastC / total) * 100) : 0;
        const isOpen = openedDeckId === d.id;
        const isActive = activeDeckId === d.id;

        return (
          '<article class="deck-box-card' +
          (isActive ? ' is-active' : '') +
          (isOpen ? ' is-open' : '') +
          '" data-deck-box-id="' + esc(d.id) + '">' +
          '  <div class="deck-box-top">' +
          '    <div class="deck-box-title-wrap">' +
          '      <span class="deck-box-icon">' + (isOpen ? '📂' : '📦') + '</span>' +
          '      <span class="deck-box-name" title="' + esc(d.name) + '">' + esc(d.name) + '</span>' +
          '    </div>' +
          '    <div class="deck-box-top-actions">' +
          '      <span class="deck-box-count">' + total + ' từ</span>' +
          '      <button type="button" class="mini-btn btn-box-rename" title="Đổi tên bộ đề">✏️</button>' +
          '      <button type="button" class="mini-btn btn-box-delete" title="Xóa bộ đề">🗑️</button>' +
          '    </div>' +
          '  </div>' +
          '  <div class="deck-box-progress">' +
          '    <div class="deck-box-progress-fill" style="width:' + pct + '%"></div>' +
          '  </div>' +
          '  <div class="deck-box-meta">' +
          '    <span>Mới: <strong>' + newC + '</strong></span>' +
          '    <span>Đang ôn: <strong style="color:var(--amber)">' + learnC + '</strong></span>' +
          '    <span>Thuộc: <strong style="color:var(--emerald)">' + mastC + '</strong></span>' +
          '  </div>' +
          '  <div class="deck-box-actions">' +
          '    <button type="button" class="btn ' + (isOpen ? 'btn-secondary' : 'btn-ghost') + ' btn-sm btn-box-toggle">' +
          (isOpen ? '▲ Thu gọn' : '📂 Mở hộp') +
          '    </button>' +
          '    <button type="button" class="btn btn-primary btn-sm btn-box-quiz">▶ Kiểm tra</button>' +
          '  </div>' +
          '</article>'
        );
      })
      .join('');

    grid.innerHTML =
      cardsHtml +
      '<button type="button" class="deck-box-add" id="btn-deck-box-add-tile">' +
      '  <span class="deck-box-add-plus">＋</span>' +
      '  <span>Tạo bộ đề mới</span>' +
      '</button>';
  }

  function renderWordBank() {
    renderDeckBoxes();

    const drawer = document.getElementById('word-bank-drawer');
    if (drawer) {
      if (!openedDeckId) {
        drawer.classList.add('hidden');
        return;
      }
      drawer.classList.remove('hidden');
    }

    const targetDeckId = openedDeckId || Storage.getActiveDeckId();
    const deckObj = Storage.getDecks().find((d) => d.id === targetDeckId);
    const titleEl = document.getElementById('drawer-deck-title');
    if (titleEl && deckObj) titleEl.textContent = deckObj.name;

    const allDeckWords = Storage.getWords(targetDeckId);

    const newCount = allDeckWords.filter((w) => w.status === 'new').length;
    const learningCount = allDeckWords.filter((w) => w.status === 'learning').length;
    const masteredCount = allDeckWords.filter((w) => w.status === 'mastered').length;

    document.getElementById('stat-total').textContent = allDeckWords.length;
    document.getElementById('stat-new').textContent = newCount;
    document.getElementById('stat-learning').textContent = learningCount;
    document.getElementById('stat-mastered').textContent = masteredCount;

    const query = (document.getElementById('search-words').value || '').trim().toLowerCase();
    const statusFilter = document.getElementById('filter-status').value;

    const filtered = allDeckWords.filter((w) => {
      if (statusFilter !== 'all' && w.status !== statusFilter) return false;
      if (query) {
        const hay = (w.word + ' ' + w.meaning + ' ' + (w.example || '')).toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const container = document.getElementById('word-list-container');
    if (filtered.length === 0) {
      container.innerHTML =
        '<div class="empty-state">' +
        (allDeckWords.length === 0
          ? 'Hộp bộ đề này chưa có từ nào. Hãy nhập từ, dán danh sách, hoặc gửi Ảnh / File ở phía trên để thêm nhanh!'
          : 'Không tìm thấy từ vựng khớp với bộ lọc hiện tại.') +
        '</div>';
      return;
    }

    container.innerHTML = filtered
      .map(
        (w) =>
          '<article class="word-card word-card-compact" data-word-id="' + esc(w.id) + '">' +
          '  <div class="word-card-top">' +
          '    <div class="word-main-info">' +
          '      <span class="word-en">' + esc(w.word) + '</span>' +
          (w.ipa ? '<span class="word-ipa">' + esc(w.ipa) + '</span>' : '') +
          (w.pos ? '<span class="pos-tag">' + esc(w.pos) + '</span>' : '') +
          '    </div>' +
          '    <div class="word-card-actions">' +
          '      <button type="button" class="mini-btn btn-speak-word" title="Phát âm">🔊</button>' +
          '      <button type="button" class="mini-btn btn-edit-word" title="Sửa từ">✏️</button>' +
          '      <button type="button" class="mini-btn btn-del-word" title="Xóa từ">🗑️</button>' +
          '    </div>' +
          '  </div>' +
          '  <div class="word-vi">' + esc(w.meaning) + '</div>' +
          (w.example
            ? '<div class="word-example-wrap">' +
              '  <div class="word-example">' + esc(w.example) +
              '    <button type="button" class="mini-btn mini-trans-btn btn-translate-example" title="Dịch câu ví dụ">Dịch</button>' +
              '  </div>' +
              '  <div class="inline-translation word-ex-trans hidden"></div>' +
              '</div>'
            : '') +
          '  <div class="word-card-footer">' +
          '    <button type="button" class="status-chip status-' + esc(w.status) + ' btn-cycle-status" title="Bấm để đổi trạng thái">' +
          statusLabel(w.status) +
          '    </button>' +
          '    <span>Đúng ' + (w.correctCount || 0) + ' • Sai ' + (w.wrongCount || 0) + '</span>' +
          '  </div>' +
          '</article>'
      )
      .join('');
  }

  // ==================== REVIEW QUEUE (EXTRACTED VOCABULARY) ====================
  function setReviewQueue(items) {
    reviewItems = (items || []).map((item, idx) => ({
      _key: 'rev_' + idx + '_' + Date.now(),
      selected: true,
      word: item.word || '',
      ipa: item.ipa || '',
      pos: item.pos || '',
      meaning: item.meaning || '',
      example: item.example || '',
      audioUrl: item.audioUrl || ''
    }));
    renderReviewQueue();
  }

  function renderReviewQueue() {
    const section = document.getElementById('import-review-section');
    const tbody = document.getElementById('review-list-body');
    const countEl = document.getElementById('review-count-label');

    if (!reviewItems.length) {
      section.classList.add('hidden');
      tbody.innerHTML = '';
      countEl.textContent = '0';
      return;
    }

    section.classList.remove('hidden');
    countEl.textContent = String(reviewItems.length);

    const targetDeckId = document.getElementById('review-target-deck').value || Storage.getActiveDeckId();
    const existingSet = new Set(
      Storage.getWords(targetDeckId).map((w) => Storage.normalizeWordKey(w.word))
    );

    const posOptions = [
      { v: '', l: '-' },
      { v: 'n', l: 'n' },
      { v: 'v', l: 'v' },
      { v: 'adj', l: 'adj' },
      { v: 'adv', l: 'adv' },
      { v: 'phrase', l: 'phrase' },
      { v: 'prep', l: 'prep' },
      { v: 'conj', l: 'conj' },
      { v: 'other', l: 'other' }
    ];

    tbody.innerHTML = reviewItems
      .map((item, idx) => {
        const isDup = existingSet.has(Storage.normalizeWordKey(item.word));
        const noMeaning = !item.meaning || !item.meaning.trim();
        let statusHtml = '<span class="dup-badge dup-new">Sẵn sàng</span>';
        if (noMeaning) statusHtml = '<span class="dup-badge dup-empty">Thiếu nghĩa</span>';
        else if (isDup) statusHtml = '<span class="dup-badge dup-exists">Đã có</span>';

        return (
          '<tr data-rev-idx="' + idx + '">' +
          '  <td><input type="checkbox" class="rev-check" ' + (item.selected ? 'checked' : '') + ' /></td>' +
          '  <td><input type="text" class="input-control input-sm rev-field" data-field="word" value="' + esc(item.word) + '" /></td>' +
          '  <td><input type="text" class="input-control input-sm rev-field" data-field="ipa" value="' + esc(item.ipa) + '" placeholder="/ipa/" /></td>' +
          '  <td><select class="select-control select-sm rev-field" data-field="pos">' +
          posOptions
            .map((p) => '<option value="' + p.v + '"' + (item.pos === p.v ? ' selected' : '') + '>' + p.l + '</option>')
            .join('') +
          '  </select></td>' +
          '  <td><input type="text" class="input-control input-sm rev-field" data-field="meaning" value="' + esc(item.meaning) + '" placeholder="Nhập nghĩa tiếng Việt..." /></td>' +
          '  <td><input type="text" class="input-control input-sm rev-field" data-field="example" value="' + esc(item.example) + '" placeholder="Ví dụ..." /></td>' +
          '  <td>' + statusHtml + '</td>' +
          '  <td style="white-space:nowrap">' +
          '    <button type="button" class="mini-btn rev-speak" title="Nghe phát âm">🔊</button>' +
          '    <button type="button" class="mini-btn rev-del" title="Bỏ dòng này">✕</button>' +
          '  </td>' +
          '</tr>'
        );
      })
      .join('');

    const allChecked = reviewItems.every((i) => i.selected);
    document.getElementById('chk-review-all').checked = allChecked;
  }

  async function runAutoEnrichOnReview() {
    const btn = document.getElementById('btn-review-enrich-all');
    if (!reviewItems.length) return;

    const selected = reviewItems.filter((i) => i.selected);
    if (!selected.length) {
      showToast('Hãy chọn ít nhất 1 từ để tự điền.', 'warning');
      return;
    }

    btn.disabled = true;
    const origText = btn.textContent;
    let doneCount = 0;
    btn.textContent = 'Đang tra cứu (0/' + selected.length + ')...';

    try {
      await Extractor.enrichBatch(selected, () => {
        doneCount++;
        btn.textContent = 'Đang tra cứu (' + doneCount + '/' + selected.length + ')...';
      });
      renderReviewQueue();
      showToast('Đã tự điền Từ chuẩn, IPA, Loại từ, Nghĩa & Ví dụ!', 'success');
    } catch (err) {
      showToast('Không thể tra cứu tự động: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }

  // ==================== HANDLE IMAGE & FILE UPLOADS ====================
  async function handleImageFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f && f.type && f.type.startsWith('image/'));
    if (!files.length) {
      // Check if user dropped non-image files onto image dropzone
      const nonImages = Array.from(fileList || []);
      if (nonImages.length) {
        switchAddMode('file');
        handleDocumentFiles(nonImages);
      }
      return;
    }

    switchAddMode('image');
    const progressBox = document.getElementById('ocr-progress-box');
    const thumbsEl = document.getElementById('ocr-image-thumbs');
    const statusEl = document.getElementById('ocr-progress-text');
    const pctEl = document.getElementById('ocr-progress-pct');
    const barEl = document.getElementById('ocr-progress-bar');
    const rawTextEl = document.getElementById('ocr-raw-text');

    progressBox.classList.remove('hidden');
    thumbsEl.innerHTML = '';
    files.forEach((f) => {
      const img = document.createElement('img');
      img.src = URL.createObjectURL(f);
      img.onload = () => URL.revokeObjectURL(img.src);
      thumbsEl.appendChild(img);
    });

    const mode = document.getElementById('ocr-engine-mode').value;
    const autoMeaning = document.getElementById('chk-ocr-auto-meaning').checked;
    const qualityAlert = document.getElementById('ocr-quality-alert');
    if (qualityAlert) qualityAlert.classList.add('hidden');

    if (mode === 'ai_vision') {
      const inlineKey = (document.getElementById('inline-ai-key').value || '').trim();
      const inlineProvider = document.getElementById('inline-ai-provider').value || 'gemini';
      if (inlineKey) {
        const defaultModel = Extractor.PROVIDER_CONFIG[inlineProvider]?.defaultModel || 'gemini-2.5-flash';
        Storage.updateSettings({
          aiProvider: inlineProvider,
          aiApiKey: inlineKey,
          geminiApiKey: inlineProvider === 'gemini' ? inlineKey : Storage.getSettings().geminiApiKey,
          aiModel: Storage.getSettings().aiProvider === inlineProvider ? Storage.getSettings().aiModel : defaultModel
        });
      }
    }

    try {
      const res = await Extractor.extractImages(files, { mode }, (p) => {
        statusEl.textContent = p.statusText || 'Đang xử lý...';
        pctEl.textContent = (p.pct || 0) + '%';
        barEl.style.width = (p.pct || 0) + '%';
      });

      rawTextEl.value = res.rawText || '';
      if (qualityAlert) {
        qualityAlert.classList.toggle('hidden', !res.lowQualityWarning);
      }

      if (!res.items.length) {
        showToast(
          res.lowQualityWarning
            ? 'Ảnh viết tay/nhiều cột khiến OCR Offline đọc không chuẩn. Hãy dùng chế độ AI Vision!'
            : 'Chưa tách được từ vựng tự động. Bạn có thể sửa văn bản thô bên dưới rồi bấm Phân tích lại.',
          'warning'
        );
        return;
      }

      if (autoMeaning) {
        const missing = res.items.filter((it) => !it.meaning || !it.ipa || !it.pos || !it.example);
        if (missing.length) {
          statusEl.textContent = 'Đang tự động điền IPA, Loại từ, Nghĩa & Ví dụ cho ' + missing.length + ' từ...';
          await Extractor.enrichBatch(missing);
        }
      }

      setReviewQueue(res.items);
      showToast('Đã trích xuất ' + res.items.length + ' từ từ ảnh!', 'success');
      document.getElementById('import-review-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      statusEl.textContent = 'Lỗi: ' + err.message;
      showToast(err.message, 'error');
      if (mode === 'ai_vision' && !Storage.getSettings().aiApiKey) {
        document.getElementById('inline-ai-key').focus();
      }
    }
  }

  async function handleDocumentFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    // If user dropped images into file zone, route cleanly to image extractor
    if (files.every((f) => f.type && f.type.startsWith('image/'))) {
      handleImageFiles(files);
      return;
    }

    switchAddMode('file');
    const progressBox = document.getElementById('file-progress-box');
    const statusEl = document.getElementById('file-progress-text');
    const autoMeaning = document.getElementById('chk-file-auto-meaning').checked;

    progressBox.classList.remove('hidden');

    try {
      const allItems = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const res = await Extractor.extractFromFile(f, (msg) => {
          statusEl.textContent = msg;
        });
        if (res && res.items) {
          allItems.push(...res.items);
        }
      }

      if (!allItems.length) {
        statusEl.textContent = 'Không tìm thấy cặp từ vựng hợp lệ trong file.';
        showToast('Không tách được từ vựng từ file đã chọn.', 'warning');
        return;
      }

      if (autoMeaning) {
        const missing = allItems.filter((it) => !it.meaning || !it.ipa || !it.pos || !it.example);
        if (missing.length) {
          statusEl.textContent = 'Đang tự động điền IPA, Loại từ, Nghĩa & Ví dụ cho ' + missing.length + ' từ...';
          await Extractor.enrichBatch(missing);
        }
      }

      statusEl.textContent = 'Đã đọc xong ' + allItems.length + ' từ vựng từ file!';
      setReviewQueue(allItems);
      showToast('Đã trích xuất ' + allItems.length + ' từ từ file!', 'success');
      document.getElementById('import-review-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      statusEl.textContent = 'Lỗi đọc file: ' + err.message;
      showToast(err.message, 'error');
    }
  }

  // ==================== QUIZ FLOW ====================
  function getCurrentQuizConfig() {
    return {
      deckId: document.getElementById('quiz-source-deck').value || 'all',
      filterStatus: document.getElementById('quiz-filter-status').value || 'all',
      direction: document.getElementById('quiz-direction').value || 'en-vi',
      count: document.getElementById('quiz-count').value || '10',
      shuffle: document.getElementById('chk-quiz-shuffle').checked,
      autoSpeak: document.getElementById('chk-quiz-autospeak').checked
    };
  }

  function updateQuizEligibleBadge() {
    const cfg = getCurrentQuizConfig();
    const list = Quiz.getFilteredPool(Object.assign({}, cfg, { count: 'all' }));
    const badge = document.getElementById('quiz-eligible-badge');
    if (badge) badge.textContent = list.length + ' từ sẵn sàng';
  }

  function showQuizLobby() {
    Quiz.stopQuiz();
    document.getElementById('quiz-lobby').classList.remove('hidden');
    document.getElementById('quiz-stage').classList.add('hidden');
    document.getElementById('quiz-summary').classList.add('hidden');
    updateQuizEligibleBadge();
  }

  function launchQuizMode(mode, customWords) {
    const cfg = getCurrentQuizConfig();
    document.getElementById('quiz-lobby').classList.add('hidden');
    document.getElementById('quiz-summary').classList.add('hidden');
    document.getElementById('quiz-stage').classList.remove('hidden');

    const res = Quiz.startQuiz(mode, cfg, customWords, handleQuizFinished);
    if (!res.ok) {
      showQuizLobby();
      showToast(res.reason || 'Không đủ từ để kiểm tra.', 'warning');
    }
  }

  function handleQuizFinished(snapshot) {
    lastQuizSnapshot = snapshot;
    renderDeckSelectors();
    renderWordBank();

    document.getElementById('quiz-stage').classList.add('hidden');
    document.getElementById('quiz-summary').classList.remove('hidden');

    const total = snapshot.results.length || snapshot.words.length || 1;
    const pct = Math.round((snapshot.correctCount / total) * 100);
    const scale10 = ((snapshot.correctCount / total) * 10).toFixed(1);
    const sec = (snapshot.elapsedMs / 1000).toFixed(1) + 's';

    document.getElementById('summary-percent').textContent = pct + '%';
    document.getElementById('summary-correct').textContent = snapshot.correctCount;
    document.getElementById('summary-wrong').textContent = snapshot.wrongCount;
    document.getElementById('summary-time').textContent = sec;

    const headline = pct >= 90
      ? 'Xuất sắc! Bạn nắm rất vững bộ từ này!'
      : pct >= 70
        ? 'Làm tốt lắm! Tiếp tục phát huy nhé.'
        : 'Cố lên! Hãy ôn lại các từ vừa làm sai bên dưới.';

    document.getElementById('summary-headline').textContent = headline;
    document.getElementById('summary-subtext').textContent =
      (Quiz.MODE_NAMES[snapshot.mode] || '') + ' • Điểm quy đổi: ' + scale10 + ' / 10';

    const wrongItems = snapshot.results.filter((r) => !r.isCorrect);
    const retryWrongBtn = document.getElementById('btn-retry-wrong');
    retryWrongBtn.classList.toggle('hidden', wrongItems.length === 0);

    // Update Quiz Summary Streak celebration banner
    const streakBanner = document.getElementById('summary-streak-banner');
    if (streakBanner && Storage.getStreakSummary) {
      const st = (snapshot.streakEvent && snapshot.streakEvent.summary) || Storage.getStreakSummary();
      const ignited = Boolean(snapshot.streakEvent && snapshot.streakEvent.ignitedToday);
      streakBanner.classList.remove('hidden');
      streakBanner.innerHTML =
        '<span>' +
        (ignited
          ? '🔥 Tuyệt vời! Bạn vừa thắp sáng chuỗi <strong>' + st.current + ' ngày</strong> liên tiếp hôm nay!'
          : st.litToday
            ? '🔥 Chuỗi <strong>' + st.current + ' ngày</strong> đang cháy rực! Kỷ lục của bạn: <strong>' + st.best + ' ngày</strong>.'
            : '⚡ Hôm nay: <strong>' + st.todayActions + '/' + st.dailyGoal + '</strong> hoạt động — cố thêm chút nữa để thắp lửa Streak!') +
        '</span>' +
        '<span class="hint-pill">Mốc tiếp theo: ' + st.nextMilestone + ' ngày 🏆</span>';
    }

    const reviewList = document.getElementById('quiz-review-mistakes');
    reviewList.innerHTML = snapshot.results
      .map(
        (r) =>
          '<div class="review-item-row ' + (r.isCorrect ? 'is-right' : 'is-wrong') + '">' +
          '  <div>' +
          '    <strong>' + esc(r.wordObj.word) + '</strong> ' +
          (r.wordObj.ipa ? '<span class="word-ipa">' + esc(r.wordObj.ipa) + '</span> ' : '') +
          '    — ' + esc(r.wordObj.meaning) +
          '  </div>' +
          '  <div style="font-size:0.84rem;color:var(--text-muted)">' +
          (r.isCorrect
            ? '<span class="text-emerald">✓ ' + esc(r.userAnswer) + '</span>'
            : '<span class="text-rose">✕ Bạn trả lời: ' + esc(r.userAnswer) + '</span> • Đúng: <strong>' + esc(r.correctAnswer) + '</strong>') +
          '  </div>' +
          '</div>'
      )
      .join('');
  }

  // ==================== STREAK MOTIVATION UI ====================
  function getStreakMessage(st) {
    if (st.status === 'lit') {
      if (st.current >= 30) return 'Đỉnh cao kỷ luật! Ngọn lửa ' + st.current + ' ngày đang cháy không thể cản phá!';
      if (st.current >= 14) return 'Quá ấn tượng! Bạn đã giữ thói quen học tiếng Anh hơn 2 tuần liền!';
      if (st.current >= 7) return 'Xuất sắc! Bạn đã vượt mốc 1 tuần liên tiếp — tiếp tục giữ lửa nhé!';
      if (st.current >= 3) return 'Tuyệt vời! Bạn đang tạo đà rất tốt — đừng để tắt lửa ngày mai nhé!';
      return 'Đã thắp sáng ngọn lửa hôm nay! Quay lại ngày mai để nâng chuỗi lên ' + (st.current + 1) + ' ngày!';
    }
    if (st.status === 'pending_keep') {
      const rem = Math.max(1, st.dailyGoal - st.todayActions);
      return 'Còn ' + rem + ' hoạt động nữa là giữ vững chuỗi ' + st.current + ' ngày và nâng lên ' + (st.current + 1) + ' ngày!';
    }
    if (st.status === 'freeze_rescue') {
      return 'Hôm qua bạn lỡ nghỉ 1 ngày — học hôm nay để 🧊 Băng bảo vệ cứu chuỗi ' + st.current + ' ngày ngay!';
    }
    return 'Hoàn thành ' + st.dailyGoal + ' câu kiểm tra hoặc thêm từ mới hôm nay để thắp ngọn lửa đầu tiên!';
  }

  let lastStreakDateKey = '';

  function renderStreakUi(evt) {
    if (!Storage || !Storage.getStreakSummary) return;
    if (Storage.getLocalDateKey) lastStreakDateKey = Storage.getLocalDateKey();
    const st = (evt && evt.summary) || Storage.getStreakSummary();

    const pill = document.getElementById('btn-streak');
    const headerFlame = document.getElementById('header-streak-flame');
    const headerCount = document.getElementById('header-streak-count');
    if (pill && headerCount) {
      const isLit = Boolean(st.litToday);
      const isFreezeRescue = !isLit && st.status === 'freeze_rescue';
      const isPending = !isLit && st.status === 'pending_keep';

      if (headerFlame) {
        headerFlame.textContent = isFreezeRescue ? '🧊' : '🔥';
      }

      // When today is NOT lit yet, show compact today progress (e.g. "1 · 0/5") so a new day is unmistakable!
      if (!isLit && (st.current > 0 || st.todayActions > 0)) {
        headerCount.innerHTML =
          esc(String(st.current)) +
          '<span class="streak-pill-prog">· ' + esc(String(st.todayActions)) + '/' + esc(String(st.dailyGoal)) + '</span>';
      } else {
        headerCount.textContent = String(st.current);
      }

      pill.classList.toggle('is-lit', isLit);
      pill.classList.toggle('is-pending', isPending);
      pill.classList.toggle('is-freeze', isFreezeRescue);
      pill.classList.remove('is-at-risk');
      pill.title = isLit
        ? '🔥 Đã thắp sáng chuỗi ' + st.current + ' ngày hôm nay!'
        : isFreezeRescue
          ? '🧊 Hôm qua bạn lỡ nghỉ 1 ngày — Học đủ ' + st.todayActions + '/' + st.dailyGoal + ' hôm nay để cứu chuỗi ' + st.current + ' ngày!'
          : isPending
            ? 'Ngày mới — Lửa hôm nay chưa thắp (' + st.todayActions + '/' + st.dailyGoal + '). Hoàn thành để lên ' + (st.current + 1) + ' ngày!'
            : 'Chưa có chuỗi • Hôm nay: ' + st.todayActions + '/' + st.dailyGoal + ' hoạt động';

      if (evt && evt.ignitedToday) {
        pill.classList.remove('is-pop');
        void pill.offsetWidth;
        pill.classList.add('is-pop');
      }
    }

    const heroCard = document.getElementById('streak-hero-card');
    const heroFlame = document.getElementById('streak-hero-flame');
    const heroCount = document.getElementById('streak-hero-count');
    const heroMsg = document.getElementById('streak-hero-msg');
    if (heroCard && heroCount && heroMsg) {
      heroCard.classList.toggle('is-lit', st.litToday);
      if (heroFlame) heroFlame.textContent = st.litToday ? '🔥' : (st.status === 'freeze_rescue' ? '🧊' : '✨');
      heroCount.textContent = String(st.current);
      heroMsg.textContent = getStreakMessage(st);
    }

    const todayLbl = document.getElementById('streak-today-label');
    const goalSel = document.getElementById('streak-goal-select');
    const todayBar = document.getElementById('streak-today-bar');
    if (todayLbl) {
      todayLbl.innerHTML =
        'Mục tiêu hôm nay: <strong>' + st.todayActions + ' / ' + st.dailyGoal + '</strong> hoạt động' +
        (st.litToday ? ' <span class="text-emerald">✓ Đạt</span>' : '');
    }
    if (goalSel && [3, 5, 10, 20].includes(st.dailyGoal)) {
      goalSel.value = String(st.dailyGoal);
    }
    if (todayBar) {
      const pct = Math.min(100, Math.round((st.todayActions / Math.max(1, st.dailyGoal)) * 100));
      todayBar.style.width = pct + '%';
    }

    const bestEl = document.getElementById('streak-stat-best');
    const totalEl = document.getElementById('streak-stat-total');
    const freezeEl = document.getElementById('streak-stat-freezes');
    if (bestEl) bestEl.textContent = String(st.best);
    if (totalEl) totalEl.textContent = String(st.totalDaysStudied);
    if (freezeEl) freezeEl.textContent = String(st.freezes);

    const weekStrip = document.getElementById('streak-week-strip');
    if (weekStrip && Array.isArray(st.last7Days)) {
      weekStrip.innerHTML = st.last7Days
        .map((d) => {
          const cls =
            'streak-day-dot' +
            (d.active ? ' is-active' : (d.frozen ? ' is-frozen' : '')) +
            (d.isToday ? ' is-today' : '');
          const icon = d.active ? '🔥' : (d.frozen ? '🧊' : (d.isToday ? '•' : ''));
          return (
            '<div class="streak-day-cell" title="' + esc(d.dateKey) + '">' +
            '  <div class="' + cls + '">' + icon + '</div>' +
            '  <span>' + (d.isToday ? '<strong>Nay</strong>' : esc(d.weekdayLabel)) + '</span>' +
            '</div>'
          );
        })
        .join('');
    }

    const heatmap = document.getElementById('streak-heatmap-grid');
    if (heatmap && Array.isArray(st.last28Days)) {
      heatmap.innerHTML = st.last28Days
        .map((d) => {
          const cls =
            'streak-heat-tile' +
            (d.active ? ' is-active' : (d.frozen ? ' is-frozen' : '')) +
            (d.isToday ? ' is-today' : '');
          const tip = d.dayNum + '/' + d.monthNum + (d.active ? ' — Đã học 🔥' : (d.frozen ? ' — Đã bảo vệ 🧊' : ' — Nghỉ'));
          return '<div class="' + cls + '" title="' + esc(tip) + '"></div>';
        })
        .join('');
    }

    const milestoneBox = document.getElementById('streak-milestone-box');
    if (milestoneBox) {
      milestoneBox.innerHTML =
        '🎯 Mốc tiếp theo: <strong>' + st.nextMilestone + ' ngày</strong> (còn <strong>' + st.daysToMilestone + '</strong> ngày nữa) • Cứ mỗi <strong>7 ngày</strong> liên tiếp được tặng thêm <strong>+1 🧊 Băng bảo vệ</strong>.';
    }
  }

  function handleStreakEvent(evt) {
    renderStreakUi(evt);
    if (!evt || !evt.ignitedToday) return;
    const cur = evt.summary.current;
    if (evt.usedFreeze) {
      showToast('🧊 Băng bảo vệ đã cứu chuỗi! Chuỗi Streak của bạn tiếp tục lên ' + cur + ' ngày 🔥', 'success');
    } else if (evt.earnedFreeze) {
      showToast('🏆 Mốc ' + cur + ' ngày liên tiếp! Bạn nhận thêm +1 🧊 Băng bảo vệ chuỗi!', 'success');
    } else if (evt.milestoneHit) {
      showToast('🎉 Chúc mừng đạt mốc chuỗi ' + cur + ' ngày học tiếng Anh liên tiếp 🔥', 'success');
    } else {
      showToast('🔥 Đã thắp sáng chuỗi ' + cur + ' ngày hôm nay! Tiếp tục phát huy nhé!', 'success');
    }
  }

  // ==================== ACCOUNT AUTH & CLOUD SYNC UI ====================
  function formatSyncTime(ts) {
    if (!ts) return 'Chưa đồng bộ';
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + ' • ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1);
  }

  function switchAuthTab(tabName) {
    document.querySelectorAll('.seg-btn[data-auth-tab]').forEach((btn) => {
      const active = btn.getAttribute('data-auth-tab') === tabName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    ['github', 'password'].forEach((t) => {
      const panel = document.getElementById('auth-panel-' + t);
      if (panel) panel.classList.toggle('active', t === tabName);
    });
  }

  function setAuthPwMode(isRegister) {
    authPasswordIsRegister = Boolean(isRegister);
    const btnLogin = document.getElementById('btn-auth-mode-login');
    const btnReg = document.getElementById('btn-auth-mode-register');
    const submitBtn = document.getElementById('btn-auth-pw-submit');
    const pwInput = document.getElementById('auth-password');

    if (btnLogin && btnReg) {
      btnLogin.className = 'btn btn-sm ' + (authPasswordIsRegister ? 'btn-secondary' : 'btn-primary');
      btnReg.className = 'btn btn-sm ' + (authPasswordIsRegister ? 'btn-primary' : 'btn-secondary');
    }
    if (submitBtn) {
      submitBtn.textContent = authPasswordIsRegister ? 'Tạo tài khoản mới' : 'Đăng nhập';
    }
    if (pwInput) {
      pwInput.setAttribute('autocomplete', authPasswordIsRegister ? 'new-password' : 'current-password');
    }
  }

  function refreshSupabaseUi() {
    if (!Auth) return;
    const cfg = Auth.getSupabaseConfig();
    const hasSb = Boolean(cfg.url && cfg.anonKey);
    const urlInput = document.getElementById('sb-url-input');
    const anonInput = document.getElementById('sb-anon-input');
    const banner = document.getElementById('auth-password-mode-banner');
    const lblUser = document.getElementById('lbl-auth-username');
    const inpUser = document.getElementById('auth-username');

    if (urlInput && document.activeElement !== urlInput) urlInput.value = cfg.url || '';
    if (anonInput && document.activeElement !== anonInput) anonInput.value = cfg.anonKey || '';

    if (banner) {
      banner.innerHTML = hasSb
        ? '<strong>☁️ Đang bật Supabase Cloud:</strong> Đăng ký hoặc Đăng nhập bằng <strong>Email &amp; Mật khẩu</strong> sẽ tự động đồng bộ từ vựng giữa mọi thiết bị!'
        : '<strong>💻 Chế độ tài khoản trên thiết bị:</strong> Hỗ trợ ghi nhớ đăng nhập &amp; tách riêng bộ từ từng người trên máy này. Để đồng bộ Máy tính ↔ Điện thoại, hãy dùng tab <strong>☁️ Đồng bộ Cloud (GitHub)</strong> hoặc cấu hình Supabase bên dưới.';
    }
    if (lblUser) lblUser.textContent = hasSb ? 'Email' : 'Tên đăng nhập';
    if (inpUser) {
      inpUser.type = hasSb ? 'email' : 'text';
      inpUser.placeholder = hasSb ? 'VD: ban@gmail.com' : 'VD: minh_anh';
    }
  }

  function renderAuthUi(session, meta) {
    const dot = document.getElementById('header-auth-dot');
    const label = document.getElementById('header-auth-label');
    const loggedOutView = document.getElementById('auth-logged-out-view');
    const loggedInView = document.getElementById('auth-logged-in-view');
    const linkBackRow = document.getElementById('auth-link-back-row');

    const isCloud = Boolean(session && (session.mode === 'github' || session.mode === 'supabase'));

    if (label && dot) {
      if (session) {
        label.textContent = session.displayName || session.username || 'Tài khoản';
        dot.classList.remove('hidden', 'is-cloud', 'is-local');
        dot.classList.add(isCloud ? 'is-cloud' : 'is-local');
      } else {
        label.textContent = '👤 Đăng nhập';
        dot.classList.add('hidden');
        dot.classList.remove('is-cloud', 'is-local');
      }
    }

    if (!loggedOutView || !loggedInView) return;

    if (session && !authLinkingFromLocal) {
      loggedOutView.classList.add('hidden');
      loggedInView.classList.remove('hidden');

      const avatarBox = document.getElementById('auth-avatar-box');
      if (avatarBox) {
        if (session.avatarUrl) {
          avatarBox.innerHTML = '<img src="' + esc(session.avatarUrl) + '" alt="Avatar" />';
        } else {
          const initial = (session.displayName || session.username || 'U').trim().charAt(0).toUpperCase();
          avatarBox.textContent = initial || '👤';
        }
      }

      const nameEl = document.getElementById('auth-user-name');
      const modeEl = document.getElementById('auth-user-mode');
      const syncEl = document.getElementById('auth-last-sync');
      const syncBtn = document.getElementById('btn-auth-sync-now');
      const linkBtn = document.getElementById('btn-auth-link-cloud');

      if (nameEl) nameEl.textContent = session.displayName || session.username || 'Người dùng';
      if (modeEl) {
        if (session.mode === 'github') {
          modeEl.textContent = '☁️ Cloud GitHub Private Gist (@' + session.username + ')';
        } else if (session.mode === 'supabase') {
          modeEl.textContent = '☁️ Cloud Supabase (' + session.username + ')';
        } else {
          modeEl.textContent = '💻 Tài khoản thiết bị (' + (session.remember ? 'Đã ghi nhớ đăng nhập' : 'Chỉ nhớ phiên này') + ')';
        }
      }
      if (syncEl) {
        if (meta && meta.syncing) {
          syncEl.textContent = '⏳ Đang đồng bộ dữ liệu với Cloud...';
        } else if (isCloud) {
          syncEl.textContent = 'Đồng bộ gần nhất: ' + formatSyncTime(session.lastSyncedAt) + ' • Tự lưu khi bạn thêm/sửa từ';
        } else {
          syncEl.textContent = 'Dữ liệu đang lưu riêng trên trình duyệt máy này. Hãy liên kết Cloud để mang từ vựng sang điện thoại.';
        }
      }
      if (syncBtn) {
        syncBtn.classList.toggle('hidden', !isCloud);
        syncBtn.disabled = Boolean(meta && meta.syncing);
        syncBtn.textContent = (meta && meta.syncing) ? '⏳ Đang đồng bộ...' : '🔄 Đồng bộ ngay';
      }
      if (linkBtn) {
        linkBtn.classList.toggle('hidden', isCloud);
      }
    } else {
      loggedOutView.classList.remove('hidden');
      loggedInView.classList.add('hidden');
      if (linkBackRow) linkBackRow.classList.toggle('hidden', !(authLinkingFromLocal && session));
      refreshSupabaseUi();
    }
  }

  function syncInlineAiUi() {
    const ocrModeSelect = document.getElementById('ocr-engine-mode');
    const inlineAiBox = document.getElementById('ai-vision-inline-box');
    const inlineProvider = document.getElementById('inline-ai-provider');
    const inlineKey = document.getElementById('inline-ai-key');
    if (!ocrModeSelect || !inlineAiBox || !inlineProvider || !inlineKey) return;
    const s = Storage.getSettings();
    inlineProvider.value = s.aiProvider || 'gemini';
    inlineKey.value = s.aiApiKey || s.geminiApiKey || '';
    inlineAiBox.classList.toggle('hidden', ocrModeSelect.value !== 'ai_vision');
  }

  // ==================== WIRE EVENTS ON DOM READY ====================
  function init() {
    // Restore remembered login session BEFORE rendering word bank
    if (Storage.setOnStreakChangeListener) {
      Storage.setOnStreakChangeListener(handleStreakEvent);
    }

    if (Auth) {
      Auth.initAuth((session, meta) => {
        renderAuthUi(session, meta);
        if (meta && (meta.synced || meta.loggedOut)) {
          applyTheme(Storage.getSettings().theme);
          syncInlineAiUi();
          renderDeckSelectors();
          renderWordBank();
          renderStreakUi();
          if (meta.synced) {
            showToast('☁️ Đã đồng bộ từ vựng mới nhất từ Cloud!', 'success');
          }
        }
      });
    }

    const settings = Storage.getSettings();
    applyTheme(settings.theme);

    renderDeckSelectors();
    renderWordBank();
    renderStreakUi();

    // Streak Modal & Controls
    const btnStreak = document.getElementById('btn-streak');
    if (btnStreak) {
      btnStreak.addEventListener('click', () => {
        renderStreakUi();
        openModal('modal-streak');
      });
    }
    const streakGoalSel = document.getElementById('streak-goal-select');
    if (streakGoalSel && Storage.setDailyGoal) {
      streakGoalSel.addEventListener('change', () => {
        Storage.setDailyGoal(parseInt(streakGoalSel.value, 10) || 5);
        showToast('Đã cập nhật mục tiêu ' + streakGoalSel.value + ' hoạt động/ngày!', 'success');
      });
    }
    const btnStreakStudy = document.getElementById('btn-streak-start-study');
    if (btnStreakStudy) {
      btnStreakStudy.addEventListener('click', () => {
        closeModal('modal-streak');
        switchMainTab('quiz');
      });
    }

    // Sync with local server (PC <-> Phone on LAN)
    Storage.initServerSync(() => {
      applyTheme(Storage.getSettings().theme);
      syncInlineAiUi();
      renderDeckSelectors();
      renderWordBank();
      renderStreakUi();
      showToast('Đã đồng bộ từ vựng mới nhất!', 'success');
    });

    const refreshStreakForNewDay = () => {
      const nowKey = Storage.getLocalDateKey ? Storage.getLocalDateKey() : '';
      if (!lastStreakDateKey || (nowKey && nowKey !== lastStreakDateKey)) {
        renderStreakUi();
      }
    };

    global.addEventListener('focus', () => {
      renderStreakUi();
      Storage.pullFromServer();
      if (Auth && Auth.getSession()) {
        Auth.syncNow().catch(() => {});
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) renderStreakUi();
    });

    // Automatically refresh Streak right after midnight if tab stays open overnight
    setInterval(refreshStreakForNewDay, 60000);

    // Account Login & Cloud Sync Modal Events
    if (Auth) {
      document.getElementById('btn-account').addEventListener('click', () => {
        authLinkingFromLocal = false;
        renderAuthUi(Auth.getSession(), {});
        openModal('modal-auth');
      });

      document.querySelectorAll('.seg-btn[data-auth-tab]').forEach((btn) => {
        btn.addEventListener('click', () => switchAuthTab(btn.getAttribute('data-auth-tab')));
      });

      document.getElementById('btn-auth-mode-login').addEventListener('click', () => setAuthPwMode(false));
      document.getElementById('btn-auth-mode-register').addEventListener('click', () => setAuthPwMode(true));

      document.getElementById('btn-auth-link-cloud').addEventListener('click', () => {
        authLinkingFromLocal = true;
        switchAuthTab('github');
        renderAuthUi(Auth.getSession(), {});
      });

      document.getElementById('btn-auth-link-cancel').addEventListener('click', () => {
        authLinkingFromLocal = false;
        renderAuthUi(Auth.getSession(), {});
      });

      document.getElementById('form-auth-github').addEventListener('submit', async (e) => {
        e.preventDefault();
        const tokenInput = document.getElementById('auth-gh-token');
        const remember = document.getElementById('chk-auth-gh-remember').checked;
        const submitBtn = document.getElementById('btn-auth-gh-submit');
        const token = tokenInput.value.trim();
        if (!token) return;

        const localSnapToMerge = authLinkingFromLocal ? Storage.exportCloudSnapshot() : null;
        submitBtn.disabled = true;
        const origText = submitBtn.textContent;
        submitBtn.textContent = '⏳ Đang kết nối GitHub Cloud...';
        try {
          const session = await Auth.loginWithGithubToken(token, remember);
          if (localSnapToMerge) {
            Storage.mergeCloudState(localSnapToMerge);
            await Auth.syncNow();
          }
          authLinkingFromLocal = false;
          tokenInput.value = '';
          applyTheme(Storage.getSettings().theme);
          syncInlineAiUi();
          renderDeckSelectors();
          renderWordBank();
          renderStreakUi();
          renderAuthUi(session, {});
          closeModal('modal-auth');
          showToast('☁️ Đã đăng nhập "' + session.displayName + '" và đồng bộ từ vựng lên Cloud!', 'success');
        } catch (err) {
          showToast(err.message || 'Không đăng nhập được bằng GitHub Token.', 'error');
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = origText;
        }
      });

      document.getElementById('form-auth-password').addEventListener('submit', async (e) => {
        e.preventDefault();
        const userVal = document.getElementById('auth-username').value.trim();
        const pwVal = document.getElementById('auth-password').value;
        const remember = document.getElementById('chk-auth-remember').checked;
        const submitBtn = document.getElementById('btn-auth-pw-submit');
        const sbCfg = Auth.getSupabaseConfig();
        const useSupabase = Boolean(sbCfg.url && sbCfg.anonKey);
        const localSnapToMerge = authLinkingFromLocal ? Storage.exportCloudSnapshot() : null;

        submitBtn.disabled = true;
        const origText = submitBtn.textContent;
        submitBtn.textContent = '⏳ Đang xử lý...';
        try {
          let session;
          if (useSupabase) {
            session = await Auth.loginOrRegisterSupabase(authPasswordIsRegister, userVal, pwVal, remember);
            if (localSnapToMerge) {
              Storage.mergeCloudState(localSnapToMerge);
              await Auth.syncNow();
            }
          } else {
            session = authPasswordIsRegister
              ? await Auth.registerLocal(userVal, pwVal, remember)
              : await Auth.loginLocal(userVal, pwVal, remember);
          }
          authLinkingFromLocal = false;
          document.getElementById('auth-password').value = '';
          applyTheme(Storage.getSettings().theme);
          syncInlineAiUi();
          renderDeckSelectors();
          renderWordBank();
          renderStreakUi();
          renderAuthUi(session, {});
          closeModal('modal-auth');
          showToast(
            (authPasswordIsRegister ? 'Đã tạo tài khoản & đăng nhập "' : 'Chào mừng trở lại, "') +
              session.displayName +
              '"!',
            'success'
          );
        } catch (err) {
          showToast(err.message || 'Đăng nhập thất bại.', 'error');
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = origText;
        }
      });

      document.getElementById('btn-save-supabase').addEventListener('click', () => {
        const url = document.getElementById('sb-url-input').value.trim();
        const anon = document.getElementById('sb-anon-input').value.trim();
        if (!url || !anon) {
          showToast('Hãy nhập đủ cả Supabase Project URL và Anon Public Key.', 'warning');
          return;
        }
        Auth.saveSupabaseConfig(url, anon);
        refreshSupabaseUi();
        showToast('Đã lưu cấu hình Supabase Cloud! Giờ bạn có thể Đăng ký / Đăng nhập bằng Email.', 'success');
      });

      document.getElementById('btn-clear-supabase').addEventListener('click', () => {
        Auth.saveSupabaseConfig('', '');
        refreshSupabaseUi();
        showToast('Đã ngắt Supabase, chuyển về tài khoản trên thiết bị.', 'success');
      });

      document.getElementById('btn-auth-sync-now').addEventListener('click', async () => {
        try {
          await Auth.syncNow();
        } catch (err) {
          showToast('Lỗi đồng bộ Cloud: ' + err.message, 'error');
        }
      });

      document.getElementById('btn-auth-logout').addEventListener('click', () => {
        if (!confirm('Đăng xuất khỏi tài khoản hiện tại? Dữ liệu trong tài khoản vẫn được giữ nguyên an toàn.')) return;
        authLinkingFromLocal = false;
        Auth.logout();
        closeModal('modal-auth');
        showToast('Đã đăng xuất tài khoản.', 'success');
      });
    }

    // Navigation Tabs
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchMainTab(btn.getAttribute('data-tab')));
    });

    document.getElementById('brand-home').addEventListener('click', () => switchMainTab('vocab'));

    // Theme Toggle
    document.getElementById('btn-theme-toggle').addEventListener('click', () => {
      const current = Storage.getSettings().theme;
      const next = current === 'dark' ? 'light' : 'dark';
      Storage.updateSettings({ theme: next });
      applyTheme(next);
    });

    // Quick-Add Sub-tabs
    document.querySelectorAll('.seg-btn[data-add-mode]').forEach((btn) => {
      btn.addEventListener('click', () => switchAddMode(btn.getAttribute('data-add-mode')));
    });

    // Deck Bar Actions
    const openCreateDeckModal = () => {
      document.getElementById('deck-modal-mode').value = 'create';
      document.getElementById('modal-deck-title').textContent = 'Tạo bộ đề mới';
      document.getElementById('deck-name-input').value = '';
      openModal('modal-deck');
      document.getElementById('deck-name-input').focus();
    };

    document.getElementById('active-deck-select').addEventListener('change', (e) => {
      Storage.setActiveDeckId(e.target.value);
      if (openedDeckId) openedDeckId = e.target.value;
      renderDeckSelectors();
      renderWordBank();
    });

    document.getElementById('btn-new-deck').addEventListener('click', openCreateDeckModal);
    const btnNewDeckBox = document.getElementById('btn-new-deck-box');
    if (btnNewDeckBox) btnNewDeckBox.addEventListener('click', openCreateDeckModal);

    const btnCloseDrawer = document.getElementById('btn-close-deck-drawer');
    if (btnCloseDrawer) {
      btnCloseDrawer.addEventListener('click', () => {
        openedDeckId = null;
        renderWordBank();
      });
    }

    const deckBoxesGrid = document.getElementById('deck-boxes-grid');
    if (deckBoxesGrid) {
      deckBoxesGrid.addEventListener('click', (e) => {
        if (e.target.closest('#btn-deck-box-add-tile')) {
          openCreateDeckModal();
          return;
        }
        const box = e.target.closest('.deck-box-card[data-deck-box-id]');
        if (!box) return;
        const deckId = box.getAttribute('data-deck-box-id');
        if (!deckId) return;

        if (e.target.closest('.btn-box-quiz')) {
          Storage.setActiveDeckId(deckId);
          renderDeckSelectors();
          switchMainTab('quiz');
          document.getElementById('quiz-source-deck').value = deckId;
          updateQuizEligibleBadge();
          return;
        }
        if (e.target.closest('.btn-box-rename')) {
          Storage.setActiveDeckId(deckId);
          renderDeckSelectors();
          const active = Storage.getDecks().find((d) => d.id === deckId);
          document.getElementById('deck-modal-mode').value = 'rename';
          document.getElementById('modal-deck-title').textContent = 'Đổi tên bộ đề';
          document.getElementById('deck-name-input').value = active ? active.name : '';
          openModal('modal-deck');
          document.getElementById('deck-name-input').focus();
          return;
        }
        if (e.target.closest('.btn-box-delete')) {
          const active = Storage.getDecks().find((d) => d.id === deckId);
          if (!confirm('Xóa hộp bộ đề "' + (active ? active.name : '') + '" cùng toàn bộ từ bên trong?')) return;
          const res = Storage.deleteDeck(deckId);
          if (!res.ok) {
            showToast(res.reason, 'warning');
            return;
          }
          if (openedDeckId === deckId) openedDeckId = null;
          renderDeckSelectors();
          renderWordBank();
          showToast('Đã xóa bộ đề.', 'success');
          return;
        }

        // Toggle open/collapse this Deck Box
        Storage.setActiveDeckId(deckId);
        openedDeckId = openedDeckId === deckId ? null : deckId;
        document.getElementById('search-words').value = '';
        document.getElementById('filter-status').value = 'all';
        renderDeckSelectors();
        renderWordBank();
        if (openedDeckId) {
          const drawerEl = document.getElementById('word-bank-drawer');
          if (drawerEl) drawerEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }

    document.getElementById('btn-rename-deck').addEventListener('click', () => {
      const decks = Storage.getDecks();
      const active = decks.find((d) => d.id === Storage.getActiveDeckId());
      document.getElementById('deck-modal-mode').value = 'rename';
      document.getElementById('modal-deck-title').textContent = 'Đổi tên bộ từ';
      document.getElementById('deck-name-input').value = active ? active.name : '';
      openModal('modal-deck');
      document.getElementById('deck-name-input').focus();
    });

    document.getElementById('btn-delete-deck').addEventListener('click', () => {
      const activeId = Storage.getActiveDeckId();
      const active = Storage.getDecks().find((d) => d.id === activeId);
      if (!confirm('Xóa bộ từ "' + (active ? active.name : '') + '" cùng toàn bộ từ bên trong?')) return;
      const res = Storage.deleteDeck(activeId);
      if (!res.ok) {
        showToast(res.reason, 'warning');
        return;
      }
      renderDeckSelectors();
      renderWordBank();
      showToast('Đã xóa bộ từ.', 'success');
    });

    document.getElementById('form-deck').addEventListener('submit', (e) => {
      e.preventDefault();
      const mode = document.getElementById('deck-modal-mode').value;
      const name = document.getElementById('deck-name-input').value.trim();
      if (!name) return;

      if (mode === 'create') {
        Storage.createDeck(name);
        openedDeckId = null;
        showToast('📦 Đã tạo hộp bộ đề "' + name + '"!', 'success');
      } else {
        Storage.renameDeck(Storage.getActiveDeckId(), name);
        showToast('Đã đổi tên bộ đề!', 'success');
      }
      closeModal('modal-deck');
      renderDeckSelectors();
      renderWordBank();
    });

    // Single Word Add & Auto-Enrich
    document.getElementById('btn-auto-enrich-single').addEventListener('click', async () => {
      const wordInput = document.getElementById('input-word');
      const wordText = wordInput.value.trim();
      if (!wordText) {
        showToast('Hãy nhập từ tiếng Anh trước khi tra cứu.', 'warning');
        wordInput.focus();
        return;
      }
      const btn = document.getElementById('btn-auto-enrich-single');
      btn.disabled = true;
      try {
        const meaningInput = document.getElementById('input-meaning');
        const info = await Extractor.enrichWord(wordText, { needMeaning: !meaningInput.value.trim() });
        if (info.correctedWord) {
          wordInput.value = info.correctedWord;
        }
        if (info.ipa && !document.getElementById('input-ipa').value.trim()) {
          document.getElementById('input-ipa').value = info.ipa;
        }
        if (info.pos && !document.getElementById('input-pos').value) {
          document.getElementById('input-pos').value = info.pos;
        }
        if (info.example && !document.getElementById('input-example').value.trim()) {
          document.getElementById('input-example').value = info.example;
        }
        if (info.meaning && !meaningInput.value.trim()) {
          meaningInput.value = info.meaning;
        }
        wordInput.dataset.audioUrl = info.audioUrl || '';
        showToast(
          info.correctedWord
            ? 'Đã sửa chính tả thành "' + info.correctedWord + '" và điền đủ thông tin!'
            : 'Đã điền thông tin từ điển gợi ý!',
          'success'
        );
      } catch (err) {
        showToast('Không tra cứu được lúc này.', 'error');
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById('form-single-word').addEventListener('submit', (e) => {
      e.preventDefault();
      const wordEl = document.getElementById('input-word');
      const meaningEl = document.getElementById('input-meaning');
      const ipaEl = document.getElementById('input-ipa');
      const posEl = document.getElementById('input-pos');
      const exEl = document.getElementById('input-example');

      const created = Storage.addWord({
        deckId: Storage.getActiveDeckId(),
        word: wordEl.value,
        meaning: meaningEl.value,
        ipa: ipaEl.value,
        pos: posEl.value,
        example: exEl.value,
        audioUrl: wordEl.dataset.audioUrl || ''
      });

      if (!created) return;
      wordEl.value = '';
      meaningEl.value = '';
      ipaEl.value = '';
      posEl.value = '';
      exEl.value = '';
      delete wordEl.dataset.audioUrl;
      wordEl.focus();

      renderDeckSelectors();
      renderWordBank();
      showToast('Đã thêm "' + created.word + '"!', 'success');
    });

    function fillMissingFromLocalDict(items) {
      if (!global.VocabDictionary) return;
      items.forEach((it) => {
        const local = global.VocabDictionary.lookupLocal(it.word);
        if (!local) return;
        if (!it.ipa) it.ipa = local.ipa;
        if (!it.pos) it.pos = local.pos;
        if (!it.meaning) it.meaning = local.meaning;
        if (!it.example) it.example = local.example;
      });
    }

    // Bulk Paste
    document.getElementById('btn-parse-bulk').addEventListener('click', () => {
      const raw = document.getElementById('input-bulk-text').value;
      const items = Extractor.parseVocabularyText(raw);
      if (!items.length) {
        showToast('Không tách được từ nào. Hãy nhập theo dạng: từ - nghĩa.', 'warning');
        return;
      }
      fillMissingFromLocalDict(items);
      setReviewQueue(items);
      showToast('Đã phân tích ' + items.length + ' từ để xem trước!', 'success');
    });

    document.getElementById('btn-add-bulk-direct').addEventListener('click', async () => {
      const raw = document.getElementById('input-bulk-text').value;
      const items = Extractor.parseVocabularyText(raw);
      if (!items.length) {
        showToast('Chưa có từ hợp lệ trong ô dán nhanh.', 'warning');
        return;
      }
      fillMissingFromLocalDict(items);
      const missingMeaning = items.filter((i) => !i.meaning);
      if (missingMeaning.length) {
        setReviewQueue(items);
        showToast('Có ' + missingMeaning.length + ' từ chưa có nghĩa. Bạn có thể bấm "Tự điền IPA & Nghĩa thiếu" bên dưới.', 'warning');
        return;
      }
      const stats = Storage.addWordsBulk(items, Storage.getActiveDeckId(), 'skip');
      document.getElementById('input-bulk-text').value = '';
      renderDeckSelectors();
      renderWordBank();
      showToast('Đã thêm ' + stats.added + ' từ mới (bỏ qua ' + stats.skipped + ' từ trùng).', 'success');
    });

    // Image Dropzone & Picker
    const imageDropzone = document.getElementById('image-dropzone');
    const imageInput = document.getElementById('file-image-input');

    document.getElementById('btn-pick-images').addEventListener('click', (e) => {
      e.stopPropagation();
      imageInput.click();
    });
    imageDropzone.addEventListener('click', () => imageInput.click());
    imageInput.addEventListener('change', (e) => {
      handleImageFiles(e.target.files);
      e.target.value = '';
    });

    ['dragenter', 'dragover'].forEach((ev) => {
      imageDropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        imageDropzone.classList.add('drag-over');
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      imageDropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        imageDropzone.classList.remove('drag-over');
      });
    });
    imageDropzone.addEventListener('drop', (e) => {
      handleImageFiles(e.dataTransfer.files);
    });

    document.getElementById('btn-reparse-ocr').addEventListener('click', () => {
      const raw = document.getElementById('ocr-raw-text').value;
      const items = Extractor.parseVocabularyText(raw);
      if (!items.length) {
        showToast('Chưa tìm thấy từ vựng trong văn bản OCR.', 'warning');
        return;
      }
      setReviewQueue(items);
      showToast('Đã phân tích lại ' + items.length + ' từ!', 'success');
    });

    // File Dropzone & Picker
    const fileDropzone = document.getElementById('file-dropzone');
    const fileInput = document.getElementById('file-doc-input');

    document.getElementById('btn-pick-files').addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.click();
    });
    fileDropzone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      handleDocumentFiles(e.target.files);
      e.target.value = '';
    });

    ['dragenter', 'dragover'].forEach((ev) => {
      fileDropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        fileDropzone.classList.add('drag-over');
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      fileDropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        fileDropzone.classList.remove('drag-over');
      });
    });
    fileDropzone.addEventListener('drop', (e) => {
      handleDocumentFiles(e.dataTransfer.files);
    });

    // Global Ctrl+V Image Paste (works anywhere in vocab view!)
    document.addEventListener('paste', (e) => {
      const vocabActive = document.getElementById('view-vocab').classList.contains('active');
      if (!vocabActive) return;
      const items = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
      const imgFiles = items
        .filter((it) => it.type && it.type.startsWith('image/'))
        .map((it) => it.getAsFile())
        .filter(Boolean);
      if (imgFiles.length) {
        e.preventDefault();
        handleImageFiles(imgFiles);
      }
    });

    // Review Queue Controls
    document.getElementById('chk-review-all').addEventListener('change', (e) => {
      const checked = e.target.checked;
      reviewItems.forEach((it) => { it.selected = checked; });
      renderReviewQueue();
    });

    document.getElementById('review-target-deck').addEventListener('change', renderReviewQueue);

    document.getElementById('review-list-body').addEventListener('input', (e) => {
      const tr = e.target.closest('tr[data-rev-idx]');
      if (!tr) return;
      const idx = parseInt(tr.getAttribute('data-rev-idx'), 10);
      const item = reviewItems[idx];
      if (!item) return;

      if (e.target.classList.contains('rev-field')) {
        const field = e.target.getAttribute('data-field');
        item[field] = e.target.value;
      }
    });

    document.getElementById('review-list-body').addEventListener('change', (e) => {
      const tr = e.target.closest('tr[data-rev-idx]');
      if (!tr) return;
      const idx = parseInt(tr.getAttribute('data-rev-idx'), 10);
      const item = reviewItems[idx];
      if (!item) return;

      if (e.target.classList.contains('rev-check')) {
        item.selected = e.target.checked;
        document.getElementById('chk-review-all').checked = reviewItems.every((i) => i.selected);
      } else if (e.target.classList.contains('rev-field')) {
        const field = e.target.getAttribute('data-field');
        item[field] = e.target.value;
        if (field === 'word' || field === 'meaning') {
          renderReviewQueue();
        }
      }
    });

    document.getElementById('review-list-body').addEventListener('click', (e) => {
      const tr = e.target.closest('tr[data-rev-idx]');
      if (!tr) return;
      const idx = parseInt(tr.getAttribute('data-rev-idx'), 10);
      if (e.target.closest('.rev-speak')) {
        const item = reviewItems[idx];
        if (item && item.word) Quiz.speakWord(item);
        return;
      }
      if (e.target.closest('.rev-del')) {
        reviewItems.splice(idx, 1);
        renderReviewQueue();
      }
    });

    document.getElementById('btn-review-enrich-all').addEventListener('click', runAutoEnrichOnReview);

    document.getElementById('btn-review-clear').addEventListener('click', () => {
      reviewItems = [];
      renderReviewQueue();
    });

    document.getElementById('btn-review-commit').addEventListener('click', () => {
      const selected = reviewItems.filter((i) => i.selected);
      if (!selected.length) {
        showToast('Hãy tích chọn ít nhất 1 từ để lưu.', 'warning');
        return;
      }

      const valid = selected.filter((i) => i.word.trim() && i.meaning.trim());
      if (!valid.length) {
        showToast('Các từ được chọn đang thiếu Nghĩa tiếng Việt. Hãy bấm "Tự điền IPA & Nghĩa thiếu" hoặc tự nhập nghĩa!', 'warning');
        return;
      }

      const targetDeckId = document.getElementById('review-target-deck').value || Storage.getActiveDeckId();
      const dupMode = document.getElementById('review-dup-mode').value || 'skip';
      const stats = Storage.addWordsBulk(valid, targetDeckId, dupMode);

      const remaining = reviewItems.filter((i) => !i.selected || !i.word.trim() || !i.meaning.trim());
      reviewItems = remaining;
      Storage.setActiveDeckId(targetDeckId);
      renderDeckSelectors();
      renderWordBank();
      renderReviewQueue();

      showToast(
        'Đã lưu: +' + stats.added + ' từ mới' +
        (stats.updated ? ', cập nhật ' + stats.updated : '') +
        (stats.skipped ? ', bỏ qua ' + stats.skipped : '') + '.',
        'success'
      );
    });

    // Word Bank Search, Filter, Actions
    document.getElementById('search-words').addEventListener('input', renderWordBank);
    document.getElementById('filter-status').addEventListener('change', renderWordBank);

    document.getElementById('btn-export-deck').addEventListener('click', () => {
      const deckId = Storage.getActiveDeckId();
      const csv = Storage.exportDeckCsv(deckId);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'openvocab-' + deckId + '.csv';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Đã tải xuống file CSV!', 'success');
    });

    document.getElementById('btn-go-quiz-from-deck').addEventListener('click', () => {
      const activeDeckId = Storage.getActiveDeckId();
      switchMainTab('quiz');
      document.getElementById('quiz-source-deck').value = activeDeckId;
      updateQuizEligibleBadge();
    });

    document.getElementById('word-list-container').addEventListener('click', (e) => {
      const card = e.target.closest('.word-card[data-word-id]');
      if (!card) return;
      const wordId = card.getAttribute('data-word-id');
      const wordObj = Storage.getWordById(wordId);
      if (!wordObj) return;

      if (e.target.closest('.btn-translate-example')) {
        const transBtn = e.target.closest('.btn-translate-example');
        const slot = card.querySelector('.word-ex-trans');
        if (!slot || !wordObj.example) return;
        const isOpen = !slot.classList.contains('hidden');
        if (isOpen && slot.dataset.loaded === '1') {
          slot.classList.add('hidden');
          transBtn.classList.remove('is-active');
          return;
        }
        if (slot.dataset.loaded === '1') {
          slot.classList.remove('hidden');
          transBtn.classList.add('is-active');
          return;
        }
        if (transBtn.dataset.busy === '1') return;
        transBtn.dataset.busy = '1';
        transBtn.classList.add('is-active');
        slot.classList.remove('hidden');
        slot.classList.add('is-loading');
        slot.textContent = 'Đang dịch...';
        Extractor.translateEnToVi(wordObj.example)
          .then((vi) => {
            slot.classList.remove('is-loading');
            slot.textContent = vi || 'Không có bản dịch.';
            if (vi) slot.dataset.loaded = '1';
          })
          .catch(() => {
            slot.classList.remove('is-loading');
            slot.textContent = 'Không dịch được lúc này, bấm thử lại.';
            transBtn.classList.remove('is-active');
          })
          .finally(() => {
            transBtn.dataset.busy = '0';
          });
      } else if (e.target.closest('.btn-speak-word')) {
        Quiz.speakWord(wordObj);
      } else if (e.target.closest('.btn-cycle-status')) {
        Storage.updateWord(wordId, { status: nextStatus(wordObj.status) });
        renderWordBank();
      } else if (e.target.closest('.btn-del-word')) {
        Storage.deleteWord(wordId);
        renderDeckSelectors();
        renderWordBank();
        showToast('Đã xóa từ "' + wordObj.word + '".', 'success');
      } else if (e.target.closest('.btn-edit-word')) {
        document.getElementById('edit-word-id').value = wordObj.id;
        document.getElementById('edit-word-text').value = wordObj.word;
        document.getElementById('edit-word-meaning').value = wordObj.meaning;
        document.getElementById('edit-word-ipa').value = wordObj.ipa || '';
        document.getElementById('edit-word-pos').value = wordObj.pos || '';
        document.getElementById('edit-word-status').value = wordObj.status || 'new';
        document.getElementById('edit-word-deck').value = wordObj.deckId;
        document.getElementById('edit-word-example').value = wordObj.example || '';
        openModal('modal-edit-word');
      }
    });

    document.getElementById('form-edit-word').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('edit-word-id').value;
      Storage.updateWord(id, {
        word: document.getElementById('edit-word-text').value.trim(),
        meaning: document.getElementById('edit-word-meaning').value.trim(),
        ipa: document.getElementById('edit-word-ipa').value.trim(),
        pos: document.getElementById('edit-word-pos').value,
        status: document.getElementById('edit-word-status').value,
        deckId: document.getElementById('edit-word-deck').value,
        example: document.getElementById('edit-word-example').value.trim()
      });
      closeModal('modal-edit-word');
      renderDeckSelectors();
      renderWordBank();
      showToast('Đã cập nhật từ vựng!', 'success');
    });

    // Quiz Config & Launchers
    ['quiz-source-deck', 'quiz-filter-status', 'quiz-direction', 'quiz-count'].forEach((id) => {
      document.getElementById(id).addEventListener('change', updateQuizEligibleBadge);
    });

    document.querySelectorAll('.mode-card[data-mode]').forEach((card) => {
      card.addEventListener('click', () => {
        launchQuizMode(card.getAttribute('data-mode'));
      });
    });

    document.getElementById('btn-quiz-exit').addEventListener('click', showQuizLobby);
    document.getElementById('btn-back-to-modes').addEventListener('click', showQuizLobby);

    document.getElementById('btn-retry-all').addEventListener('click', () => {
      if (!lastQuizSnapshot) return showQuizLobby();
      launchQuizMode(lastQuizSnapshot.mode);
    });

    document.getElementById('btn-retry-wrong').addEventListener('click', () => {
      if (!lastQuizSnapshot) return showQuizLobby();
      const wrongWords = lastQuizSnapshot.results.filter((r) => !r.isCorrect).map((r) => r.wordObj);
      if (!wrongWords.length) return showQuizLobby();
      launchQuizMode(lastQuizSnapshot.mode, wrongWords);
    });

    // Mobile Connect Modal
    document.getElementById('btn-mobile-connect').addEventListener('click', async () => {
      openModal('modal-mobile');
      const box = document.getElementById('mobile-lan-content');
      box.innerHTML = '<p class="section-desc">Đang kiểm tra địa chỉ Wi-Fi LAN...</p>';

      try {
        const info = await fetch('/api/info', { cache: 'no-store' }).then((r) => {
          if (!r.ok) throw new Error('No server');
          return r.json();
        });
        const lanUrls = Array.isArray(info.lanUrls) ? info.lanUrls : [];
        const lanInterfaces = Array.isArray(info.lanInterfaces) && info.lanInterfaces.length
          ? info.lanInterfaces
          : lanUrls.map((u) => ({ name: 'LAN', url: u }));

        if (!lanInterfaces.length) {
          box.innerHTML =
            '<p class="section-desc">Chưa lấy được địa chỉ LAN cho điện thoại. ' +
            'Hãy chạy file <code>mo-cong-dien-thoai.bat</code> (bấm Yes cấp quyền Admin) để mở cổng tường lửa và khởi chạy server Node.js.</p>';
          return;
        }

        const primaryUrl = lanInterfaces[0].url;
        const buildQrSrc = (url) =>
          'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(url);

        box.innerHTML =
          '<p class="section-desc">Mở camera điện thoại (cùng Wi-Fi với máy tính) để quét mã QR hoặc nhập link bên dưới:</p>' +
          '<img id="mobile-qr-img" src="' + esc(buildQrSrc(primaryUrl)) + '" alt="QR Code truy cập từ điện thoại" class="mobile-qr-img" onerror="this.style.display=\'none\'" />' +
          lanInterfaces
            .map(
              (ifc) =>
                '<div class="mobile-url-pill">' +
                '  <span class="hint-pill" style="flex-shrink:0">' + esc(ifc.name) + '</span>' +
                '  <code>' + esc(ifc.url) + '</code>' +
                (lanInterfaces.length > 1
                  ? '<button type="button" class="btn btn-ghost btn-sm btn-show-qr" data-url="' + esc(ifc.url) + '">QR</button>'
                  : '') +
                '  <button type="button" class="btn btn-secondary btn-sm btn-copy-lan" data-url="' + esc(ifc.url) + '">Copy</button>' +
                '</div>'
            )
            .join('') +
          '<p class="section-desc" style="font-size:0.82rem">Nếu điện thoại vẫn báo không truy cập được, hãy chạy file <code>mo-cong-dien-thoai.bat</code> trong thư mục <code>D:\\webstudyenglish</code> (bấm <em>Yes</em>) để mở Windows Firewall cổng <code>8080</code>.</p>';

        box.querySelectorAll('.btn-show-qr').forEach((btn) => {
          btn.addEventListener('click', () => {
            const img = document.getElementById('mobile-qr-img');
            if (img) {
              img.style.display = '';
              img.src = buildQrSrc(btn.getAttribute('data-url'));
            }
          });
        });

        box.querySelectorAll('.btn-copy-lan').forEach((btn) => {
          btn.addEventListener('click', async () => {
            try {
              await navigator.clipboard.writeText(btn.getAttribute('data-url'));
              showToast('Đã copy địa chỉ cho điện thoại!', 'success');
            } catch (_) {}
          });
        });
      } catch (_) {
        const isOnlineHost =
          global.location &&
          (global.location.protocol === 'https:' ||
            (global.location.protocol === 'http:' && !/^(localhost|127\.0\.0\.1)$/i.test(global.location.hostname)));

        if (isOnlineHost) {
          const publicUrl = global.location.href.split('#')[0];
          const qrSrc = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(publicUrl);
          box.innerHTML =
            '<p class="section-desc">Quét mã QR hoặc mở link này trên điện thoại (dùng được mọi nơi bằng <strong>4G/5G</strong>, không cần bật máy tính):</p>' +
            '<img id="mobile-qr-img" src="' + esc(qrSrc) + '" alt="QR Code truy cập online" class="mobile-qr-img" onerror="this.style.display=\'none\'" />' +
            '<div class="mobile-url-pill">' +
            '  <span class="hint-pill" style="flex-shrink:0">Online</span>' +
            '  <code>' + esc(publicUrl) + '</code>' +
            '  <button type="button" class="btn btn-secondary btn-sm btn-copy-lan" data-url="' + esc(publicUrl) + '">Copy</button>' +
            '</div>' +
            '<p class="section-desc" style="font-size:0.82rem">Mẹo: Trên điện thoại bạn có thể chọn <em>Thêm vào Màn hình chính (Add to Home Screen)</em> để mở như app. Để chuyển bộ từ giữa các máy, dùng <strong>Cài đặt → Sao lưu / Khôi phục JSON</strong>.</p>';

          box.querySelectorAll('.btn-copy-lan').forEach((btn) => {
            btn.addEventListener('click', async () => {
              try {
                await navigator.clipboard.writeText(btn.getAttribute('data-url'));
                showToast('Đã copy link web online!', 'success');
              } catch (_) {}
            });
          });
        } else {
          box.innerHTML =
            '<p class="section-desc">Bạn đang mở file trực tiếp (<code>file://</code>) hoặc chưa bật server bản mới. ' +
            'Hãy chạy <code>mo-cong-dien-thoai.bat</code> từ thư mục trên máy tính hoặc đưa thư mục <code>deploy-web</code> lên Netlify Drop để dùng qua 4G/5G.</p>';
        }
      }
    });

    // Settings & Modals Close
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });

    // Inline AI Vision Controls Sync
    const ocrModeSelect = document.getElementById('ocr-engine-mode');
    const inlineProvider = document.getElementById('inline-ai-provider');
    const inlineKey = document.getElementById('inline-ai-key');

    syncInlineAiUi();

    ocrModeSelect.addEventListener('change', syncInlineAiUi);

    inlineProvider.addEventListener('change', () => {
      const p = inlineProvider.value;
      const defModel = Extractor.PROVIDER_CONFIG[p]?.defaultModel || 'gemini-2.5-flash';
      Storage.updateSettings({ aiProvider: p, aiModel: defModel });
    });

    inlineKey.addEventListener('input', () => {
      const k = inlineKey.value.trim();
      const p = inlineProvider.value;
      Storage.updateSettings({
        aiApiKey: k,
        geminiApiKey: p === 'gemini' ? k : Storage.getSettings().geminiApiKey
      });
    });

    document.getElementById('setting-ai-provider').addEventListener('change', (e) => {
      const p = e.target.value;
      const defModel = Extractor.PROVIDER_CONFIG[p]?.defaultModel || 'gemini-2.5-flash';
      document.getElementById('setting-gemini-model').value = defModel;
    });

    document.getElementById('btn-settings').addEventListener('click', () => {
      const s = Storage.getSettings();
      document.getElementById('setting-tts-accent').value = s.ttsAccent || 'en-US';
      document.getElementById('setting-tts-rate').value = s.ttsRate || 1.0;
      document.getElementById('setting-tts-rate-val').textContent = (s.ttsRate || 1.0).toFixed(2);
      document.getElementById('setting-ai-provider').value = s.aiProvider || 'gemini';
      document.getElementById('setting-gemini-key').value = s.aiApiKey || s.geminiApiKey || '';
      document.getElementById('setting-gemini-model').value = s.aiModel || s.geminiModel || 'gemini-2.5-flash';
      openModal('modal-settings');
    });

    document.getElementById('setting-tts-rate').addEventListener('input', (e) => {
      document.getElementById('setting-tts-rate-val').textContent = parseFloat(e.target.value).toFixed(2);
    });

    document.getElementById('btn-save-settings').addEventListener('click', () => {
      const provider = document.getElementById('setting-ai-provider').value || 'gemini';
      const key = document.getElementById('setting-gemini-key').value.trim();
      const model = document.getElementById('setting-gemini-model').value.trim() ||
        (Extractor.PROVIDER_CONFIG[provider]?.defaultModel || 'gemini-2.5-flash');

      Storage.updateSettings({
        ttsAccent: document.getElementById('setting-tts-accent').value,
        ttsRate: parseFloat(document.getElementById('setting-tts-rate').value) || 1.0,
        aiProvider: provider,
        aiApiKey: key,
        aiModel: model,
        geminiApiKey: provider === 'gemini' ? key : Storage.getSettings().geminiApiKey,
        geminiModel: provider === 'gemini' ? model : Storage.getSettings().geminiModel
      });
      syncInlineAiUi();
      closeModal('modal-settings');
      showToast('Đã lưu cài đặt!', 'success');
    });

    document.getElementById('btn-backup-export').addEventListener('click', () => {
      const json = Storage.exportFullBackupJson();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'openvocab-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Đã tải xuống file sao lưu JSON!', 'success');
    });

    document.getElementById('input-backup-import').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        Storage.importFullBackupJson(text);
        applyTheme(Storage.getSettings().theme);
        renderDeckSelectors();
        renderWordBank();
        renderStreakUi();
        closeModal('modal-settings');
        showToast('Khôi phục dữ liệu thành công!', 'success');
      } catch (err) {
        showToast(err.message || 'File JSON không hợp lệ.', 'error');
      } finally {
        e.target.value = '';
      }
    });

    document.getElementById('btn-reset-demo').addEventListener('click', () => {
      if (!confirm('Khôi phục về bộ từ mẫu ban đầu? Toàn bộ từ hiện tại sẽ bị thay thế.')) return;
      Storage.resetToSampleData();
      renderDeckSelectors();
      renderWordBank();
      closeModal('modal-settings');
      showToast('Đã khôi phục bộ từ mẫu.', 'success');
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
