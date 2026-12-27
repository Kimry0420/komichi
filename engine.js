// コースを組む計算（設計案「コースの組み立て方と天気での切り替え」の試作版）
// 総合点 ＝ 場所の点の合計 ＋ 流れの点 − 負担の点。ビームサーチ（幅50）で探し、似すぎない3案を返す。
(function (G) {
  const STATIONS = [
    { id: 'nippori', n: '日暮里駅', lat: 35.7278, lng: 139.7706 },
    { id: 'nishinippori', n: '西日暮里駅', lat: 35.7320, lng: 139.7668 },
    { id: 'sendagi', n: '千駄木駅', lat: 35.7256, lng: 139.7631 },
    { id: 'nezu', n: '根津駅', lat: 35.7175, lng: 139.7651 },
    { id: 'uguisudani', n: '鶯谷駅', lat: 35.7210, lng: 139.7787 }
  ];
  // 日暮里・舎人ライナーで行く先の駅（出発駅には選ばない。終わりの駅には使う）
  const FAR_STATIONS = [
    { id: 'toneripark', n: '舎人公園駅', lat: 35.7948, lng: 139.7701, far: true },
    { id: 'minumadai', n: '見沼代親水公園駅', lat: 35.8143, lng: 139.7705, far: true }
  ];
  const ALL_STATIONS = STATIONS.concat(FAR_STATIONS);
  const SUNSET = 16 * 60 + 32; // 12/27 東京の日の入り（目安）
  const BEAM = 50;
  const BUF = 3; // 1区間ごとの余裕（迷う・信号・トイレ）

  function dist(a, b) {
    const r = Math.PI / 180, R = 6371000;
    const dy = (b.lat - a.lat) * r, dx = (b.lng - a.lng) * r * Math.cos((a.lat + b.lat) / 2 * r);
    return R * Math.sqrt(dx * dx + dy * dy);
  }
  // 歩く分数（道の曲がりを1.3倍、ゆっくり歩き 70m/分）
  function walk(a, b) { return Math.max(2, Math.round(dist(a, b) * 1.3 / 70)); }
  // 乗り物（日暮里・舎人ライナー）は、乗る駅まで歩き、降りた駅から次へ歩く
  const exitOf = p => p.to || p;
  function walkTo(a, p) { return p.boards ? Math.min(...p.boards.map(b => walk(a, b))) : walk(a, p); }
  function nearestStation(p) {
    let best = null;
    p = exitOf(p);
    for (const s of ALL_STATIONS) { const w = walk(p, s); if (!best || w < best.w) best = { s, w }; }
    return best;
  }
  // 終わりの地点：夕ごはんの場所が決まっていればそこ、なければ一番近い駅
  function endPoint(p, opt) { return opt.dest ? { s: opt.dest, w: walk(exitOf(p), opt.dest) } : nearestStation(p); }
  const isRide = p => p.f.includes('ride');
  const has = (p, f) => p.f.includes(f);
  const isMeal = p => has(p, 'meal');
  const isSweet = p => p.c === 'おやつ・甘いもの' || has(p, 'sweet');
  const seated = p => p.out < 0.5;

  // 着いた時刻に入れるか。開店前なら20分まで待つ。閉店30分前を過ぎて着くのは不可。
  function slot(p, arr, stay, maxWait = 20) {
    for (const [o, c] of p.h) {
      const start = Math.max(arr, o);
      if (start - arr > maxWait) continue;
      const always = o === 0 && c >= 1440;
      if (!always && start > c - 30) continue;
      if (start + stay > c) continue;
      return { start, wait: start - arr };
    }
    return null;
  }

  function usable(p, opt) {
    if (!p.h || p.lat == null) return false;
    if (has(p, 'rsv') || has(p, 'event') || has(p, 'retired')) return false;
    if (opt.exclude && opt.exclude.includes(p.id)) return false;
    return true;
  }

  const MOOD = {
    'のんびり': p => (has(p, 'light') ? 1.2 : 0) + (p.c === '文化・アート' ? 0.8 : 0) + (p.c === 'お寺・神社' ? 0.6 : 0) + (has(p, 'bath') ? 1.2 : 0) + (p.c === 'お店・買い物' ? 0.4 : 0),
    '食べ歩き': p => (p.c === 'おやつ・甘いもの' ? 1.6 : 0) + (isMeal(p) ? 0.8 : 0) + (p.n.includes('谷中銀座') ? 1.8 : 0),
    '文化・アート': p => (p.c === '文化・アート' ? 1.8 : 0) + (p.c === 'お店・買い物' ? 0.8 : 0) + (p.c === 'お寺・神社' ? 0.6 : 0),
    '写真・景色': p => (p.c === '散歩・景色' ? 1.6 : 0) + (p.c === 'お寺・神社' ? 1.0 : 0) + (has(p, 'sunset') ? 1.0 : 0),
    'おまかせ': () => 0
  };
  const COMP = { '1人': 'so', '友達': 'fr', '恋人': 'cp', '家族': 'fa' };

  // 今日の格好で、歩ける長さを変える
  // leg: 1区間の上限（分）、share: 歩きが時間に占める割合の目安、pen: 歩き1分あたりの負担、
  // alt: 差し替え候補の「前の場所から」の上限、dest: 決まった夕ごはんの場所まで
  const GEAR = {
    walk: { leg: 30, share: 0.5, pen: 0.08, alt: 20, dest: 20 },   // 歩きやすい靴（いっぱい歩ける）
    usual: { leg: 15, share: 0.3, pen: 0.12, alt: 12, dest: 15 },  // ふつう（これまでと同じ）
    dressy: { leg: 10, share: 0.2, pen: 0.2, alt: 10, dest: 10 }   // ヒール・きれいめ（歩きは少なめ）
  };
  function lim(opt) {
    const g = GEAR[opt.gear] || GEAR.usual;
    if (!opt.rain) return g;
    // 雨の日：ふつう・きれいめは1区間10分まで（これまでと同じ）。歩きやすい靴でも15分まで
    return opt.gear === 'walk' ? Object.assign({}, g, { leg: 15, pen: 0.15, alt: 15, dest: 15 })
      : Object.assign({}, g, { leg: Math.min(g.leg, 10), pen: Math.max(g.pen, 0.2) });
  }
  // 夕ごはんを足す時と差し替え候補は、これまで雨でも上限を変えていなかったので、雨は歩きやすい靴の時だけ見る
  const softLim = opt => (opt.rain && opt.gear === 'walk') ? lim(opt) : (GEAR[opt.gear] || GEAR.usual);

  // (a) 場所の点：行く時刻と天気で変わる
  function placeScore(p, start, opt) {
    let s = p.sat * 1.0 + p.sur * 0.5;
    const ck = COMP[opt.comp];
    if (ck && (p[ck] || (opt.comp === '家族' && p.gr))) s += 0.6;
    s += (MOOD[opt.mood] || MOOD['おまかせ'])(p);
    if (has(p, 'night')) s += start >= 17 * 60 ? 0.6 : -2.5;
    if (has(p, 'sunset')) s += (start >= SUNSET - 45 && start <= SUNSET + 10) ? 3 : -0.5;
    else if (p.out >= 0.5 && start > SUNSET + 15) s -= 1.8 * p.out; // 暗くなってからの屋外
    if (has(p, 'bath') && start < 15 * 60) s -= 0.6;
    if (opt.rain) s += p.out > 0 ? -2.5 * p.out * Math.max(1, p.st / 30) : 0.5;
    if (has(p, 'chk')) s -= 0.8;
    if (has(p, 'far') && opt.mood !== '写真・景色') s -= 1.5; // エリアを離れる寄り道
    if (has(p, 'out')) s += opt.mood === '写真・景色' ? 1.2 : -1.5; // 先頭席の眺め。エリアを離れるので、ふだんは控えめに
    if (has(p, 'out') && opt.comp === '家族') s += 0.6;
    return s;
  }

  function target(dur) {
    if (dur < 90) return [1, 1];
    if (dur < 180) return [2, 3];
    if (dur < 300) return [3, 5];
    if (dur < 420) return [4, 6];
    if (dur < 540) return [5, 9];
    return [6, 12];
  }

  function extend(st, p, opt, cand) {
    const last = st.stops.length ? st.stops[st.stops.length - 1] : null;
    const from = last ? exitOf(last.p) : opt.station;
    const w = walkTo(from, p);
    const L = lim(opt);
    if (w > L.leg) return null;
    if (last && last.p.c === p.c) return null; // 同じ種類を続けない
    // ライナーは片道で使う。行きは1回だけ、帰りは向こうで1か所以上寄ってから
    if (has(p, 'out') && st.rides >= 1) return null;
    if (has(p, 'back') && !(st.away && st.awayStops >= 1)) return null;
    const sl = slot(p, st.t + w + BUF, p.st);
    if (!sl) return null;
    const end = sl.start + p.st;
    if (end + endPoint(p, opt).w > opt.end) return null; // 駅（または夕ごはんの場所）まで歩く時間も終了時刻に収める
    // ごはん代は予算と別。予算は寄り道（入館料・おやつ・買い物など）に使う
    const meal = isMeal(p);
    if (meal && opt.dinner !== 'in' && sl.start >= (opt.dinner === 'set' ? Math.min(990, opt.end - 150) : 990)) return null; // 夕ごはんが決まっている・いらない日は、夕方以降のごはんを入れない
    const lo = st.lo + (meal ? 0 : p.lo), hi = st.hi + (meal ? 0 : p.hi), est = st.est + (meal ? 0 : (p.lo + p.hi) / 2);
    const mlo = st.mlo + (meal ? p.lo : 0), mhi = st.mhi + (meal ? p.hi : 0);
    if (opt.budget && (est > opt.budget || hi > opt.budget * 1.5)) return null;
    if (has(p, 'chk') && st.chks >= 1) return null; // 年末で要確認の店は1コース1か所まで
    const outdoor = p.out >= 0.5 && !has(p, 'night') && !has(p, 'bath');
    if (outdoor && sl.start > SUNSET + (has(p, 'sunset') ? 15 : 0)) return null; // 暗くなってからの屋外は入れない
    if (opt.rain && p.out >= 0.6 && (st.outs >= 1 || p.st > 20)) return null; // 雨の日の屋外は短い1か所まで
    if (has(p, 'bath') && st.baths >= 1) return null;
    if (has(p, 'light') && st.lights >= 2) return null;
    const meals = st.meals + (isMeal(p) ? 1 : 0);
    if (meals > 2) return null;

    let d = placeScore(p, sl.start, opt) + (cand.noise ? cand.noise[p.id] || 0 : 0) - (cand.avoid ? cand.avoid[p.id] || 0 : 0);
    // (b) 流れの点
    if (isMeal(p)) {
      const lunch = sl.start >= 690 && sl.start <= 810, dinner = sl.start >= 1050 && sl.start <= 1200;
      if (lunch || dinner) d += 2; else d -= 0.8;
      if (st.lastMealEnd != null && sl.start - st.lastMealEnd < 150) d -= 3;
    }
    if (last && isMeal(last.p) && isSweet(p)) d -= 1.5;
    if (isSweet(p) && st.sweets >= 2) d -= 1.2;
    if (seated(p) && st.outRun >= 40) d += 0.8;
    if (!seated(p) && st.outRun >= 75) d -= 1.5; // 冬に外が続きすぎる
    // 夕ごはんの場所が決まっている日は、終わりが近づくほどその近くへ寄せる
    if (opt.dest) {
      const left = opt.end - end, wd = walk(exitOf(p), opt.dest);
      if (wd > 12) d -= (wd - 12) * (left < 90 ? 0.6 : left < 180 ? 0.2 : 0.05);
    }
    // (c) 負担の点
    d -= w * L.pen + sl.wait * 0.1;

    const stops = st.stops.concat([{ p, arr: st.t + w + BUF, start: sl.start, end, walk: w, ps: placeScore(p, sl.start, opt) }]);
    return {
      stops, t: end, lo, hi, est, mlo, mhi, meals, chks: st.chks + (has(p, 'chk') ? 1 : 0), outs: st.outs + (p.out >= 0.6 ? 1 : 0), score: st.score + d,
      baths: st.baths + (has(p, 'bath') ? 1 : 0), lights: st.lights + (has(p, 'light') ? 1 : 0),
      sweets: st.sweets + (isSweet(p) ? 1 : 0),
      lastMealEnd: isMeal(p) ? end : st.lastMealEnd,
      rides: (st.rides || 0) + (has(p, 'out') ? 1 : 0),
      away: has(p, 'out') ? true : has(p, 'back') ? false : st.away,
      awayStops: has(p, 'out') ? 0 : (st.away && !isRide(p) ? st.awayStops + 1 : st.awayStops || 0),
      outRun: p.out >= 0.5 ? st.outRun + p.st + w : 0,
      key: stops.map(s => s.p.id).join('-')
    };
  }

  // 並び全体で見る点（終わった時に足す）
  function finish(st, opt) {
    let s = st.score;
    const cats = new Set(st.stops.map(x => x.p.c));
    if (cats.size >= 3) s += 1.5;
    const food = x => isMeal(x.p) || (has(x.p, 'light') && x.p.c === 'ごはん・カフェ');
    const miss = [];
    if (opt.start <= 720 && opt.end >= 810 && !st.stops.some(x => food(x) && x.start >= 660 && x.start <= 840)) { s -= 6; miss.push('昼ごはん'); }
    if (opt.dinner === 'in' && opt.start <= 1080 && opt.end >= 1170 && !st.stops.some(x => isMeal(x.p) && x.start >= 1050 && x.start <= 1200)) { s -= 5; miss.push('夕ごはん'); }
    const n = st.stops.length;
    if (n >= 3) {
      let bi = 0; st.stops.forEach((x, i) => { if (x.ps > st.stops[bi].ps) bi = i; });
      if (bi >= n / 2) s += 1;
    }
    const last = st.stops[n - 1].p;
    if (has(last, 'out')) return null; // 乗っただけで終わる案は出さない
    if (has(last, 'back')) s -= 1; // 戻って終わりは少し下げる
    if (has(last, 'bath') || has(last, 'night') || has(last, 'light') || has(last, 'sunset') || (seated(last) && last.c === 'ごはん・カフェ')) s += 1;
    const ns = endPoint(last, opt);
    if (ns.w <= 8) s += 0.8;
    if (opt.budget && st.lo > opt.budget * 0.9) s -= 0.5;
    const spare = opt.end - st.t - ns.w;
    if (spare > 60) s -= (spare - 60) / 20;
    const walkSum = st.stops.reduce((a, x) => a + x.walk, 0) + ns.w;
    if (walkSum > (opt.end - opt.start) * lim(opt).share) s -= 2;
    return Object.assign({}, st, { total: s, endStation: ns, walkSum, miss });
  }

  function overlap(a, b) {
    const sa = new Set(a.stops.map(x => x.p.id));
    return b.stops.filter(x => sa.has(x.p.id)).length;
  }

  // ビームサーチ1回分。avoid に入った場所は点を下げる（ほかの案と違うものにするため）
  function search(cand, opt, ctx, mn, mx) {
    let beam = [{ stops: [], t: opt.start, lo: 0, hi: 0, mlo: 0, mhi: 0, chks: 0, outs: 0, est: 0, baths: 0, lights: 0, meals: 0, score: 0, sweets: 0, lastMealEnd: null, outRun: 0, rides: opt.away ? 1 : 0, away: !!opt.away, awayStops: opt.away ? 1 : 0, key: '' }];
    const finals = new Map();
    for (let depth = 0; depth < mx; depth++) {
      const next = new Map();
      for (const st of beam) {
        const used = new Set(st.stops.map(x => x.p.id));
        for (const p of cand) {
          if (used.has(p.id) || (ctx.ban && ctx.ban.has(p.id))) continue;
          const ns = extend(st, p, opt, ctx);
          if (!ns) continue;
          const prev = next.get(ns.key);
          if (!prev || prev.score < ns.score) next.set(ns.key, ns);
        }
      }
      beam = [...next.values()].sort((a, b) => b.score - a.score).slice(0, BEAM);
      for (const st of beam) {
        if (st.stops.length >= mn) {
          const f = finish(st, opt);
          if (!f) continue;
          const dc = lim(opt).dest;
          if (opt.dest && f.endStation.w > dc) f.total -= 8 + (f.endStation.w - dc); // 夕ごはんの場所まで（ふつうは15分）以内で終えるのを強く優先
          const k = [...st.stops.map(x => x.p.id)].sort().join(',');
          const prev = finals.get(k);
          if (!prev || prev.total < f.total) finals.set(k, f);
        }
      }
      if (!beam.length) break;
    }
    let all = [...finals.values()].sort((a, b) => b.total - a.total);
    const fed = all.filter(c => !c.miss.length);
    if (fed.length) all = fed.concat(all.filter(c => c.miss.length)); // ごはんの時間をまたぐ日は、ごはん入りの案を先に
    return all;
  }

  // 時間が余る時は、座って過ごす場所の滞在を延ばして終わりを合わせる
  function stretch(c, opt) {
    let stops = c.stops.map(x => Object.assign({}, x));
    const lastP = () => stops[stops.length - 1].p;
    const spareOf = () => opt.end - stops[stops.length - 1].end - endPoint(lastP(), opt).w - (opt.dest ? 5 : 15);
    const order = stops.map((x, i) => i).filter(i => ['ごはん・カフェ', '文化・アート', 'お店・買い物', 'おやつ・甘いもの'].includes(stops[i].p.c) && !has(stops[i].p, 'far'))
      .sort((i, j) => stops[j].p.st - stops[i].p.st);
    for (const i of order) {
      const spare = spareOf();
      if (spare < 10) break;
      const add = Math.min(spare, Math.round(stops[i].p.st * 0.5));
      const trial = stops.map(x => Object.assign({}, x));
      trial[i].end += add; trial[i].ext = (trial[i].ext || 0) + add;
      let ok = trial[i].end <= trial[i].p.h.find(([o, cl]) => trial[i].start >= o && trial[i].start <= cl)[1], t = trial[i].end;
      for (let k = i + 1; ok && k < trial.length; k++) {
        const ar = t + trial[k].walk + BUF;
        const sl = slot(trial[k].p, Math.max(ar, trial[k].minStart || 0), trial[k].p.st + (trial[k].ext || 0));
        if (!sl) { ok = false; break; }
        trial[k].arr = ar; trial[k].start = sl.start; trial[k].end = sl.start + trial[k].p.st + (trial[k].ext || 0);
        if (has(trial[k].p, 'sunset') && !(sl.start >= SUNSET - 45 && sl.start <= SUNSET + 10)) ok = false;
        if (!has(trial[k].p, 'sunset') && trial[k].p.out >= 0.5 && !has(trial[k].p, 'night') && !has(trial[k].p, 'bath') && sl.start > SUNSET) ok = false;
        t = trial[k].end;
      }
      if (ok && t + endPoint(lastP(), opt).w <= opt.end) stops = trial;
    }
    return Object.assign({}, c, { stops, t: stops[stops.length - 1].end });
  }

  // 土台のコースに夕ごはんを足す。どこかの場所のあとで切って、歩いて15分以内のお店を17:30〜20:00に入れる
  function addDinner(c, opt, cand) {
    if (opt.end < 1110) return null; // 18:30より前に終わる日は足さない
    const L = softLim(opt);
    let best = null;
    for (let k = c.stops.length - 1; k >= 0; k--) {
      const head = c.stops.slice(0, k + 1), last = head[k];
      const used = new Set(c.stops.map(x => x.p.id));
      const lunchEnd = Math.max(0, ...head.filter(x => isMeal(x.p)).map(x => x.end));
      const dropped = c.stops.slice(k + 1).reduce((a, x) => a + Math.max(0, x.ps), 0);
      for (const m of cand) {
        if (!isMeal(m) || used.has(m.id)) continue;
        if (has(last.p, 'out')) continue; // 乗った直後では切らない
        const w = walk(exitOf(last.p), m);
        if (w > L.leg) continue;
        const arr = last.end + w + BUF;
        const sl = slot(m, Math.max(arr, 1050), m.st, 30);
        if (!sl || sl.start > 1200) continue;
        const end = sl.start + m.st, ep = endPoint(m, opt);
        if (end + ep.w > opt.end) continue;
        if (lunchEnd && sl.start - lunchEnd < 180) continue;
        const gap = sl.start - arr;
        const sc = placeScore(m, sl.start, opt) - w * 0.12 - gap * 0.02 - dropped * 0.8 - (ep.w > 8 ? 0.5 : 0);
        if (!best || sc > best.sc) best = { sc, head, m, w, arr, sl, end, ep };
      }
    }
    if (!best) return null;
    let { head, m, w, arr, sl, end, ep } = best;
    head = head.map(x => Object.assign({}, x));
    // 夕ごはんまで40分以上あく時は、間にもう1か所はさむ
    if (sl.start - arr >= 40) {
      const last = head[head.length - 1], used = new Set(head.map(x => x.p.id).concat([m.id]));
      let pick = null;
      for (const q of cand) {
        if (used.has(q.id) || isMeal(q) || isRide(q) || q.c === last.p.c) continue;
        const w1 = walk(exitOf(last.p), q), w2 = walk(q, m);
        if (w1 > L.leg || w2 > L.leg) continue;
        const qs = slot(q, last.end + w1 + BUF, q.st);
        if (!qs || qs.start + q.st + w2 + BUF > sl.start) continue;
        const outdoor = q.out >= 0.5 && !has(q, 'night') && !has(q, 'bath');
        if (outdoor && qs.start > SUNSET) continue;
        if (opt.rain && q.out >= 0.6) continue;
        if (has(q, 'bath') && head.some(x => has(x.p, 'bath'))) continue;
        const sc = placeScore(q, qs.start, opt) - (w1 + w2) * 0.12;
        if (!pick || sc > pick.sc) pick = { sc, q, w1, w2, qs };
      }
      if (pick) {
        head.push({ p: pick.q, arr: last.end + pick.w1 + BUF, start: pick.qs.start, end: pick.qs.start + pick.q.st, walk: pick.w1, ps: placeScore(pick.q, pick.qs.start, opt) });
        w = pick.w2; arr = head[head.length - 1].end + w + BUF;
      }
    }
    // それでも残るすき間は、座れる場所の滞在を延ばしてうめる（後ろから順に、最大1.5倍）
    for (let i = head.length - 1; i >= 0 && sl.start - arr > 15; i--) {
      const x = head[i];
      if (!['ごはん・カフェ', '文化・アート', 'お店・買い物', 'おやつ・甘いもの', '体験'].includes(x.p.c) || has(x.p, 'far')) continue;
      const win = x.p.h.find(([o, cl]) => x.start >= o && x.start <= cl);
      const add = Math.min(sl.start - arr - 10, Math.round(x.p.st * 0.5), win ? win[1] - x.end : 0);
      if (add <= 0) continue;
      const tr = head.map(y => Object.assign({}, y));
      tr[i].end += add; tr[i].ext = (tr[i].ext || 0) + add;
      for (let k = i + 1; k < tr.length; k++) { const y = tr[k]; const sh = Math.max(0, tr[k - 1].end + y.walk + BUF - y.start); y.arr = tr[k - 1].end + y.walk + BUF; y.start += sh; y.end += sh; }
      const fits = tr.every(y => y.p.h.some(([o, cl]) => y.start >= o && y.end <= cl)) && tr.every(y => !has(y.p, 'sunset') || y.start <= SUNSET + 15)
        && tr.every(y => has(y.p, 'sunset') || y.p.out < 0.5 || has(y.p, 'night') || has(y.p, 'bath') || y.start <= SUNSET);
      if (!fits) continue;
      head = tr; arr = head[head.length - 1].end + w + BUF;
    }
    if (arr > sl.start) return null;
    const stops = head.concat([{ p: m, arr, start: sl.start, end, walk: w, ps: placeScore(m, sl.start, opt), minStart: 1050 }]);
    const sum = f => stops.reduce((a, x) => a + f(x.p), 0);
    return Object.assign({}, c, {
      stops, t: end, endStation: ep, miss: (c.miss || []).filter(x => x !== '夕ごはん'),
      lo: sum(p => isMeal(p) ? 0 : p.lo), hi: sum(p => isMeal(p) ? 0 : p.hi), mlo: sum(p => isMeal(p) ? p.lo : 0), mhi: sum(p => isMeal(p) ? p.hi : 0),
      walkSum: stops.reduce((a, x) => a + x.walk, 0) + ep.w
    });
  }

  function plan(places, o) {
    const opt0 = Object.assign({ mood: 'おまかせ', comp: '友達', rain: false, budget: 3000, dinner: 'in' }, o);
    // 夕ごはんが決まっていない日は、まず夕ごはん抜きの土台を組み、あとから「夕ごはんを足した版」を作る
    // 夕方から始める日は、夕ごはんも最初からコースの一部として組む
    const evening = opt0.start >= 990;
    const opt = (opt0.dinner === 'set' || (evening && opt0.dinner === 'in')) ? opt0 : Object.assign({}, opt0, { dinner: 'none' });
    const [mn, mx] = target(opt.end - opt.start);
    const cand = places.filter(p => usable(p, opt));
    const byIdAll = Object.fromEntries(places.map(p => [p.id, p]));
    const noise = {};
    if (opt.seed) { let x = opt.seed; for (const p of cand) { x = (x * 9301 + 49297) % 233280; noise[p.id] = (x / 233280 - 0.5) * 1.6; } }
    const picks = [];
    let searched = 0;
    for (let k = 0; k < 3; k++) {
      // 2案目以降：前の案の目玉（点が一番高い場所）は外し、前の案で使った場所は点を下げて探し直す
      const avoid = {}, ban = new Set();
      for (const c of picks) {
        c.stops.forEach(x => { avoid[x.p.id] = (avoid[x.p.id] || 0) + 2.5; });
        const peak = c.stops.reduce((a, x) => (x.ps > a.ps ? x : a));
        ban.add(peak.p.id);
      }
      const ctx = { noise: opt.seed ? noise : null, avoid, ban };
      const all = search(cand, opt, ctx, mn, mx);
      searched += all.length;
      const fresh = all.find(c => picks.every(p => overlap(p, c) * 3 <= c.stops.length)) || all.find(c => !picks.some(p => overlap(p, c) === c.stops.length));
      if (!fresh) break;
      picks.push(fresh);
    }
    const out = picks.map(c => {
      const d = decorate(stretch(c, opt), opt);
      if (opt.dinner === 'none' && opt0.dinner !== 'set') {
        const v = addDinner(c, opt, cand);
        d.dinnerVer = v ? decorate(stretch(v, opt), opt) : null;
      }
      return d;
    });
    const seen = new Set();
    out.forEach((c, i) => {
      if (seen.has(c.title)) {
        const s = c.stops.map(x => byIdAll[x.id]).find(p => has(p, 'hl') && !out.some((o, j) => j !== i && o.stops.some(y => y.id === p.id))) || byIdAll[c.stops[0].id];
        c.title = s.n.replace(/[（(].*?[）)]/g, '').trim() + 'に寄る' + c.title.replace(/^.*?の/, '');
      }
      seen.add(c.title);
    });
    return { courses: out, candidates: cand.length, searched };
  }

  const WORD = { '乗り物': 'ライナー', 'ごはん・カフェ': '喫茶', 'おやつ・甘いもの': '甘味', 'お店・買い物': '路地の店', '文化・アート': 'アート', '散歩・景色': '坂道', 'お寺・神社': '寺町', '体験': '銭湯' };
  function decorate(c, opt) {
    const stops = c.stops;
    const cnt = {};
    stops.forEach(x => { cnt[x.p.c] = (cnt[x.p.c] || 0) + 1; });
    const order = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || stops.findIndex(x => x.p.c === b) - stops.findIndex(x => x.p.c === a));
    const ac = {};
    stops.forEach(x => { if (isRide(x.p)) return; const a = x.p.a.replace(/（.*?）/, '').split('〜')[0]; ac[a] = (ac[a] || 0) + x.p.st; });
    const area = Object.keys(ac).sort((a, b) => ac[b] - ac[a])[0];
    let w1 = WORD[order[0]], w2 = WORD[order[1]];
    if (stops.some(x => has(x.p, 'sunset'))) w2 = '夕焼け';
    if (stops.some(x => has(x.p, 'out'))) { if (w1 === 'ライナー') w1 = w2 || '坂道'; w2 = '舎人ライナー'; }
    if (order[0] === '体験' && !stops.some(x => has(x.p, 'bath'))) w1 = '体験';
    const when = stops[0].start < 630 ? '朝から' : stops[stops.length - 1].end > 1080 ? '夜まで' : stops[0].start < 750 ? '昼から' : '午後';
    const title = area + 'の' + w1 + (w2 ? 'と' + w2 : '') + '（' + when + '）';
    return {
      title, stops: stops.map(x => ({ id: x.p.id, arr: x.arr, start: x.start, end: x.end, walk: x.walk })),
      lo: c.lo, hi: c.hi, mlo: c.mlo, mhi: c.mhi, walkSum: c.walkSum, endStation: c.endStation.s.n, endWalk: c.endStation.w,
      start: opt.start, finish: c.t, score: Math.round(c.total * 10) / 10,
      checks: stops.filter(x => has(x.p, 'chk')).length, rainy: opt.rain, miss: c.miss
    };
  }

  // 1か所の差し替え候補（その時間に開いていて、前後から歩いて行ける場所）
  function alternatives(places, course, idx, o) {
    const opt = Object.assign({ mood: 'おまかせ', comp: '友達', rain: false, dinner: 'in' }, o);
    const byId = Object.fromEntries(places.map(p => [p.id, p]));
    const stops = course.stops;
    if (isRide(byId[stops[idx].id])) return []; // 乗り物は差し替えない
    const prev = idx > 0 ? exitOf(byId[stops[idx - 1].id]) : opt.station;
    const t0 = idx > 0 ? stops[idx - 1].end : opt.start;
    const nxt = stops[idx + 1] ? byId[stops[idx + 1].id] : null;
    const used = new Set(stops.map(s => s.id));
    const L = softLim(opt);
    const out = [];
    for (const p of places) {
      if (!usable(p, opt) || used.has(p.id) || isRide(p)) continue;
      const w = walk(prev, p);
      if (w > L.alt) continue;
      const sl = slot(p, t0 + w + BUF, p.st);
      if (!sl) continue;
      if (nxt && walk(p, nxt) > L.leg) continue;
      if (isMeal(p) && opt.dinner !== 'in' && sl.start >= 990) continue;
      let s = placeScore(p, sl.start, opt) - w * L.pen / 1.2;
      if (opt.rain && p.out === 0) s += 1;
      out.push({ id: p.id, s, walk: w, start: sl.start });
    }
    return out.sort((a, b) => b.s - a.s).slice(0, 4);
  }

  // 差し替え後に時刻を計算しなおす
  function retime(places, course, o) {
    const byId = Object.fromEntries(places.map(p => [p.id, p]));
    let t = o.start, pos = o.station;
    const stops = course.stops.map(s => {
      const p = byId[s.id];
      const w = walkTo(pos, p);
      const sl = slot(p, t + w + BUF, p.st);
      const start = sl ? sl.start : t + w + BUF;
      const r = { id: s.id, arr: t + w + BUF, start, end: start + p.st, walk: w, warn: !sl };
      t = r.end; pos = exitOf(p);
      return r;
    });
    const ns = endPoint(pos, o);
    return Object.assign({}, course, {
      stops, finish: t, endStation: ns.s.n, endWalk: ns.w,
      lo: stops.reduce((a, s) => a + (isMeal(byId[s.id]) ? 0 : byId[s.id].lo), 0), hi: stops.reduce((a, s) => a + (isMeal(byId[s.id]) ? 0 : byId[s.id].hi), 0),
      mlo: stops.reduce((a, s) => a + (isMeal(byId[s.id]) ? byId[s.id].lo : 0), 0), mhi: stops.reduce((a, s) => a + (isMeal(byId[s.id]) ? byId[s.id].hi : 0), 0),
      walkSum: stops.reduce((a, s) => a + s.walk, 0) + ns.w
    });
  }

  G.Engine = { STATIONS, ALL_STATIONS, exitOf, isRide, plan, alternatives, retime, walk, slot, usable, SUNSET, GEAR, lim };
})(typeof window !== 'undefined' ? window : globalThis);
