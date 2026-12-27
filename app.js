// こみち 谷根千さんぽ 本体（試作 index.html の中のスクリプトから移した）
{
const P = window.PLACES, E = window.Engine;
const BY = Object.fromEntries(P.map(p => [p.id, p]));
const KEY = 'komichi.v1';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hm = m => Math.floor(m / 60) % 24 + ':' + String(m % 60).padStart(2, '0');
const yen = n => '¥' + n.toLocaleString('ja-JP');
const CAT = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M50 50 C 60 48 62 36 56 30" fill="none" stroke="#1F3354" stroke-width="5" stroke-linecap="round"/><path d="M50 50 C 60 48 62 36 56 30" fill="none" stroke="#F2A65A" stroke-width="2.4" stroke-linecap="round"/><path d="M13 28 L14.5 9.5 L28 19 Z M51 28 L49.5 9.5 L36 19 Z" fill="#FFFCF6" stroke="#1F3354" stroke-width="2.2" stroke-linejoin="round"/><path d="M16.5 22 L17 14 L23 18.5 Z" fill="#F2A65A"/><path d="M47.5 22 L47 14 L41 18.5 Z" fill="#F7C9A0"/><ellipse cx="32" cy="35" rx="21" ry="18" fill="#FFFCF6" stroke="#1F3354" stroke-width="2.2"/><path d="M14 30 C 16 21 26 18 31 19 C 28 24 27 30 22 33 C 19 34 15 33 14 30 Z" fill="#F2A65A"/><path d="M20.5 37 q3 -3.6 6 0 M37.5 37 q3 -3.6 6 0" fill="none" stroke="#1F3354" stroke-width="2.2" stroke-linecap="round"/><path d="M30.4 39.6h3.2l-1.6 1.8z" fill="#1F3354"/><path d="M28.5 42.5 q3.5 4.5 7 0" fill="none" stroke="#1F3354" stroke-width="1.8" stroke-linecap="round"/><circle cx="18" cy="42" r="2.6" fill="#F2A65A" opacity="0.45"/><circle cx="46" cy="42" r="2.6" fill="#F2A65A" opacity="0.45"/><path d="M8 38.5l7 1.2 M8 43l7-.6 M56 38.5l-7 1.2 M56 43l-7-.6" stroke="#1F3354" stroke-width="1.3" stroke-linecap="round"/><path d="M14 50 C 22 56 42 56 50 50 L 49 56.5 C 41 61.5 23 61.5 15 56.5 Z" fill="#1F3354"/><g fill="#FFFCF6"><circle cx="20" cy="54.5" r="1.1"/><circle cx="26" cy="56.6" r="1.1"/><circle cx="32" cy="57.3" r="1.1"/><circle cx="38" cy="56.6" r="1.1"/><circle cx="44" cy="54.5" r="1.1"/></g><path d="M48 54 l7 4 l-2 4 l-6 -4 z" fill="#1F3354"/></svg>`;
const SKY = `<svg class="sky" viewBox="0 0 350 56" preserveAspectRatio="none" aria-hidden="true"><circle cx="300" cy="16" r="11" fill="#F2A65A"/><path d="M0 56 V30 L20 18 L40 30 V26 L62 12 L84 26 V34 L100 24 L118 34 V28 L140 14 L162 28 V32 L180 22 L196 32 V26 L220 10 L244 26 V34 L262 24 L280 34 V28 L304 16 L326 28 V34 L350 24 V56 Z" fill="#2A4066"/><path d="M0 56 V46 L24 36 L48 46 V42 L72 32 L96 42 V48 L116 40 L136 48 V44 L160 34 L184 44 V50 L206 42 L228 50 V44 L252 34 L276 44 V48 L300 38 L324 48 V46 L350 38 V56 Z" fill="#34496B"/><g fill="#F2A65A" opacity=".85"><rect x="62" y="48" width="5" height="5" rx="1"/><rect x="152" y="50" width="5" height="5" rx="1"/><rect x="268" y="50" width="5" height="5" rx="1"/></g></svg>`;

const OPT = {
  st: E.STATIONS.map(s => [s.id, s.n]),
  budget: [[1000, '¥1,000'], [2000, '¥2,000'], [3000, '¥3,000'], [5000, '¥5,000'], [8000, '¥8,000'], [0, '上限なし']],
  comp: ['1人', '友達', '恋人', '家族'],
  mood: ['おまかせ', 'のんびり', '食べ歩き', '文化・アート', '写真・景色'],
  rain: [[false, '晴れ・くもり'], [true, '雨']],
  dinner: [['in', 'コースに入れる'], ['set', 'もう決まっている'], ['none', 'いらない']],
  gear: [['walk', '歩きやすい靴'], ['usual', 'ふつう'], ['dressy', 'ヒール・きれいめ']]
};
const GEAR_NOTE = { walk: 'いっぱい歩ける日。1区間30分くらい歩くこともあるよ', usual: '1区間15分までの歩きで組むよ', dressy: '歩きは少なめ。1区間10分までで組むよ' };
const GEAR_TXT = { walk: '歩きやすい靴', dressy: 'きれいめ' };
const DTIMES = []; for (let m = 17 * 60; m <= 21 * 60 + 30; m += 30) DTIMES.push(m);
const TIMES = []; for (let m = 7 * 60; m <= 22 * 60; m += 30) TIMES.push(m);

let S = { view: 'home', form: { st: 'nippori', start: 660, end: 1020, budget: 3000, comp: '友達', mood: 'おまかせ', rain: false, dinner: 'in', dinAt: 1080, dinPlace: 'st:nippori', dinQ: '', gear: 'usual' }, results: [], seed: 0, course: null, prog: {}, tab: 'list', swap: null, review: null, saved: '', visits: {}, here: null, memo: false, peek: false };
const SY = window.Sync || { on: false, push() {}, user: () => null, pending: () => 0, failed: () => [], uuid: () => String(Date.now()) };
const isoOf = t => (t ? new Date(t).toISOString() : null);
const PARTY = { '1人': 1, '友達': 2, '恋人': 2, '家族': 3 };
// ── Supabase に送るもの（つなぎ先がない時は何もしない）──
function stopRows(c) {
  return c.stops.map((s, i) => { const v = S.visits[i] || {}; return { pos: i + 1, no: s.id, start: s.start, stay: Math.max(1, s.end - s.start), walk: s.walk || 0, visited: isoOf(v.arr), left: isoOf(v.dep), skipped: S.prog[i] === 'skip' }; });
}
function syncStops() { const c = S.course; if (c && c.cid) SY.push({ t: 'stops', cid: c.cid, ymd: c.ymd, stops: stopRows(c) }); }
function syncStop(i, patch) { const c = S.course; if (c && c.cid) SY.push({ t: 'stop', cid: c.cid, pos: i + 1, patch }); }
function syncCourse(c, f) {
  const st = E.STATIONS.find(x => x.id === f.st), set = f.dinner === 'set';
  const [k, v] = String(f.dinPlace || '').split(':');
  const dinShop = set && k === 'st' && (f.dinQ || '').trim() ? f.dinQ.trim() : '';
  SY.push({ t: 'course', c: { id: c.cid, ymd: c.ymd, stLat: st.lat, stLng: st.lng, start: f.start, end: set ? f.dinAt : f.end, title: c.title, total: c.finish - c.stops[0].start, hi: (c.hi || 0) + (c.mhi || 0), party: PARTY[f.comp] || 1, budget: f.budget, dinner: set ? 'fixed' : f.dinner === 'none' ? 'none' : 'in', dinAt: f.dinAt, dinPlaceNo: set && k === 'p' ? +v : null, dinStation: set && k === 'st' ? dinSpot(f).n : null, dinShop, status: 'walking', confirmedAt: new Date().toISOString() } });
  if (dinShop) SY.push({ t: 'suggest', id: SY.uuid(), cid: c.cid, name: dinShop });
}

function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.form) S = Object.assign(S, s, { swap: null, saved: '' }); } catch (e) {}
  S.form = Object.assign({ dinner: 'in', dinAt: 1080, dinPlace: 'st:nippori', dinQ: '', gear: 'usual' }, S.form);
  S.visits = S.visits || {}; if (S.here === undefined) S.here = null; S.memo = false; S.peek = false;
  if (S.view === 'form') S.view = 'home';
  if (S.review && !S.review.rates) { S.review = null; if (S.view === 'review') S.view = 'course'; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, S, { results: S.view === 'results' ? S.results : [], rvc: null, cloud: null, rvMsg: '' }))); } catch (e) {}
}
function logs() { try { return JSON.parse(localStorage.getItem(KEY + '.log') || '[]'); } catch (e) { return []; } }

// 夕ごはんのお店がリストにない時に選ぶ駅（上のチップ4つと「ほか」）
const SID = id => E.STATIONS.find(s => s.id === id);
const DIN_ST = [SID('nippori'), SID('nishinippori'), SID('sendagi'), { id: 'ueno', n: '上野駅', lat: 35.7141, lng: 139.7774 }, SID('nezu'), SID('uguisudani'), { id: 'tabata', n: '田端駅', lat: 35.7381, lng: 139.7608 }];
const norm = t => String(t).normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60)).replace(/[\s・.。、（）()「」]/g, '');
function dinMatches(q) { const nq = norm(q); if (!nq) return []; return P.filter(p => !E.isRide(p) && (norm(p.n).includes(nq) || norm(p.q || '').includes(nq) || norm((window.YOMI || {})[p.id] || '').includes(nq))).slice(0, 6); }
function dinBox() {
  const f = S.form, [k, v] = String(f.dinPlace || '').split(':');
  if (k === 'p' && BY[+v]) { const p = BY[+v]; return `<div class="picked"><span aria-hidden="true">✓</span><div style="flex:1"><b>${esc(p.n)}</b><div class="small">${esc(p.a)}・${esc(p.c)}</div></div><button class="ghost" data-act="dinclear">変える</button></div><p class="goal">${esc(p.n)}をゴールにして、${hm(f.dinAt)}までに着くコースにするよ</p>`; }
  const q = (f.dinQ || '').trim(), m = dinMatches(q);
  const stChips = `<div class="chips" role="group" aria-label="お店の近くの駅" style="margin-top:8px">${DIN_ST.slice(0, 4).map(s => `<button class="chip" data-dinst="${s.id}" aria-pressed="${f.dinPlace === 'st:' + s.id}">${esc(s.n.replace('駅', ''))}</button>`).join('')}<select id="fdother" aria-label="ほかの駅" style="min-height:44px"><option value="">ほか</option>${DIN_ST.slice(4).map(s => `<option value="${s.id}"${f.dinPlace === 'st:' + s.id ? ' selected' : ''}>${esc(s.n)}</option>`).join('')}</select></div>`;
  const goal = k === 'st' ? `<p class="goal">${esc(dinSpot(f).n)}をゴールにして、${hm(f.dinAt)}までに着くコースにするよ</p>` : '';
  if (q && m.length) return `<div class="dres">${m.map(p => `<button class="it" data-dinp="${p.id}"><b>${esc(p.n)}</b><br><span class="small">${esc(p.a)}・${esc(p.c)}</span></button>`).join('')}</div><p class="small" style="margin:6px 2px 0">見つからない時は、名前の一部だけで探してみてね</p>`;
  if (q) return `<div class="nf" role="status"><b>「${esc(q)}」は、まだリストにないみたい</b><span class="small">お店のいちばん近くの駅を選んでね。その駅をゴールにしてコースを組むよ。</span>${stChips}<p class="small" style="margin:8px 0 0">名前の一部だけでも探せるよ（ひらがなでもOK）。お店の名前は、リストに足す候補としてこのスマホにメモしておくね。</p></div>${goal}`;
  return `<p class="small" style="margin:8px 2px 0">お店が決まっていなければ、近くの駅を選んでね</p>${stChips}${goal}`;
}
function noteMissing(q) { if (!q) return; try { const k = KEY + '.missing', a = JSON.parse(localStorage.getItem(k) || '[]'); if (!a.includes(q)) { a.push(q); localStorage.setItem(k, JSON.stringify(a)); } } catch (e) {} }
// 夕ごはんの場所（駅か、リストのお店）
function dinSpot(f) {
  const [k, v] = String(f.dinPlace || 'st:nippori').split(':');
  if (k === 'p' && BY[+v]) { const p = BY[+v]; return { n: p.n, lat: p.lat, lng: p.lng, q: p.q, id: p.id }; }
  const st = DIN_ST.find(s => s.id === v) || DIN_ST[0];
  return { n: st.n, lat: st.lat, lng: st.lng, q: st.n + ' 東京' };
}
function optFrom(f) {
  const o = { station: E.STATIONS.find(s => s.id === f.st), start: f.start, end: f.end, budget: f.budget, comp: f.comp, mood: f.mood, rain: f.rain, dinner: f.dinner || 'in', gear: f.gear || 'usual' };
  if (o.dinner === 'set') { const d = dinSpot(f); o.end = f.dinAt; o.dest = d; if (d.id) o.exclude = [d.id]; }
  return o;
}
function dinnerText(f) {
  if (f.dinner === 'set') return '夕ごはん' + hm(f.dinAt) + '・' + dinSpot(f).n;
  return f.dinner === 'none' ? '夕ごはんなし' : '夕ごはん込み';
}
const gmap = p => 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(p.q) + '&travelmode=walking';

