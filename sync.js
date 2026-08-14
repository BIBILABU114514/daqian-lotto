(() => {
  const base = 'https://gnkhemmaehncrlbexnag.supabase.co';
  const key = 'sb_publishable_WXMCBXh0fQ1LS8foX91AHQ_tDfZo7ps';
  const dataKey = 'daqian.v1';
  const sessionKey = 'daqian.personal.session';
  const returned = location.hash.includes('access_token');
  let pending;
  const headers = (token) => ({ apikey: key, Authorization: 'Bearer ' + (token || key), 'Content-Type': 'application/json' });
  async function current() {
    let stored = JSON.parse(localStorage.getItem(sessionKey) || 'null');
    const hash = new URLSearchParams(location.hash.slice(1));
    if (hash.get('access_token')) {
      stored = { token: hash.get('access_token') };
      localStorage.setItem(sessionKey, JSON.stringify(stored));
      history.replaceState({}, '', location.pathname);
    }
    if (!stored) return null;
    const response = await fetch(base + '/auth/v1/user', { headers: headers(stored.token) });
    if (!response.ok) { localStorage.removeItem(sessionKey); return null; }
    stored.user = await response.json();
    return stored;
  }
  async function upload(session) {
    if (!session) return false;
    const state = JSON.parse(localStorage.getItem(dataKey) || '{"history":[]}');
    const response = await fetch(base + '/rest/v1/user_state?on_conflict=user_id', {
      method: 'POST',
      headers: { ...headers(session.token), Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({ user_id: session.user.id, payload: { state } })
    });
    return response.ok;
  }
  async function restore(session) {
    const response = await fetch(base + '/rest/v1/user_state?user_id=eq.' + encodeURIComponent(session.user.id) + '&select=payload', { headers: headers(session.token) });
    if (!response.ok) return;
    const rows = await response.json();
    if (rows[0] && rows[0].payload && rows[0].payload.state) {
      localStorage.setItem(dataKey, JSON.stringify(rows[0].payload.state));
      location.reload();
    } else {
      await upload(session);
    }
  }
  async function sendLogin() {
    const email = prompt('请输入用于同步的邮箱');
    if (!email) return;
    const response = await fetch(base + '/auth/v1/otp', {
      method: 'POST', headers: headers(),
      body: JSON.stringify({ email, create_user: true, options: { emailRedirectTo: location.origin + location.pathname } })
    });
    alert(response.ok ? '登录链接已发送，请在邮箱中打开' : '发送失败，请稍后再试');
  }
  function addButton() {
    const panel = document.querySelector('#mine');
    if (!panel || document.querySelector('#personalCloud')) return;
    const button = document.createElement('button');
    button.id = 'personalCloud'; button.className = 'outline'; button.textContent = '云端同步';
    button.onclick = async () => { const session = await current(); if (!session) return sendLogin(); const ok = await upload(session); alert(ok ? '已同步到云端' : '同步失败，请稍后再试'); };
    panel.append(button);
  }
  const originalSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function(keyName, value) {
    const result = originalSet.apply(this, arguments);
    if (keyName === dataKey) { clearTimeout(pending); pending = setTimeout(() => current().then(upload), 800); }
    return result;
  };
  new MutationObserver(addButton).observe(document.body, { childList: true, subtree: true });
  addButton();
  current().then(session => { if (returned && session) restore(session); });
})();
