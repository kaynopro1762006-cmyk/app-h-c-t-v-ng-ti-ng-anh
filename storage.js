/**
 * storage.js — Data persistence & deck/vocabulary management in localStorage
 */
(function (global) {
  'use strict';

  const DEFAULT_STORAGE_KEY = 'openvocab_v1_data';
  let currentStorageKey = DEFAULT_STORAGE_KEY;
  let onStateChangeListener = null;
  let onStreakChangeListener = null;

  const STREAK_MILESTONES = [3, 7, 14, 21, 30, 50, 75, 100, 180, 365];

  function getLocalDateKey(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function shiftLocalDateKey(dateKey, deltaDays) {
    const parts = String(dateKey || '').split('-').map((n) => parseInt(n, 10));
    if (parts.length !== 3 || parts.some(isNaN)) return getLocalDateKey();
    const d = new Date(parts[0], parts[1] - 1, parts[2] + deltaDays);
    return getLocalDateKey(d);
  }

  function diffLocalDays(fromKey, toKey) {
    if (!fromKey || !toKey) return 9999;
    const a = String(fromKey).split('-').map((n) => parseInt(n, 10));
    const b = String(toKey).split('-').map((n) => parseInt(n, 10));
    if (a.length !== 3 || b.length !== 3 || a.some(isNaN) || b.some(isNaN)) return 9999;
    const t1 = new Date(a[0], a[1] - 1, a[2]).getTime();
    const t2 = new Date(b[0], b[1] - 1, b[2]).getTime();
    return Math.round((t2 - t1) / 86400000);
  }

  function createDefaultStreak() {
    return {
      current: 0,
      best: 0,
      lastActiveDate: '',
      todayDate: '',
      todayActions: 0,
      dailyGoal: 5,
      activeDates: [],
      frozenDates: [],
      freezes: 1,
      totalDaysStudied: 0
    };
  }

  function normalizeStreak(raw) {
    const def = createDefaultStreak();
    const s = Object.assign(def, raw || {});
    s.current = Math.max(0, parseInt(s.current, 10) || 0);
    s.best = Math.max(s.current, parseInt(s.best, 10) || 0);
    s.todayActions = Math.max(0, parseInt(s.todayActions, 10) || 0);
    s.dailyGoal = Math.max(1, Math.min(50, parseInt(s.dailyGoal, 10) || 5));
    s.freezes = Math.max(0, Math.min(5, isNaN(parseInt(s.freezes, 10)) ? 1 : parseInt(s.freezes, 10)));
    s.lastActiveDate = typeof s.lastActiveDate === 'string' ? s.lastActiveDate : '';
    s.todayDate = typeof s.todayDate === 'string' ? s.todayDate : '';
    const uniqueSorted = (arr) =>
      Array.from(new Set((Array.isArray(arr) ? arr : []).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(String(x)))))
        .sort()
        .slice(-120);
    s.activeDates = uniqueSorted(s.activeDates);
    s.frozenDates = uniqueSorted(s.frozenDates);
    s.totalDaysStudied = Math.max(parseInt(s.totalDaysStudied, 10) || 0, s.activeDates.length);
    return s;
  }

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
      streak: createDefaultStreak(),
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
        localStorage.setItem(currentStorageKey, JSON.stringify(state));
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
    parsed.streak = normalizeStreak(parsed.streak);
    return parsed;
  }

  function loadState(keyOverride) {
    const key = keyOverride || currentStorageKey;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        const fresh = createSampleData();
        localStorage.setItem(key, JSON.stringify(fresh));
        return fresh;
      }
      return normalizeLoadedState(JSON.parse(raw));
    } catch (err) {
      console.warn('Failed to load storage, initializing defaults:', err);
      return createSampleData();
    }
  }

  function saveState(skipCloudNotify) {
    try {
      state.updatedAt = Date.now();
      localStorage.setItem(currentStorageKey, JSON.stringify(state));
      scheduleServerPush();
      if (!skipCloudNotify && onStateChangeListener) {
        onStateChangeListener(exportCloudSnapshot());
      }
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
    }
  }

  function setOnStateChangeListener(fn) {
    onStateChangeListener = typeof fn === 'function' ? fn : null;
  }

  function exportCloudSnapshot() {
    const copy = JSON.parse(JSON.stringify(state));
    if (copy.settings) {
      copy.settings.aiApiKey = '';
      copy.settings.geminiApiKey = '';
    }
    return copy;
  }

  function switchStorageNamespace(namespaceId, inheritGuestIfEmpty) {
    const newKey = namespaceId ? ('openvocab_v1_acct_' + namespaceId) : DEFAULT_STORAGE_KEY;
    if (newKey === currentStorageKey) return state;

    const existingTarget = localStorage.getItem(newKey);
    const prevState = state;
    currentStorageKey = newKey;

    if (!existingTarget && inheritGuestIfEmpty && prevState && Array.isArray(prevState.words)) {
      state = normalizeLoadedState(JSON.parse(JSON.stringify(prevState)));
      localStorage.setItem(currentStorageKey, JSON.stringify(state));
    } else {
      state = loadState(currentStorageKey);
    }
    return state;
  }

  function mergeCloudState(remoteData) {
    if (!remoteData || !Array.isArray(remoteData.decks) || !Array.isArray(remoteData.words)) {
      return state;
    }
    const remote = normalizeLoadedState(JSON.parse(JSON.stringify(remoteData)));
    const localSettings = getSettings();

    // Merge decks by id (keep all non-duplicate decks)
    const deckMap = new Map();
    remote.decks.forEach((d) => deckMap.set(d.id, d));
    state.decks.forEach((d) => {
      if (!deckMap.has(d.id)) {
        // Avoid duplicating sample deck if remote already has user decks & sample deck
        const hasRealRemote = remote.decks.some((rd) => rd.id !== 'deck_sample_core');
        if (d.id === 'deck_sample_core' && hasRealRemote && state.words.filter((w) => w.deckId !== 'deck_sample_core').length === 0) {
          return;
        }
        deckMap.set(d.id, d);
      }
    });

    // Merge words by id or (deckId + normalized word), keeping newer review/progress
    const wordById = new Map();
    const wordByKey = new Map();

    const addOrMerge = (w) => {
      if (!w || !w.word || !deckMap.has(w.deckId)) return;
      const compKey = w.deckId + '::' + normalizeWordKey(w.word);
      const existing = wordById.get(w.id) || wordByKey.get(compKey);
      if (!existing) {
        const clone = Object.assign({}, w);
        wordById.set(clone.id, clone);
        wordByKey.set(compKey, clone);
      } else {
        const exTime = Math.max(existing.lastReviewedAt || 0, existing.createdAt || 0);
        const wTime = Math.max(w.lastReviewedAt || 0, w.createdAt || 0);
        if (wTime > exTime) {
          Object.assign(existing, w);
        } else {
          if (!existing.ipa && w.ipa) existing.ipa = w.ipa;
          if (!existing.pos && w.pos) existing.pos = w.pos;
          if (!existing.example && w.example) existing.example = w.example;
          existing.correctCount = Math.max(existing.correctCount || 0, w.correctCount || 0);
          existing.wrongCount = Math.max(existing.wrongCount || 0, w.wrongCount || 0);
        }
      }
    };

    remote.words.forEach(addOrMerge);
    state.words.forEach(addOrMerge);

    const mergedDecks = Array.from(deckMap.values());
    const mergedWords = Array.from(wordById.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    // Keep user's local API keys safely on device
    const mergedSettings = Object.assign({}, remote.settings || {}, {
      aiApiKey: localSettings.aiApiKey || '',
      geminiApiKey: localSettings.geminiApiKey || '',
      aiProvider: localSettings.aiProvider || (remote.settings && remote.settings.aiProvider) || 'gemini',
      aiModel: localSettings.aiModel || (remote.settings && remote.settings.aiModel) || 'gemini-2.5-flash'
    });

    const preferActive = deckMap.has(remote.activeDeckId)
      ? remote.activeDeckId
      : (deckMap.has(state.activeDeckId) ? state.activeDeckId : mergedDecks[0].id);

    // Smart-merge streak data across devices
    const localSt = normalizeStreak(state.streak);
    const remoteSt = normalizeStreak(remote.streak);
    const todayKey = getLocalDateKey();
    const mergedActiveDates = Array.from(new Set(localSt.activeDates.concat(remoteSt.activeDates))).sort().slice(-120);
    const mergedFrozenDates = Array.from(new Set(localSt.frozenDates.concat(remoteSt.frozenDates))).sort().slice(-120);
    const latestActive = mergedActiveDates.length ? mergedActiveDates[mergedActiveDates.length - 1] : '';
    const mergedTodayActions = Math.max(
      localSt.todayDate === todayKey ? localSt.todayActions : 0,
      remoteSt.todayDate === todayKey ? remoteSt.todayActions : 0
    );
    const mergedStreak = normalizeStreak({
      current: Math.max(
        localSt.lastActiveDate === latestActive ? localSt.current : 0,
        remoteSt.lastActiveDate === latestActive ? remoteSt.current : 0
      ) || Math.max(localSt.current, remoteSt.current),
      best: Math.max(localSt.best, remoteSt.best),
      lastActiveDate: latestActive || localSt.lastActiveDate || remoteSt.lastActiveDate,
      todayDate: mergedTodayActions > 0 ? todayKey : (localSt.todayDate || remoteSt.todayDate),
      todayActions: mergedTodayActions,
      dailyGoal: localSt.dailyGoal || remoteSt.dailyGoal || 5,
      activeDates: mergedActiveDates,
      frozenDates: mergedFrozenDates,
      freezes: Math.max(localSt.freezes, remoteSt.freezes),
      totalDaysStudied: Math.max(localSt.totalDaysStudied, remoteSt.totalDaysStudied, mergedActiveDates.length)
    });

    state = normalizeLoadedState({
      activeDeckId: preferActive,
      decks: mergedDecks,
      words: mergedWords,
      bestMatchTimeMs:
        state.bestMatchTimeMs && remote.bestMatchTimeMs
          ? Math.min(state.bestMatchTimeMs, remote.bestMatchTimeMs)
          : (remote.bestMatchTimeMs || state.bestMatchTimeMs || null),
      streak: mergedStreak,
      settings: mergedSettings,
      updatedAt: Math.max(state.updatedAt || 0, remote.updatedAt || 0, Date.now())
    });

    localStorage.setItem(currentStorageKey, JSON.stringify(state));
    return state;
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
    recordStudyActivity(1);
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

    if (added > 0) {
      recordStudyActivity(Math.min(added, 5));
    } else {
      saveState();
    }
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

  function setOnStreakChangeListener(fn) {
    onStreakChangeListener = typeof fn === 'function' ? fn : null;
  }

  function getStreakSummary() {
    const st = normalizeStreak(state.streak);
    const todayKey = getLocalDateKey();
    const todayActions = st.todayDate === todayKey ? st.todayActions : 0;
    const litToday = st.lastActiveDate === todayKey;
    const daysSinceLast = st.lastActiveDate ? diffLocalDays(st.lastActiveDate, todayKey) : 9999;

    let effectiveCurrent = 0;
    let status = 'idle';
    if (litToday) {
      effectiveCurrent = Math.max(1, st.current);
      status = 'lit';
    } else if (daysSinceLast === 1 && st.current > 0) {
      effectiveCurrent = st.current;
      status = 'pending_keep';
    } else if (daysSinceLast === 2 && st.freezes > 0 && st.current > 0) {
      effectiveCurrent = st.current;
      status = 'freeze_rescue';
    } else {
      effectiveCurrent = 0;
      status = 'idle';
    }

    const nextMilestone = STREAK_MILESTONES.find((m) => m > effectiveCurrent) || (effectiveCurrent + 30);
    const activeSet = new Set(st.activeDates);
    const frozenSet = new Set(st.frozenDates);
    const weekdayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

    const buildDaysList = (count) => {
      const list = [];
      for (let offset = -(count - 1); offset <= 0; offset++) {
        const key = shiftLocalDateKey(todayKey, offset);
        const parts = key.split('-').map((n) => parseInt(n, 10));
        const dObj = new Date(parts[0], parts[1] - 1, parts[2]);
        list.push({
          dateKey: key,
          weekdayLabel: weekdayNames[dObj.getDay()],
          dayNum: parts[2],
          monthNum: parts[1],
          isToday: offset === 0,
          active: activeSet.has(key),
          frozen: frozenSet.has(key)
        });
      }
      return list;
    };

    return {
      current: effectiveCurrent,
      best: Math.max(st.best, effectiveCurrent),
      todayActions,
      dailyGoal: st.dailyGoal,
      litToday,
      status,
      freezes: st.freezes,
      totalDaysStudied: st.totalDaysStudied,
      lastActiveDate: st.lastActiveDate,
      nextMilestone,
      daysToMilestone: Math.max(1, nextMilestone - effectiveCurrent),
      last7Days: buildDaysList(7),
      last28Days: buildDaysList(28)
    };
  }

  function recordStudyActivity(amount, opts) {
    const options = opts || {};
    const st = normalizeStreak(state.streak);
    const todayKey = getLocalDateKey();
    const parsedAmt = parseInt(amount, 10);
    const inc = isNaN(parsedAmt) ? 1 : Math.max(0, parsedAmt);

    if (st.todayDate !== todayKey) {
      st.todayDate = todayKey;
      st.todayActions = 0;
    }
    st.todayActions += inc;
    if (options.completeGoalNow && st.todayActions < st.dailyGoal) {
      st.todayActions = st.dailyGoal;
    }

    const alreadyLit = st.lastActiveDate === todayKey;
    let ignitedToday = false;
    let usedFreeze = false;
    let earnedFreeze = false;
    let milestoneHit = null;

    if (!alreadyLit && st.todayActions >= st.dailyGoal) {
      const gap = st.lastActiveDate ? diffLocalDays(st.lastActiveDate, todayKey) : 9999;
      if (gap === 1 && st.current > 0) {
        st.current += 1;
      } else if (gap === 2 && st.freezes > 0 && st.current > 0) {
        st.freezes -= 1;
        usedFreeze = true;
        const missedKey = shiftLocalDateKey(todayKey, -1);
        if (!st.frozenDates.includes(missedKey)) {
          st.frozenDates.push(missedKey);
        }
        st.current += 1;
      } else {
        st.current = 1;
      }

      st.lastActiveDate = todayKey;
      if (!st.activeDates.includes(todayKey)) {
        st.activeDates.push(todayKey);
      }
      st.totalDaysStudied = Math.max(st.totalDaysStudied + 1, st.activeDates.length);
      st.best = Math.max(st.best, st.current);
      ignitedToday = true;

      if (st.current > 0 && st.current % 7 === 0 && st.freezes < 3) {
        st.freezes += 1;
        earnedFreeze = true;
      }
      if (STREAK_MILESTONES.includes(st.current)) {
        milestoneHit = st.current;
      }
    }

    state.streak = normalizeStreak(st);
    saveState();

    const summary = getStreakSummary();
    const evt = {
      ignitedToday,
      usedFreeze,
      earnedFreeze,
      milestoneHit,
      summary
    };
    if (onStreakChangeListener) {
      onStreakChangeListener(evt);
    }
    return evt;
  }

  function setDailyGoal(goal) {
    const clean = Math.max(1, Math.min(50, parseInt(goal, 10) || 5));
    state.streak = normalizeStreak(state.streak);
    state.streak.dailyGoal = clean;
    saveState();
    const todayKey = getLocalDateKey();
    if (state.streak.todayDate === todayKey && state.streak.todayActions >= clean && state.streak.lastActiveDate !== todayKey) {
      return recordStudyActivity(0);
    }
    const summary = getStreakSummary();
    if (onStreakChangeListener) {
      onStreakChangeListener({ ignitedToday: false, usedFreeze: false, earnedFreeze: false, milestoneHit: null, summary });
    }
    return { ignitedToday: false, summary };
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
    recordStudyActivity(1);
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
    const currentStreak = normalizeStreak(state.streak);
    state = createSampleData();
    state.settings = Object.assign(state.settings, currentSettings);
    state.streak = currentStreak;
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
    getStreakSummary,
    recordStudyActivity,
    setDailyGoal,
    setOnStreakChangeListener,
    getSettings,
    updateSettings,
    getBestMatchTimeMs,
    updateBestMatchTimeMs,
    exportDeckCsv,
    exportFullBackupJson,
    importFullBackupJson,
    resetToSampleData,
    initServerSync,
    pullFromServer,
    setOnStateChangeListener,
    exportCloudSnapshot,
    switchStorageNamespace,
    mergeCloudState
  };
})(window);