function chips(name, list, cur) {
  return `<div class="chips" role="group">` + list.map(it => {
    const [v, l] = Array.isArray(it) ? it : [it, it];
    return `<button class="chip" data-set="${name}" data-v='${esc(JSON.stringify(v))}' aria-pressed="${v === cur}">${esc(l)}</button>`;
  }).join('') + `</div>`;
}
function timeSel(id, cur) {
  return `<select id="${id}" aria-label="${id === 'fstart' ? '始める時刻' : '終わりたい時刻'}">` + TIMES.map(m => `<option value="${m}"${m === cur ? ' selected' : ''}>${hm(m)}</option>`).join('') + `</select>`;
}

function viewForm() {
  const f = S.form;
  return `<div class="bar"><button class="back" data-go="home" aria-label="さがすにもどる">‹</button><b>どこで、どう過ごす？</b></div>
  <section>
    <h2>今日の格好は？</h2>${chips('gear', OPT.gear, f.gear || 'usual')}<p class="small" style="margin-top:6px">${esc(GEAR_NOTE[f.gear || 'usual'])}</p>
    <h2>出発する駅</h2>${chips('st', OPT.st, f.st)}
    <h2>夕ごはんの予定は？</h2>${chips('dinner', OPT.dinner, f.dinner)}
    ${f.dinner === 'set' ? `<h2 style="font-size:14px;margin-top:14px">何時から？</h2><select id="fdin" aria-label="夕ごはんの時刻">${DTIMES.map(m => `<option value="${m}"${m === f.dinAt ? ' selected' : ''}>${hm(m)}</option>`).join('')}</select>
      <h2 style="font-size:14px;margin-top:14px"><label for="fdq">お店の名前か駅</label></h2>${String(f.dinPlace).startsWith('p:') ? '' : `<input id="fdq" class="one" type="search" autocomplete="off" placeholder="例：釜竹、いな葉" value="${esc(f.dinQ || '')}">`}
      <div id="dinres">${dinBox()}</div>` : ''}
    <h2>時間</h2><div class="times">${timeSel('fstart', f.start)}<span>から</span>${f.dinner === 'set' ? `<span>夕ごはんの${hm(f.dinAt)}まで</span>` : timeSel('fend', f.end) + '<span>まで</span>'}</div>
    <h2>予算（1人・ごはん代は別）</h2>${chips('budget', OPT.budget, f.budget)}
    <h2>だれと</h2>${chips('comp', OPT.comp, f.comp)}
    <h2>気分</h2>${chips('mood', OPT.mood, f.mood)}
    <h2>天気</h2>${chips('rain', OPT.rain, f.rain)}
  </section>
  <button class="go" data-act="plan">コースを作る</button>
  <p class="note">12/27（日）の営業時間で組みます。年末なので、印のついたお店は行く前に営業を確かめてね。</p>`;
}

function stopChips(c) {
  return `<ol class="route">` + c.stops.map((s, i) => `<li><i>${i + 1}</i>${esc(BY[s.id].n.replace(/（.*?）/, ''))}</li>`).join('') + `</ol>`;
}
function metaLine(c) {
  return `<div class="meta"><span><b>${hm(c.stops[0].start)}〜${hm(c.finish)}</b></span><span>${c.stops.length}か所</span><span>歩き計<b>${c.walkSum}分</b></span><span>寄り道<b>${yen(c.lo)}〜${yen(c.hi)}</b></span>${c.mhi ? `<span>ごはん<b>${yen(c.mlo)}〜${yen(c.mhi)}</b></span>` : ''}</div>`;
}
function viewResults() {
  const f = S.form, st = E.STATIONS.find(s => s.id === f.st);
  const head = `<div class="bar"><button class="back" data-go="form" aria-label="条件にもどる">‹</button><b>こんなのどう？</b></div>
  <p class="note" style="margin-top:10px">${esc(st.n)}・${hm(f.start)}〜${hm(f.dinner === 'set' ? f.dinAt : f.end)}・${f.budget ? esc(yen(f.budget)) + 'まで' : '予算なし'}・${esc(f.comp)}・${esc(f.mood)}${f.rain ? '・雨' : ''}${GEAR_TXT[f.gear] ? '・' + GEAR_TXT[f.gear] : ''}・${esc(dinnerText(f))}</p>`;
  if (!S.results.length) return head + `<div class="empty">${CAT.replace('<svg', '<svg width="72" height="72"')}<p>この条件だと組めなかったよ。時間を長くするか、予算を上げてみてね。</p><button class="ghost" data-go="form">条件を変える</button></div>`;
  S.dinSel = S.dinSel || {};
  return head + S.results.map((c0, i) => { const withD = c0.dinnerVer && (S.dinSel[i] !== undefined ? S.dinSel[i] : f.dinner === 'in'); const c = withD ? c0.dinnerVer : c0; return `<article class="card"><div class="small">${i === 0 ? 'いちばんのおすすめ' : 'ほかの案 ' + i}</div><h3>${esc(c.title)}</h3>${c0.dinnerVer ? `<div class="dsel" role="group" aria-label="夕ごはん"><button data-dsel="${i}" data-v="1" aria-pressed="${!!withD}">夕ごはんあり</button><button data-dsel="${i}" data-v="0" aria-pressed="${!withD}">夕ごはんなし</button></div>` : (f.dinner === 'in' && f.end >= 1110 && !c0.stops.some(s => s.start >= 1020 && /meal/.test(BY[s.id].f || '')) ? '<div class="small">この時間だと、近くで夕ごはんのお店が見つからなかったよ</div>' : '')}${metaLine(c)}${stopChips(c)}
    ${c.miss && c.miss.length ? `<div class="warn">この時間と場所だと${esc(c.miss.join('と'))}のお店が入らなかったよ。夕ごはんを「もう決まっている」にするか、時間を変えてみてね</div>` : ''}
    ${c.checks ? `<div class="warn">行く前に営業を確かめたい場所が${c.checks}か所あるよ</div>` : ''}
    <div class="small" style="margin-bottom:10px">${f.dinner === 'set' ? `最後は夕ごはんの${esc(c.endStation)}まで歩いて${c.endWalk}分（${hm(f.dinAt)}）` : `最後は${esc(c.endStation)}まで歩いて${c.endWalk}分`}</div>
    <button class="pick" data-pick="${i}">このコースにする</button></article>`; }).join('') +
    `<div style="display:flex;gap:10px;margin:6px 16px"><button class="ghost" data-act="more" style="flex:1">ほかの案を出す</button><button class="ghost" data-go="form" style="flex:1">条件を変える</button></div>`;
}

function nowIdx() { const c = S.course; return c ? c.stops.findIndex((s, i) => !S.prog[i]) : -1; }

function viewCourse() {
  const c = S.course; if (!c) { S.view = 'home'; return viewHome(); }
  if (S.here != null && !S.peek && c.stops[S.here]) return viewStay();
  const ni = nowIdx(), allDone = ni === -1;
  let h = `<div class="bar"><button class="back" data-go="home" aria-label="さがすにもどる">‹</button><b>${allDone ? '全部まわったよ' : 'コースを歩いている途中'}</b></div>
  ${S.here != null && c.stops[S.here] ? `<button class="go" data-act="unpeek" style="background:#1F3354;color:#FFFCF6;font-size:16px">体験中の画面に戻る（${esc(mapShort(BY[c.stops[S.here].id].n))}）</button>` : ''}
  <div class="sum"><h1>${esc(c.title)}</h1>${metaLine(c)}<div class="small" style="color:#DDE4EF">${esc(E.STATIONS.find(s => s.id === c.opt.st).n)}から出発。${c.opt.dinner === 'set' ? `最後は夕ごはんの${esc(c.endStation)}まで歩いて${c.endWalk}分（${hm(c.opt.dinAt)}）` : `最後は${esc(c.endStation)}まで歩いて${c.endWalk}分`}</div></div>
  <div class="tabs" role="tablist"><button role="tab" data-tab="list" aria-selected="${S.tab === 'list'}">リスト</button><button role="tab" data-tab="map" aria-selected="${S.tab === 'map'}">地図</button></div>`;
  if (S.tab === 'map') h += `<div class="mapwrap">${mapSvg(c, ni)}</div><p class="note">主な通りと線路を描いた簡単な地図で、場所の位置は目安です。実際の地図は下のボタンか、各場所の「Googleマップで行く」から開けます。</p>`;
  else h += `<ol class="tl">` + c.stops.map((s, i) => stopHtml(c, s, i, ni)).join('') + (c.opt.dinner === 'set' ? (() => { const d = dinSpot(c.opt); return `<li class="walk">歩いて${c.endWalk}分</li><li class="stop"><div class="hd"><span class="num">夕</span><div style="flex:1"><div class="t">${hm(c.opt.dinAt)}・夕ごはん</div><div class="nm">${esc(d.n)}</div><div class="acts"><a class="map" href="${esc(gmap(d))}" target="_blank" rel="noopener">Googleマップで行く</a></div></div></div></li>`; })() : '') + `</ol>`;
  h += `<div style="margin:10px 16px;display:flex;gap:10px;flex-wrap:wrap">
    <button class="ghost" data-act="rain" style="flex:1">${c.opt.rain ? '雨モードをやめる' : '雨が降ってきた'}</button>
    <button class="ghost" data-act="quit" style="flex:1">このコースをやめる</button></div>
  ${c.opt.rain && !allDone ? `<button class="go" data-act="replan" style="background:#1F3354">ここから先を屋内中心に組み直す</button>` : ''}
  ${S.replanMsg ? `<p class="note" style="margin:6px 16px">${esc(S.replanMsg)}</p>` : ''}
  <button class="go" data-act="toreview">${allDone ? '感想を書く' : 'ここで終わって感想を書く'}</button>`;
  return h;
}
function stopHtml(c, s, i, ni) {
  const p = BY[s.id], st = S.prog[i];
  const cls = st === 'done' ? 'done' : st === 'skip' ? 'skip' : i === ni ? 'now' : '';
  const rainOut = c.opt.rain && p.out >= 0.5 && !st;
  const swapOpen = S.swap && S.swap.i === i;
  let alts = '';
  if (swapOpen) {
    alts = `<div class="alts"><div class="small">近くで、その時間に開いているところ</div>` + (S.swap.list.length ? S.swap.list.map(a => { const q = BY[a.id]; return `<button data-swapto="${a.id}"><b>${esc(q.n)}</b><br><span class="small">${esc(q.c)}・歩いて${a.walk}分・${esc(q.d)}</span></button>`; }).join('') : '<p class="small">近くに代わりが見つからなかったよ</p>') + `<button data-act="swapclose" style="text-align:center">やめる</button></div>`;
  }
  const ride = E.isRide(p), bd = ride ? boardOf(c, i) : null, prevRide = i > 0 && E.isRide(BY[c.stops[i - 1].id]) ? BY[c.stops[i - 1].id] : null;
  const walkTxt = ride ? `${bd.n}まで歩いて${s.walk}分` : prevRide ? `${prevRide.to.n}から歩いて${s.walk}分` : `${i === 0 ? '駅から' : ''}歩いて${s.walk}分`;
  return `${i > 0 || s.walk ? `<li class="walk">${walkTxt}</li>` : ''}
  <li class="stop ${cls}"><div class="hd"><span class="num">${st === 'done' ? '✓' : i + 1}</span><div style="flex:1">
    <div class="t">${hm(s.start)}〜${hm(s.end)}${s.start > s.arr ? (s.start - s.arr > 20 ? `（${hm(s.arr)}ごろ着く。急がなくてOK）` : `（${hm(s.arr)}着、開くまで少し待つ）`) : ''}${i === ni ? '・次はここ' : ''}</div>
    <div class="nm">${esc(p.n)}</div>
    <div><span class="badge">${esc(p.c)}</span><span class="badge">${p.lo || p.hi ? esc(yen(p.lo)) + (p.hi > p.lo ? '〜' + esc(yen(p.hi)) : '') : '無料'}</span>${p.f.includes('chk') ? '<span class="badge c">行く前に営業を確認</span>' : ''}</div>
    <div class="d">${esc(p.d)}</div><div class="nt">${esc(p.note)}</div>
    ${s.warn ? '<div class="warn">差し替えで時間がずれて、この時間だと開いていないかも</div>' : ''}
    ${rainOut ? '<div class="warn">雨だと外の場所だよ。「かえる」で屋内の候補を出せるよ</div>' : ''}
  </div></div>
  <div class="acts">${ride ? `<a class="map" href="${esc(rideLink(p, bd))}" target="_blank" rel="noopener">Googleマップで乗り方を見る</a>` : `<a class="map" href="${esc(gmap(p))}" target="_blank" rel="noopener">Googleマップで行く</a>`}
    ${st ? `<button data-prog="${i}" data-v="">もどす</button>` : `<button data-arrive="${i}">着いた</button><button data-prog="${i}" data-v="skip">飛ばす</button><button data-swap="${i}">かえる</button>`}</div>${alts}</li>`;
}

