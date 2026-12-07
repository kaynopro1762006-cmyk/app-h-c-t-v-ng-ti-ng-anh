/**
 * auth.js — Account login, Remember Me session, and Cloud Sync (GitHub Private Gist & Supabase)
 * Zero external dependencies; works on GitHub Pages, Netlify, localhost, and mobile 4G/5G.
 */
(function (global) {
  'use strict';

  const SESSION_KEY = 'openvocab_v1_session';
  const LOCAL_USERS_KEY = 'openvocab_v1_local_users';
  const SUPABASE_CFG_KEY = 'openvocab_v1_supabase_cfg';
  const GIST_FILENAME = 'openvocab-cloud-data.json';
  const GIST_DESCRIPTION = 'OpenVocab Cloud Vocabulary Backup (Private)';

  let currentSession = null;
  let onAuthChangeCb = null;
  let cloudPushTimer = null;
  let isSyncingNow = false;

  // ==================== CRYPTO / HASH HELPERS ====================
  async function hashPassword(password, salt) {
    const input = String(salt || '') + ':' + String(password || '');
    if (global.crypto && global.crypto.subtle && typeof TextEncoder !== 'undefined') {
      try {
        const bytes = new TextEncoder().encode(input);
        const digest = await global.crypto.subtle.digest('SHA-256', bytes);
        return Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      } catch (_) {}
    }
    // Deterministic fallback hash for non-HTTPS LAN origins
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }

  function sanitizeId(raw) {
    return String(raw || '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_')
      .slice(0, 48);
  }

  function loadLocalUsers() {
    try {
      const raw = localStorage.getItem(LOCAL_USERS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveLocalUsers(users) {
    try {
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
    } catch (_) {}
  }

  function getSupabaseConfig() {
    try {
      const raw = localStorage.getItem(SUPABASE_CFG_KEY);
      if (!raw) return { url: '', anonKey: '' };
      const parsed = JSON.parse(raw);
      return {
        url: String(parsed.url || '').trim().replace(/\/+$/, ''),
        anonKey: String(parsed.anonKey || '').trim()
      };
    } catch (_) {
      return { url: '', anonKey: '' };
    }
  }

  function saveSupabaseConfig(url, anonKey) {
    const clean = {
      url: String(url || '').trim().replace(/\/+$/, ''),
      anonKey: String(anonKey || '').trim()
    };
    localStorage.setItem(SUPABASE_CFG_KEY, JSON.stringify(clean));
    return clean;
  }

  function saveSession(sessionObj, remember) {
    currentSession = sessionObj;
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      if (sessionObj) {
        const payload = JSON.stringify(Object.assign({}, sessionObj, { remember: Boolean(remember) }));
        if (remember) {
          localStorage.setItem(SESSION_KEY, payload);
        } else {
          sessionStorage.setItem(SESSION_KEY, payload);
        }
      }
    } catch (_) {}
    notifyAuthChange();
  }

  function loadStoredSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }

  function notifyAuthChange(extra) {
    if (onAuthChangeCb) {
      onAuthChangeCb(currentSession, extra || {});
    }
  }

  // ==================== LOCAL ACCOUNT AUTH ====================
  async function registerLocal(username, password, remember) {
    const cleanUser = String(username || '').trim();
    if (cleanUser.length < 2) throw new Error('Tên đăng nhập cần tối thiểu 2 ký tự.');
    if (String(password || '').length < 4) throw new Error('Mật khẩu cần tối thiểu 4 ký tự.');

    const users = loadLocalUsers();
    const key = cleanUser.toLowerCase();
    if (users.some((u) => u.key === key)) {
      throw new Error('Tên đăng nhập này đã tồn tại trên máy. Hãy chuyển sang tab Đăng nhập.');
    }

    const salt = 'ov_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    const hash = await hashPassword(password, salt);
    const userObj = {
      key,
      username: cleanUser,
      salt,
      hash,
      createdAt: Date.now()
    };
    users.push(userObj);
    saveLocalUsers(users);

    const ns = 'local_' + sanitizeId(key);
    global.VocabStorage.switchStorageNamespace(ns, true);

    saveSession(
      {
        mode: 'local',
        username: cleanUser,
        displayName: cleanUser,
        namespace: ns,
        avatarUrl: '',
        lastSyncedAt: null
      },
      remember !== false
    );
    return currentSession;
  }

  async function loginLocal(username, password, remember) {
    const cleanUser = String(username || '').trim();
    const key = cleanUser.toLowerCase();
    const users = loadLocalUsers();
    const found = users.find((u) => u.key === key);
    if (!found) {
      throw new Error('Không tìm thấy tài khoản "' + cleanUser + '" trên thiết bị này. Nếu mới dùng thiết bị này, hãy Đăng ký hoặc đăng nhập Cloud GitHub / Supabase.');
    }
    const hash = await hashPassword(password, found.salt);
    if (hash !== found.hash) {
      throw new Error('Mật khẩu không đúng.');
    }

    const ns = 'local_' + sanitizeId(found.key);
    global.VocabStorage.switchStorageNamespace(ns, false);

    saveSession(
      {
        mode: 'local',
        username: found.username,
        displayName: found.username,
        namespace: ns,
        avatarUrl: '',
        lastSyncedAt: null
      },
      remember !== false
    );
    return currentSession;
  }

  // ==================== GITHUB PRIVATE GIST CLOUD SYNC ====================
  async function ghFetch(url, token, options) {
    const opts = Object.assign({}, options || {});
    opts.headers = Object.assign(
      {
        'Accept': 'application/vnd.github+json',
        'Authorization': 'Bearer ' + token
      },
      opts.headers || {}
    );
    const resp = await fetch(url, opts);
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      if (resp.status === 401) throw new Error('GitHub Token không hợp lệ hoặc đã hết hạn.');
      if (resp.status === 403) throw new Error('GitHub Token thiếu quyền "gist" hoặc bị giới hạn tần suất.');
      throw new Error('Lỗi GitHub API (' + resp.status + '): ' + txt.slice(0, 160));
    }
    return resp.json();
  }

  async function findOrCreateGithubGist(token) {
    const gists = await ghFetch('https://api.github.com/gists?per_page=100', token);
    if (Array.isArray(gists)) {
      const found = gists.find((g) => g.files && g.files[GIST_FILENAME]);
      if (found) {
        const detail = await ghFetch('https://api.github.com/gists/' + found.id, token);
        const fileObj = detail.files && detail.files[GIST_FILENAME];
        let content = fileObj ? fileObj.content : '';
        if (fileObj && fileObj.truncated && fileObj.raw_url) {
          const rawResp = await fetch(fileObj.raw_url);
          if (rawResp.ok) content = await rawResp.text();
        }
        return { gistId: detail.id, remoteData: content ? JSON.parse(content) : null, created: false };
      }
    }

    const snapshot = global.VocabStorage.exportCloudSnapshot();
    const created = await ghFetch('https://api.github.com/gists', token, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        description: GIST_DESCRIPTION,
        public: false,
        files: {
          [GIST_FILENAME]: {
            content: JSON.stringify(snapshot, null, 2)
          }
        }
      })
    });
    return { gistId: created.id, remoteData: null, created: true };
  }

  async function pushGithubGist(session, snapshot) {
    if (!session || !session.githubToken || !session.gistId) return;
    await ghFetch('https://api.github.com/gists/' + session.gistId, session.githubToken, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        description: GIST_DESCRIPTION,
        files: {
          [GIST_FILENAME]: {
            content: JSON.stringify(snapshot, null, 2)
          }
        }
      })
    });
    session.lastSyncedAt = Date.now();
    saveSession(session, session.remember !== false);
  }

  async function loginWithGithubToken(token, remember) {
    const cleanToken = String(token || '').trim();
    if (!cleanToken) throw new Error('Hãy dán GitHub Token (có quyền gist).');

    const user = await ghFetch('https://api.github.com/user', cleanToken);
    const ns = 'gh_' + sanitizeId(user.login);
    global.VocabStorage.switchStorageNamespace(ns, true);

    const { gistId, remoteData } = await findOrCreateGithubGist(cleanToken);
    if (remoteData) {
      global.VocabStorage.mergeCloudState(remoteData);
    }

    const session = {
      mode: 'github',
      username: user.login,
      displayName: user.name || user.login,
      avatarUrl: user.avatar_url || '',
      namespace: ns,
      githubToken: cleanToken,
      gistId,
      lastSyncedAt: Date.now(),
      remember: remember !== false
    };

    // Push merged state back so both PC & Phone share the latest union
    await pushGithubGist(session, global.VocabStorage.exportCloudSnapshot());
    saveSession(session, remember !== false);
    return currentSession;
  }

  // ==================== SUPABASE EMAIL/PASSWORD CLOUD AUTH ====================
  async function supabaseAuthRequest(path, body) {
    const cfg = getSupabaseConfig();
    if (!cfg.url || !cfg.anonKey) {
      throw new Error('Chưa cấu hình Supabase URL và Anon Key.');
    }
    const resp = await fetch(cfg.url + path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': cfg.anonKey
      },
      body: JSON.stringify(body)
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(data.error_description || data.msg || data.message || ('Lỗi Supabase Auth (' + resp.status + ')'));
    }
    return data;
  }

  async function ensureValidSupabaseToken(session) {
    const cfg = getSupabaseConfig();
    if (!cfg.url || !cfg.anonKey || !session) return null;
    if (session.expiresAt && Date.now() < session.expiresAt - 60000) {
      return session.accessToken;
    }
    if (!session.refreshToken) return session.accessToken;

    const refreshed = await supabaseAuthRequest('/auth/v1/token?grant_type=refresh_token', {
      refresh_token: session.refreshToken
    });
    session.accessToken = refreshed.access_token;
    session.refreshToken = refreshed.refresh_token || session.refreshToken;
    session.expiresAt = Date.now() + (refreshed.expires_in || 3600) * 1000;
    saveSession(session, session.remember !== false);
    return session.accessToken;
  }

  async function pullSupabaseState(session) {
    const cfg = getSupabaseConfig();
    const token = await ensureValidSupabaseToken(session);
    if (!token) return null;
    const url = cfg.url + '/rest/v1/openvocab_profiles?user_id=eq.' + encodeURIComponent(session.userId) + '&select=data';
    const resp = await fetch(url, {
      headers: {
        'apikey': cfg.anonKey,
        'Authorization': 'Bearer ' + token
      }
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error('Chưa đọc được bảng openvocab_profiles trên Supabase (' + resp.status + '): ' + txt.slice(0, 140));
    }
    const rows = await resp.json();
    return Array.isArray(rows) && rows[0] ? rows[0].data : null;
  }

  async function pushSupabaseState(session, snapshot) {
    const cfg = getSupabaseConfig();
    const token = await ensureValidSupabaseToken(session);
    if (!token) return;
    const url = cfg.url + '/rest/v1/openvocab_profiles?on_conflict=user_id';
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': cfg.anonKey,
        'Authorization': 'Bearer ' + token,
        'Prefer': 'resolution=merge-duplicates'
      },
      body: JSON.stringify({
        user_id: session.userId,
        data: snapshot,
        updated_at: new Date().toISOString()
      })
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error('Không lưu được lên Supabase (' + resp.status + '): ' + txt.slice(0, 140));
    }
    session.lastSyncedAt = Date.now();
    saveSession(session, session.remember !== false);
  }

  async function loginOrRegisterSupabase(isRegister, email, password, remember) {
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail.includes('@')) throw new Error('Hãy nhập địa chỉ Email hợp lệ cho Supabase.');
    if (String(password || '').length < 6) throw new Error('Mật khẩu Supabase cần tối thiểu 6 ký tự.');

    let authData;
    if (isRegister) {
      authData = await supabaseAuthRequest('/auth/v1/signup', { email: cleanEmail, password });
      if (!authData.access_token) {
        throw new Error('Đã tạo tài khoản! Hãy kiểm tra hộp thư Email để xác nhận rồi đăng nhập lại.');
      }
    } else {
      authData = await supabaseAuthRequest('/auth/v1/token?grant_type=password', { email: cleanEmail, password });
    }

    const user = authData.user || {};
    const ns = 'sb_' + sanitizeId(user.id || cleanEmail);
    global.VocabStorage.switchStorageNamespace(ns, true);

    const session = {
      mode: 'supabase',
      userId: user.id,
      username: cleanEmail,
      displayName: cleanEmail.split('@')[0],
      avatarUrl: '',
      namespace: ns,
      accessToken: authData.access_token,
      refreshToken: authData.refresh_token,
      expiresAt: Date.now() + (authData.expires_in || 3600) * 1000,
      lastSyncedAt: null,
      remember: remember !== false
    };

    try {
      const remoteData = await pullSupabaseState(session);
      if (remoteData) global.VocabStorage.mergeCloudState(remoteData);
      await pushSupabaseState(session, global.VocabStorage.exportCloudSnapshot());
    } catch (syncErr) {
      console.warn('Supabase table sync warning:', syncErr);
      saveSession(session, remember !== false);
      throw new Error('Đã đăng nhập thành công, nhưng đồng bộ bảng dữ liệu báo lỗi: ' + syncErr.message);
    }

    saveSession(session, remember !== false);
    return currentSession;
  }

  // ==================== SYNC & LIFECYCLE ====================
  async function syncNow() {
    if (!currentSession || isSyncingNow) return false;
    if (currentSession.mode !== 'github' && currentSession.mode !== 'supabase') return false;

    isSyncingNow = true;
    notifyAuthChange({ syncing: true });
    try {
      if (currentSession.mode === 'github') {
        const detail = await ghFetch('https://api.github.com/gists/' + currentSession.gistId, currentSession.githubToken);
        const fileObj = detail.files && detail.files[GIST_FILENAME];
        let content = fileObj ? fileObj.content : '';
        if (fileObj && fileObj.truncated && fileObj.raw_url) {
          const rawResp = await fetch(fileObj.raw_url);
          if (rawResp.ok) content = await rawResp.text();
        }
        if (content) {
          global.VocabStorage.mergeCloudState(JSON.parse(content));
        }
        await pushGithubGist(currentSession, global.VocabStorage.exportCloudSnapshot());
      } else if (currentSession.mode === 'supabase') {
        const remote = await pullSupabaseState(currentSession);
        if (remote) global.VocabStorage.mergeCloudState(remote);
        await pushSupabaseState(currentSession, global.VocabStorage.exportCloudSnapshot());
      }
      notifyAuthChange({ syncing: false, synced: true });
      return true;
    } finally {
      isSyncingNow = false;
      notifyAuthChange({ syncing: false });
    }
  }

  function scheduleCloudPush(snapshot) {
    if (!currentSession) return;
    if (currentSession.mode !== 'github' && currentSession.mode !== 'supabase') return;
    if (cloudPushTimer) clearTimeout(cloudPushTimer);
    cloudPushTimer = setTimeout(async () => {
      try {
        if (!currentSession) return;
        if (currentSession.mode === 'github') {
          await pushGithubGist(currentSession, snapshot);
        } else if (currentSession.mode === 'supabase') {
          await pushSupabaseState(currentSession, snapshot);
        }
      } catch (err) {
        console.warn('Auto cloud push failed:', err);
      }
    }, 1500);
  }

  function logout() {
    if (cloudPushTimer) clearTimeout(cloudPushTimer);
    currentSession = null;
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    } catch (_) {}
    global.VocabStorage.switchStorageNamespace(null, false);
    notifyAuthChange({ loggedOut: true });
  }

  function getSession() {
    return currentSession;
  }

  async function initAuth(onChange) {
    onAuthChangeCb = onChange || null;
    global.VocabStorage.setOnStateChangeListener((snapshot) => {
      scheduleCloudPush(snapshot);
    });

    const stored = loadStoredSession();
    if (stored && stored.namespace) {
      currentSession = stored;
      global.VocabStorage.switchStorageNamespace(stored.namespace, false);
      notifyAuthChange({ restored: true });

      if (stored.mode === 'github' || stored.mode === 'supabase') {
        syncNow().catch((err) => console.warn('Initial cloud sync failed:', err));
      }
    } else {
      notifyAuthChange({ restored: false });
    }
  }

  global.VocabAuth = {
    initAuth,
    getSession,
    registerLocal,
    loginLocal,
    loginWithGithubToken,
    loginOrRegisterSupabase,
    getSupabaseConfig,
    saveSupabaseConfig,
    syncNow,
    logout
  };
})(window);
