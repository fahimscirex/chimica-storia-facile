{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LEZ = [...CHIMICA, ...STORIA], byId = Object.fromEntries(LEZ.map(l => [l.id, l]));
const app = $('#app'), home = $('#home'), pop = $('#pop'), KEY = 'guida-chimica-storia';

// ---------- stato (solo in questo browser) ----------
let S = { ans: {}, seed: {}, best: {}, know: {}, mat: 'c' };
const load = d => { S = { ...S, ...d }; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
try { load(JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}

// ---------- testo ----------
const cap = s => s[0].toUpperCase() + s.slice(1);
const fx = f => f.replace(/\^([0-9]*[+−])/g, '<sup>$1</sup>').replace(/([A-Za-z)])(\d+)/g, '$1<sub>$2</sub>');
const md = s => s
  .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => `<span class="t" role="button" tabindex="0" data-w="${(b || a).toLowerCase()}">${a}</span>`)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\{([^{}]+)\}/g, (_, f) => fx(f));
// tutte le frasi di una lezione (non il JSON: le tabelle hanno già [[ e ]])
const frasi = x => typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => k === 'f' ? [] : frasi(v)) : [];
const termini = l => [...new Set(frasi(l.b).flatMap(s => [...s.matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)].map(m => (m[2] || m[1]).toLowerCase())))];
const num = (n, d = 2) => (+n.toFixed(d)).toLocaleString('it-IT', { maximumFractionDigits: d, useGrouping: false });
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[rnd(0, a.length - 1)];
const sample = (a, n) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
// ordine mescolato ma stabile: dopo un ricaricamento le risposte restano al loro posto
const order = (n, str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0; const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const table = ([h, ...rows]) => `<div class="scroll"><table class="stack"><thead><tr>${h.map(c => `<th>${md(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td data-l="${h[i].replace(/\*\*|\[\[|\]\]|[{}]|\|[^\]]*/g, '').replace(/(?<=[A-Z])\d/g, n => '₀₁₂₃₄₅₆₇₈₉'[n])}"><span>${md(c)}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const block = b => typeof b === 'string' ? `<p>${md(b)}</p>`
  : b.h ? `<h3>${md(b.h)}</h3>` : b.l ? `<ul>${b.l.map(x => `<li>${md(x)}</li>`).join('')}</ul>`
  : b.s ? `<ol>${b.s.map(x => `<li>${md(x)}</li>`).join('')}</ol>` : b.g ? `<p class="g">${md(b.g)}</p>`
  : b.k ? `<div class="box k"><b>Da ricordare</b><p>${md(b.k)}</p></div>` : b.m ? `<div class="box m"><b>Trucco per la memoria</b><p>${md(b.m)}</p></div>`
  : b.x ? `<div class="box x"><b>Attenzione</b><p>${md(b.x)}</p></div>`
  : b.e ? `<div class="box e"><b>Esempio</b><p>${md(b.e.q)}</p><ol>${b.e.s.map(x => `<li>${md(x)}</li>`).join('')}</ol><p class="r">Risposta: ${md(b.e.r)}</p></div>`
  : b.t ? table(b.t) : b.c ? `<ol class="chain">${b.c.map(x => `<li><span>${md(x)}</span></li>`).join('')}</ol>`
  : b.f ? `<figure data-f="${b.f}"></figure>` : '';

// ---------- formule: conta gli atomi, anche con le parentesi ----------
const atoms = f => {
  const st = [{}];
  for (const [, t, n] of f.matchAll(/([A-Z][a-z]?|\(|\))(\d*)/g)) {
    if (t === '(') st.push({});
    else if (t === ')') { const g = st.pop(), top = st.at(-1); for (const e in g) top[e] = (top[e] || 0) + g[e] * (+n || 1); }
    else st.at(-1)[t] = (st.at(-1)[t] || 0) + (+n || 1);
  }
  return st[0];
};
const EL = { H: ['idrogeno', '#fff', '#15171c'], O: ['ossigeno', '#cf2e20', '#fff'], C: ['carbonio', '#2b2f38', '#fff'], N: ['azoto', '#2f62e8', '#fff'], S: ['zolfo', '#ffd92e', '#15171c'], Cl: ['cloro', '#2fa84f', '#fff'], Na: ['sodio', '#8a4fd0', '#fff'], Ca: ['calcio', '#8b9099', '#fff'], Fe: ['ferro', '#c96a2b', '#fff'], Mg: ['magnesio', '#5c8a8a', '#fff'], P: ['fosforo', '#f08a24', '#15171c'] };
const FOR = [['H2O', 'acqua'], ['CO2', 'anidride carbonica'], ['NH3', 'ammoniaca'], ['CH4', 'metano'], ['O3', 'ozono'], ['HCl', 'acido cloridrico'], ['H2SO4', 'acido solforico'], ['Ca(OH)2', 'idrossido di calcio'], ['Mg(OH)2', 'idrossido di magnesio'], ['Fe(OH)3', 'idrossido ferrico'], ['CaCO3', 'carbonato di calcio'], ['C6H12O6', 'glucosio'], ['P4', 'fosforo']];
const IONICI = ['Ca(OH)2', 'Mg(OH)2', 'Fe(OH)3', 'CaCO3'];

// ---------- figure ----------
const FIG = {
  densita(el) {
    const d = [['legno', .75], ['olio', .92], ['ghiaccio', .92], ['acqua', 1], ['alluminio', 2.7], ['ferro', 7.87], ['oro', 19.3]];
    el.innerHTML = d.map(([n, v]) => `<div class="bar"><span>${n}</span><div class="${v < 1 ? 'fl' : ''}"><s style="width:${v / 19.3 * 62}%"></s><b>${v.toFixed(2).replace('.', ',')}</b> ${v < 1 ? 'galleggia' : v > 1 ? 'va a fondo' : ''}</div></div>`).join('') + '<figcaption>Densità in g/cm³. Che cosa succede se metto il materiale nell’acqua?</figcaption>';
  },
  passaggi(el) {
    const r = a => `<ul>${a.map(([x, y]) => `<li>${x}<b>${md(y)}</b></li>`).join('')}</ul>`;
    el.innerHTML = `<div class="pass"><div><strong>Scaldo ↑</strong>${r([['solido → liquido', '[[fusione]]'], ['liquido → aeriforme', '[[vaporizzazione]]'], ['solido → aeriforme', '[[sublimazione]]']])}</div><div><strong>Raffreddo ↓</strong>${r([['liquido → solido', '[[solidificazione]]'], ['aeriforme → liquido', '[[condensazione]]'], ['aeriforme → solido', '[[brinamento]]']])}</div></div>`;
  },
  bilancia(el) {
    const bar = a => `<div class="stk">${a.map(([f, v, c]) => `<span style="width:${v / 34.6 * 100}%;background:${c}">${fx(f)}</span>`).join('')}</div>`;
    el.innerHTML = `<strong>Prima: reagenti</strong>${bar([['CaCO3', 20, '#0a4bd0'], ['HCl', 14.6, '#2a7a3f']])}20 + 14,6 = <b>34,6 g</b><br><br><strong>Dopo: prodotti</strong>${bar([['CaCl2', 22.2, '#7a3fb8'], ['H2O', 3.6, '#0c7a94'], ['CO2', 8.8, '#b3261a']])}22,2 + 3,6 + 8,8 = <b>34,6 g</b><figcaption>Le due barre sono lunghe uguale: la massa non cambia.</figcaption>`;
  },
  multiple(el) {
    const a = e => `<span class="at" style="background:${EL[e][1]};color:${EL[e][2]}">${e}</span>`;
    el.innerHTML = table([['Composto', 'Atomi', 'Carbonio', 'Ossigeno'], ['{CO}', '@1', '1 g', '1,33 g'], ['{CO2}', '@2', '1 g', '2,66 g']]).replace('@1', a('C') + a('O')).replace('@2', a('C') + a('O') + a('O')) + '<figcaption>Stesso carbonio, ma l’ossigeno è il doppio.</figcaption>';
  },
  formula(el) {
    let f = 'H2O', n = 3;
    el.innerHTML = `<div class="acts"><label>Formula <select id="fsel">${FOR.map(([k, v]) => `<option value="${k}">${k.replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d])} (${v})</option>`).join('')}</select></label><span><button id="fmin" aria-label="Una in meno">−</button> <button id="fplus" aria-label="Una in più">+</button></span></div><div id="fout" aria-live="polite"></div>`;
    const draw = () => {
      const c = atoms(f), un = IONICI.includes(f) ? ['unità', 'unità'] : ['molecola', 'molecole'];
      const one = Object.entries(c).flatMap(([e, k]) => Array(k).fill(`<span class="at" style="background:${EL[e][1]};color:${EL[e][2]}">${e}</span>`)).join('');
      $('#fout', el).innerHTML = `<div class="big" style="font-size:44px">${n > 1 ? n + ' ' : ''}${fx(f)}</div><div class="mols" aria-hidden="true">${`<span class="mol">${one}</span>`.repeat(n)}</div><p>${n} ${un[n > 1 ? 1 : 0]}. ${Object.entries(c).map(([e, k]) => `<strong>${cap(EL[e][0])}</strong>: ${n} × ${k} = ${n * k}`).join('. ')}.</p>`;
      $('#fmin', el).disabled = n < 2; $('#fplus', el).disabled = n > 4;
    };
    $('#fsel', el).onchange = e => { f = e.target.value; draw(); };
    $('#fmin', el).onclick = () => { n--; draw(); }; $('#fplus', el).onclick = () => { n++; draw(); };
    draw();
  },
  stati(el) {
    el.innerHTML = `<canvas role="img" aria-label="Particelle d’acqua che si muovono"></canvas><div class="read" aria-live="polite"><span class="big" id="tv"></span><span id="ts"></span></div><label for="tr">Temperatura: sposta il cursore</label><input type="range" id="tr" min="-40" max="140" step="5" value="-20"><figcaption>Modello di un contenitore chiuso. Le particelle vere sono molto più piccole e sono tantissime.</figcaption>`;
    const cv = $('canvas', el), cx = cv.getContext('2d'), rg = $('#tr', el), R = 8, N = 40, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let T = -20, W = 300; const H = 240;
    const P = [...Array(N).keys()].map(i => ({ i, x: 0, y: 0, a: Math.random() * 7 }));
    const box = () => { const w = Math.min(W - 24, 230); return [(W - w) / 2, (W + w) / 2]; };
    const cell = i => [W / 2 - 3.5 * 18 + (i % 8) * 18, H - 14 - Math.floor(i / 8) * 18];
    const mode = i => T < 0 ? 0 : T === 0 ? +(i >= 24) : T < 100 ? 1 : T === 100 ? 1 + (i % 2) : 2;
    const move = () => {
      const [l, r] = box(), j = (T + 50) / 28, v = 1.6 + T / 70;
      for (const p of P) {
        const m = mode(p.i);
        if (m === 0) { const [x, y] = cell(p.i); p.x += (x - p.x) * .15 + (Math.random() - .5) * j; p.y += (y - p.y) * .15 + (Math.random() - .5) * j; }
        else if (m === 1) { p.x += (Math.random() - .5) * (3 + T / 16); p.y += 1.4 + (Math.random() - .5) * (3 + T / 16); }
        else { p.x += Math.cos(p.a) * v; p.y += Math.sin(p.a) * v; if (p.x < l + R || p.x > r - R) p.a = Math.PI - p.a; if (p.y < 14 || p.y > H - R - 6) p.a = -p.a; }
      }
      // nel liquido le particelle si toccano ma non si sovrappongono
      for (let k = 0; k < 4; k++) for (const p of P) for (const q of P) if (p.i < q.i && mode(p.i) < 2 && mode(q.i) < 2 && mode(p.i) + mode(q.i)) {
        const dx = q.x - p.x || .1, dy = q.y - p.y || .1, d = Math.hypot(dx, dy); if (d < 2 * R) { const s = (2 * R - d) / d / 2; p.x -= dx * s; p.y -= dy * s; q.x += dx * s; q.y += dy * s; }
      }
      for (const p of P) { p.x = Math.min(r - R - 2, Math.max(l + R + 2, p.x)); p.y = Math.min(H - R - 6, Math.max(12, p.y)); }
    };
    const draw = () => {
      const dpr = devicePixelRatio || 1; if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = H * dpr; }
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); const [l, r] = box();
      cx.strokeStyle = '#8b9099'; cx.lineWidth = 4; cx.strokeRect(l - 2, 2, r - l + 4, H - 6);
      for (const p of P) { cx.beginPath(); cx.arc(p.x, p.y, R, 0, 7); cx.fillStyle = ['#2f7bff', '#12a5d8', '#ff6a3d'][mode(p.i)]; cx.fill(); }
    };
    const settle = () => { for (let k = 0; k < 160; k++) move(); draw(); };
    const say = () => { $('#tv', el).textContent = `${T} °C`.replace('-', '−'); $('#ts', el).innerHTML = T < 0 ? '<b>Solido</b> (ghiaccio): le particelle vibrano ma restano al loro posto.' : T === 0 ? '<b>Fusione</b>: ghiaccio e acqua insieme.' : T < 100 ? '<b>Liquido</b> (acqua): le particelle sono vicine ma scivolano.' : T === 100 ? '<b>Ebollizione</b>: acqua e vapore insieme.' : '<b>Aeriforme</b> (vapore): le particelle sono lontane e veloci.'; };
    const size = () => { W = cv.clientWidth || 300; if (still) settle(); };
    rg.oninput = () => { T = +rg.value; say(); if (still) settle(); };
    const ro = new ResizeObserver(size); ro.observe(cv); size(); P.forEach(p => { [p.x, p.y] = cell(p.i); }); say(); draw();
    const loop = () => { if (!cv.isConnected) { ro.disconnect(); return; } move(); draw(); requestAnimationFrame(loop); };
    if (still) settle(); else requestAnimationFrame(loop);
  },
  alleanze(el) {
    el.innerHTML = '<div class="duo"><div><b>Triplice Intesa</b>1907<ul><li>Francia</li><li>Gran Bretagna</li><li>Russia</li></ul></div><div><b>Triplice Alleanza</b>1882<ul><li>Germania</li><li>Austria-Ungheria</li><li>Italia (nel 1915 cambia parte)</li></ul></div></div>';
  },
  trincea(el) {
    const helm = (x, y, c) => `<path d="M${x - 13} ${y}q0-15 13-15t13 15z" fill="${c}"/><rect x="${x - 16}" y="${y - 1}" width="32" height="4" rx="2" fill="${c}"/><circle cx="${x}" cy="${y + 9}" r="8" fill="#ffe0c4"/><path d="M${x - 15} ${y + 52}v-22q0-13 15-13t15 13v22z" fill="${c}"/>`;
    const wire = x => `<path d="M${x} 122l12-30m0 30l-12-30" stroke="#2a0806" stroke-width="3" stroke-linecap="round"/>`;
    const L = (x, y, t, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
    el.innerHTML = `<svg class="trincea" viewBox="0 0 360 270" role="img" aria-label="Disegno: due trincee nemiche, con il filo spinato e la terra di nessuno in mezzo"><style>.trincea text{font:700 13.5px "Atkinson Hyperlegible",sans-serif;fill:#2a0806}.trincea .w{fill:#fff}</style><rect width="360" height="270" rx="10" fill="#f6b083"/><path d="M0 122h34v86h72v-86h150v86h72v-86h32v138q0 10-10 10H10q-10 0-10-10z" fill="#7c3a22"/><path d="M34 196h72v12H34zM256 196h72v12h-72z" fill="#4d2010"/>
      <g fill="#d8c08a" stroke="#8c7440"><rect x="84" y="112" width="24" height="11" rx="5"/><rect x="100" y="112" width="24" height="11" rx="5"/><rect x="92" y="102" width="24" height="11" rx="5"/><rect x="236" y="112" width="24" height="11" rx="5"/><rect x="252" y="112" width="24" height="11" rx="5"/><rect x="244" y="102" width="24" height="11" rx="5"/></g>
      ${wire(134)}${wire(168)}${wire(202)}<path d="M128 104q26 8 52 0t42 2M128 112q26-6 52 2t42-2" stroke="#2a0806" stroke-width="1.6" fill="none"/>
      ${helm(54, 146, '#4c5a3a')}${helm(89, 146, '#4c5a3a')}${helm(275, 146, '#4a4f5c')}${helm(310, 146, '#4a4f5c')}
      ${L(180, 26, 'terra di nessuno')}<path d="M132 38h96M132 38l7-5M132 38l7 5M228 38l-7-5M228 38l-7 5" stroke="#2a0806" stroke-width="2" fill="none"/>${L(180, 80, 'filo spinato')}${L(74, 92, 'sacchi di sabbia', 'middle')}<text class="w" x="70" y="230" text-anchor="middle">trincea</text><text class="w" x="292" y="230" text-anchor="middle">nemici</text><text class="w" x="181" y="196" text-anchor="middle">fango, freddo,</text><text class="w" x="181" y="213" text-anchor="middle">paura</text></svg><figcaption>La “terra di nessuno” (no man’s land) è lo spazio pericoloso tra le due trincee. A volte sono solo pochi metri.</figcaption>`;
  },
};

