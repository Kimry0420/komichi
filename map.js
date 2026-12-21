// コースの地図（手描きの下地＋道順）。外の地図画像はこのページでは読めないので、主な道・線路・緑地を自前で描く。
// 位置はどれも目安（±200m程度）。
(function (G) {
  const L = (a, b) => ({ lat: a, lng: b });
  // 緑地・境内
  const GREEN = [
    { n: '谷中霊園', pts: [L(35.7268, 139.7693), L(35.7272, 139.7712), L(35.7252, 139.7745), L(35.7222, 139.7752), L(35.7208, 139.7728), L(35.7222, 139.7703), L(35.7246, 139.7690)] },
    { n: '上野公園', pts: [L(35.7185, 139.7700), L(35.7190, 139.7752), L(35.7160, 139.7790), L(35.7120, 139.7760), L(35.7118, 139.7705), L(35.7150, 139.7690)] },
    { n: '東京大学', pts: [L(35.7185, 139.7560), L(35.7180, 139.7620), L(35.7110, 139.7628), L(35.7095, 139.7600), L(35.7110, 139.7560)], campus: true },
    { n: '都立舎人公園', pts: [L(35.8010, 139.7712), L(35.8005, 139.7790), L(35.7935, 139.7800), L(35.7905, 139.7760), L(35.7912, 139.7712)] },
    { n: '', pts: [L(35.8005, 139.7640), L(35.8003, 139.7694), L(35.7915, 139.7694), L(35.7920, 139.7650)] },
    { n: '見沼代親水公園', pts: [L(35.8138, 139.7712), L(35.8172, 139.7752), L(35.8205, 139.7795), L(35.8198, 139.7803), L(35.8165, 139.7762), L(35.8131, 139.7718)] },
    { n: '根津神社', pts: [L(35.7213, 139.7593), L(35.7212, 139.7612), L(35.7190, 139.7615), L(35.7190, 139.7595)] },
    { n: '', pts: [L(35.7262, 139.7612), L(35.7262, 139.7622), L(35.7254, 139.7622), L(35.7254, 139.7612)] },
    { n: '', pts: [L(35.7330, 139.7655), L(35.7330, 139.7668), L(35.7312, 139.7672), L(35.7312, 139.7656)] }
  ];
  // 大きな通り
  const ROADS = [
    { n: '不忍通り', w: 9, pts: [L(35.7110, 139.7668), L(35.7150, 139.7660), L(35.7178, 139.7651), L(35.7220, 139.7640), L(35.7256, 139.7631), L(35.7292, 139.7638), L(35.7320, 139.7662), L(35.7350, 139.7680)] },
    { n: '言問通り', w: 8, pts: [L(35.7160, 139.7540), L(35.7172, 139.7600), L(35.7180, 139.7648), L(35.7188, 139.7700), L(35.7198, 139.7750), L(35.7212, 139.7790), L(35.7222, 139.7840)] },
    { n: '道灌山通り', w: 8, pts: [L(35.7330, 139.7560), L(35.7325, 139.7620), L(35.7321, 139.7668), L(35.7330, 139.7720), L(35.7340, 139.7780)] },
    { n: '尾久橋通り', w: 7, pts: [L(35.7278, 139.7712), L(35.7310, 139.7722), L(35.7360, 139.7735)] },
    { n: '尾久橋通り', w: 7, pts: [L(35.7850, 139.7703), L(35.7948, 139.7704), L(35.8050, 139.7703), L(35.8150, 139.7706), L(35.8230, 139.7708)] },
    { n: '', w: 6, pts: [L(35.7256, 139.7631), L(35.7258, 139.7600), L(35.7262, 139.7560)] },
    { n: '', w: 6, pts: [L(35.7212, 139.7790), L(35.7250, 139.7808), L(35.7290, 139.7830)] }
  ];
  // 名前のある小さな道・坂
  const LANES = [
    { n: '三崎坂', pts: [L(35.7253, 139.7638), L(35.7248, 139.7660), L(35.7243, 139.7685)] },
    { n: 'よみせ通り', pts: [L(35.7290, 139.7650), L(35.7270, 139.7648), L(35.7250, 139.7645), L(35.7228, 139.7642), L(35.7205, 139.7646)] },
    { n: '谷中銀座', pts: [L(35.7276, 139.7655), L(35.7277, 139.7672), L(35.7278, 139.7684)] },
    { n: '夕やけだんだん', pts: [L(35.7278, 139.7684), L(35.7279, 139.7693)], step: true },
    { n: '御殿坂', pts: [L(35.7279, 139.7693), L(35.7280, 139.7702), L(35.7278, 139.7710)] },
    { n: 'さくら通り', pts: [L(35.7270, 139.7702), L(35.7250, 139.7720), L(35.7228, 139.7738), L(35.7212, 139.7745)] },
    { n: '', pts: [L(35.7243, 139.7685), L(35.7225, 139.7695), L(35.7205, 139.7705), L(35.7188, 139.7712)] },
    { n: '藪下通り', pts: [L(35.7262, 139.7606), L(35.7240, 139.7608), L(35.7215, 139.7614)] },
    { n: '', pts: [L(35.7272, 139.7700), L(35.7290, 139.7690), L(35.7305, 139.7678)] }
  ];
  // JR（山手線・京浜東北線など）
  // 日暮里・舎人ライナー（舎人あたりの部分。駅の位置は目安）
  const TONERI = [L(35.7850, 139.7700), L(35.7948, 139.7701), L(35.8040, 139.7701), L(35.8143, 139.7705)];
  const JR = [L(35.7090, 139.7745), L(35.7138, 139.7774), L(35.7175, 139.7786), L(35.7212, 139.7785), L(35.7250, 139.7756), L(35.7280, 139.7712), L(35.7300, 139.7690), L(35.7320, 139.7668), L(35.7350, 139.7638), L(35.7381, 139.7608)];
  const AREA = [
    { n: '谷中', p: L(35.7252, 139.7678) }, { n: '根津', p: L(35.7165, 139.7632) }, { n: '千駄木', p: L(35.7275, 139.7605) },
    { n: '日暮里', p: L(35.7300, 139.7735) }, { n: '西日暮里', p: L(35.7342, 139.7650) }, { n: '上野桜木', p: L(35.7178, 139.7728) },
    { n: '根岸', p: L(35.7232, 139.7820) }, { n: '舎人', p: L(35.8020, 139.7660) }, { n: '弥生', p: L(35.7140, 139.7590) }
  ];

  function smooth(P) {
    if (P.length < 3) return 'M' + P.map(p => p.join(',')).join(' L');
    let d = 'M' + P[0].join(',');
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
  }

  // 地図の下地（緑地・道・路地・線路・街の名前）
  function baseLayer(P, pl, W, H, uid, e, label) {
    let s = `<svg class="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(label)}">
<defs><clipPath id="${uid}c"><rect width="${W}" height="${H}" rx="20"/></clipPath>
<marker id="${uid}a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M1,1 L9,5 L1,9" fill="none" class="m-arrow" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>
<g clip-path="url(#${uid}c)"><rect width="${W}" height="${H}" class="m-land"/>`;

    for (const g of GREEN) s += `<polygon points="${pl(g.pts)}" class="${g.campus ? 'm-campus' : 'm-green'}"/>`;
    for (const rd of ROADS) s += `<polyline points="${pl(rd.pts)}" class="m-road-c" stroke-width="${rd.w + 2.5}"/>`;
    for (const rd of ROADS) s += `<polyline id="rd${ROADS.indexOf(rd)}" points="${pl(rd.pts)}" class="m-road" stroke-width="${rd.w}"/>`;
    for (const ln of LANES) s += `<polyline points="${pl(ln.pts)}" class="${ln.step ? 'm-step' : 'm-lane'}"/>`;
    s += `<polyline points="${pl(JR)}" class="m-rail-c"/><polyline points="${pl(JR)}" class="m-rail"/>`;
    s += `<polyline points="${pl(TONERI)}" class="m-rail-c"/><polyline points="${pl(TONERI)}" class="m-rail"/>`;
    for (const ar of AREA) { const [x, y] = P(ar.p); if (x > 10 && x < W - 10 && y > 10 && y < H - 10) s += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="m-area" text-anchor="middle">${e(ar.n)}</text>`; }
    for (const g of GREEN) if (g.n) { const c0 = g.pts.reduce((q, p) => [q[0] + P(p)[0] / g.pts.length, q[1] + P(p)[1] / g.pts.length], [0, 0]); if (c0[0] > 20 && c0[0] < W - 20 && c0[1] > 12 && c0[1] < H - 8) s += `<text x="${c0[0].toFixed(1)}" y="${c0[1].toFixed(1)}" class="m-gname" text-anchor="middle">${e(g.n)}</text>`; }
    for (const rd of ROADS) if (rd.n) { const i = Math.floor(rd.pts.length / 2), [x, y] = P(rd.pts[i]); if (x > 30 && x < W - 30 && y > 12 && y < H - 8) s += `<text x="${x.toFixed(1)}" y="${(y - 7).toFixed(1)}" class="m-rname" text-anchor="middle">${e(rd.n)}</text>`; }
    return s;
  }
  // c: コース, o: { by, start（出発駅）, end（最後の地点 {n,lat,lng}）, prog, now, esc, short }
  let seq = 0;
  function draw(c, o) {
    const off = o.off || 0, uid = 'm' + (++seq);
    const pts = [o.start].concat(c.stops.map(s => o.by[s.id]));
    if (o.end) pts.push(o.end);
    let a = Math.min(...pts.map(p => p.lat)), b = Math.max(...pts.map(p => p.lat)), l = Math.min(...pts.map(p => p.lng)), r = Math.max(...pts.map(p => p.lng));
    const k = Math.cos(35.72 * Math.PI / 180), pad = 0.0022;
    a -= pad; b += pad * 0.8; l -= pad / k; r += pad / k;
    let w = (r - l) * k, h = b - a;
    if (w < h * 0.8) { const d = (h * 0.8 - w) / k / 2; l -= d; r += d; w = h * 0.8; }
    if (h < w * 0.9) { const d = (w * 0.9 - h) / 2; a -= d; b += d; h = w * 0.9; }
    const W = 360, H = Math.round(W * h / w);
    const P = p => [(p.lng - l) * k / w * W, (b - p.lat) / h * H];
    const pl = arr => arr.map(p => P(p).map(v => v.toFixed(1)).join(',')).join(' ');
    const e = o.esc;
    let s = baseLayer(P, pl, W, H, uid, e, 'コースの地図');
    // 駅（四角だけ先に。名前は道順の上に描く）
    const stn = [];
    for (const t of o.stations) { const [x, y] = P(t); if (x < 8 || x > W - 8 || y < 8 || y > H - 8) continue; stn.push([x, y, t.n]); s += `<rect x="${(x - 6).toFixed(1)}" y="${(y - 6).toFixed(1)}" width="12" height="12" rx="3" class="m-st"/>`; }
    // 道順
    const RP = pts.map(P);
    s += `<path d="${smooth(RP)}" class="m-route-c"/><path d="${smooth(RP)}" class="m-route"/>`;
    for (let i = 0; i < RP.length - 1; i++) {
      const [x1, y1] = RP[i], [x2, y2] = RP[i + 1], len = Math.hypot(x2 - x1, y2 - y1);
      if (len < 40) continue;
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      s += `<path d="M${(mx - (x2 - x1) / len).toFixed(1)},${(my - (y2 - y1) / len).toFixed(1)} L${mx.toFixed(1)},${my.toFixed(1)}" marker-end="url(#${uid}a)" class="m-none"/>`;
    }
    // 文字の幅（全角12px・半角7px）
    const tw = t => [...t].reduce((w, ch) => w + (ch.charCodeAt(0) < 256 ? 7 : 12), 0);
    const cut = t => { let w = 0, r = ''; for (const ch of t) { w += ch.charCodeAt(0) < 256 ? 7 : 12; if (w > 118) return r + '…'; r += ch; } return r; };
    // ぶつかり判定用の箱（ピン・駅名・ラベル）
    const boxes = [];
    const hit = (b, m = 1) => boxes.reduce((n, q) => n + (b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1] ? m : 0), 0)
      + (b[0] < 4 || b[2] > W - 4 || b[1] < 4 || b[3] > H - 4 ? 5 : 0);
    const pinXY = c.stops.map((x, i) => RP[i + 1]);
    pinXY.forEach(([px, py]) => boxes.push([px - 11, py - 29, px + 11, py]));
    boxes.push([RP[0][0] - 10, RP[0][1] - 10, RP[0][0] + 10, RP[0][1] + 10]);
    if (o.end) { const [ex, ey] = RP[RP.length - 1]; boxes.push([ex - 12, ey - 12, ex + 12, ey + 12]); }
    // 駅名（白いふちを下に敷いて読みやすく）
    for (const [x, y, n] of stn) {
      const w = tw(n) + 2, cands = [[x + 9, y + 5], [x - 9 - w, y + 5], [x - w / 2, y + 20], [x - w / 2, y - 10]];
      let best = cands[0], bs = 1e9; for (const [lx, ly] of cands) { const sc = hit([lx, ly - 12, lx + w, ly + 2]); if (sc < bs) { bs = sc; best = [lx, ly]; } }
      boxes.push([best[0], best[1] - 12, best[0] + w, best[1] + 2]);
      s += `<text x="${best[0].toFixed(1)}" y="${best[1].toFixed(1)}" class="m-sthalo">${e(n)}</text><text x="${best[0].toFixed(1)}" y="${best[1].toFixed(1)}" class="m-stname">${e(n)}</text>`;
    }
    // 名前ラベル（ピンや他のラベルに重ならない位置を選ぶ）
    let lab = '';
    c.stops.forEach((x, i) => {
      const [px, py] = pinXY[i], skip = o.prog[i + off] === 'skip';
      const name = cut(o.short(o.by[x.id].n)), w = tw(name) + 16, h = 20;
      const cands = [[px + 13, py - 30], [px - 13 - w, py - 30], [px + 13, py - 8], [px - 13 - w, py - 8], [px - w / 2, py + 3], [px - w / 2, py - 52], [px + 13, py - 52], [px - 13 - w, py - 52], [px + 13, py + 14], [px - 13 - w, py + 14]];
      let best = cands[0], bs = 1e9;
      cands.forEach(([lx, ly], k) => { const sc = hit([lx, ly, lx + w, ly + h]) * 10 + k * 0.5; if (sc < bs) { bs = sc; best = [lx, ly]; } });
      const [lx, ly] = best; boxes.push([lx, ly, lx + w, ly + h]);
      lab += `<g class="m-lbl${skip ? ' skip' : ''}"><rect x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="10"/><text x="${(lx + 8).toFixed(1)}" y="${(ly + 14.5).toFixed(1)}">${e(name)}</text></g>`;
    });
    if (o.end && !o.endCls) {
      const [ex, ey] = RP[RP.length - 1], name = cut(o.short(o.end.n)), w = tw(name) + 16, h = 20;
      const cands = [[ex + 14, ey - 10], [ex - 14 - w, ey - 10], [ex - w / 2, ey + 14], [ex - w / 2, ey - 34]];
      let best = cands[0], bs = 1e9; cands.forEach(([lx, ly], k) => { const sc = hit([lx, ly, lx + w, ly + h]) * 10 + k * 0.5; if (sc < bs) { bs = sc; best = [lx, ly]; } });
      boxes.push([best[0], best[1], best[0] + w, best[1] + h]);
      lab += `<g class="m-lbl${o.endCls ? '' : ' din'}"><rect x="${best[0].toFixed(1)}" y="${best[1].toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="10"/><text x="${(best[0] + 8).toFixed(1)}" y="${(best[1] + 14.5).toFixed(1)}">${e(name)}</text></g>`;
    }
    s += lab;
    // 出発
    const [sx, sy] = RP[0];
    s += `<g><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="9" class="m-start"/><text x="${sx.toFixed(1)}" y="${(sy + 3.5).toFixed(1)}" class="m-startt" text-anchor="middle">${e(o.startMark || '発')}</text></g>`;
    // 夕ごはんの場所
    const sameEnd = o.end && Math.abs(o.end.lat - o.start.lat) < 1e-4 && Math.abs(o.end.lng - o.start.lng) < 1e-4;
    if (o.end && !sameEnd) { const [ex, ey] = RP[RP.length - 1]; s += `<g><circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="11" class="${o.endCls || 'm-dinner'}"/><text x="${ex.toFixed(1)}" y="${(ey + 4).toFixed(1)}" class="m-dint" text-anchor="middle">${e(o.endMark || '夕')}</text></g>`; }
    // ピン（いちばん上に描く。番号の小さい順が上）
    for (let i = c.stops.length - 1; i >= 0; i--) {
      const [px, py] = pinXY[i], done = o.prog[i + off] === 'done', skip = o.prog[i + off] === 'skip', now = i + off === o.now;
      const cls = done ? 'm-pin done' : skip ? 'm-pin skip' : now ? 'm-pin now' : 'm-pin';
      if (now) s += `<circle cx="${px.toFixed(1)}" cy="${(py - 14).toFixed(1)}" r="19" class="m-halo"/>`;
      s += `<g class="${cls}"><path d="M${px.toFixed(1)},${py.toFixed(1)} c-4,-6 -11,-10 -11,-17 a11,11 0 1 1 22,0 c0,7 -7,11 -11,17z"/><text x="${px.toFixed(1)}" y="${(py - 13).toFixed(1)}" text-anchor="middle" class="m-pinn">${done ? '✓' : i + off + 1}</text></g>`;
    }
    s += `</g><rect width="${W}" height="${H}" rx="20" class="m-frame"/></svg>`;
    return s;
  }
  // 行った所の地図：items [{lat,lng,star}]、area: 表示する範囲の地点（全部の場所）
  function places(items, o) {
    const uid = 'm' + (++seq), pts = o.area;
    let a = Math.min(...pts.map(p => p.lat)), b = Math.max(...pts.map(p => p.lat)), l = Math.min(...pts.map(p => p.lng)), r = Math.max(...pts.map(p => p.lng));
    const k = Math.cos(35.72 * Math.PI / 180), pad = 0.0012;
    a -= pad; b += pad; l -= pad / k; r += pad / k;
    const w = (r - l) * k, h = b - a, W = 360, H = Math.round(W * h / w);
    const P = p => [(p.lng - l) * k / w * W, (b - p.lat) / h * H];
    const pl = arr => arr.map(p => P(p).map(v => v.toFixed(1)).join(',')).join(' ');
    const e = o.esc;
    let s = baseLayer(P, pl, W, H, uid, e, o.label || '行った所の地図');
    for (const t of o.stations) { const [x, y] = P(t); if (x < 8 || x > W - 8 || y < 8 || y > H - 8) continue; s += `<rect x="${(x - 6).toFixed(1)}" y="${(y - 6).toFixed(1)}" width="12" height="12" rx="3" class="m-st"/><text x="${(x + 9).toFixed(1)}" y="${(y + 5).toFixed(1)}" class="m-sthalo">${e(t.n)}</text><text x="${(x + 9).toFixed(1)}" y="${(y + 5).toFixed(1)}" class="m-stname">${e(t.n)}</text>`; }
    // まだ行っていない場所はうすい点、行った所は濃い点、よかった所は星
    for (const p of pts) { const [x, y] = P(p); s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.4" class="m-todo"/>`; }
    const sorted = items.slice().sort((x, y) => (x.star ? 1 : 0) - (y.star ? 1 : 0));
    for (const it of sorted) {
      const [x, y] = P(it);
      if (x < 0 || x > W || y < 0 || y > H) continue;
      if (it.star) s += `<path d="${star(x, y, 9)}" class="m-star"/>`;
      else s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" class="m-been"/>`;
    }
    s += `</g><rect width="${W}" height="${H}" rx="20" class="m-frame"/></svg>`;
    return s;
  }
  function star(x, y, R) {
    let d = '';
    for (let i = 0; i < 10; i++) { const r = i % 2 ? R * 0.45 : R, t = -Math.PI / 2 + i * Math.PI / 5; d += (i ? 'L' : 'M') + (x + r * Math.cos(t)).toFixed(1) + ',' + (y + r * Math.sin(t)).toFixed(1); }
    return d + 'Z';
  }
  G.MapArt = { draw, places };
})(typeof window !== 'undefined' ? window : globalThis);
