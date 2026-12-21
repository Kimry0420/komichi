// Supabase への保存（つなぎ先が設定されている時だけ動く）
//
// しくみ: 画面で何かあるたびに「送るもの」をこのスマホの送信待ち（outbox）に積み、ログインしていて
// 電波がある時に順番に送る。ログイン前に歩いた分も、あとでログインすれば送られる。
// 同じものを2回送っても壊れないように、コースや感想の番号（uuid）はスマホで決めておく。
(function () {
  const CFG = window.KOMICHI_CONFIG || {};
  const KEY = 'komichi.v1';
  const OUT = KEY + '.outbox', BAD = KEY + '.failed', MAPS = KEY + '.maps';
  const on = !!(CFG.supabaseUrl && CFG.supabaseKey && window.supabase && window.supabase.createClient);
  let sb = null, session = null, busy = false, timer = null, listeners = [], lastError = '';

  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
  const emit = () => listeners.forEach(f => { try { f(); } catch (e) {} });

  // 東京の日付と「0時からの分」から、+09:00 の時刻の文字を作る
  function jst(ymd, min) {
    const d = Math.floor(min / 1440), m = min - d * 1440;
    const base = new Date(ymd + 'T00:00:00+09:00').getTime() + d * 864e5;
    const t = new Date(base + 9 * 36e5), y = t.getUTCFullYear(), mo = t.getUTCMonth() + 1, da = t.getUTCDate();
    const p = n => String(n).padStart(2, '0');
    return `${y}-${p(mo)}-${p(da)}T${p(Math.floor(m / 60))}:${p(m % 60)}:00+09:00`;
  }
  function todayJst() { const t = new Date(Date.now() + 9 * 36e5); return t.toISOString().slice(0, 10); }

  // ───── 送信待ち ─────
  function push(op) {
    if (!on) return;
    const q = read(OUT, []); q.push(Object.assign({ at: new Date().toISOString() }, op)); write(OUT, q);
    soon();
  }
  function soon(ms) { clearTimeout(timer); timer = setTimeout(flush, ms == null ? 300 : ms); }

  // 場所の番号（data.js の id）→ Supabase の uuid、駅の名前 → stations.id
  async function maps(force) {
    let m = read(MAPS, null);
    if (m && !force && m.places && Object.keys(m.places).length) return m;
    const [p, s] = await Promise.all([sb.from('places').select('id,legacy_no'), sb.from('stations').select('id,name')]);
    if (p.error) throw p.error; if (s.error) throw s.error;
    m = { places: {}, back: {}, stations: {} };
    p.data.forEach(r => { if (r.legacy_no != null) { m.places[r.legacy_no] = r.id; m.back[r.id] = r.legacy_no; } });
    s.data.forEach(r => { m.stations[r.name] = r.id; });
    write(MAPS, m); return m;
  }
  const pt = (lat, lng) => (typeof lat === 'number' && typeof lng === 'number') ? `SRID=4326;POINT(${lng} ${lat})` : null;

  function placeId(m, no) { const id = m.places[no]; if (!id) { const e = new Error('場所 ' + no + ' がデータベースにありません（seed.sql を流したか確かめてください）'); e.permanent = true; throw e; } return id; }
  function stationId(m, name) { const id = m.stations[name]; if (!id) { const e = new Error('駅「' + name + '」がデータベースにありません'); e.permanent = true; throw e; } return id; }

  async function run(op, m, uid) {
    const T = (r) => { if (r.error) { const e = new Error(r.error.message || String(r.error)); e.status = r.status; e.code = r.error.code; throw e; } return r.data; };
    switch (op.t) {
      case 'profile':
        T(await sb.from('profiles').upsert({ id: uid, nickname: op.nick }, { onConflict: 'id' }));
        return;
      case 'course': {
        const c = op.c, fixed = c.dinner === 'fixed';
        const row = {
          id: c.id, user_id: uid, kind: 'course', start_mode: 'input',
          start_point: pt(c.stLat, c.stLng), start_at: jst(c.ymd, c.start), end_by: jst(c.ymd, c.end),
          time_slot: c.start < 660 ? 'morning' : c.start < 1020 ? 'day' : c.start < 1200 ? 'evening' : 'night',
          party_size: c.party, budget_max_yen: c.budget || null, title: c.title,
          total_minutes: c.total, total_budget_yen: c.hi, status: c.status || 'walking', confirmed_at: c.confirmedAt,
          dinner_mode: c.dinner, dinner_at: fixed ? jst(c.ymd, c.dinAt) : null,
          dinner_source: fixed ? (c.dinPlaceNo ? 'place' : 'station') : null,
          dinner_place_id: fixed && c.dinPlaceNo ? placeId(m, c.dinPlaceNo) : null,
          dinner_station_id: fixed && !c.dinPlaceNo ? stationId(m, c.dinStation) : null,
          dinner_shop_text: fixed && !c.dinPlaceNo && c.dinShop ? c.dinShop : null
        };
        T(await sb.from('courses').upsert(row, { onConflict: 'id' }));
        return;
      }
      case 'stops': { // コースの場所を全部入れ直す（差し替え・雨の組み直しのあとも）
        const rows = op.stops.map(s => ({ course_id: op.cid, position: s.pos, place_id: placeId(m, s.no), planned_arrive_at: jst(op.ymd, s.start), planned_stay_minutes: s.stay, walk_minutes_from_prev: s.walk, visited_at: s.visited || null, left_at: s.left || null, skipped: !!s.skipped }));
        if (rows.length) T(await sb.from('course_stops').upsert(rows, { onConflict: 'course_id,position' }));
        T(await sb.from('course_stops').delete().eq('course_id', op.cid).gt('position', rows.length));
        return;
      }
      case 'stop':
        T(await sb.from('course_stops').update(op.patch).eq('course_id', op.cid).eq('position', op.pos));
        return;
      case 'course_patch':
        T(await sb.from('courses').update(op.patch).eq('id', op.cid));
        return;
      case 'pr': { // 場所ごとのメモ・感想。入れる（あれば何もしない）→ 直せる列だけ直す
        const f = op.f;
        T(await sb.from('place_reviews').upsert({ id: op.id, course_id: op.cid, position: op.pos, place_id: placeId(m, op.no), user_id: uid, verdict: f.verdict || null, comment: f.comment || null, is_public: !!(f.is_public && f.verdict) }, { onConflict: 'id', ignoreDuplicates: true }));
        T(await sb.from('place_reviews').update({ verdict: f.verdict || null, comment: f.comment || null, is_public: !!(f.is_public && f.verdict) }).eq('id', op.id));
        return;
      }
      case 'pr_delete':
        T(await sb.from('place_reviews').delete().eq('id', op.id));
        return;
      case 'review': { // コース全体の感想（星が必要）
        const f = op.f;
        T(await sb.from('reviews').upsert({ id: op.id, course_id: op.cid, user_id: uid, rating: f.rating, comment: f.comment || null, mood_tags: f.tags || [] }, { onConflict: 'id', ignoreDuplicates: true }));
        T(await sb.from('reviews').update({ rating: f.rating, comment: f.comment || null, mood_tags: f.tags || [] }).eq('id', op.id));
        return;
      }
      case 'review_delete':
        T(await sb.from('reviews').delete().eq('id', op.id));
        return;
      case 'suggest':
        // id は許可されていない列なので送らない（Supabase が決める）
        T(await sb.from('place_suggestions').insert({ user_id: uid, name: op.name, note: '夕ごはんのお店として入力（リストになかった）', course_id: op.cid || null }));
        return;
    }
  }

  // 電波がない・時間切れ・ログイン切れは、あとでもう一度。それ以外（形がおかしい等）は「送れなかった」に回して先へ進む
  const transient = e => !e.permanent && (!e.status || e.status === 401 || e.status === 408 || e.status === 429 || e.status >= 500 || /fetch|network|load failed|timeout/i.test(e.message || ''));

  async function flush() {
    if (!on || busy || !session || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
    const q0 = read(OUT, []); if (!q0.length) return;
    busy = true;
    try {
      const m = await maps();
      const uid = session.user.id;
      // プロフィールは最初に1回（コースより先に要る）
      const nick = (read(KEY + '.me', {}) || {}).nick || 'こみちの散歩人';
      const r = await sb.from('profiles').upsert({ id: uid, nickname: nick }, { onConflict: 'id', ignoreDuplicates: true });
      if (r.error) throw Object.assign(new Error(r.error.message), { status: r.status });
      while (true) {
        const q = read(OUT, []); if (!q.length) break;
        const op = q[0];
        try { await run(op, m, uid); lastError = ''; }
        catch (e) {
          if (transient(e)) { lastError = e.message || String(e); break; }
          const bad = read(BAD, []); bad.push(Object.assign({}, op, { error: (e.code ? e.code + ' ' : '') + (e.message || String(e)) })); write(BAD, bad.slice(-50));
          lastError = e.message || String(e);
        }
        const q2 = read(OUT, []); q2.shift(); write(OUT, q2);
      }
    } catch (e) { lastError = e.message || String(e); }
    busy = false; emit();
    if (read(OUT, []).length) soon(30000);
  }

  // ───── ログイン（メールアドレス＋パスワード）─────
  // iPhone のホーム画面のアプリは Safari と保存場所が別なので、メールのリンクに頼らずアプリの中だけでログインする
  // 戻り値: { session } または { needConfirm: true }（確認メールのリンクを押してもらう必要があるとき）
  async function signUp(email, password) {
    const back = location.origin + location.pathname.replace(/index\.html$/, '');
    const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: back } });
    if (error) throw error;
    // 既に登録済みのアドレスだと、確認メールなしで identities が空で返る
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) { const e = new Error('User already registered'); e.code = 'user_already_exists'; throw e; }
    if (data.session) { session = data.session; emit(); soon(0); return { session: data.session }; }
    return { needConfirm: true };
  }
  async function signIn(email, password) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    session = data.session; emit(); soon(0); return data;
  }
  async function signOut() { await sb.auth.signOut(); session = null; emit(); }

  // ───── みんなの感想 ─────
  async function searchReviews(q, sort) {
    const r = await sb.rpc('search_place_reviews', { p_q: q || null, p_category: null, p_sort: sort === 'good' ? 'good' : 'new', p_limit: 100, p_offset: 0 });
    if (r.error) throw r.error;
    let m = read(MAPS, null); if (!m || !m.back) m = await maps(true);
    return r.data.map(x => Object.assign({}, x, { no: m.back[x.place_id] }));
  }
  async function setHelpful(id, yes) {
    if (!session) throw new Error('ログインしていません');
    const r = yes ? await sb.from('review_helpful').insert({ place_review_id: id, user_id: session.user.id })
      : await sb.from('review_helpful').delete().eq('place_review_id', id).eq('user_id', session.user.id);
    if (r.error && r.error.code !== '23505') throw r.error;
  }

  // ───── 別のスマホで歩いた記録を読む（ログインしたあと）─────
  async function pullHistory() {
    if (!session) return [];
    const m = await maps();
    const c = await sb.from('courses').select('id,title,status,start_at,completed_at,review_skipped_at,created_at,course_stops(position,place_id,visited_at,left_at,skipped,planned_arrive_at,planned_stay_minutes),reviews(id,rating,comment,mood_tags)').in('status', ['completed', 'stopped']).order('created_at');
    if (c.error) throw c.error;
    const pr = await sb.from('place_reviews').select('id,course_id,position,verdict,comment,is_public').eq('user_id', session.user.id);
    if (pr.error) throw pr.error;
    return c.data.map(co => ({ course: co, prs: pr.data.filter(x => x.course_id === co.id), back: m.back }));
  }

  function init() {
    if (!on) return;
    sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: KEY + '.auth' } });
    sb.auth.getSession().then(({ data }) => { session = data.session; emit(); soon(0); });
    sb.auth.onAuthStateChange((ev, s) => { session = s; emit(); if (s) soon(0); });
    window.addEventListener('online', () => soon(0));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') soon(0); });
  }

  window.Sync = {
    on, init, push, flush, uuid, jst, todayJst, signUp, signIn, signOut, searchReviews, setHelpful, pullHistory,
    user: () => (session ? session.user : null),
    pending: () => read(OUT, []).length,
    failed: () => read(BAD, []),
    clearFailed: () => write(BAD, []),
    lastError: () => lastError,
    busy: () => busy,
    onChange: f => listeners.push(f)
  };
})();