// ---------- domande a scelta multipla ----------
// qs: [domanda, [giusta, sbagliate...], perché, idLezione?]
const quiz = (box, key, qs, done) => {
  const A = S.ans[key] ||= {}, sd = key + (S.seed[key] || 0);
  box.innerHTML = qs.map((q, i) => `<div class="q" data-i="${i}" role="group" aria-label="Domanda ${i + 1}"><p>${i + 1}. ${md(q[0])}</p><div class="opts">${order(q[1].length, sd + i).map(o => `<button data-o="${o}">${q[1][o]}</button>`).join('')}</div><p class="why" aria-live="polite"></p></div>`).join('') + '<div class="acts"><span class="score" aria-live="polite"></span><button class="re" hidden>Rifai le domande</button></div>';
  const paint = i => {
    const el = $(`.q[data-i="${i}"]`, box), o = A[i]; if (o === undefined) return;
    $$('button', el).forEach(b => { b.disabled = true; if (+b.dataset.o === 0) b.className = 'ok'; else if (+b.dataset.o === o) b.className = 'no'; });
    $('.why', el).innerHTML = `<strong>${o ? 'Non è giusto.' : 'Giusto!'}</strong> ${qs[i][2]}${o && qs[i][3] ? ` <a href="#${qs[i][3]}">Ripassa la lezione</a>` : ''}`;
  };
  const tot = () => {
    const n = Object.keys(A).length, ok = Object.values(A).filter(x => x === 0).length;
    $('.score', box).textContent = n ? `Risposte giuste: ${ok} su ${n}${n < qs.length ? ` (domande da fare: ${qs.length - n})` : ok === qs.length ? '. Perfetto!' : ok / qs.length >= .6 ? '. Bene!' : '. Rileggi e riprova.'}` : '';
    $('.re', box).hidden = n < qs.length;
    if (n === qs.length) { S.best[key] = Math.max(S.best[key] || 0, ok); done?.(ok); }
  };
  box.onclick = e => {
    const b = e.target.closest('.opts button');
    if (b) { const i = b.closest('.q').dataset.i; A[i] = +b.dataset.o; paint(i); tot(); save(); }
    if (e.target.closest('.re')) { S.ans[key] = {}; S.seed[key] = (S.seed[key] || 0) + 1; save(); quiz(box, key, qs, done); box.scrollIntoView({ block: 'start' }); }
  };
  qs.forEach((_, i) => paint(i)); tot();
};

