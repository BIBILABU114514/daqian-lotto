(()=>{const U='https://gnkhemmaehncrlbexnag.supabase.co',K='sb_publishable_WXMCBXh0fQ1LS8foX91AHQ_tDfZo7ps',D='daqian.v1',T='daqian.session',C=location.hash.includes('access_token');let w,t;const H=x=>({apikey:K,Authorization:'Bearer '+(x||K),'Content-Type':'application/json'});async function S(){let x=JSON.parse(localStorage.getItem(T)||'null'),p=new URLSearchParams(location.hash.slice(1));if(p.get('access_token')){x={t:p.get('access_token')};localStorage.setItem(T,JSON.stringify(x));history.replaceState({},'',location.pathname)}if(!x)return;let r=await fetch(U+'/auth/v1/user',{headers:H(x.t)});if(!r.ok)return localStorage.removeItem(T);x.u=await r.json();return x}async function P(x){if(!x||w)return;w=1;let r=await fetch(U+'/rest/v1/user_state?on_conflict=user_id',{method:'POST',headers:{...H(x.t),Prefer:'resolution=merge-duplicates'},body:JSON.stringify({user_id:x.u.id,payload:{state:JSON.parse(localStorage.getItem(D)||'{"history":[]}')}})});w=0;return r.ok}async function F(x){let r=await fetch(U+'/rest/v1/user_state?user_id=eq.'+x.u.id+'&select=payload',{headers:H(x.t)}),a=await r.json();if(a[0]?.payload?.state){localStorage.setItem(D,JSON.stringify(a[0].payload.state));location.reload()}else P(x)}function B(){let m=document.querySelector('#mine');if(!m||document.querySelector('#cloudSync'))return;let b=document.createElement('button');b.id='cloudSync';b.className='outline';b.textContent='云端同步';b.onclick=async()=>{let x=await S();if(!x){let e=prompt('请输入用于同步的邮箱');if(!e)return;let r=await fetch(U+'/auth/v1/otp',{method:'POST',headers:H(),body:JSON.stringify({email:e,create_user:true,options:{emailRedirectTo:location.origin+location.pathname}})});alert(r.ok?'登录链接已发送，请在邮箱中打开':'发送失败，请稍后再试');return}await P(x);alert('已同步到云端')};m.append(b)}let O=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){let r=O.apply(this,arguments);if(k===D){clearTimeout(t);t=setTimeout(()=>S().then(P),500)}return r};new MutationObserver(B).observe(document.body,{childList:true,subtree:true});B();S().then(x=>x&&C&&F(x)})();(() => {
  const URL = 'https://gnkhemmaehncrlbexnag.supabase.co';
  const KEY = 'sb_publishable_WXMCBXh0fQ1LS8foX91AHQ_tDfZo7ps';
  const STATE_KEY = 'daqian.v1';
  const SESSION_KEY = 'daqian.supabase.session';
  let syncing = false;
  let timer;

  const headers = (token) => ({
    apikey: KEY,
    Authorization: 'Bearer ' + (token || KEY),
    'Content-Type': 'application/json'
  });
  const note = (message, error = false) => {
    const target = document.querySelector('#cloudStatus');
    if (target) { target.textContent = message; target.style.color = error ? '#bc5143' : '#6e766d'; }
  };
  const cleanUrl = () => history.replaceState({}, '', location.pathname + location.search);
  const getSession = async () => {
    const hash = new URLSearchParams(location.hash.slice(1));
    let session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (hash.get('access_token')) {
      session = { access_token: hash.get('access_token'), refresh_token: hash.get('refresh_token'), expires_at: Date.now() + Number(hash.get('expires_in') || 3600) * 1000 };
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      cleanUrl();
    }
    if (!session || !session.access_token) return null;
    const response = await fetch(URL + '/auth/v1/user', { headers: headers(session.access_token) });
    if (!response.ok) { localStorage.removeItem(SESSION_KEY); return null; }
    session.user = await response.json();
    return session;
  };
  const readCloud = async (session) => {
    const response = await fetch(URL + '/rest/v1/user_state?user_id=eq.' + encodeURIComponent(session.user.id) + '&select=payload', { headers: headers(session.access_token) });
    if (!response.ok) throw new Error('读取云端资料失败');
    const rows = await response.json();
    return rows[0] && rows[0].payload;
  };
  const push = async (quiet = true) => {
    const session = await getSession();
    if (!session || syncing) return false;
    syncing = true;
    try {
      const raw = JSON.parse(localStorage.getItem(STATE_KEY) || '{"history":[]}');
      const response = await fetch(URL + '/rest/v1/user_state?on_conflict=user_id', {
        method: 'POST',
        headers: { ...headers(session.access_token), Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({ user_id: session.user.id, payload: { state: raw, synced_at: new Date().toISOString() } })
      });
      if (!response.ok) throw new Error('上传失败');
      if (!quiet) note('已同步到云端');
      return true;
    } catch (error) { if (!quiet) note('同步失败，请稍后再试', true); return false; }
    finally { syncing = false; renderCloud(); }
  };
  const pullOrSeed = async () => {
    const session = await getSession();
    if (!session) return;
    note('正在同步...');
    try {
      const cloud = await readCloud(session);
      if (cloud && cloud.state) {
        localStorage.setItem(STATE_KEY, JSON.stringify(cloud.state));
        location.reload();
      } else {
        await push(true);
        note('本机资料已同步到云端');
      }
    } catch (error) { note('云端连接失败，请稍后重试', true); }
    renderCloud();
  };
  const sendLink = async () => {
    const input = document.querySelector('#cloudEmail');
    const email = input && input.value.trim();
    if (!email) { note('请输入邮箱地址', true); return; }
    note('正在发送登录邮件...');
    const response = await fetch(URL + '/auth/v1/otp', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ email, create_user: true, options: { emailRedirectTo: location.origin + location.pathname } })
    });
    if (response.ok) note('登录链接已发送，请在邮箱中打开');
    else note('发送失败，请稍后再试', true);
  };
  const signOut = () => { localStorage.removeItem(SESSION_KEY); note('已退出云同步'); renderCloud(); };
  const renderCloud = async () => {
    const mine = document.querySelector('#mine');
    if (!mine || mine.querySelector('#cloudBox')) return;
    const session = await getSession();
    const box = document.createElement('section');
    box.id = 'cloudBox'; box.className = 'card'; box.style.marginTop = '14px';
    box.innerHTML = session ? `<div class="card-head"><div class="title">云端同步</div><div class="tag">CLOUD ON</div></div><p class="profile-copy">已登录：${session.user.email || '当前账户'}</p><button class="outline" id="cloudSync">立即同步</button><button class="outline" id="cloudLogout" style="margin-top:9px;border-color:#c8cdc3;color:#6e766d">退出登录</button><div class="notice"><b>※</b><span id="cloudStatus">资料仅对当前登录账户可见。</span></div>` : `<div class="card-head"><div class="title">云端同步</div><div class="tag">OPTIONAL</div></div><p class="profile-copy">使用邮箱登录，在不同设备间同步资料与历签。</p><div class="field" style="margin-top:10px"><label>登录邮箱</label><input id="cloudEmail" type="email" placeholder="name@example.com"></div><button class="outline" id="cloudLogin">发送登录链接</button><div class="notice"><b>※</b><span id="cloudStatus">登录后将同步本机已有资料。</span></div>`;
    mine.append(box);
    const login = document.querySelector('#cloudLogin'); if (login) login.onclick = sendLink;
    const sync = document.querySelector('#cloudSync'); if (sync) sync.onclick = () => push(false);
    const logout = document.querySelector('#cloudLogout'); if (logout) logout.onclick = signOut;
  };
  const originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    const result = originalSetItem.apply(this, arguments);
    if (this === localStorage && key === STATE_KEY) { clearTimeout(timer); timer = setTimeout(() => push(true), 700); }
    return result;
  };
  new MutationObserver(renderCloud).observe(document.body, { childList: true, subtree: true });
  renderCloud();
  getSession().then(session => { if (session && location.hash.includes('access_token')) pullOrSeed(); });
})();
