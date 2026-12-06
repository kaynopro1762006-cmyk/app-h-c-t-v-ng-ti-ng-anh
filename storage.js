/**
 * storage.js — Data persistence & deck/vocabulary management in localStorage
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'openvocab_v1_data';

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function createSampleData() {
    const defaultDeckId = 'deck_sample_core';
    const now = Date.now();
    const samples = [
      { word: 'resilient', ipa: '/rɪˈzɪliənt/', pos: 'adj', meaning: 'kiên cường, mau hồi phục', example: 'She is resilient enough to overcome any setback.' },
      { word: 'ubiquitous', ipa: '/juːˈbɪkwɪtəs/', pos: 'adj', meaning: 'phổ biến khắp mọi nơi', example: 'Smartphones have become ubiquitous in modern life.' },
      { word: 'accomplish', ipa: '/əˈkʌmplɪʃ/', pos: 'v', meaning: 'hoàn thành, đạt được', example: 'We can accomplish great things together.' },
      { word: 'meticulous', ipa: '/məˈtɪkjələs/', pos: 'adj', meaning: 'tỉ mỉ, kỹ lưỡng', example: 'He keeps meticulous notes for every project.' },
      { word: 'collaborate', ipa: '/kəˈlæbəreɪt/', pos: 'v', meaning: 'hợp tác, cộng tác', example: 'Our teams collaborate closely on design.' },
      { word: 'inevitable', ipa: '/ɪnˈevɪtəbl/', pos: 'adj', meaning: 'không thể tránh khỏi', example: 'Change is an inevitable part of growth.' },
      { word: 'eloquent', ipa: '/ˈeləkwənt/', pos: 'adj', meaning: 'hùng biện, lưu loát', example: 'She gave an eloquent speech at the conference.' },
      { word: 'pragmatic', ipa: '/præɡˈmætɪk/', pos: 'adj', meaning: 'thực tế, thực dụng', example: 'Let us take a pragmatic approach to this problem.' },
      { word: 'perseverance', ipa: '/ˌpɜːrsəˈvɪrəns/', pos: 'n', meaning: 'sự kiên trì, bền chí', example: 'Success requires patience and perseverance.' },
      { word: 'ambiguous', ipa: '/æmˈbɪɡjuəs/', pos: 'adj', meaning: 'mơ hồ, hai nghĩa', example: 'The instructions were rather ambiguous.' },
      { word: 'enhance', ipa: '/ɪnˈhæns/', pos: 'v', meaning: 'nâng cao, cải thiện', example: 'Reading daily helps enhance your vocabulary.' },
      { word: 'serendipity', ipa: '/ˌserənˈdɪpəti/', pos: 'n', meaning: 'sự tình cờ may mắn', example: 'Finding that rare book was pure serendipity.' }
    ];

    return {
      activeDeckId: defaultDeckId,
      decks: [
        { id: defaultDeckId, name: 'Từ vựng cốt lõi (Mẫu)', createdAt: now }
      ],
      words: samples.map((item, idx) => ({
        id: uid('w_' + idx),
        deckId: defaultDeckId,
        word: item.word,
        ipa: item.ipa,
        pos: item.pos,
        meaning: item.meaning,
        example: item.example,
        audioUrl: '',
        status: 'new',
        correctCount: 0,
        wrongCount: 0,
        lastReviewedAt: null,
        createdAt: now + idx
      })),
      bestMatchTimeMs: null,
      settings: {
        theme: 'light',
        ttsAccent: 'en-US',
        ttsRate: 1.0,
        aiProvider: 'gemini',
        aiApiKey: '',
        aiModel: 'gemini-2.5-flash',
        geminiApiKey: '',
        geminiModel: 'gemini-2.5-flash'
      }
    };
  }

  let state = loadState();
  let serverSyncAvailable = false;
  let syncTimer = null;
  let onServerSyncCallback = null;

  function isHttpOrigin() {
    return global.location && (global.location.protocol === 'http:' || global.location.protocol === 'https:');
  }

  async function initServerSync(onSynced) {
    if (onSynced) onServerSyncCallback = onSynced;
    if (!isHttpOrigin()) return { serverSync: false, lanUrls: [] };

    try {
      const infoResp = await fetch('/api/info', { cache: 'no-store' });
      if (!infoResp.ok) return { serverSync: false, lanUrls: [] };
      const info = await infoResp.json();
      serverSyncAvailable = Boolean(info && info.serverSync);

      if (serverSyncAvailable) {
        await pullFromServer();
      }
      return info;
    } catch (_) {
      return { serverSync: false, lanUrls: [] };
    }
  }

  async function pullFromServer() {
    if (!serverSyncAvailable) return false;
    try {
      const resp = await fetch('/api/state', { cache: 'no-store' });
      if (resp.status === 204) {
        // Server has no saved state yet; upload current local state
        await pushToServerNow();
        return false;
      }
      if (!resp.ok) return false;
      const remote = await resp.json();
      if (!remote || !Array.isArray(remote.decks) || !Array.isArray(remote.words)) return false;

      const localUpdated = Number(state.updatedAt || 0);
      const remoteUpdated = Number(remote.updatedAt || 0);

      // On a fresh device (only sample words or older timestamp), adopt server state
      if (remoteUpdated > localUpdated || (localUpdated === 0 && remote.words.length > 0)) {
        state = normalizeLoadedState(remote);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        if (onServerSyncCallback) onServerSyncCallback(state);
        return true;
      }
      if (localUpdated > remoteUpdated) {
        await pushToServerNow();
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  async function pushToServerNow() {
    if (!serverSyncAvailable) return;
    try {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state)
      });
    } catch (_) {}
  }

  function scheduleServerPush() {
    if (!serverSyncAvailable) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      pushToServerNow();
    }, 350);
  }

  function normalizeLoadedState(parsed) {
    if (!parsed || !Array.isArray(parsed.decks) || !Array.isArray(parsed.words)) {
      return createSampleData();
    }
    if (parsed.decks.length === 0) {
      parsed.decks.push({ id: 'deck_default', name: 'Bộ từ mặc định', createdAt: Date.now() });
    }
    if (!parsed.decks.some((d) => d.id === parsed.activeDeckId)) {
      parsed.activeDeckId = parsed.decks[0].id;
    }
    parsed.settings = Object.assign(
      {
        theme: 'light',
        ttsAccent: 'en-US',
        ttsRate: 1.0,
        aiProvider: 'gemini',
        aiApiKey: '',
        aiModel: 'gemini-2.5-flash',
        geminiApiKey: '',
        geminiModel: 'gemini-2.5-flash'
      },
      parsed.settings || {}
    );
    if (!parsed.settings.aiApiKey && parsed.settings.geminiApiKey) {
      parsed.settings.aiApiKey = parsed.settings.geminiApiKey;
    }
    if (!parsed.settings.aiModel && parsed.settings.geminiModel) {
      parsed.settings.aiModel = parsed.settings.geminiModel;
    }
    return parsed;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createSampleData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
        return fresh;
      }
      return normalizeLoadedState(JSON.parse(raw));
    } catch (err) {
      console.warn('Failed to load storage, initializing defaults:', err);
      return createSampleData();
    }
  }

  function saveState() {
    try {
      state.updatedAt = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      scheduleServerPush();
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
    }
  }

  function getState() {
    return state;
  }

  function getDecks() {
    return state.decks.slice();
  }

  function getActiveDeckId() {
    return state.activeDeckId;
  }

  function setActiveDeckId(deckId) {
    if (state.decks.some((d) => d.id === deckId)) {
      state.activeDeckId = deckId;
      saveState();
    }
  }

  function createDeck(name) {
    const clean = String(name || '').trim();
    if (!clean) return null;
    const deck = { id: uid('deck'), name: clean, createdAt: Date.now() };
    state.decks.push(deck);
    state.activeDeckId = deck.id;
    saveState();
    return deck;
  }

  function renameDeck(deckId, newName) {
    const clean = String(newName || '').trim();
    if (!clean) return false;
    const deck = state.decks.find((d) => d.id === deckId);
    if (!deck) return false;
    deck.name = clean;
    saveState();
    return true;
  }

  function deleteDeck(deckId) {
    if (state.decks.length <= 1) {
      return { ok: false, reason: 'Cần giữ lại ít nhất 1 bộ từ.' };
    }
    state.decks = state.decks.filter((d) => d.id !== deckId);
    state.words = state.words.filter((w) => w.deckId !== deckId);
    if (state.activeDeckId === deckId) {
      state.activeDeckId = state.decks[0].id;
    }
    saveState();
    return { ok: true };
  }

  function getWords(deckId) {
    if (!deckId || deckId === 'all') {
      return state.words.slice();
    }
    return state.words.filter((w) => w.deckId === deckId);
  }

  function getWordById(id) {
    return state.words.find((w) => w.id === id) || null;
  }

  function normalizeWordKey(word) {
    return String(word || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function addWord(data) {
    const wordText = String(data.word || '').trim();
    const meaningText = String(data.meaning || '').trim();
    if (!wordText || !meaningText) return null;

    const deckId = data.deckId && state.decks.some((d) => d.id === data.deckId)
      ? data.deckId
      : state.activeDeckId;

    const item = {
      id: uid('w'),
      deckId,
      word: wordText,
      ipa: String(data.ipa || '').trim(),
      pos: String(data.pos || '').trim(),
      meaning: meaningText,
      example: String(data.example || '').trim(),
      audioUrl: String(data.audioUrl || '').trim(),
      status: data.status || 'new',
      correctCount: 0,
      wrongCount: 0,
      lastReviewedAt: null,
      createdAt: Date.now()
    };

    state.words.unshift(item);
    saveState();
    return item;
  }

  function addWordsBulk(items, targetDeckId, dupMode) {
    const deckId = targetDeckId && state.decks.some((d) => d.id === targetDeckId)
      ? targetDeckId
      : state.activeDeckId;

    const mode = dupMode || 'skip';
    const existingMap = new Map();
    state.words.forEach((w) => {
      if (w.deckId === deckId) {
        existingMap.set(normalizeWordKey(w.word), w);
      }
    });

    let added = 0;
    let updated = 0;
    let skipped = 0;
    const now = Date.now();

    for (let i = items.length - 1; i >= 0; i--) {
      const raw = items[i];
      const wordText = String(raw.word || '').trim();
      const meaningText = String(raw.meaning || '').trim();
      if (!wordText || !meaningText) {
        skipped++;
        continue;
      }

      const key = normalizeWordKey(wordText);
      const existing = existingMap.get(key);

      if (existing) {
        if (mode === 'skip') {
          skipped++;
          continue;
        }
        if (mode === 'overwrite') {
          existing.word = wordText;
          existing.meaning = meaningText;
          if (raw.ipa) existing.ipa = String(raw.ipa).trim();
          if (raw.pos) existing.pos = String(raw.pos).trim();
          if (raw.example) existing.example = String(raw.example).trim();
          if (raw.audioUrl) existing.audioUrl = String(raw.audioUrl).trim();
          updated++;
          continue;
        }
      }

      const created = {
        id: uid('w'),
        deckId,
        word: wordText,
        ipa: String(raw.ipa || '').trim(),
        pos: String(raw.pos || '').trim(),
        meaning: meaningText,
        example: String(raw.example || '').trim(),
        audioUrl: String(raw.audioUrl || '').trim(),
        status: 'new',
        correctCount: 0,
        wrongCount: 0,
        lastReviewedAt: null,
        createdAt: now + i
      };
      state.words.unshift(created);
      if (mode !== 'allow') {
        existingMap.set(key, created);
      }
      added++;
    }

    saveState();
    return { added, updated, skipped };
  }

  function updateWord(id, patch) {
    const word = state.words.find((w) => w.id === id);
    if (!word) return null;
    Object.assign(word, patch);
    saveState();
    return word;
  }

  function deleteWord(id) {
    const before = state.words.length;
    state.words = state.words.filter((w) => w.id !== id);
    if (state.words.length !== before) {
      saveState();
      return true;
    }
    return false;
  }

  function recordQuizResult(id, isCorrect, explicitStatus) {
    const word = state.words.find((w) => w.id === id);
    if (!word) return;
    word.lastReviewedAt = Date.now();
    if (isCorrect) {
      word.correctCount = (word.correctCount || 0) + 1;
      if (explicitStatus) {
        word.status = explicitStatus;
      } else if (word.status === 'new') {
        word.status = word.correctCount >= 2 ? 'mastered' : 'learning';
      } else if (word.status === 'learning' && word.correctCount >= 2) {
        word.status = 'mastered';
      }
    } else {
      word.wrongCount = (word.wrongCount || 0) + 1;
      word.status = explicitStatus || 'learning';
    }
    saveState();
  }

  function getSettings() {
    return Object.assign({}, state.settings);
  }

  function updateSettings(patch) {
    state.settings = Object.assign({}, state.settings, patch);
    saveState();
    return state.settings;
  }

  function getBestMatchTimeMs() {
    return state.bestMatchTimeMs;
  }

  function updateBestMatchTimeMs(ms) {
    if (state.bestMatchTimeMs === null || ms < state.bestMatchTimeMs) {
      state.bestMatchTimeMs = ms;
      saveState();
      return true;
    }
    return false;
  }

  function csvEscape(val) {
    const str = String(val == null ? '' : val);
    if (/[",\n\r]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function exportDeckCsv(deckId) {
    const rows = [['word', 'ipa', 'pos', 'meaning', 'example', 'status']];
    const list = getWords(deckId);
    list.forEach((w) => {
      rows.push([w.word, w.ipa, w.pos, w.meaning, w.example, w.status]);
    });
    return '\uFEFF' + rows.map((r) => r.map(csvEscape).join(',')).join('\r\n');
  }

  function exportFullBackupJson() {
    const copy = JSON.parse(JSON.stringify(state));
    if (copy.settings) {
      copy.settings.aiApiKey = '';
      copy.settings.geminiApiKey = '';
    }
    return JSON.stringify(copy, null, 2);
  }

  function importFullBackupJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || !Array.isArray(parsed.decks) || !Array.isArray(parsed.words)) {
      throw new Error('File sao lưu JSON không đúng định dạng OpenVocab.');
    }
    const currentAiKey = state.settings && state.settings.aiApiKey ? state.settings.aiApiKey : '';
    const currentGeminiKey = state.settings && state.settings.geminiApiKey ? state.settings.geminiApiKey : '';
    state = normalizeLoadedState(parsed);
    if (!state.settings.aiApiKey && currentAiKey) {
      state.settings.aiApiKey = currentAiKey;
    }
    if (!state.settings.geminiApiKey && currentGeminiKey) {
      state.settings.geminiApiKey = currentGeminiKey;
    }
    saveState();
  }

  function resetToSampleData() {
    const currentSettings = getSettings();
    state = createSampleData();
    state.settings = Object.assign(state.settings, currentSettings);
    saveState();
  }

  global.VocabStorage = {
    getState,
    getDecks,
    getActiveDeckId,
    setActiveDeckId,
    createDeck,
    renameDeck,
    deleteDeck,
    getWords,
    getWordById,
    normalizeWordKey,
    addWord,
    addWordsBulk,
    updateWord,
    deleteWord,
    recordQuizResult,
    getSettings,
    updateSettings,
    getBestMatchTimeMs,
    updateBestMatchTimeMs,
    exportDeckCsv,
    exportFullBackupJson,
    importFullBackupJson,
    resetToSampleData,
    initServerSync,
    pullFromServer
  };
})(window);