// ---------- calcoli di chimica ----------
const REAZ = [[['CaCO3', 20], ['HCl', 14.6], '→', ['CaCl2', 22.2], ['H2O', 3.6], ['CO2', 8.8]], [['Na2SO4', 14.2], ['BaCl2', 20.8], '→', ['BaSO4', 23.3], ['NaCl', 11.7]], [['CaO', 56], ['CO2', 44], '→', ['CaCO3', 100]], [['CH4', 16], ['O2', 64], '→', ['CO2', 44], ['H2O', 36]], [['Zn', 65.4], ['S', 32.1], '→', ['ZnS', 97.5]]];
const RAPP = [['rame', 'zolfo', 1.98, 'solfuro di rame'], ['zinco', 'zolfo', 2.04, 'solfuro di zinco'], ['zolfo', 'ferro', 1.15, 'disolfuro di ferro'], ['rame', 'ossigeno', 3.97, 'ossido rameico'], ['azoto', 'idrogeno', 4.63, 'ammoniaca'], ['magnesio', 'ossigeno', 1.52, 'ossido di magnesio']];
const CALC = {
  densita: ['Densità', () => { const v = rnd(2, 20) * 5, d = pick([.75, .92, 1.59, 2.7, 7.87]), m = +(v * d).toFixed(1); return { q: `Un oggetto ha massa ${num(m)} g e volume ${v} cm³. Qual è la densità?`, a: m / v, u: 'g/cm³', s: ['densità = massa ÷ volume', `${num(m)} ÷ ${v} = ${num(m / v)}`] }; }],
  kelvin: ['Kelvin e Celsius', () => { const c = rnd(-10, 40) * 5; if (rnd(0, 1)) return { q: `Quanti kelvin sono ${num(c)} °C?`, a: c + 273.15, u: 'K', s: ['K = °C + 273,15', `${num(c)} + 273,15 = ${num(c + 273.15)}`] }; const k = c + 273.15; return { q: `Quanti gradi Celsius sono ${num(k)} K?`, a: c, u: '°C', s: ['°C = K − 273,15', `${num(k)} − 273,15 = ${num(c)}`] }; }],
  gl: ['Concentrazione g/L', () => { const v = pick([100, 200, 250, 500, 1500, 2000]), g = rnd(2, 40) / 2; return { q: `Sciolgo ${num(g)} g di sale. Il volume finale della soluzione è ${v} mL. Calcola la concentrazione in g/L.`, a: g / (v / 1000), u: 'g/L', s: [`Porto i mL in L: ${v} ÷ 1000 = ${num(v / 1000)} L`, 'C = grammi di soluto ÷ litri di soluzione', `${num(g)} ÷ ${num(v / 1000)} = ${num(g / (v / 1000))}`] }; }],
  mm: ['% m/m', () => { const s = rnd(1, 30) * 5, w = rnd(4, 40) * 25; return { q: `Sciolgo ${s} g di zucchero in ${w} g di acqua. Calcola la concentrazione % m/m.`, a: s / (s + w) * 100, u: '%', s: [`Massa della soluzione = ${s} + ${w} = ${s + w} g`, '% m/m = massa soluto ÷ massa soluzione × 100', `${s} ÷ ${s + w} × 100 = ${num(s / (s + w) * 100)}`] }; }],
  mv: ['% m/V', () => { const g = rnd(2, 40) * 5, l = pick([.5, 1, 1.5, 2, 2.5]); return { q: `Una soluzione ha ${g} g di sale. Il volume finale è ${num(l)} L. Calcola la concentrazione % m/V.`, a: g / (l * 1000) * 100, u: '%', s: [`Porto i L in mL: ${num(l)} × 1000 = ${num(l * 1000)} mL`, '% m/V = massa soluto ÷ volume soluzione × 100', `${g} ÷ ${num(l * 1000)} × 100 = ${num(g / (l * 1000) * 100)}`] }; }],
  lavoisier: ['Lavoisier', () => {
    const k = pick([.5, 1, 1.5, 2, 2.5]), r = pick(REAZ), ar = r.indexOf('→'), v = r.map(x => x === '→' ? x : [x[0], +(x[1] * k).toFixed(1)]);
    const h = pick(v.map((_, i) => i).filter(i => i !== ar)), sum = a => +a.reduce((t, x) => t + x[1], 0).toFixed(1), L = v.slice(0, ar), D = v.slice(ar + 1), left = h < ar;
    const full = left ? D : L, part = (left ? L : D).filter(x => x !== v[h]), a = +(sum(full) - sum(part)).toFixed(1), add = z => z.map(x => num(x[1])).join(' + ');
    return { q: `${v.map((x, i) => x === '→' ? '→' : `${i && i !== ar + 1 ? '+ ' : ''}{${x[0]}} (${i === h ? '<b>?</b>' : num(x[1]) + ' g'})`).join(' ')}<br>Quanti grammi di {${v[h][0]}}?`, a, u: 'g', s: ['massa dei reagenti = massa dei prodotti', `${left ? 'Prodotti' : 'Reagenti'}: ${add(full)}${full.length > 1 ? ' = ' + num(sum(full)) : ''} g`, part.length ? `${left ? 'Reagenti' : 'Prodotti'} che conosco: ${add(part)}${part.length > 1 ? ' = ' + num(sum(part)) : ''} g` : `C’è solo un ${left ? 'reagente' : 'prodotto'}: ha tutta la massa`, part.length ? `${num(sum(full))} − ${num(sum(part))} = ${num(a)}` : `Risultato: ${num(a)}`] };
  }],
  proust: ['Proust', () => { const [x, y, r, p] = pick(RAPP), m = rnd(4, 50) / 2, up = rnd(0, 1); return up ? { q: `Rapporto ${x} ÷ ${y} = ${num(r)} (${p}). Ho ${num(m)} g di ${y}. Quanti grammi di ${x} servono?`, a: m * r, u: 'g', s: [`Cerco ${x}: è SOPRA → moltiplico`, `${num(r)} × ${num(m)} = ${num(m * r)}`] } : { q: `Rapporto ${x} ÷ ${y} = ${num(r)} (${p}). Ho ${num(m)} g di ${x}. Quanti grammi di ${y} servono?`, a: m / r, u: 'g', s: [`Cerco ${y}: è SOTTO → divido`, `${num(m)} ÷ ${num(r)} = ${num(m / r)}`] }; }],
  atomi: ['Conta gli atomi', () => { const [f, n] = pick(FOR), k = rnd(1, 5), c = atoms(f), e = pick(Object.keys(c)); return { q: `Quanti atomi di ${EL[e][0]} (${e}) ci sono in ${k > 1 ? k + ' ' : ''}{${f}} (${n})?`, a: k * c[e], u: k * c[e] === 1 ? 'atomo' : 'atomi', s: [c[e] === 1 ? `In una sola formula {${f}} c’è 1 atomo di ${e}` : `In una sola formula {${f}} ci sono ${c[e]} atomi di ${e}`, `Il numero davanti è ${k}`, `${k} × ${c[e]} = ${k * c[e]}`] }; }],
};
const parse = s => { const t = s.trim().replace(/[−–]/g, '-').replace(',', '.'); return /^-?\d+(\.\d+)?$/.test(t) ? +t : NaN; };
const right = (v, a) => Math.abs(v - a) <= Math.max(.011, Math.abs(a) * .005);