const mapShort = n => n.replace(/[（(].*?[）)]/g, '').replace(/\s*(本店|谷中本店|根津本店|東京店|谷中店)$/, '').trim();
// ライナーに乗る駅：前の場所から一番近い乗り場
function boardOf(c, i) {
  const p = BY[c.stops[i].id];
  const prev = i > 0 ? E.exitOf(BY[c.stops[i - 1].id]) : E.STATIONS.find(s => s.id === c.opt.st);
  return p.boards.reduce((a, b) => (E.walk(prev, b) < E.walk(prev, a) ? b : a));
}
function mapSvg(c, ni) {
  const st = E.STATIONS.find(s => s.id === c.opt.st);
  const end = c.opt.dinner === 'set' ? dinSpot(c.opt) : null;
  const base = { by: BY, prog: S.prog, now: ni, esc, stations: E.ALL_STATIONS, short: mapShort };
  // ライナーで離れた場所へ行くコースは、乗る前・降りたあとで地図を分ける
  const parts = []; let cur = { start: st, mark: '発', from: 0, stops: [] };
  c.stops.forEach((s, i) => {
    const p = BY[s.id];
    if (E.isRide(p)) {
      const bd = boardOf(c, i);
      parts.push(Object.assign(cur, { end: bd, endMark: '乗', ride: { p, bd, i } }));
      if (cur.start && cur.start.n === bd.n) cur.mark = '駅';
      cur = { start: p.to, mark: '降', from: i + 1, stops: [] };
    } else cur.stops.push(s);
  });
  parts.push(Object.assign(cur, { end, endMark: '夕' }));
  let h = '';
  parts.forEach(pt => {
    if (pt.stops.length || pt.ride) h += MapArt.draw({ stops: pt.stops }, Object.assign({}, base, { start: pt.start, startMark: pt.mark, end: pt.end, endMark: pt.endMark, endCls: pt.ride ? 'm-start' : '', off: pt.from }));
    if (pt.ride) { const r = pt.ride; h += `<div class="ridebar"><b>${r.i + 1}. ${esc(r.bd.n)}から日暮里・舎人ライナー</b><br>${esc(r.p.to.n)}で降りる（約${r.p.rideMin}分・先頭席は空いていれば）</div>`; }
  });
  return h + gmLinks(c, st, end);
}
// コースをGoogleマップで通しで見るリンク（1本に経由地3つまで。ライナーの区間はそこで区切る）
function gmLinks(c, st, end) {
  const q = p => encodeURIComponent(p.q || p.n);
  const segs = []; let cur = [{ q: st.n + ' 東京', n: st.n, lab: '出発' }];
  c.stops.forEach((s, i) => {
    const p = BY[s.id];
    if (E.isRide(p)) { const bd = boardOf(c, i); cur.push(Object.assign({}, bd, { lab: bd.n })); segs.push(cur); cur = [Object.assign({}, p.to, { lab: p.to.n })]; }
    else cur.push(Object.assign({}, p, { lab: String(i + 1) }));
  });
  if (end) cur.push(Object.assign({}, end, { lab: '夕ごはん' }));
  segs.push(cur);
  const links = [];
  for (const pts of segs) {
    if (pts.length < 2) continue;
    for (let i = 0; i < pts.length - 1; i += 4) {
      const j = Math.min(i + 4, pts.length - 1), way = pts.slice(i + 1, j).map(q).join('%7C');
      links.push({ url: 'https://www.google.com/maps/dir/?api=1&origin=' + q(pts[i]) + '&destination=' + q(pts[j]) + (way ? '&waypoints=' + way : '') + '&travelmode=walking', lab: pts[i].lab === pts[j].lab ? [pts[i]].concat(pts.slice(i + 1, j), [pts[j]]).map(x => x.lab).join('〜') : pts[i].lab + '〜' + pts[j].lab });
    }
  }
  return `<div class="gm">` + links.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${links.length > 1 ? esc(l.lab) + 'を' : 'コース全体を'}Googleマップで見る</a>`).join('') + `</div>`;
}
const rideLink = (r, bd) => 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(bd.n + ' 日暮里・舎人ライナー') + '&destination=' + encodeURIComponent(r.to.n + ' 日暮里・舎人ライナー') + '&travelmode=transit';

// ===== 下の4つのタブ =====
const TABS = [['home', 'さがす', 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-4-4'], ['mymap', 'わたしの地図', 'M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z M9 4v13.5 M15 6.5V20'], ['reviews', 'みんなの感想', 'M4 5h16v11H10l-5 4v-4H4z M8 9h8 M8 12.5h5'], ['me', 'マイページ', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6']];
const TABVIEWS = ['home', 'mymap', 'reviews', 'me'];
function tabBar() {
  return `<div class="tabspace"></div><nav class="tabbar" aria-label="メインのタブ">` + TABS.map(([v, l, d]) => `<button data-go="${v}"${S.view === v ? ' aria-current="page"' : ''}><span class="ti"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg></span><span class="tl">${l}</span></button>`).join('') + `</nav>`;
}

// ===== 記録（このスマホの中だけ） =====
function me() { try { return Object.assign({ nick: 'こみちの散歩人', hinted: false }, JSON.parse(localStorage.getItem(KEY + '.me') || '{}')); } catch (e) { return { nick: 'こみちの散歩人', hinted: false }; } }
function setMe(o) { try { localStorage.setItem(KEY + '.me', JSON.stringify(Object.assign(me(), o))); } catch (e) {} }
const RLABEL = { good: 'よかった', ok: 'ふつう', bad: 'いまいち' };
const R3 = [['good', 'よかった'], ['ok', 'ふつう'], ['bad', 'いまいち']];
// エリアを4つの街にまとめる
function town(p) {
  const a = p.a || '';
  if (/^谷中|上野桜木|上野公園|谷根千/.test(a)) return '谷中';
  if (/^根津|池之端|弥生|千駄木〜根津/.test(a)) return '根津';
  if (/^千駄木|本駒込|向丘/.test(a)) return '千駄木';
  if (/日暮里|田端|三河島|根岸|下谷/.test(a)) return '日暮里';
  return '';
}
const TOWNS = ['谷中', '根津', '千駄木', '日暮里'];
const AREA_P = P.filter(p => typeof p.lat === 'number' && typeof p.lng === 'number' && !E.isRide(p) && !(p.f || []).some(f => f === 'far' || f === 'farzone' || f === 'event'));
// 行った所・感想の数をまとめる
function stats(L) {
  L = L || logs();
  const been = {}, rated = {};
  let courses = 0, reviews = 0;
  for (const r of L) {
    let any = false;
    for (const s of r.stops || []) {
      if (s.status !== 'done') continue;
      any = true;
      const p = BY[s.id]; if (!p || E.isRide(p)) continue;
      if (!been[s.id]) been[s.id] = { id: s.id, first: r.date, title: r.title, rating: '' };
      if (!r.skipped && RLABEL[s.rating]) { reviews++; been[s.id].rating = s.rating; been[s.id].last = r.date; rated[s.id] = s.rating; }
    }
    if (any) courses++;
  }
  const ids = Object.keys(been).map(Number);
  const towns = {}; TOWNS.forEach(t => (towns[t] = 0));
  ids.forEach(id => { const t = town(BY[id]); if (t) towns[t]++; });
  const inArea = ids.filter(id => AREA_P.some(p => p.id === id)).length;
  return { been, ids, courses, reviews, towns, inArea, good: ids.filter(id => been[id].rating === 'good').length };
}
// バッジ（踏破数と感想の数）
const BADGES = [
  { id: 'first', name: 'はじめの一歩', how: 'コースを1本歩く', icon: 'M5 20l4-16 M9 4l10 4-10 4', goal: 1, val: s => s.courses, unit: '本' },
  { id: 'v10', name: '路地の常連', how: '10か所に行く', icon: 'M12 21s-7-6.5-7-12a7 7 0 1 1 14 0c0 5.5-7 12-7 12z M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', goal: 10, val: s => s.ids.length, unit: 'か所' },
  { id: 'v30', name: '谷根千の開拓者', how: '30か所に行く', icon: 'M3 20h18 M5 20V10l7-5 7 5v10 M10 20v-5h4v5', goal: 30, val: s => s.ids.length, unit: 'か所' },
  { id: 'r1', name: '感想デビュー', how: '場所の感想を1件書く', icon: 'M4 5h16v11H10l-5 4v-4H4z', goal: 1, val: s => s.reviews, unit: '件' },
  { id: 'r10', name: '感想名人', how: '場所の感想を10件書く', icon: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z', goal: 10, val: s => s.reviews, unit: '件' },
  { id: 'towns', name: '4つの街めぐり', how: '谷中・根津・千駄木・日暮里で1か所ずつ', icon: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z', goal: 4, val: s => TOWNS.filter(t => s.towns[t] > 0).length, unit: '街' }
];
function badgeState(s) { return BADGES.map(b => Object.assign({}, b, { now: Math.min(b.goal, b.val(s)), got: b.val(s) >= b.goal })); }
function badgeIcon(b, on) { return `<span class="bi${on ? ' on' : ''}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${b.icon}"/></svg></span>`; }
function level(n) { const lv = 1 + Math.floor(n / 5); return { lv, left: lv * 5 - n, pct: Math.round((n % 5) / 5 * 100) }; }

// ===== さがす（ホーム） =====
function viewHome() {
  const s = stats(), left = AREA_P.length - s.inArea;
  const day = Math.floor(Date.now() / 864e5);
  const pool = AREA_P.filter(p => !s.been[p.id] && p.sat >= 4 && !(p.f || []).includes('chk'));
  const pk = pool.length ? pool[day % pool.length] : null;
  return `<header class="top"><div class="row"><span class="brand">こみち 谷根千さんぽ</span><span class="tag">12/27（日）用</span></div>
  <div class="hero"><div><h1>今日、どこを<br>歩く？</h1><p>日暮里・谷中・根津・千駄木の${AREA_P.length}か所から、3つのコースを組むよ</p></div><div class="cat">${CAT}</div></div>${SKY}</header>
  ${S.course ? `<div class="bubble">${CAT}<div>歩いている途中のコースがあるよ。<br><button class="ghost" data-go="course" style="margin-top:8px">「${esc(S.course.title)}」に戻る</button></div></div>` : ''}
  <button class="go" data-go="form">条件を選んでコースを作る</button>
  ${pk ? `<article class="card find"><div class="small">近所の発見・こみちより</div><p style="margin:2px 0 8px">${s.ids.length ? `まだ行ってない所が${left}か所あるぜ〜。` : ''}たとえば、こんなのあるぜ〜</p><h3>${esc(pk.n)}</h3><div><span class="badge">${esc(pk.c)}</span><span class="badge">${esc(pk.a)}</span></div><p class="d" style="margin:6px 0 0">${esc(pk.d)}</p><div class="acts"><a class="map" href="${esc(gmap(pk))}" target="_blank" rel="noopener">Googleマップで見る</a></div></article>` : ''}
  <p class="note">12/27（日）の営業時間で組みます。年末なので、印のついたお店は行く前に営業を確かめてね。歩く時間は地図上の距離からの目安です。</p>`;
}

// ===== 体験中の画面 =====
const SLEEP_MS = 60000;
let lastTouch = Date.now(), kmKey = '';
function stayInfo() {
  const c = S.course, i = S.here, s = c.stops[i], p = BY[s.id], v = S.visits[i] || {};
  const plan = Math.max(5, s.end - s.start), el = Math.max(0, Math.floor((Date.now() - (v.arr || Date.now())) / 60000));
  const rest = c.stops.findIndex((x, j) => j > i && !S.prog[j]);
  return { c, i, s, p, v, plan, el, last: rest === -1, next: rest };
}
const mins = m => m >= 60 ? Math.floor(m / 60) + '時間' + (m % 60 ? m % 60 + '分' : '') : m + '分';
function kmState() {
  const t = stayInfo(), late = t.el >= t.plan * 0.9;
  const asleep = !S.memo && !t.v.saved && !late && Date.now() - lastTouch >= SLEEP_MS;
  const face = t.v.saved ? 'happy' : late ? 'wink' : 'normal';
  let line;
  if (asleep) line = me().hinted ? 'すや…すや…' : 'すや…すや…（さわると起きるよ）';
  else if (t.v.saved) line = 'メモ、ばっちり残したぜ〜' + (t.v.rate ? '。「' + RLABEL[t.v.rate] + '」だな' : '');
  else if (late) line = 'そろそろ予定の時間だぜ〜。' + (t.last ? 'コース、終わりにする？' : '次、行っとく？');
  else line = t.p.d.replace(/^【.*?】/, '').replace(/。$/, '') + '。' + (t.plan <= 20 ? 'ひと息ついたら次へ行こうぜ〜' : 'ゆっくりしていこうぜ〜');
  return { asleep, face, line };
}
function catSvg(k) {
  const o = v => (v ? '1' : '0'), aw = !k.asleep, f = k.face;
  return `<svg width="76" height="76" viewBox="0 0 64 64" aria-hidden="true" style="display:block;overflow:visible"><g opacity="${o(aw)}"><g class="km-tail"><path d="M50 50 C 60 48 62 36 56 30" fill="none" stroke="#1F3354" stroke-width="5" stroke-linecap="round"/><path d="M50 50 C 60 48 62 36 56 30" fill="none" stroke="#F2A65A" stroke-width="2.4" stroke-linecap="round"/></g><path d="M13 28 L14.5 9.5 L28 19 Z" fill="#FFFCF6" stroke="#1F3354" stroke-width="2.2" stroke-linejoin="round"/><path d="M16.5 22 L17 14 L23 18.5 Z" fill="#F2A65A"/><g class="km-ear"><path d="M51 28 L49.5 9.5 L36 19 Z" fill="#FFFCF6" stroke="#1F3354" stroke-width="2.2" stroke-linejoin="round"/><path d="M47.5 22 L47 14 L41 18.5 Z" fill="#F7C9A0"/></g><ellipse cx="32" cy="35" rx="21" ry="18" fill="#FFFCF6" stroke="#1F3354" stroke-width="2.2"/><path d="M14 30 C 16 21 26 18 31 19 C 28 24 27 30 22 33 C 19 34 15 33 14 30 Z" fill="#F2A65A"/>`
    + `<g opacity="${o(f === 'normal')}"><ellipse class="km-blink" cx="23.5" cy="36" rx="2.3" ry="2.9" fill="#1F3354"/><ellipse class="km-blink" cx="40.5" cy="36" rx="2.3" ry="2.9" fill="#1F3354"/></g><g opacity="${o(f === 'happy')}"><path d="M20.5 37 q3 -3.6 6 0 M37.5 37 q3 -3.6 6 0" fill="none" stroke="#1F3354" stroke-width="2.2" stroke-linecap="round"/></g><g opacity="${o(f === 'wink')}"><ellipse class="km-blink" cx="23.5" cy="36" rx="2.3" ry="2.9" fill="#1F3354"/><path d="M37.5 36.5 q3 -2.8 6 0" fill="none" stroke="#1F3354" stroke-width="2.2" stroke-linecap="round"/></g>`
    + `<path d="M30.4 39.6h3.2l-1.6 1.8z" fill="#1F3354"/><path opacity="${o(f !== 'happy')}" d="M29 42 q1.5 2 3 0 q1.5 2 3 0" fill="none" stroke="#1F3354" stroke-width="1.8" stroke-linecap="round"/><path opacity="${o(f === 'happy')}" d="M28.5 42.5 q3.5 4.5 7 0" fill="none" stroke="#1F3354" stroke-width="1.8" stroke-linecap="round"/><circle cx="18" cy="42" r="2.6" fill="#F2A65A" opacity="0.45"/><circle cx="46" cy="42" r="2.6" fill="#F2A65A" opacity="0.45"/><path d="M8 38.5l7 1.2 M8 43l7-.6 M56 38.5l-7 1.2 M56 43l-7-.6" stroke="#1F3354" stroke-width="1.3" stroke-linecap="round"/><path d="M14 50 C 22 56 42 56 50 50 L 49 56.5 C 41 61.5 23 61.5 15 56.5 Z" fill="#1F3354"/><g fill="#FFFCF6"><circle cx="20" cy="54.5" r="1.1"/><circle cx="26" cy="56.6" r="1.1"/><circle cx="32" cy="57.3" r="1.1"/><circle cx="38" cy="56.6" r="1.1"/><circle cx="44" cy="54.5" r="1.1"/></g><path d="M48 54 l7 4 l-2 4 l-6 -4 z" fill="#1F3354"/></g>`
    + `<g opacity="${o(!aw)}"><g class="km-breath"><path d="M57 47 C 61 58 34 62 14 56" fill="none" stroke="#1F3354" stroke-width="5" stroke-linecap="round"/><path d="M57 47 C 61 58 34 62 14 56" fill="none" stroke="#F2A65A" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="36" cy="46" rx="22" ry="12.5" fill="#FFFCF6" stroke="#1F3354" stroke-width="2.2"/><path d="M28 35 C 36 32.5 46 34 52 39 C 46 41 38 40 32 38.5 Z" fill="#F2A65A"/><path d="M44 51 C 50 52.5 56 51 58 48" fill="none" stroke="#1F3354" stroke-width="1.6" stroke-linecap="round" opacity="0.5"/></g><path d="M9 40 L10.5 29 L18 35 Z" fill="#FFFCF6" stroke="#1F3354" stroke-width="2.2" stroke-linejoin="round"/><path d="M11.5 37 L12 31.5 L15.5 34.5 Z" fill="#F2A65A"/><path d="M22.5 34.5 L29 29.5 L30 39 Z" fill="#FFFCF6" stroke="#1F3354" stroke-width="2.2" stroke-linejoin="round"/><path d="M25.5 34.5 L28 32.5 L28.5 36.5 Z" fill="#F7C9A0"/><ellipse cx="20" cy="45" rx="12.5" ry="10.5" fill="#FFFCF6" stroke="#1F3354" stroke-width="2.2"/><path d="M8.5 42 C 10 37 15 35 19 35.5 C 17 39 16 42 12.5 44 C 10.5 44.5 9 44 8.5 42 Z" fill="#F2A65A"/><path d="M12.5 45.5 q2.3 1.8 4.6 0 M21.5 45.5 q2.3 1.8 4.6 0" fill="none" stroke="#1F3354" stroke-width="1.8" stroke-linecap="round"/><path d="M18.6 48.4h2.4l-1.2 1.3z" fill="#1F3354"/><circle cx="11" cy="49" r="2" fill="#F2A65A" opacity="0.45"/><circle cx="28" cy="49" r="2" fill="#F2A65A" opacity="0.45"/><path d="M28 53 C 30 50 33 49 35 50 L 34 55 C 32 55.5 30 55 28 53 Z" fill="#1F3354"/><g fill="#FFFCF6"><circle cx="31" cy="52" r="0.9"/><circle cx="33.5" cy="51.6" r="0.9"/></g><g fill="#1F3354" font-weight="900"><text class="km-z" x="34" y="26" font-size="8">z</text><text class="km-z km-z2" x="40" y="20" font-size="10">z</text><text class="km-z km-z3" x="47" y="13" font-size="12">Z</text></g></g></svg>`;
}
function kmHtml() {
  const k = kmState(); kmKey = k.asleep + k.face + k.line;
  return `<button type="button" class="kmcat${k.asleep ? '' : ' km-bob'}" data-act="km" aria-label="${k.asleep ? '寝ているこみちを起こす' : '案内役のこみち'}">${catSvg(k)}</button><p role="status" class="kmsay km-pop">${esc(k.line)}</p>`;
}
function viewStay() {
  const t = stayInfo(), n = t.c.stops.length;
  const pct = Math.min(100, Math.round(t.el / t.plan * 100));
  const head = `<div class="bar"><button class="back" data-act="peek" aria-label="コースの一覧を見る">‹</button><b>${t.i + 1}か所目を体験中（全${n}か所）</b></div>`;
  if (S.memo) {
    const d = S.memoDraft || {};
    return head + `<section class="memo card"><div class="small">${t.i + 1}か所目のメモ</div><h3 style="font-size:18px">${esc(t.p.n)}</h3>
      <h2 style="margin-top:10px">ここはどう？（なくてもOK）</h2><div class="r3" role="group" aria-label="この場所の評価">${R3.map(([k, l]) => `<button data-mrate="${k}" aria-pressed="${d.rate === k}">${l}</button>`).join('')}</div>
      <h2><label for="memotext">あとで思い出したいこと</label></h2><textarea id="memotext" rows="4" placeholder="例：2階の窓ぎわが空いていた。プリンが売り切れ間近">${esc(d.text || '')}</textarea>
      <p class="small" style="margin:8px 0 0">メモはあなたにだけ見えます。完走後の感想の画面に入っているので、そこで直したり、みんなの感想に出すか選べるよ。</p></section>
      <button class="go" data-act="memonext">${t.last ? '保存してコースを終える' : '保存して次の場所へ'}</button>
      <button class="linkbtn" data-act="memoback">保存して、体験中の画面に戻る</button>`;
  }
  const price = t.p.lo || t.p.hi ? yen(t.p.lo) + (t.p.hi > t.p.lo ? '〜' + yen(t.p.hi) : '') : '無料';
  const nx = t.next >= 0 ? t.c.stops[t.next] : null;
  return head + `<section class="stay" aria-label="いま体験中の場所"><span class="lab"><i></i>いま体験中・${t.i + 1}か所目</span>
    <h2>${esc(t.p.n)}</h2><span class="sub">${hm(t.s.start)}の予定・${mins(t.plan)}・${esc(price)}</span>
    <div class="box"><span class="row2"><b>着いてから</b><span class="big" id="stayText">${mins(t.el)}</span></span>
      <span class="sbar" role="img" id="stayAria" aria-label="予定${t.plan}分のうち${t.el}分たった"><span id="stayBar" style="width:${pct}%"></span></span>
      <span class="sub">予定は${mins(t.plan)}。「${t.last ? 'コースを終える' : '次の場所へ向かう'}」を押すまでを、滞在時間として記録するよ。</span></div></section>
  <p class="nexthint">${nx ? '次は ' + esc(BY[nx.id].n) + '・歩いて' + nx.walk + '分' : 'ここが最後の場所だよ'}</p>
  <div class="km" id="km">${kmHtml()}</div>
  <div class="stayacts"><button class="ghost2" data-act="memo"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>${t.v.saved ? 'メモを直す' : 'メモを残す'}</button>
  <button class="pick big" data-act="leave">${t.last ? 'コースを終える' : '次の場所へ向かう'}</button></div>
  <button class="linkbtn" data-act="peek">コースの一覧と地図を見る</button>`;
}
// 時間と、こみちの様子だけを書きかえる（入力中の文字を消さないため）
function tickStay() {
  if (S.view !== 'course' || S.here == null || S.peek || S.memo) return;
  const t = stayInfo(), a = document.getElementById('stayText'), b = document.getElementById('stayBar'), r = document.getElementById('stayAria');
  if (a && a !== document.getElementById('app')) a.textContent = mins(t.el);
  if (b && b !== document.getElementById('app')) b.style.width = Math.min(100, Math.round(t.el / t.plan * 100)) + '%';
  if (r && r !== document.getElementById('app')) r.setAttribute('aria-label', '予定' + t.plan + '分のうち' + t.el + '分たった');
  const k = kmState(), el = document.getElementById('km');
  if (el && el !== document.getElementById('app') && k.asleep + k.face + k.line !== kmKey) el.innerHTML = kmHtml();
}
function leaveStop(i) {
  const v = S.visits[i] = S.visits[i] || {};
  if (!v.dep) { v.dep = Date.now(); if (v.arr) syncStop(i, { left_at: isoOf(v.dep) }); }
}

// ===== 完走後の感想 =====
function visited(c) { return c.stops.map((s, i) => i).filter(i => S.prog[i] === 'done'); }
function startReview() {
  const c = S.course;
  if (S.here != null) { leaveStop(S.here); S.here = null; }
  const R = { stars: 0, rates: {}, notes: {}, tags: {}, comment: '', share: true };
  visited(c).forEach(i => { const v = S.visits[i] || {}; if (v.rate) R.rates[i] = v.rate; if (v.text) R.notes[i] = v.text; });
  S.review = R; S.memo = false; S.peek = false; S.view = 'review';
}
const TAGS = ['また行きたい', '人にすすめたい', '2人で◎', '意外だった', 'ちょっと混んでた'];
function viewReview() {
  const c = S.course, R = S.review;
  if (!c || !R) { S.view = 'home'; return viewHome(); }
  const vs = visited(c), full = c.stops.every((s, i) => S.prog[i]);
  const first = c.stops.map((s, i) => S.visits[i] && S.visits[i].arr).filter(Boolean), dep = c.stops.map((s, i) => S.visits[i] && S.visits[i].dep).filter(Boolean);
  const span = first.length && dep.length ? Math.round((Math.max(...dep) - Math.min(...first)) / 60000) : 0;
  return `<div class="bar"><button class="back" data-go="course" aria-label="コースにもどる">‹</button><b>感想を書く</b></div>
  <div class="bubble">${CAT}<div><b>${full ? '完走おめでとう！' : 'おつかれさま！'}</b><br><span class="small">${esc(c.title)}・${vs.length}か所${span ? '・約' + mins(span) : ''}</span></div></div>
  <section><h2>全体はどうだった？</h2><div class="stars5" role="group" aria-label="全体の星">${[1, 2, 3, 4, 5].map(n => `<button data-ov="${n}" aria-pressed="${R.stars === n}" aria-label="星${n}"><svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="${n <= R.stars ? '#F2A65A' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></button>`).join('')}</div>
  <h2>1か所ずつは？</h2>
  ${vs.length ? vs.map(i => { const p = BY[c.stops[i].id], v = S.visits[i] || {}, st = v.arr && v.dep ? Math.max(1, Math.round((v.dep - v.arr) / 60000)) : 0; return `<div class="card rvs"><b>${i + 1}. ${esc(p.n)}</b>${st ? `<span class="small">・いた時間 ${mins(st)}</span>` : ''}<div class="r3" role="group" aria-label="${esc(p.n)}の評価">${R3.map(([k, l]) => `<button data-rv="${i}" data-v="${k}" aria-pressed="${R.rates[i] === k}">${l}</button>`).join('')}</div><label class="vh" for="rn${i}">${esc(p.n)}のひとこと</label><input id="rn${i}" class="one" data-note="${i}" maxlength="140" placeholder="ひとこと（なくてもOK）" value="${esc(R.notes[i] || '')}"></div>`; }).join('') + `<p class="small" style="margin:4px 2px">歩きながら書いたメモは、ここに入っているよ。選ばなかった場所は、感想なしで記録するよ。</p>` : `<p class="small">「着いた」を押した場所がまだないよ。</p>`}
  <h2>当てはまるもの（いくつでも）</h2><div class="chips">${TAGS.map(t => `<button class="chip" data-tag="${esc(t)}" aria-pressed="${!!R.tags[t]}">${esc(t)}</button>`).join('')}</div>
  <h2><label for="rcomment">全体のひとこと（なくてもOK）</label></h2><textarea id="rcomment" placeholder="よかったところ、次はこうしたい、など">${esc(R.comment || '')}</textarea>
  <p class="small" style="margin:6px 2px 0">全体の星とひとことは、ほかの人には見えません。コースを良くすることと、あなたへの次のおすすめに使います。</p>
  <div class="card sw"><div><b>場所ごとの感想を、みんなの感想に出す</b><div class="small">ニックネーム「${esc(me().nick)}」で出ます</div></div><button class="toggle" data-act="share" role="switch" aria-checked="${R.share}" aria-label="みんなの感想に出す"><i></i></button></div></section>
  <button class="go" data-act="savereview">感想を送る</button>
  <button class="linkbtn" data-act="skipreview">今は書かない（スキップ）</button>`;
}
function viewDone() {
  const D = S.doneInfo; if (!D) { S.view = 'home'; return viewHome(); }
  const s = stats(), pct = Math.round(s.inArea / AREA_P.length * 100);
  return `<div class="bubble" style="margin-top:20px">${CAT}<div><b>${D.mode === 'sent' ? 'ありがとう！' : 'OK、また今度ね'}</b><br>${D.mode === 'sent' ? (D.share ? 'コースづくりと次のおすすめに使うね。場所ごとの感想は、みんなの感想にも出たよ。' : 'コースづくりと次のおすすめに使うね。場所ごとの感想は、あなただけが見られるよ。') : `感想はなくても、行った${D.count}か所はわたしの地図に記録したよ。`}</div></div>
  <article class="card"><div class="small">谷中・日暮里あたりの踏破度</div><div class="big2">${s.inArea} <span>/ ${AREA_P.length}か所</span></div><span class="sbar light" role="img" aria-label="${AREA_P.length}か所のうち${s.inArea}か所"><span style="width:${Math.max(2, pct)}%"></span></span><div class="small">${D.gained ? `今日で${D.gained}か所ふえたよ` : '今日の場所は、前にも行った所だったよ'}</div></article>
  ${D.newBadges.length ? `<article class="card"><div class="small">新しいバッジ</div>${D.newBadges.map(id => { const b = BADGES.find(x => x.id === id); return `<div class="brow">${badgeIcon(b, true)}<div><b>${esc(b.name)}</b><div class="small">${esc(b.how)}</div></div></div>`; }).join('')}</article>` : ''}
  <div style="display:flex;flex-direction:column;gap:8px;margin:8px 16px">
  <button class="pick" data-go="mymap">わたしの地図を見る</button>
  ${D.mode === 'skipped' && D.recId ? `<button class="ghost" data-act="rewrite">やっぱり感想を書く</button>` : ''}
  <button class="ghost" data-go="home">ホームに戻る</button></div>`;
}

// ===== わたしの地図 =====
function viewMyMap() {
  const s = stats(), f = S.mmFilter || 'all';
  const items = s.ids.map(id => Object.assign({ lat: BY[id].lat, lng: BY[id].lng, star: s.been[id].rating === 'good' }, s.been[id]));
  const list = items.filter(x => f === 'all' || x.star).sort((a, b) => String(b.last || b.first).localeCompare(String(a.last || a.first)));
  const low = TOWNS.slice().sort((a, b) => s.towns[a] - s.towns[b])[0];
  const pct = Math.round(s.inArea / AREA_P.length * 100);
  return `<div class="tophead"><div class="small">日暮里・谷中あたり</div><h1>わたしの地図</h1><p class="small">行った所に点、「よかった」をつけた所に星が立つよ</p></div>
  <div class="stat3"><div><b>${s.ids.length}</b><span>行った所</span></div><div><b>${s.good}</b><span>よかった</span></div><div><b>${pct}<small>%</small></b><span>谷根千の開拓</span></div></div>
  <div class="mapwrap">${MapArt.places(items, { area: AREA_P, stations: E.STATIONS, esc, label: '行った所の地図' })}</div>
  <p class="legend"><span><i class="lg star"></i>よかった所</span><span><i class="lg been"></i>行った所</span><span><i class="lg todo"></i>まだ行っていない場所</span></p>
  <div class="bubble">${CAT}<div>${s.ids.length ? `${esc(low)}は、まだ${s.towns[low]}か所しか行ってないぜ〜。次はそっちも行ってみる？` : 'コースを歩いて「着いた」を押すと、ここに点が立つぜ〜'}</div></div>
  ${s.ids.length ? `<div class="chips" style="margin:0 16px">${[['all', 'すべて'], ['star', 'よかった']].map(([v, l]) => `<button class="chip" data-mm="${v}" aria-pressed="${f === v}">${l}</button>`).join('')}</div>
  <ul class="plist">${list.map(x => `<li><span class="mk${x.star ? ' st' : ''}" aria-hidden="true">${x.star ? '★' : '●'}</span><div><b>${esc(BY[x.id].n)}</b><div class="small">${esc(String(x.first).split(' ')[0])}・${esc(x.title)}</div></div></li>`).join('') || '<li class="small">まだないよ</li>'}</ul>` : ''}`;
}

// ===== みんなの感想 =====
function localReviews() {
  const all = [];
  logs().forEach(r => { if (!r.share || r.skipped) return; (r.stops || []).forEach(s => { const p = BY[s.id]; if (p && s.status === 'done' && RLABEL[s.rating]) all.push({ p, v: s.rating, text: s.note || '', nick: r.nick || me().nick, when: r.date, at: r.savedAt || '' }); }); });
  return all;
}
const fmtDay = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate(); };
let rvTimer = null;
function loadCloudReviews() {
  const R = S.rvc = S.rvc || {};
  const q = (S.rvQ || '').trim(), sort = S.rvSort || 'new';
  R.loading = true; R.key = q + '|' + sort;
  SY.searchReviews(q, sort).then(rows => { R.rows = rows; R.err = ''; }).catch(e => { R.err = (e && e.message) || 'つながらなかった'; }).finally(() => { R.loading = false; R.at = Date.now(); if (S.view === 'reviews') renderKeep(); });
}
function viewReviews() {
  const kind = S.rvKind || 'all', sort = S.rvSort || 'new', rank = { good: 0, ok: 1, bad: 2 };
  const R = S.rvc = S.rvc || {}, cloud = SY.on, key = (S.rvQ || '').trim() + '|' + sort;
  if (cloud && !R.loading && (R.key !== key || !R.at || Date.now() - R.at > 60000)) setTimeout(loadCloudReviews, 0);
  let all;
  if (cloud && R.rows && !R.err) all = R.rows.filter(x => BY[x.no]).map(x => ({ p: BY[x.no], v: x.verdict, text: x.comment || '', nick: x.nickname || 'こみちの散歩人', when: fmtDay(x.created_at), at: x.created_at, id: x.id, help: x.helpful_count, mine: x.i_helped, party: x.party_size }));
  else all = localReviews();
  const kinds = ['all'].concat([...new Set(all.map(x => x.p.c))]);
  const list = all.filter(x => kind === 'all' || x.p.c === kind);
  if (!cloud) list.sort((a, b) => (sort === 'good' ? rank[a.v] - rank[b.v] : 0) || String(b.at).localeCompare(String(a.at)));
  const search = cloud ? `<div class="rvsearch"><label class="vh" for="rvq">お店・エリア・ひとことでさがす</label><input id="rvq" class="one" type="search" autocomplete="off" placeholder="お店・エリア・ひとことでさがす" value="${esc(S.rvQ || '')}"></div>` : '';
  const status = cloud && R.loading && !R.rows ? '<p class="note">読みこみ中…</p>' : cloud && R.err ? `<p class="note">ほかの人の感想を読みこめなかったよ（${esc(R.err)}）。いまは、このスマホで書いた感想だけを出しているよ。</p>` : '';
  const card = x => `<article class="card rv1"><div class="rvh"><span class="av" aria-hidden="true">${esc([...x.nick][0] || 'こ')}</span><div style="flex:1"><b>${esc(x.nick)}</b><div class="small">${esc(String(x.when).split(' ')[0])}${x.party > 1 ? '・' + x.party + '人で' : ''}</div></div><span class="vb ${x.v}">${RLABEL[x.v]}</span></div><h3 style="font-size:17px;margin:10px 0 2px">${esc(x.p.n)}</h3><div class="small">${esc(x.p.c)}・${esc(x.p.a)}</div>${x.text ? `<p style="margin:8px 0 0">${esc(x.text)}</p>` : ''}<div class="acts"><a href="${esc(gmap(x.p))}" target="_blank" rel="noopener">Googleマップで見る</a>${x.id ? `<button class="helpbtn" data-help="${esc(x.id)}" aria-pressed="${!!x.mine}">役に立った${x.help ? ' ' + x.help : ''}</button>` : ''}</div></article>`;
  return `<div class="tophead"><div class="small">日暮里・谷中あたり</div><h1>みんなの感想</h1><p class="small">コースで実際に行った人の、場所ごとの感想</p></div>
  ${search}${status}${S.rvMsg ? `<p class="note" role="status">${esc(S.rvMsg)}</p>` : ''}
  ${all.length ? `<div class="chips" style="margin:8px 16px 0">${kinds.map(k => `<button class="chip sm" data-rvk="${esc(k)}" aria-pressed="${kind === k}">${k === 'all' ? 'すべて' : esc(k)}</button>`).join('')}</div>` : ''}
  ${all.length || (cloud && S.rvQ) ? `<div class="sortrow"><span class="small">${list.length}件の感想</span><div class="seg" role="group" aria-label="並べ方">${[['new', '新しい順'], ['good', 'よかった順']].map(([v, l]) => `<button data-rvs="${v}" aria-pressed="${sort === v}">${l}</button>`).join('')}</div></div>` : ''}
  ${all.length ? list.map(card).join('') : (cloud && S.rvQ ? `<p class="note">「${esc(S.rvQ)}」の感想は見つからなかったよ</p>` : `<div class="empty">${CAT.replace('<svg', '<svg width="72" height="72"')}<p>まだ感想がないよ。コースを歩いて、感想を「みんなの感想に出す」で送ると、ここに並ぶよ。</p></div>`)}
  ${cloud ? '' : '<p class="note">いまは、このスマホで書いた感想だけが出ます。ほかの人の感想は、記録をみんなで共有できるようになってから並びます。</p>'}`;
}

// ===== マイページ =====
function viewMe() {
  const s = stats(), m = me(), lv = level(s.ids.length), bs = badgeState(s), L = logs();
  return `<div class="tophead"><h1>マイページ</h1></div>
  <article class="card prof"><span class="av big" aria-hidden="true">${esc([...m.nick][0] || 'こ')}</span><div style="flex:1"><label class="small" for="nick">ニックネーム（感想はこの名前で出ます）</label><input id="nick" class="one" maxlength="20" value="${esc(m.nick)}"></div></article>
  ${cloudCard()}
  <article class="card"><div class="row2"><b>開拓レベル ${lv.lv}</b><span class="small">レベル${lv.lv + 1}まで あと${lv.left}か所</span></div><span class="sbar light" role="img" aria-label="次のレベルまで${lv.pct}%"><span style="width:${Math.max(2, lv.pct)}%"></span></span></article>
  <div class="stat3"><div><b>${s.ids.length}</b><span>行った所</span></div><div><b>${s.courses}</b><span>歩いたコース</span></div><div><b>${s.reviews}</b><span>書いた感想</span></div></div>
  <h2 style="margin:18px 16px 8px">バッジ</h2>
  <div class="bgrid">${bs.map(b => `<div class="bg${b.got ? ' got' : ''}">${badgeIcon(b, b.got)}<b>${esc(b.name)}</b><span>${esc(b.how)}</span><span class="pg">${b.got ? '獲得' : b.now + ' / ' + b.goal + b.unit}</span></div>`).join('')}</div>
  <div style="margin:14px 16px"><button class="ghost" data-go="log" style="width:100%">書いた感想を見る（${L.length}件）</button></div>`;
}
// 記録をクラウドにも保存（メールアドレス＋パスワードでログイン）
function cloudCard() {
  if (!SY.on) return '<p class="note">記録は、このスマホのこのブラウザの中にだけ保存しています。</p>';
  const C = S.cloud = S.cloud || {}, u = SY.user(), n = SY.pending(), bad = SY.failed();
  const msg = (C.err ? `<p class="err" role="alert">${esc(C.err)}</p>` : '') + (C.ok ? `<p class="ok" role="status">${esc(C.ok)}</p>` : '');
  if (u) return `<article class="card cloud"><div class="row2"><b>記録をクラウドに保存中</b></div><div class="small">${esc(u.email || '')} でログインしています</div>
    <p class="small" style="margin:8px 0 0">${n ? `まだ送っていない記録が${n}件あるよ。電波のある所で自動で送るね。` : 'ここまでの記録は、全部クラウドに保存したよ。'}</p>
    ${bad.length ? `<p class="err">送れなかった記録が${bad.length}件あるよ（${esc(bad[bad.length - 1].error || '')}）</p>` : ''}${msg}
    <div class="acts2">${n ? '<button class="ghost" data-act="cflush">今すぐ送る</button>' : ''}${bad.length ? '<button class="ghost" data-act="cclear">送れなかった分を消す</button>' : ''}<button class="ghost" data-act="cout">ログアウト</button></div></article>`;
  return `<article class="card cloud"><b>記録をクラウドにも保存する</b><div class="small">スマホを変えても、行った所と感想が残るよ。みんなの感想に出すにも、ログインが要るよ。</div>
    ${C.confirm ? `<p class="small" style="margin:10px 0 0">${esc(C.email)} に確認のメールを送ったよ。メールの中のリンクを押してから、もどってきて「ログイン」を押してね。リンクを押したあとに別の画面が開いても、気にしなくて大丈夫。</p>` : ''}
    <label class="vh" for="cemail">メールアドレス</label><input id="cemail" class="one" type="email" inputmode="email" autocomplete="username" placeholder="メールアドレス" value="${esc(C.email || '')}">
    <label class="vh" for="cpass">パスワード（6文字以上）</label><input id="cpass" class="one" type="password" autocomplete="current-password" placeholder="パスワード（6文字以上）" value="${esc(C.pass || '')}" style="margin-top:8px">
    <div class="acts2"><button class="pick" data-act="cin"${C.busy ? ' disabled' : ''}>ログイン</button><button class="ghost" data-act="cup"${C.busy ? ' disabled' : ''}>はじめての人は登録</button></div>
    ${msg}${n ? `<p class="small" style="margin:8px 0 0">ログインすると、ここまでの記録${n}件も送るよ。</p>` : ''}</article>`;
}
// 別のスマホで歩いた記録を、このスマホの記録に足す
function mergeHistory(list) {
  const L = logs(), have = new Set(L.map(r => r.cid).filter(Boolean));
  let added = 0;
  list.forEach(({ course: co, prs }) => {
    if (have.has(co.id)) return;
    const back = (JSON.parse(localStorage.getItem(KEY + '.maps') || '{}') || {}).back || {};
    const rv = Array.isArray(co.reviews) ? co.reviews[0] : co.reviews;
    const stops = (co.course_stops || []).slice().sort((a, b) => a.position - b.position).map(s => {
      const no = back[s.place_id], pr = prs.find(x => x.position === s.position) || {};
      return { id: no, name: BY[no] ? BY[no].n : '', plannedStart: '', plannedMin: s.planned_stay_minutes, status: s.visited_at ? 'done' : s.skipped ? 'skip' : '', rating: pr.verdict || '', note: pr.comment || '', memo: '', memoRate: '', arrivedAt: s.visited_at || '', stayMin: s.visited_at && s.left_at ? Math.max(1, Math.round((new Date(s.left_at) - new Date(s.visited_at)) / 60000)) : null };
    }).filter(x => BY[x.id]);
    const t = new Date(co.completed_at || co.start_at || co.created_at);
    L.push({ id: 'c' + co.id, cid: co.id, date: t.getFullYear() + '/' + (t.getMonth() + 1) + '/' + t.getDate() + ' ' + hm(t.getHours() * 60 + t.getMinutes()), savedAt: t.toISOString(), title: co.title || '', conditions: null, skipped: !!co.review_skipped_at && !rv, share: prs.some(x => x.is_public), nick: me().nick, overall: rv ? rv.rating : null, tags: rv ? rv.mood_tags || [] : [], comment: rv ? rv.comment || '' : '', stops, fromCloud: true });
    added++;
  });
  if (added) { L.sort((a, b) => String(a.savedAt).localeCompare(String(b.savedAt))); try { localStorage.setItem(KEY + '.log', JSON.stringify(L)); } catch (e) {} }
  return added;
}
// 入力中の文字を消さないように描き直す
function renderKeep() {
  const a = document.activeElement, id = a && a.id, pos = a && a.selectionStart;
  render();
  if (id) { const b = document.getElementById(id); if (b && b.focus) { b.focus(); try { if (pos != null) b.setSelectionRange(pos, pos); } catch (e) {} } }
}
async function cloudAct(act) {
  const C = S.cloud = S.cloud || {};
  C.err = ''; C.ok = '';
  try {
    if (act === 'cin' || act === 'cup') {
      const em = (C.email || '').trim(), pw = C.pass || '';
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { C.err = 'メールアドレスの形を確かめてね'; return; }
      if (pw.length < 6) { C.err = 'パスワードは6文字以上にしてね'; return; }
      C.busy = true; render();
      if (act === 'cup') {
        const r = await SY.signUp(em, pw);
        if (r.needConfirm) { C.confirm = true; return; }
      } else await SY.signIn(em, pw);
      C.confirm = false; C.pass = '';
      SY.push({ t: 'profile', nick: me().nick });
      const got = mergeHistory(await SY.pullHistory());
      C.ok = 'ログインしたよ。' + (got ? '別のスマホの記録を' + got + '件読みこんだよ。' : '');
    }
    else if (act === 'cflush') { await SY.flush(); }
    else if (act === 'cclear') { SY.clearFailed(); }
    else if (act === 'cout') { await SY.signOut(); C.ok = 'ログアウトしたよ。記録はこのスマホにも残っているよ。'; }
  } catch (e) {
    const m = (e && e.message) || String(e);
    C.err = /invalid login credentials/i.test(m) ? 'メールアドレスかパスワードがちがうみたい。はじめてなら「はじめての人は登録」を押してね'
      : /not confirmed/i.test(m) ? 'まだ確認メールのリンクが押されていないみたい。メールを見てね'
      : /already registered|already exists/i.test(m) ? 'このメールアドレスはもう登録してあるよ。「ログイン」を押してね'
      : /password/i.test(m) && /least|short|weak/i.test(m) ? 'パスワードは6文字以上にしてね'
      : /rate|seconds/i.test(m) ? '少し時間をおいてから、もう一度ためしてね（' + m + '）' : 'うまくいかなかったよ（' + m + '）';
  } finally { C.busy = false; render(); }
}

function viewLog() {
  const L = logs();
  return `<div class="bar"><button class="back" data-go="me" aria-label="マイページにもどる">‹</button><b>書いた感想</b></div>` +
    (L.length ? L.slice().reverse().map(r => `<article class="card"><div class="small">${esc(r.date)}${r.skipped ? '・感想はスキップ' : ''}${r.share && !r.skipped ? '・みんなの感想に出した' : ''}</div><h3>${esc(r.title)}</h3>${r.overall ? `<div class="meta"><span>全体の星 <b>${r.overall}</b> / 5</span></div>` : ''}
      <ol class="route">${r.stops.filter(s => s.status === 'done').map(s => `<li><i>✓</i>${esc(s.name)}${RLABEL[s.rating] ? '・' + RLABEL[s.rating] : ''}${s.note ? '「' + esc(s.note) + '」' : ''}</li>`).join('')}</ol>${r.tags && r.tags.length ? `<div class="small">${esc(r.tags.join('・'))}</div>` : ''}${r.comment ? `<p style="margin:6px 0 0">${esc(r.comment)}</p>` : ''}</article>`).join('') : `<p class="empty">まだないよ</p>`);
}

function render() {
  const v = { home: viewHome, form: viewForm, results: viewResults, course: viewCourse, review: viewReview, done: viewDone, mymap: viewMyMap, reviews: viewReviews, me: viewMe, log: viewLog }[S.view] || viewHome;
  const app = document.getElementById('app');
  let h = v();
  const tabs = TABVIEWS.includes(S.view);
  if (tabs) h += tabBar();
  app.innerHTML = h;
  if (app.classList) app.classList.toggle('hastabs', tabs);
  save();
}

function runPlan() {
  const r = E.plan(P, Object.assign(optFrom(S.form), { seed: S.seed }));
  S.results = r.courses; S.dinSel = {}; S.view = 'results'; render(); window.scrollTo(0, 0);
}

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if (d.set) { S.form[d.set] = JSON.parse(d.v); render(); return; }
  if (d.go) { S.view = d.go; S.swap = null; render(); window.scrollTo(0, 0); return; }
  if (d.arrive !== undefined) {
    const i = +d.arrive;
    if (S.here != null && S.here !== i) leaveStop(S.here);
    const pv = S.visits[i] || {};
    S.prog[i] = 'done'; S.visits[i] = { arr: Date.now(), prid: pv.prid }; S.here = i;
    syncStop(i, { visited_at: isoOf(S.visits[i].arr), left_at: null, skipped: false }); S.memo = false; S.peek = false; S.swap = null; lastTouch = Date.now();
    render(); window.scrollTo(0, 0); return;
  }
  if (d.mrate) { S.memoDraft = S.memoDraft || {}; S.memoDraft.rate = S.memoDraft.rate === d.mrate ? '' : d.mrate; render(); return; }
  if (d.tag) { S.review.tags[d.tag] = !S.review.tags[d.tag]; render(); return; }
  if (d.mm) { S.mmFilter = d.mm; render(); return; }
  if (d.rvk) { S.rvKind = d.rvk; render(); return; }
  if (d.rvs) { S.rvSort = d.rvs; render(); return; }
  if (d.help) {
    if (!SY.user()) { S.rvMsg = '「役に立った」は、マイページでログインすると押せるよ'; render(); return; }
    const x = ((S.rvc || {}).rows || []).find(r => r.id === d.help); if (!x) return;
    S.rvMsg = ''; const yes = !x.i_helped; x.i_helped = yes; x.helpful_count += yes ? 1 : -1; render();
    SY.setHelpful(d.help, yes).catch(e => { x.i_helped = !yes; x.helpful_count += yes ? -1 : 1; S.rvMsg = '送れなかったよ（' + (e.message || e) + '）'; render(); });
    return;
  }
  if (d.dinst) { if ((S.form.dinQ || '').trim()) noteMissing(S.form.dinQ.trim()); S.form.dinPlace = 'st:' + d.dinst; render(); return; }
  if (d.dinp) { S.form.dinPlace = 'p:' + d.dinp; S.form.dinQ = ''; render(); return; }
  if (d.tab) { S.tab = d.tab; render(); return; }
  if (d.dsel !== undefined) { S.dinSel = S.dinSel || {}; S.dinSel[+d.dsel] = d.v === '1'; render(); return; }
  if (d.pick) {
    const c0 = S.results[+d.pick], sel = (S.dinSel || {})[+d.pick];
    const c = c0.dinnerVer && (sel !== undefined ? sel : S.form.dinner === 'in') ? c0.dinnerVer : c0;
    S.course = Object.assign({}, c, { opt: Object.assign({}, S.form), startedAt: new Date().toISOString(), cid: SY.uuid(), ymd: SY.todayJst ? SY.todayJst() : '' });
    S.prog = {}; S.visits = {};
    syncCourse(S.course, S.form); syncStops(); S.here = null; S.memo = false; S.peek = false; S.tab = 'list'; S.review = null; S.view = 'course'; render(); window.scrollTo(0, 0); return;
  }
  if (d.prog !== undefined) {
    const i = +d.prog;
    if (d.v) { S.prog[i] = d.v; syncStop(i, { skipped: d.v === 'skip', visited_at: null, left_at: null }); }
    else {
      const pv = S.visits[i] || {};
      if (pv.prid && S.course.cid) SY.push({ t: 'pr_delete', id: pv.prid });
      delete S.prog[i]; delete S.visits[i]; if (S.here === i) S.here = null;
      syncStop(i, { skipped: false, visited_at: null, left_at: null });
    }
    S.swap = null; render(); return;
  }
  if (d.swap !== undefined) {
    const i = +d.swap, o = optFrom(S.course.opt);
    S.swap = { i, list: E.alternatives(P, S.course, i, o) }; render(); return;
  }
  if (d.swapto) {
    const i = S.swap.i; S.course.stops[i] = Object.assign({}, S.course.stops[i], { id: +d.swapto });
    S.course = E.retime(P, S.course, optFrom(S.course.opt)); S.swap = null; syncStops(); render(); return;
  }
  if (d.ov) { S.review.stars = S.review.stars === +d.ov ? 0 : +d.ov; render(); return; }
  if (d.rv !== undefined) { const i = +d.rv; S.review.rates[i] = S.review.rates[i] === d.v ? '' : d.v; render(); return; }
  switch (d.act) {
    case 'plan': S.seed = 0; runPlan(); break;
    case 'more': S.seed = (S.seed || 0) + 7; runPlan(); break;
    case 'swapclose': S.swap = null; render(); break;
    case 'rain': S.course.opt.rain = !S.course.opt.rain; S.replanMsg = ''; render(); break;
    case 'replan': replanRest(); break;
    case 'quit': quitCourse(); S.replanMsg = ''; S.course = null; S.prog = {}; S.visits = {}; S.here = null; S.view = 'home'; render(); break;
    case 'toreview': startReview(); render(); window.scrollTo(0, 0); break;
    case 'savereview': record('sent'); break;
    case 'skipreview': record('skipped'); break;
    case 'rewrite': rewrite(); break;
    case 'share': S.review.share = !S.review.share; render(); break;
    case 'peek': S.peek = true; S.memo = false; render(); window.scrollTo(0, 0); break;
    case 'unpeek': S.peek = false; lastTouch = Date.now(); render(); window.scrollTo(0, 0); break;
    case 'memo': { const v = S.visits[S.here] || {}; S.memoDraft = { rate: v.rate || '', text: v.text || '' }; S.memo = true; render(); window.scrollTo(0, 0); break; }
    case 'memoback': saveMemo(); S.memo = false; lastTouch = Date.now(); render(); window.scrollTo(0, 0); break;
    case 'memonext': saveMemo(); S.memo = false; leaveHere(); break;
    case 'leave': leaveHere(); break;
    case 'km': tickStay(); break;
    case 'cin': case 'cup': case 'cflush': case 'cclear': case 'cout': cloudAct(d.act); break;
    case 'dinclear': S.form.dinPlace = 'st:nippori'; S.form.dinQ = ''; render(); break;
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'fstart') { S.form.start = +e.target.value; if (S.form.end <= S.form.start + 30) S.form.end = Math.min(22 * 60, S.form.start + 180); render(); }
  if (e.target.id === 'fdin') { S.form.dinAt = +e.target.value; if (S.form.start > S.form.dinAt - 60) S.form.start = Math.max(7 * 60, S.form.dinAt - 180); render(); }
  if (e.target.id === 'fdplace') { S.form.dinPlace = e.target.value; render(); }
  if (e.target.id === 'fdother' && e.target.value) { if ((S.form.dinQ || '').trim()) noteMissing(S.form.dinQ.trim()); S.form.dinPlace = 'st:' + e.target.value; render(); }
  if (e.target.id === 'nick') { const v = e.target.value.trim(); if (v) { setMe({ nick: v }); SY.push({ t: 'profile', nick: v }); } }
  if (e.target.id === 'fend') { S.form.end = +e.target.value; if (S.form.end <= S.form.start) S.form.start = Math.max(7 * 60, S.form.end - 180); render(); }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target) return;
  if (e.target.id === 'cemail') { e.preventDefault(); const p = document.getElementById('cpass'); if (p) p.focus(); }
  if (e.target.id === 'cpass') { e.preventDefault(); cloudAct('cin'); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'rcomment' && S.review) { S.review.comment = t.value; save(); }
  if (t.dataset && t.dataset.note !== undefined && S.review) { S.review.notes[+t.dataset.note] = t.value; save(); }
  if (t.id === 'cemail') { S.cloud = S.cloud || {}; S.cloud.email = t.value; }
  if (t.id === 'cpass') { S.cloud = S.cloud || {}; S.cloud.pass = t.value; }
  if (t.id === 'rvq') { S.rvQ = t.value; clearTimeout(rvTimer); rvTimer = setTimeout(() => { if (S.view === 'reviews') { loadCloudReviews(); } }, 400); }
  if (t.id === 'memotext') { S.memoDraft = S.memoDraft || {}; S.memoDraft.text = t.value; save(); }
  if (t.id === 'fdq') { S.form.dinQ = t.value; const r = document.getElementById('dinres'); if (r && r !== document.getElementById('app')) r.innerHTML = dinBox(); save(); }
});
// 体験中：さわったら、こみちが起きる
function touched() {
  if (S.view === 'course' && S.here != null && !S.peek && !S.memo && kmState().asleep) { if (!me().hinted) setMe({ hinted: true }); lastTouch = Date.now(); tickStay(); return; }
  lastTouch = Date.now();
}
['pointerdown', 'keydown'].forEach(t => document.addEventListener(t, touched, true));
document.addEventListener('visibilitychange', () => tickStay());
const tickId = setInterval(tickStay, 10000); if (tickId && tickId.unref) tickId.unref();
function saveMemo() {
  const v = S.visits[S.here] = S.visits[S.here] || {}, d = S.memoDraft || {};
  v.rate = d.rate || ''; v.text = (d.text || '').trim(); v.saved = true; S.memoDraft = null;
  const c = S.course;
  if (c && c.cid) { v.prid = v.prid || SY.uuid(); SY.push({ t: 'pr', id: v.prid, cid: c.cid, pos: S.here + 1, no: c.stops[S.here].id, f: { verdict: v.rate, comment: v.text, is_public: false } }); }
}
// 「次の場所へ向かう」「コースを終える」：ここまでを滞在時間として記録
function leaveHere() {
  const t = stayInfo();
  leaveStop(t.i);
  if (t.last) { startReview(); render(); window.scrollTo(0, 0); return; }
  S.here = null; S.peek = false; render(); window.scrollTo(0, 0);
}

// 雨が降ってきた時、まだ行っていない場所を、今いる所から屋内中心に組み直す
function replanRest() {
  const c = S.course, ni = nowIdx();
  if (ni < 0) return;
  const keep = c.stops.slice(0, ni);
  const lastDone = keep.length ? BY[keep[keep.length - 1].id] : null;
  const from = lastDone ? (lastDone.to ? lastDone.to : { n: lastDone.n, lat: lastDone.lat, lng: lastDone.lng }) : E.STATIONS.find(s => s.id === c.opt.st);
  // ライナーで離れた先にいる時は、帰りのライナーも使えるようにする
  const rideIdx = keep.map(s => BY[s.id].f).reduce((a, f, i) => (f.includes('out') ? i : f.includes('back') ? -1 : a), -1);
  const d = new Date(), nowMin = d.getHours() * 60 + d.getMinutes();
  const base = keep.length ? keep[keep.length - 1].end : c.opt.start;
  const endBy = optFrom(c.opt).end;
  const start = (nowMin > base && nowMin < endBy - 30) ? nowMin : base;
  const spent = keep.reduce((a, s) => a + (S.prog[keep.indexOf(s)] === 'skip' || BY[s.id].f.includes('meal') ? 0 : BY[s.id].lo), 0);
  const o0 = optFrom(c.opt);
  const o = Object.assign(o0, { station: from, start, rain: true, away: rideIdx >= 0, exclude: (o0.exclude || []).concat(keep.map(s => s.id)).concat(c.stops.slice(ni).map(s => s.id).filter(id => BY[id].out >= 0.6)) });
  if (o.budget) o.budget = Math.max(500, o.budget - spent);
  const r = E.plan(P, o);
  if (!r.courses.length) { S.replanMsg = 'この時間からだと、近くで組み直せる場所が見つからなかったよ。'; render(); return; }
  const n = r.courses[0];
  const kept = keep.map(s => BY[s.id]), ml = p => p.f.includes('meal');
  S.course = Object.assign({}, c, { stops: keep.concat(n.stops), endStation: n.endStation, endWalk: n.endWalk,
    lo: kept.reduce((a, p) => a + (ml(p) ? 0 : p.lo), 0) + n.lo, hi: kept.reduce((a, p) => a + (ml(p) ? 0 : p.hi), 0) + n.hi,
    mlo: kept.reduce((a, p) => a + (ml(p) ? p.lo : 0), 0) + (n.mlo || 0), mhi: kept.reduce((a, p) => a + (ml(p) ? p.hi : 0), 0) + (n.mhi || 0),
    walkSum: keep.reduce((a, s) => a + s.walk, 0) + n.walkSum, finish: n.finish });
  S.course.opt.rain = true; S.swap = null; syncStops();
  S.replanMsg = hm(start) + 'から先を、屋内の場所を中心に組み直したよ。';
  render();
}

// 感想を送る／スキップ：どちらでも、行った場所は記録する（このスマホの中）
function record(mode) {
  const c = S.course, R = S.review || { rates: {}, notes: {}, tags: {}, stars: 0, comment: '', share: false }, now = new Date(), sent = mode === 'sent';
  const date = now.getFullYear() + '/' + (now.getMonth() + 1) + '/' + now.getDate() + ' ' + hm(now.getHours() * 60 + now.getMinutes());
  const before = stats(), had = badgeState(before).filter(b => b.got).map(b => b.id);
  const rec = {
    id: 'r' + now.getTime(), cid: c.cid || '', date, savedAt: now.toISOString(), title: c.title, conditions: c.opt, skipped: !sent, share: sent && !!R.share, nick: me().nick,
    overall: sent ? R.stars || null : null, tags: sent ? Object.keys(R.tags).filter(k => R.tags[k]) : [], comment: sent ? (R.comment || '').trim() : '',
    stops: c.stops.map((s, i) => { const v = S.visits[i] || {}; return { id: s.id, name: BY[s.id].n, plannedStart: hm(s.start), plannedMin: s.end - s.start, status: S.prog[i] || '', rating: sent ? R.rates[i] || '' : '', note: sent ? (R.notes[i] || '').trim() : '', memo: v.text || '', memoRate: v.rate || '', arrivedAt: v.arr ? new Date(v.arr).toISOString() : '', stayMin: v.arr && v.dep ? Math.max(1, Math.round((v.dep - v.arr) / 60000)) : null }; })
  };
  const L = logs(); L.push(rec);
  try { localStorage.setItem(KEY + '.log', JSON.stringify(L)); } catch (e) {}
  if (c.cid) syncFinish(c, R, sent);
  const after = stats(L);
  S.doneInfo = { mode, share: rec.share, count: rec.stops.filter(x => x.status === 'done').length, gained: after.ids.length - before.ids.length, newBadges: badgeState(after).filter(b => b.got && !had.includes(b.id)).map(b => b.id), recId: sent ? '' : rec.id };
  S.redo = sent ? null : { course: c, prog: S.prog, visits: S.visits, recId: rec.id };
  S.course = null; S.prog = {}; S.visits = {}; S.here = null; S.review = null; S.view = 'done'; render(); window.scrollTo(0, 0);
}
// 送る：コースを終えた印、行かなかった場所は「飛ばした」、場所ごとの感想、全体の星
function syncFinish(c, R, sent) {
  const full = c.stops.every((s, i) => S.prog[i]), now = new Date().toISOString();
  c.stops.forEach((s, i) => { if (!S.prog[i]) syncStop(i, { skipped: true }); });
  const patch = full ? { status: 'completed', completed_at: now } : { status: 'stopped' };
  if (!sent) patch.review_skipped_at = now;
  SY.push({ t: 'course_patch', cid: c.cid, patch });
  if (!sent) return;
  visited(c).forEach(i => {
    const v = S.visits[i] = S.visits[i] || {}, verdict = R.rates[i] || '', comment = (R.notes[i] || '').trim();
    if (!verdict && !comment && !v.prid) return;
    v.prid = v.prid || SY.uuid();
    SY.push({ t: 'pr', id: v.prid, cid: c.cid, pos: i + 1, no: c.stops[i].id, f: { verdict, comment, is_public: !!R.share && !!verdict } });
  });
  if (R.stars) { c.rvid = c.rvid || SY.uuid(); SY.push({ t: 'review', id: c.rvid, cid: c.cid, f: { rating: R.stars, comment: (R.comment || '').trim(), tags: Object.keys(R.tags).filter(k => R.tags[k]) } }); }
}
// 「このコースをやめる」：着いた場所があれば、感想なしで記録に残す（わたしの地図・踏破度に入る）
function quitCourse() {
  const c = S.course; if (!c) return;
  if (S.here != null) leaveStop(S.here);
  const vs = visited(c);
  if (c.cid) { c.stops.forEach((s, i) => { if (!S.prog[i]) syncStop(i, { skipped: true }); }); SY.push({ t: 'course_patch', cid: c.cid, patch: { status: 'stopped' } }); }
  if (!vs.length) return;
  const now = new Date();
  const L = logs(); L.push({ id: 'r' + now.getTime(), cid: c.cid || '', date: now.getFullYear() + '/' + (now.getMonth() + 1) + '/' + now.getDate() + ' ' + hm(now.getHours() * 60 + now.getMinutes()), savedAt: now.toISOString(), title: c.title, conditions: c.opt, skipped: true, stopped: true, share: false, nick: me().nick, overall: null, tags: [], comment: '',
    stops: c.stops.map((s, i) => { const v = S.visits[i] || {}; return { id: s.id, name: BY[s.id].n, plannedStart: hm(s.start), plannedMin: s.end - s.start, status: S.prog[i] || '', rating: '', note: '', memo: v.text || '', memoRate: v.rate || '', arrivedAt: v.arr ? new Date(v.arr).toISOString() : '', stayMin: v.arr && v.dep ? Math.max(1, Math.round((v.dep - v.arr) / 60000)) : null }; }) });
  try { localStorage.setItem(KEY + '.log', JSON.stringify(L)); } catch (e) {}
}
// スキップしたあとで「やっぱり感想を書く」
function rewrite() {
  const r = S.redo; if (!r) return;
  try { localStorage.setItem(KEY + '.log', JSON.stringify(logs().filter(x => x.id !== r.recId))); } catch (e) {}
  if (r.course && r.course.cid) SY.push({ t: 'course_patch', cid: r.course.cid, patch: { review_skipped_at: null } });
  S.course = r.course; S.prog = r.prog; S.visits = r.visits; S.redo = null; S.doneInfo = null;
  startReview(); render(); window.scrollTo(0, 0);
}

function start(data) {
  load();
  if (data && data.form) S = Object.assign(S, data);
  render();
}
start(null);
if (SY.on) {
  SY.onChange(() => { if (['me', 'reviews'].includes(S.view) && !document.activeElement?.matches?.('input,textarea')) render(); });
  SY.init();
}
}