// ---------- pagine ----------
const head = (t, p, back) => `<header class="head"><div class="wrap band">${back ? `<a href="#${back[0]}">← ${back[1]}</a>` : ''}<h1 tabindex="-1">${t}</h1><p>${p}</p></div></header>`;
const rows = (L, pre) => `<ol class="rows">${L.map((l, i) => `<li><a href="#${l.id}"><i>${i + 1}</i><b>${l.t}</b><u>${S.best[l.id] === undefined ? '' : `✓ ${S.best[l.id]}/${l.q.length}`}</u><small lang="en">${l.en}</small></a></li>`).join('')}</ol>`;
const FORMULE = [['Che cosa cerco', 'Formula', 'Attenzione a…'], ['Densità', 'massa ÷ volume', 'g e cm³'], ['Peso', 'massa × 9,8', 'kg → newton'], ['Kelvin', '°C + 273,15', 'mai sotto zero'], ['Concentrazione', 'g di soluto ÷ L di soluzione', 'volume in **litri**'], ['% m/m', 'soluto ÷ **soluzione** × 100', 'soluzione = soluto + solvente'], ['% m/V', 'g di soluto ÷ mL di soluzione × 100', 'volume in **millilitri**'], ['Massa che manca', 'massa reagenti = massa prodotti', 'Lavoisier'], ['Rapporto fisso', 'sopra → moltiplico; sotto → divido', 'Proust']];
const FRASI = [['Per definire', '“La densità **è**…” / “**Si chiama** soluto la sostanza che…”', 'It is… / We call…'], ['Per spiegare la causa', '“Questo succede **perché**…” / “**A causa di**…”', 'because / because of'], ['Per la conseguenza', '“**Quindi**…” / “**Di conseguenza**…” / “**Per questo**…”', 'so / as a result / that is why'], ['Per confrontare', '“Il primo…, **invece** il secondo…” / “**A differenza di**…”', 'while, instead / unlike'], ['Per aggiungere', '“**Inoltre**…” / “**Anche**…”', 'moreover / also'], ['Per fare un esempio', '“**Per esempio**…”', 'for example'], ['Per il tempo', '“**Prima**… **poi**… **alla fine**…” / “**Nel 1917**…”', 'first, then, in the end / in 1917'], ['Per parlare di una fonte', '“**Secondo** Gandhi…” / “L’autore **dice che**…”', 'according to / the author says'], ['Per dare un’opinione', '“**Secondo me**…” / “**Penso che** sia…”', 'in my opinion / I think it is'], ['Se non capisci', '“**Scusi, può ripetere** più lentamente?” / “**Che cosa significa**…?”', 'Could you repeat more slowly? / What does … mean?']];
const VERBI = [['Il verbo nella domanda', 'Che cosa devi fare', 'English'], ['Definisci', 'Scrivi che cos’è, in una frase', 'define'], ['Descrivi', 'Di’ com’è, con i dettagli', 'describe'], ['Spiega', 'Di’ perché o come succede', 'explain'], ['Confronta', 'Di’ che cosa è uguale e che cosa è diverso', 'compare'], ['Elenca', 'Scrivi una lista', 'list'], ['Calcola', 'Fai i conti e scrivi l’unità', 'calculate'], ['Motiva', 'Di’ il perché della tua risposta', 'give reasons'], ['Completa', 'Scrivi le parole che mancano', 'fill in']];
const PRA = [['p-verifica', 'Prova di verifica', '12 domande miste. Alla fine vedi che cosa ripassare.', 'Mock test'], ['p-calcoli', 'Calcoli di chimica', 'Esercizi sempre nuovi, con tutti i passaggi.', 'Endless chemistry problems, step by step'], ['p-carte', 'Carte delle parole', 'Leggi la parola, pensa al significato, gira la carta.', 'Flashcards'], ['p-ordine', 'Metti in ordine', 'Cinque fatti di storia: quale viene prima?', 'Put events in order'], ['p-chi', 'Chi è?', 'Leggi l’indizio e trova il personaggio.', 'Who is it?'], ['p-frasi', 'Frasi per la verifica', 'Frasi pronte per scrivere e parlare bene.', 'Ready-made sentences for tests']];
const mats = () => `<div class="acts chips"><button data-m="c" aria-pressed="${S.mat === 'c'}">Chimica</button><button data-m="s" aria-pressed="${S.mat === 's'}">Storia</button></div>`;
const onMat = f => $$('[data-m]').forEach(b => b.onclick = () => { S.mat = b.dataset.m; save(); f(); });
const PB = ['pratica', 'Tutti gli esercizi'];

const VIEW = {
  chimica() { app.innerHTML = head('Chimica', 'Scegli una lezione. Se hai poco tempo, inizia dalla 5, dalla 6 e dalla 10: hanno più esercizi.') + `<div class="wrap band">${rows(CHIMICA)}<h2 style="margin-top:56px">Tutte le formule in una pagina</h2>${table(FORMULE)}<div class="acts"><a class="btn go" href="#p-calcoli">Allenati con i calcoli</a></div></div>`; },
  storia() { app.innerHTML = head('Storia', 'Dal 1900 al 1939. Le lezioni sono in ordine: ogni fatto spiega il fatto dopo.') + `<div class="wrap band">${rows(STORIA)}<h2 style="margin-top:56px">Linea del tempo</h2><ol class="rows date">${DATE.map(d => `<li><a href="#${d[3]}"><i>${d[1]}</i><b>${d[2]}</b></a></li>`).join('')}</ol><div class="acts"><a class="btn go" href="#p-ordine">Gioca: metti in ordine</a></div></div>`; },
  pratica() { app.innerHTML = head('Allenati', 'Per ricordare devi provare. Scegli un esercizio: bastano 10 minuti.') + `<div class="wrap band"><ol class="rows">${PRA.map((p, i) => `<li><a href="#${p[0]}"><i>${i + 1}</i><b>${p[1]}</b><u></u><small>${p[2]} <span lang="en">(${p[3]})</span></small></a></li>`).join('')}</ol></div>`; },
  parole() {
    app.innerHTML = head('Parole', `Tutte le ${Object.keys(PAROLE).length} parole difficili della guida. Cerca in italiano o in inglese.`) + `<div class="wrap band"><label for="cerca">Cerca una parola</label><br><input type="text" id="cerca" style="width:min(100%,24em)" autocomplete="off" placeholder="per esempio: soluto, trench…">${mats()}<dl class="gl"></dl></div>`;
    const list = () => { const q = $('#cerca').value.trim().toLowerCase(); $('.gl').innerHTML = Object.entries(PAROLE).filter(([k, v]) => q ? (k + v[0] + v[1]).toLowerCase().includes(q) : v[2] === S.mat).sort((a, b) => a[0].localeCompare(b[0], 'it')).map(([k, v]) => `<div><dt>${cap(k)}</dt><dd>${v[0]}</dd><dd lang="en">${v[1]}</dd></div>`).join('') || '<p>Nessuna parola trovata. Prova con meno lettere.</p>'; };
    $('#cerca').oninput = list; onMat(() => { $$('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === S.mat)); $('#cerca').value = ''; list(); }); list();
  },
  'p-verifica'() {
    const go = () => {
      const m = S.mat, L = m === 'c' ? CHIMICA : STORIA, k = 'ver-' + m;
      S.ver ||= {}; const make = () => { S.ver[m] = sample(L.flatMap(l => l.q.map((_, i) => [l.id, i])), 12); S.ans[k] = {}; save(); };
      if (!S.ver[m]) make();
      app.innerHTML = head('Prova di verifica', 'Scegli la materia. Rispondi a 12 domande senza guardare le lezioni.', PB) + `<div class="wrap band">${mats()}<div id="qz"></div><div class="acts"><button id="new">Nuova prova con altre domande</button></div></div>`;
      quiz($('#qz'), k, S.ver[m].map(([id, i]) => [...byId[id].q[i], id]));
      onMat(go); $('#new').onclick = () => { make(); go(); scrollTo(0, 0); };
    }; go();
  },
  'p-calcoli'() {
    let type = CALC[S.calc] ? S.calc : 'densita', ex;
    app.innerHTML = head('Calcoli di chimica', 'Scegli il tipo di esercizio. Puoi scrivere i decimali con la virgola: 2,5.', PB) + `<div class="wrap band"><div class="acts chips">${Object.entries(CALC).map(([k, v]) => `<button data-c="${k}">${v[0]}</button>`).join('')}</div><div id="ex"></div></div>`;
    const draw = () => {
      $$('[data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === type));
      $('#ex').innerHTML = `<h2 style="font-size:24px;line-height:1.4;font-stretch:100%;font-weight:700;margin:18px 0">${md(ex.q)}</h2><form class="acts"><label for="ris">Risultato</label><input type="text" id="ris" inputmode="text" autocomplete="off"><b>${ex.u}</b><button class="go">Controlla</button></form><p id="fb" class="score" aria-live="polite"></p><div class="acts"><button id="st">Mostra i passaggi</button><button id="nx">Nuovo esercizio</button></div><div id="ps"></div>`;
      $('#ex form').onsubmit = e => { e.preventDefault(); const v = parse($('#ris').value); $('#fb').textContent = Number.isNaN(v) ? 'Scrivi un numero, per esempio 2,5.' : right(v, ex.a) ? 'Giusto! Ora prova un altro esercizio.' : 'Non ancora. Controlla i calcoli o guarda i passaggi.'; };
      $('#st').onclick = () => { $('#ps').innerHTML = `<div class="box e"><b>Passaggi</b><ol>${ex.s.map(x => `<li>${md(x)}</li>`).join('')}</ol><p class="r">Risposta: ${num(ex.a)} ${ex.u}</p></div>`; };
      $('#nx').onclick = next;
    };
    const next = () => { ex = CALC[type][1](); S.calc = type; S.ex = ex; save(); draw(); };
    $$('[data-c]').forEach(b => b.onclick = () => { type = b.dataset.c; next(); });
    if (S.ex && S.calc === type) { ex = S.ex; draw(); } else next();
  },
  'p-carte'() {
    let k, flip = false;
    const go = nuova => {
      const all = Object.keys(PAROLE).filter(w => PAROLE[w][2] === S.mat), todo = all.filter(w => !S.know[w]);
      if (nuova || !todo.includes(k)) { const o = todo.filter(w => w !== k); k = o.length ? pick(o) : todo[0]; flip = false; }
      app.innerHTML = head('Carte delle parole', 'Leggi la parola. Di’ il significato a voce alta. Poi gira la carta.', PB) + `<div class="wrap band">${mats()}<p><b>${all.length - todo.length}</b> parole imparate su ${all.length}</p>${k ? `<div class="card" style="background:var(--${S.mat === 'c' ? 'chi' : 'sto'})" aria-live="polite"><div class="big">${cap(k)}</div>${flip ? `<p>${PAROLE[k][0]}</p><p lang="en"><span class="en">EN</span>${PAROLE[k][1]}</p>` : ''}</div><div class="acts">${flip ? '<button class="go" id="si">La so</button><button id="no">Non ancora</button>' : '<button class="go" id="gi">Gira la carta</button>'}</div>` : '<p class="score">Bravissimo! Sai tutte le parole.</p>'}<div class="acts"><button id="re">Ricomincia da zero</button></div></div>`;
      onMat(() => go(true));
      if (k) { if (flip) { $('#si').onclick = () => { S.know[k] = 1; save(); go(true); $('#gi')?.focus({ preventScroll: true }); }; $('#no').onclick = () => { go(true); $('#gi').focus({ preventScroll: true }); }; } else $('#gi').onclick = () => { flip = true; go(); $('#si').focus({ preventScroll: true }); }; }
      $('#re').onclick = () => { all.forEach(w => delete S.know[w]); save(); go(true); };
    }; go(true);
  },
  'p-ordine'() {
    let ev, sel;
    const start = () => { ev = sample(DATE, 5); sel = []; draw(); };
    const draw = () => {
      const end = sel.length === 5, sol = [...ev].sort((a, b) => a[0] - b[0]), ok = end && sel.every((e, i) => e === sol[i]);
      app.innerHTML = head('Metti in ordine', 'Tocca i fatti dal più vecchio al più recente.', PB) + `<div class="wrap band"><div class="opts ord">${ev.map((e, i) => { const n = sel.indexOf(e); return `<button data-e="${i}" ${n >= 0 ? 'disabled' : ''} class="${end ? sol[n] === e ? 'ok' : 'no' : ''}"><b>${n >= 0 ? n + 1 : ''}</b><span>${e[2]}${end ? ` <b>(${e[1]})</b>` : ''}</span></button>`; }).join('')}</div><p class="score" aria-live="polite" style="margin-top:16px">${end ? ok ? 'Giusto! L’ordine è perfetto.' : 'Non è giusto. Ecco l’ordine corretto:' : ''}</p>${end && !ok ? `<ol>${sol.map(e => `<li><b>${e[1]}</b>: ${e[2]}</li>`).join('')}</ol>` : ''}<div class="acts">${end ? '<button class="go" id="nx">Altri cinque fatti</button>' : `<button id="un" ${sel.length ? '' : 'disabled'}>Annulla l’ultimo</button>`}</div></div>`;
      $$('[data-e]').forEach(b => b.onclick = () => { sel.push(ev[b.dataset.e]); draw(); });
      if (end) $('#nx').onclick = start; else $('#un').onclick = () => { sel.pop(); draw(); };
    }; start();
  },
  'p-chi'() {
    const go = nuovo => {
      if (nuovo || !S.chi) { S.chi = sample(PERSONE.map((_, i) => i), 8).map(i => [i, ...sample(PERSONE.map((_, j) => j).filter(j => j !== i), 2)]); S.ans.chi = {}; save(); }
      app.innerHTML = head('Chi è?', 'Leggi l’indizio e scegli il nome.', PB) + '<div class="wrap band"><div id="qz"></div><div class="acts"><button id="new">Altri personaggi</button></div></div>';
      quiz($('#qz'), 'chi', S.chi.map(a => [PERSONE[a[0]][1], a.map(i => PERSONE[i][0]), `È ${PERSONE[a[0]][0]}.`]));
      $('#new').onclick = () => { go(true); scrollTo(0, 0); };
    }; go();
  },
  'p-frasi'() { app.innerHTML = head('Frasi per la verifica', 'Impara queste frasi: funzionano per tutte le materie.', PB) + `<div class="wrap band">${table([['Quando', 'Frasi', 'English'], ...FRASI])}<h2 style="margin-top:44px">Capire la domanda</h2>${table(VERBI)}</div>`; },
};
const lesson = l => {
  const c = l.id[0] === 'c', L = c ? CHIMICA : STORIA, i = L.indexOf(l), W = termini(l);
  if (l.b.some(b => b.f === 'passaggi')) for (const w of ['fusione', 'vaporizzazione', 'sublimazione', 'solidificazione', 'condensazione', 'brinamento']) if (!W.includes(w)) W.push(w);
  const pg = (x, a, b) => x ? `<a class="btn ${b}" href="#${x.id}">${a}</a>` : '<span></span>';
  app.innerHTML = head(l.t, `<span class="en">EN</span><span lang="en">${l.en}</span>`, [c ? 'chimica' : 'storia', `${c ? 'Chimica' : 'Storia'}, lezione ${i + 1} di ${L.length}`])
    + `<div class="wrap band lesson"><main>${l.b.map(block).join('')}</main><aside><details ${innerWidth > 960 ? 'open' : ''}><summary>Parole chiave (${W.length})</summary><ul>${W.map(w => `<li><b>${cap(w)}</b><span lang="en">${PAROLE[w][1].split(/[:(]/)[0]}</span></li>`).join('')}</ul></details></aside></div>
    <section class="quiz"><div class="wrap band"><h2>Hai capito?</h2><p>Scegli la risposta giusta.</p><div id="qz"></div></div></section>
    <section class="wrap band"><h2>Domanda aperta</h2><p>Rispondi a voce o su un foglio. Poi apri la risposta e confronta.</p>${l.o.map(([q, a]) => `<details class="o"><summary>${q}</summary><p>${a}</p></details>`).join('')}<div class="pager">${pg(L[i - 1], '← Lezione prima', '')}${pg(L[i + 1], 'Lezione dopo →', 'go') === '<span></span>' ? '<a class="btn go" href="#p-verifica">Fai la prova di verifica</a>' : pg(L[i + 1], 'Lezione dopo →', 'go')}</div></section>`;
  $$('figure[data-f]').forEach(f => FIG[f.dataset.f](f));
  quiz($('#qz'), l.id, l.q);
};

let first = true;
const route = () => {
  hide(); const h = location.hash.slice(1), l = byId[h], v = l ? h : VIEW[h] ? h : 'inizio';
  const sub = l ? h[0] : v === 'chimica' || v === 'p-calcoli' ? 'c' : v === 'storia' || v === 'p-ordine' || v === 'p-chi' ? 's' : '';
  document.body.dataset.s = sub; home.hidden = v !== 'inizio'; app.innerHTML = '';
  if (l) { if (S.last !== h) { S.last = h; save(); } lesson(l); } else if (VIEW[v]) VIEW[v]();
  else { const n = LEZ.find(x => x.id === S.last); if (n) { $('#next').href = '#' + n.id; $('#next').textContent = 'Continua: ' + n.t; } }
  const tab = l ? (h[0] === 'c' ? 'chimica' : 'storia') : v.startsWith('p-') ? 'pratica' : v;
  $$('nav a').forEach(a => a.hash === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (!first) { scrollTo(0, 0); $('h1', v === 'inizio' ? home : app)?.focus({ preventScroll: true }); }
  first = false;
};

// ---------- spiegazioni: mouse, tocco e tastiera ----------
let cur, timer;
const hide = () => { clearTimeout(timer); if (cur) { cur.classList.remove('on'); cur.removeAttribute('aria-describedby'); } cur = null; pop.hidden = true; };
const show = t => {
  if (cur === t) return clearTimeout(timer);
  hide(); const w = PAROLE[t.dataset.w]; if (!w) return;
  cur = t; t.classList.add('on'); t.setAttribute('aria-describedby', 'pop');
  pop.innerHTML = `<b>${cap(t.dataset.w)}</b><p>${w[0]}</p><p lang="en"><span class="en">EN</span>${w[1]}</p>`; pop.hidden = false;
  const r = t.getClientRects()[0], pw = pop.offsetWidth, ph = pop.offsetHeight, vw = document.documentElement.clientWidth;
  pop.style.left = Math.max(12, Math.min(r.left + r.width / 2 - pw / 2, vw - pw - 12)) + scrollX + 'px';
  pop.style.top = (r.top - ph - 10 > 60 ? r.top - ph - 8 : r.bottom + 8) + scrollY + 'px';
};
const T = e => e.target.closest?.('.t');
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; if (T(e)) show(T(e)); else if (e.target.closest?.('#pop')) clearTimeout(timer); });
document.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && (T(e) || e.target.closest?.('#pop'))) { clearTimeout(timer); timer = setTimeout(hide, 180); } });
document.addEventListener('click', e => { const t = T(e); if (t) { if (e.detail && cur === t && t.dataset.k) { delete t.dataset.k; hide(); } else { show(t); t.dataset.k = 1; } } else if (!e.target.closest('#pop')) hide(); });
document.addEventListener('focusin', e => { if (T(e) && T(e).matches(':focus-visible')) show(T(e)); else if (cur && !T(e)) hide(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); if (T(e) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); cur === T(e) ? hide() : show(T(e)); } });
addEventListener('resize', hide);
$$('#home .t').forEach(t => { t.tabIndex = 0; t.setAttribute('role', 'button'); });

addEventListener('hashchange', route);
const hot = window.claude?.hot; hot?.snapshot?.(() => S);
const start = d => { if (d && d.ans) load(d); route(); };
hot?.ready ? hot.ready(start) : start(hot?.data);
window.GUIDA = { atoms, CALC, right, parse, num, md, FIG, byId, frasi, termini }; // usato da check.mjs
}
