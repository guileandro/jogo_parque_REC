/* Parque Olímpico – o jogo
   Funciona sem servidor: salva no próprio aparelho (localStorage) e por código ou arquivo. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f = (v, d = 2) => Number(v).toLocaleString('pt-BR', {minimumFractionDigits: 0, maximumFractionDigits: d});
const brl = v => v >= 1e6 ? 'R$ ' + f(v / 1e6, 2) + ' mi' : 'R$ ' + f(v / 1e3, 1) + ' mil';
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------------- regras do jogo ---------------- */
const XM = 30, YM = 20, M = 10;            // malha 30 × 20 quadradinhos de 10 m
const ORCAMENTO = 40e6;                    // R$ 40 milhões
const U = 30, ML = 38, MB = 32, MT = 12, MR = 12;  // desenho (unidades do viewBox)
const VW = ML + XM * U + MR, VH = MT + YM * U + MB;
// c = custo por m² (arenas) ou por peça de 1 quadradinho (decorações)
const KIND = {
  estadio: {n: 'Estádio', w: 6, h: 5, a: 1, c: 3000},
  piscina: {n: 'Piscina', w: 5, h: 3, a: 1, c: 3500},
  ginasio: {n: 'Ginásio', w: 4, h: 3, a: 1, c: 2500},
  quadra:  {n: 'Quadra', w: 3, h: 2, a: 1, c: 800},
  vila:    {n: 'Vila Olímpica', w: 5, h: 4, a: 1, c: 2000},
  arenaX:  {n: 'Criar arena', w: 3, h: 3, a: 1, x: 1, c: 1500},
  arvore:  {n: 'Árvore', w: 1, h: 1, c: 2000},
  flores:  {n: 'Flores', w: 1, h: 1, c: 1000},
  banco:   {n: 'Banco', w: 1, h: 1, c: 1500},
  poste:   {n: 'Poste de luz', w: 1, h: 1, c: 3000},
  bandeira:{n: 'Bandeira', w: 1, h: 1, c: 1000},
  fonte:   {n: 'Fonte', w: 1, h: 1, c: 50000},
  pira:    {n: 'Pira olímpica', w: 1, h: 1, c: 200000},
  totem:   {n: 'Totem', w: 1, h: 1, c: 5000},
  decoX:   {n: 'Criar decoração', w: 1, h: 1, x: 1, c: 5000}
};
const FLAG = {'Brasil': ['#009c3b', '#ffdf00'], 'Japão': ['#ffffff', '#bc002d'], 'França': ['#0055a4', '#ef4135'], 'Estados Unidos': ['#3c3b6e', '#b22234'], 'Austrália': ['#012169', '#e4002b'], 'Itália': ['#009246', '#ce2b37'], 'Alemanha': ['#000000', '#dd0000'], 'China': ['#de2910', '#ffde00']};
const isA = t => !!KIND[t].a;

function sprite(t,w,h,u,c,nome){const W=w*u,H=h*u;c=c||FLAG.Brasil;
 if(t==='arenaX'||t==='decoX'){const lab=nome||'?';const fs=Math.max(8,Math.min(u*.45,W/Math.max(3,lab.length*.62),H*.45));return`<rect x="1" y="1" width="${W-2}" height="${H-2}" rx="${Math.min(u*.3,6)}" fill="#ffffff" stroke="#555" stroke-width="1.5" stroke-dasharray="5 3"/><text x="${W/2}" y="${H/2+fs*.35}" text-anchor="middle" style="font-size:${fs}px;font-weight:700;fill:#16181b">${esc(lab)}</text>`}
 if(['arvore','flores','banco','poste','bandeira','fonte','pira','totem'].includes(t)&&(w>1||h>1)){const k=Math.min(w,h),dx=(W-k*u)/2,dy=(H-k*u)/2;return`<g transform="translate(${dx},${dy})">${sprite(t,1,1,k*u,c)}</g>`}
 switch(t){
 case 'estadio':{const m=Math.min(W,H),p1=Math.min(u*.35,m*.12),p2=Math.min(u*.85,m*.28),vt=H>W;return`<rect width="${W}" height="${H}" rx="${Math.min(u*.4,m*.15)}" fill="#9aa3ad"/><rect x="${p1}" y="${p1}" width="${W-2*p1}" height="${H-2*p1}" rx="${m/2-p1}" fill="#c43d2b"/><rect x="${p2}" y="${p2}" width="${W-2*p2}" height="${H-2*p2}" rx="${m/2-p2}" fill="#3f9b5f"/>`+(vt?`<line y1="${H/2}" y2="${H/2}" x1="${p2}" x2="${W-p2}" stroke="#fff" stroke-width="1.5"/>`:`<line x1="${W/2}" x2="${W/2}" y1="${p2}" y2="${H-p2}" stroke="#fff" stroke-width="1.5"/>`)}
 case 'piscina':{let l='';const vt=H>W;for(let i=1;i<8;i++)l+=vt?`<line y1="${u*.3}" y2="${H-u*.3}" x1="${u*.3+i*(W-u*.6)/8}" x2="${u*.3+i*(W-u*.6)/8}" stroke="#fff" stroke-width="1" stroke-dasharray="3 3"/>`:`<line x1="${u*.3}" x2="${W-u*.3}" y1="${u*.3+i*(H-u*.6)/8}" y2="${u*.3+i*(H-u*.6)/8}" stroke="#fff" stroke-width="1" stroke-dasharray="3 3"/>`;return`<rect width="${W}" height="${H}" rx="${u*.3}" fill="#d9e2ea"/><rect x="${u*.3}" y="${u*.3}" width="${W-u*.6}" height="${H-u*.6}" rx="${u*.15}" fill="#2e8bd8"/>${l}`}
 case 'ginasio':return`<rect width="${W}" height="${H}" rx="${u*.3}" fill="#6b7f99"/><polygon points="0,0 ${W},0 ${W/2},${H/2}" fill="#7f94b0"/><polygon points="0,${H} ${W},${H} ${W/2},${H/2}" fill="#5a6d86"/><line x1="0" y1="0" x2="${W}" y2="${H}" stroke="#4b5b70"/><line x1="${W}" y1="0" x2="0" y2="${H}" stroke="#4b5b70"/>`;
 case 'quadra':return`<rect width="${W}" height="${H}" rx="${u*.2}" fill="#e07a2e"/><rect x="${u*.25}" y="${u*.25}" width="${W-u*.5}" height="${H-u*.5}" fill="none" stroke="#fff" stroke-width="1.5"/><line x1="${W/2}" x2="${W/2}" y1="${u*.25}" y2="${H-u*.25}" stroke="#fff" stroke-width="1.5"/><circle cx="${W/2}" cy="${H/2}" r="${u*.35}" fill="none" stroke="#fff" stroke-width="1.5"/>`;
 case 'vila':{let b='';const cols=['#f4c95d','#ef8d6b','#8ecae6','#b5d99c'];for(let i=0;i<4;i++){const bx=(i%2)*W/2+u*.25,by=Math.floor(i/2)*H/2+u*.25;b+=`<rect x="${bx}" y="${by}" width="${W/2-u*.5}" height="${H/2-u*.5}" rx="3" fill="${cols[i]}" stroke="#16181b" stroke-opacity=".25"/><rect x="${bx+u*.2}" y="${by+u*.2}" width="${u*.3}" height="${u*.3}" fill="#fff" opacity=".8"/><rect x="${bx+u*.7}" y="${by+u*.2}" width="${u*.3}" height="${u*.3}" fill="#fff" opacity=".8"/>`}return`<rect width="${W}" height="${H}" rx="${u*.3}" fill="#c9d4c2"/>${b}`}
 case 'arvore':return`<ellipse cx="${u*.5}" cy="${u*.88}" rx="${u*.3}" ry="${u*.08}" fill="#000" opacity=".15"/><rect x="${u*.44}" y="${u*.55}" width="${u*.12}" height="${u*.32}" fill="#7a4e2d"/><circle cx="${u*.5}" cy="${u*.42}" r="${u*.32}" fill="#2f8f4e"/><circle cx="${u*.4}" cy="${u*.34}" r="${u*.12}" fill="#4fb36c"/>`;
 case 'flores':return`${[[.3,.35,'#e84a5f'],[.65,.3,'#f6c445'],[.5,.62,'#b56fd1'],[.25,.7,'#f6c445'],[.75,.68,'#e84a5f']].map(([x,y,cl])=>`<circle cx="${u*x}" cy="${u*y}" r="${u*.11}" fill="${cl}"/><circle cx="${u*x}" cy="${u*y}" r="${u*.04}" fill="#fff"/>`).join('')}`;
 case 'banco':return`<rect x="${u*.15}" y="${u*.38}" width="${u*.7}" height="${u*.14}" rx="2" fill="#a86b3c"/><rect x="${u*.15}" y="${u*.56}" width="${u*.7}" height="${u*.12}" rx="2" fill="#8b5530"/><rect x="${u*.2}" y="${u*.68}" width="${u*.07}" height="${u*.16}" fill="#555"/><rect x="${u*.73}" y="${u*.68}" width="${u*.07}" height="${u*.16}" fill="#555"/>`;
 case 'poste':return`<circle cx="${u*.5}" cy="${u*.25}" r="${u*.2}" fill="#ffe27a" opacity=".55"/><rect x="${u*.46}" y="${u*.25}" width="${u*.08}" height="${u*.62}" fill="#444"/><circle cx="${u*.5}" cy="${u*.25}" r="${u*.1}" fill="#ffd23f"/>`;
 case 'bandeira':return`<rect x="${u*.28}" y="${u*.12}" width="${u*.06}" height="${u*.76}" fill="#555"/><rect x="${u*.34}" y="${u*.14}" width="${u*.46}" height="${u*.3}" fill="${c[0]}" stroke="#0002"/><rect x="${u*.34}" y="${u*.24}" width="${u*.46}" height="${u*.1}" fill="${c[1]}"/>`;
 case 'fonte':return`<circle cx="${u*.5}" cy="${u*.5}" r="${u*.4}" fill="#b8c4cc"/><circle cx="${u*.5}" cy="${u*.5}" r="${u*.32}" fill="#4aa8e0"/><circle cx="${u*.5}" cy="${u*.5}" r="${u*.1}" fill="#dff1ff"/>`;
 case 'pira':return`<polygon points="${u*.2},${u*.5} ${u*.8},${u*.5} ${u*.6},${u*.88} ${u*.4},${u*.88}" fill="#9a7b2f"/><path d="M${u*.5} ${u*.08} C${u*.75} ${u*.3} ${u*.7} ${u*.5} ${u*.5} ${u*.5} C${u*.3} ${u*.5} ${u*.25} ${u*.3} ${u*.5} ${u*.08}Z" fill="#ff8a1f"/><path d="M${u*.5} ${u*.24} C${u*.62} ${u*.36} ${u*.6} ${u*.48} ${u*.5} ${u*.48} C${u*.4} ${u*.48} ${u*.38} ${u*.36} ${u*.5} ${u*.24}Z" fill="#ffd23f"/>`;
 case 'totem':return`<rect x="${u*.3}" y="${u*.12}" width="${u*.4}" height="${u*.72}" rx="3" fill="${c[0]}" stroke="#0003"/><text x="${u*.5}" y="${u*.58}" text-anchor="middle" style="font-size:${u*.38}px;fill:${c[1]};font-weight:700">★</text>`;}return''}

/* ---------------- estado ---------------- */
const KEY = 'parqueOlimpico-jogo-v2';
const exemplo = () => ({pais: 'Brasil', cores: FLAG.Brasil.slice(), nome: '', items: [
  {id: 1, t: 'estadio', x: 12, y: 8, w: 6, h: 5}, {id: 2, t: 'vila', x: 2, y: 2, w: 5, h: 4},
  {id: 3, t: 'piscina', x: 22, y: 14, w: 5, h: 3}, {id: 4, t: 'arvore', x: 3, y: 15, w: 1, h: 1},
  {id: 5, t: 'arvore', x: 5, y: 15, w: 1, h: 1}, {id: 6, t: 'flores', x: 4, y: 14, w: 1, h: 1}], paths: [[2, 1], [1, 3]], next: 7});
let G = store.get(KEY, null) || exemplo();
let undo = [], redo = [], tool = 'sel', selId = null, camA = null, drag = null, aba = 'peca';
const cores = () => G.cores || FLAG[G.pais] || FLAG.Brasil;
const nm = o => o.nome || (KIND[o.t].x ? (o.t === 'arenaX' ? 'Arena criada' : 'Decoração criada') : KIND[o.t].n);
const ctr = o => ({x: o.x + o.w / 2, y: o.y + o.h / 2});
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * M;
const custo = o => isA(o.t) ? o.w * o.h * M * M * KIND[o.t].c : o.w * o.h * KIND[o.t].c;
const overl = (o, ign) => G.items.some(p => p.id !== ign && o.x < p.x + p.w && o.x + o.w > p.x && o.y < p.y + p.h && o.y + o.h > p.y);
const salvar = () => store.set(KEY, G);
const marcar = () => { undo.push(JSON.stringify(G)); if (undo.length > 100) undo.shift(); redo = []; };
const msg = t => { $('msg').textContent = t || ''; };

/* ---------------- paleta ---------------- */
function icone(t) {
  const k = KIND[t], s = k.a ? 34 / Math.max(k.w, k.h) : 34;
  return `<svg viewBox="0 0 ${k.w * s} ${k.h * s}" aria-hidden="true">${sprite(t, k.w, k.h, s, cores(), '+')}</svg>`;
}
function paleta() {
  const mk = t => `<button class="peca${tool === t ? ' on' : ''}" data-t="${t}">${icone(t)}${esc(KIND[t].n)}<small>${isA(t) ? 'R$ ' + f(KIND[t].c) + '/m²' : brl(KIND[t].c)}</small></button>`;
  $('palA').innerHTML = Object.keys(KIND).filter(isA).map(mk).join('');
  $('palD').innerHTML = Object.keys(KIND).filter(t => !isA(t)).map(mk).join('');
  $('tSel').classList.toggle('on', tool === 'sel');
  $('tCam').classList.toggle('on', tool === 'cam');
}
function setTool(t) {
  tool = t; camA = null; paleta();
  msg(t === 'cam' ? 'Toque em duas peças para ligar com um caminho.' : t === 'sel' ? '' : 'Toque no mapa para colocar: ' + KIND[t].n + '.');
  desenhar();
}

/* ---------------- desenho do mapa ---------------- */
const PX = x => ML + x * U, PY = y => MT + (YM - y) * U;
function desenhar() {
  const s = $('mapa'), cc = cores(), eixos = $('oEixos').checked, med = $('oMed').checked;
  s.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  let g = `<rect x="${ML}" y="${MT}" width="${XM * U}" height="${YM * U}" fill="#cfe8c3"/>`;
  for (let i = 0; i <= XM; i++) g += `<line x1="${PX(i)}" x2="${PX(i)}" y1="${MT}" y2="${MT + YM * U}" stroke="#fff" stroke-opacity="${i % 5 ? .55 : .95}" stroke-width="${i % 5 ? 1 : 1.6}"/>`;
  for (let j = 0; j <= YM; j++) g += `<line x1="${ML}" x2="${ML + XM * U}" y1="${PY(j)}" y2="${PY(j)}" stroke="#fff" stroke-opacity="${j % 5 ? .55 : .95}" stroke-width="${j % 5 ? 1 : 1.6}"/>`;
  if (eixos) {
    g += `<line x1="${ML}" x2="${ML + XM * U}" y1="${PY(0)}" y2="${PY(0)}" stroke="currentColor" stroke-width="2"/><line x1="${ML}" x2="${ML}" y1="${MT}" y2="${PY(0)}" stroke="currentColor" stroke-width="2"/>`;
    for (let i = 5; i <= XM; i += 5) g += `<text x="${PX(i)}" y="${PY(0) + 20}" text-anchor="middle" font-size="14" fill="currentColor">${i}</text>`;
    for (let j = 5; j <= YM; j += 5) g += `<text x="${ML - 8}" y="${PY(j) + 5}" text-anchor="end" font-size="14" fill="currentColor">${j}</text>`;
    g += `<text x="${ML - 8}" y="${PY(0) + 20}" text-anchor="end" font-size="14" fill="currentColor">0</text>`;
  }
  // caminhos
  G.paths.forEach(([a, b]) => {
    const A = G.items.find(o => o.id === a), B = G.items.find(o => o.id === b); if (!A || !B) return;
    const p = ctr(A), q = ctr(B);
    g += `<line x1="${PX(p.x)}" y1="${PY(p.y)}" x2="${PX(q.x)}" y2="${PY(q.y)}" stroke="#eadfc6" stroke-width="${U * .55}" stroke-linecap="round"/><line x1="${PX(p.x)}" y1="${PY(p.y)}" x2="${PX(q.x)}" y2="${PY(q.y)}" stroke="#b9a37a" stroke-width="2" stroke-dasharray="5 6"/>`;
  });
  // peças: arenas por baixo, decorações por cima
  [...G.items].sort((a, b) => (isA(b.t) ? 1 : 0) - (isA(a.t) ? 1 : 0)).forEach(o => {
    const k = KIND[o.t];
    g += `<g data-id="${o.id}" transform="translate(${PX(o.x)},${PY(o.y + o.h)})" style="cursor:grab"><rect width="${o.w * U}" height="${o.h * U}" fill="transparent"/>` + sprite(o.t, o.w, o.h, U, cc, nm(o)) +
      (isA(o.t) && !k.x ? `<text x="${o.w * U / 2}" y="${o.h * U - 7}" text-anchor="middle" style="fill:#16181b;font-weight:700;font-size:${Math.max(11, Math.min(15, o.w * U / Math.max(4, nm(o).length * .6)))}px;paint-order:stroke;stroke:#fff;stroke-width:3px">${esc(nm(o))}</text>` : '') +
      (o.id === selId || o.id === camA ? `<rect x="-3" y="-3" width="${o.w * U + 6}" height="${o.h * U + 6}" fill="none" stroke="${o.id === camA ? '#c43d2b' : '#e0a91b'}" stroke-width="3.5" rx="6"/>` : '') + `</g>`;
  });
  // medidas dos caminhos por cima de tudo
  if (med) G.paths.forEach(([a, b]) => {
    const A = G.items.find(o => o.id === a), B = G.items.find(o => o.id === b); if (!A || !B) return;
    const p = ctr(A), q = ctr(B), mx = PX((p.x + q.x) / 2), my = PY((p.y + q.y) / 2), t = f(dist(p, q), 1) + ' m';
    const L = Math.hypot(PX(q.x) - PX(p.x), PY(q.y) - PY(p.y)) || 1, ox = -(PY(q.y) - PY(p.y)) / L * 20, oy = (PX(q.x) - PX(p.x)) / L * 20, sg = oy > 0 ? -1 : 1, lx = mx + ox * sg, ly = my + oy * sg;
    g += `<g pointer-events="none"><rect x="${lx - t.length * 4.2 - 6}" y="${ly - 11}" width="${t.length * 8.4 + 12}" height="22" rx="11" fill="#16181b" opacity=".82"/><text x="${lx}" y="${ly + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${t}</text></g>`;
  });
  s.innerHTML = g;
  paineis();
}

/* ---------------- cálculos ---------------- */
function eqReta(p, q) {
  if (p.x === q.x) return {txt: `x = ${f(p.x)}`, m: Infinity};
  const m = (q.y - p.y) / (q.x - p.x), n = p.y - m * p.x;
  const exato = v => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9, sinal = exato(m) && exato(n) ? '=' : '≈';
  if (m === 0) return {txt: `y = ${f(n)}`, m: 0};
  const mt = m === 1 ? '' : m === -1 ? '−' : f(m).replace('-', '−');
  return {txt: `y ${sinal} ${mt}x ${Math.abs(n) < 1e-9 ? '' : (n > 0 ? '+ ' : '− ') + f(Math.abs(n))}`.trim(), m};
}
function caminhos() {
  return G.paths.map(([a, b], i) => {
    const A = G.items.find(o => o.id === a), B = G.items.find(o => o.id === b); if (!A || !B) return null;
    const p = ctr(A), q = ctr(B);
    return {i, A, B, p, q, d: dist(p, q), med: {x: (p.x + q.x) / 2, y: (p.y + q.y) / 2}, eq: eqReta(p, q), v: {x: q.x - p.x, y: q.y - p.y}};
  }).filter(Boolean);
}
function relacoes(cs) {
  const par = [], per = [];
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
    const a = cs[i].v, b = cs[j].v;
    if (Math.abs(a.x * b.y - a.y * b.x) < 1e-9) par.push([cs[i], cs[j]]);
    else if (Math.abs(a.x * b.x + a.y * b.y) < 1e-9) per.push([cs[i], cs[j]]);
  }
  return {par, per};
}
function desafios() {
  const it = G.items, n = t => it.filter(o => o.t === t).length;
  const est = it.find(o => o.t === 'estadio'), vila = it.find(o => o.t === 'vila');
  const ar = it.filter(o => isA(o.t)), outras = ar.filter(o => o.t !== 'vila'), dec = it.length - ar.length;
  const lig = (a, b) => G.paths.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
  const cs = caminhos(), rel = relacoes(cs);
  const areaAr = ar.reduce((t, o) => t + o.w * o.h, 0) / (XM * YM);
  const gasto = it.reduce((t, o) => t + custo(o), 0);
  const mid = est && vila ? {x: (ctr(est).x + ctr(vila).x) / 2, y: (ctr(est).y + ctr(vila).y) / 2} : null;
  const pis = it.filter(o => o.t === 'piscina');
  const dEV = est && vila ? dist(ctr(est), ctr(vila)) : null;
  return [
    [!!est && !!vila, 'Coloque o Estádio e a Vila Olímpica.'],
    [outras.length >= 3, `Construa pelo menos 3 arenas além da Vila (${outras.length}/3).`],
    [!!vila && outras.length > 0 && outras.every(o => lig(vila.id, o.id)), 'Ligue a Vila Olímpica a todas as arenas com caminhos.'],
    [dEV !== null && dEV <= 120, `A Vila fica a no máximo 120 m do Estádio${dEV !== null ? ` (agora: ${f(dEV, 1)} m)` : ''}.`],
    [!!mid && it.some(o => o.t === 'pira' && Math.hypot(ctr(o).x - mid.x, ctr(o).y - mid.y) <= .75), `A pira olímpica fica no ponto médio entre o Estádio e a Vila${mid ? ` (ponto médio: (${f(mid.x)}; ${f(mid.y)}))` : ''}.`],
    [rel.par.length > 0, 'Faça dois caminhos paralelos.'],
    [rel.per.length > 0, 'Faça dois caminhos perpendiculares.'],
    [pis.some(o => Math.max(o.w, o.h) * M >= 50 && Math.min(o.w, o.h) * M >= 25), 'A piscina tem pelo menos as medidas oficiais (50 m × 25 m).'],
    [areaAr >= .15 && areaAr <= .35, `As arenas ocupam entre 15% e 35% do parque (agora: ${f(100 * areaAr, 1)}%).`],
    [n('arvore') >= 10, `Plante pelo menos 10 árvores (${n('arvore')}/10).`],
    [dec >= 20, `Use pelo menos 20 decorações (${dec}/20).`],
    [it.length > 0 && gasto <= ORCAMENTO, `Fique dentro do orçamento de ${brl(ORCAMENTO)}.`]
  ];
}

/* ---------------- painéis ---------------- */
function paineis() {
  painelPeca(); painelCam(); painelDes(); painelOrc(); apresResumo(); titulo();
  $('bUndo').disabled = !undo.length; $('bRedo').disabled = !redo.length;
}
function titulo() {
  $('titulo').textContent = G.nome || 'Parque Olímpico';
  $('subtitulo').textContent = (G.pais ? G.pais + ' · ' : '') + 'Cada quadradinho tem 10 m × 10 m.';
}
function painelPeca() {
  const o = G.items.find(p => p.id === selId), el = $('p-peca');
  if (!o) {
    const ar = G.items.filter(p => isA(p.t)), area = ar.reduce((t, p) => t + p.w * p.h * M * M, 0), tot = XM * YM * M * M;
    el.innerHTML = `<h3>Como jogar</h3><p class="nota">Escolha uma peça à esquerda e toque no mapa para colocar. Toque numa peça para mudar o tamanho, girar, dar um nome ou remover. Arraste para mudar de lugar. Use <b>Caminho</b> para ligar duas peças.</p>
      <table><tbody><tr><td>Área do parque</td><td class="n">${f(XM * M)} m × ${f(YM * M)} m = ${f(tot)} m²</td></tr>
      <tr><td>Área das arenas</td><td class="n">${f(area)} m² (${f(100 * area / tot, 1)}%)</td></tr>
      <tr><td>Arenas</td><td class="n">${ar.length}</td></tr><tr><td>Decorações</td><td class="n">${G.items.length - ar.length}</td></tr>
      <tr><td>Caminhos</td><td class="n">${G.paths.length}</td></tr></tbody></table>`;
    return;
  }
  const k = KIND[o.t], c = ctr(o);
  const lig = G.paths.filter(([a, b]) => a === o.id || b === o.id).map(([a, b]) => { const ot = G.items.find(p => p.id === (a === o.id ? b : a)); return ot ? `<tr><td>até ${esc(nm(ot))}</td><td class="n">${f(dist(c, ctr(ot)), 1)} m</td></tr>` : ''; }).join('');
  el.innerHTML = `<h3>${esc(nm(o))}</h3>
    <label style="display:block">Nome no mapa<input type="text" id="pNome" maxlength="30" value="${esc(o.nome || '')}" placeholder="${esc(k.x ? 'Escreva o nome' : k.n)}" style="width:100%"></label>
    <div class="tam"><span>Largura</span><button data-sz="w-1" aria-label="Diminuir largura">−</button><b>${o.w}</b><button data-sz="w1" aria-label="Aumentar largura">+</button><span class="nota">${f(o.w * M)} m</span></div>
    <div class="tam"><span>Comprimento</span><button data-sz="h-1" aria-label="Diminuir comprimento">−</button><b>${o.h}</b><button data-sz="h1" aria-label="Aumentar comprimento">+</button><span class="nota">${f(o.h * M)} m</span></div>
    <table><tbody><tr><td>Centro (quadradinhos)</td><td class="n">(${f(c.x)}; ${f(c.y)})</td></tr>
    <tr><td>Medidas</td><td class="n">${f(o.w * M)} m × ${f(o.h * M)} m</td></tr>
    <tr><td>Área</td><td class="n">${f(o.w * o.h * M * M)} m²</td></tr>
    <tr><td>Perímetro</td><td class="n">${f(2 * (o.w + o.h) * M)} m</td></tr>
    <tr><td>Custo</td><td class="n">${brl(custo(o))}</td></tr>${lig}</tbody></table>
    <div class="linha"><button id="pGirar">Girar</button><button id="pDup">Duplicar</button><button id="pDel">Remover</button></div>`;
  $('pNome').oninput = e => { o.nome = e.target.value.slice(0, 30); salvar(); redesenharDepois(); };
  el.querySelectorAll('[data-sz]').forEach(b => b.onclick = () => {
    const d = b.dataset.sz, dim = d[0], v = +d.slice(1), t = {...o};
    t[dim] = Math.max(1, Math.min(dim === 'w' ? XM : YM, t[dim] + v));
    if (t.x + t.w > XM) t.x = XM - t.w; if (t.y + t.h > YM) t.y = YM - t.h;
    if (t[dim] === o[dim]) return;
    if (overl(t, o.id)) { msg('Não há espaço para aumentar aqui: mova a peça antes.'); return; }
    marcar(); Object.assign(o, t); salvar(); desenhar();
  });
  $('pGirar').onclick = () => { const t = {...o, w: o.h, h: o.w}; if (t.x + t.w > XM) t.x = XM - t.w; if (t.y + t.h > YM) t.y = YM - t.h; if (overl(t, o.id)) { msg('Não há espaço para girar aqui.'); return; } marcar(); Object.assign(o, t); salvar(); desenhar(); };
  $('pDel').onclick = remover;
  $('pDup').onclick = () => {
    for (let dy = 0; dy < YM; dy++) for (let dx = 0; dx < XM; dx++) {
      const t = {...o, id: G.next, x: Math.min(XM - o.w, (o.x + dx) % XM), y: Math.min(YM - o.h, (o.y + dy) % YM)};
      if (!overl(t)) { marcar(); G.items.push(t); G.next++; selId = t.id; salvar(); desenhar(); return; }
    }
    msg('Não há espaço livre para duplicar.');
  };
}
let tRed = null;
function redesenharDepois() {
  clearTimeout(tRed);
  tRed = setTimeout(() => { const a = document.activeElement && document.activeElement.id, pos = a === 'pNome' ? $('pNome').selectionStart : null; desenhar(); if (a === 'pNome') { const i = $('pNome'); i.focus(); i.setSelectionRange(pos, pos); } }, 250);
}
function remover() {
  const o = G.items.find(p => p.id === selId); if (!o) return;
  marcar(); G.items = G.items.filter(p => p.id !== o.id); G.paths = G.paths.filter(([a, b]) => a !== o.id && b !== o.id); selId = null; salvar(); desenhar();
}
function painelCam() {
  const cs = caminhos(), rel = relacoes(cs), el = $('p-cam');
  if (!cs.length) { el.innerHTML = '<h3>Caminhos</h3><p class="nota">Use a ferramenta Caminho e toque em duas peças para ligá-las. Aqui aparecem a distância, o ponto médio e a equação da reta de cada caminho.</p>'; return; }
  const tot = cs.reduce((t, c) => t + c.d, 0);
  el.innerHTML = `<h3>Caminhos</h3><p class="nota">Coordenadas em quadradinhos, a partir do canto de baixo à esquerda. Distâncias em metros (1 quadradinho = 10 m).</p>
    <div class="cams">` +
    cs.map(c => `<div class="cam"><div class="camT"><b>${esc(nm(c.A))} → ${esc(nm(c.B))}</b><button data-rm="${c.i}" aria-label="Apagar caminho">✕</button></div>
      <table><tbody><tr><td>De → até</td><td class="n">(${f(c.p.x)}; ${f(c.p.y)}) → (${f(c.q.x)}; ${f(c.q.y)})</td></tr><tr><td>Distância</td><td class="n">${f(c.d, 1)} m</td></tr><tr><td>Ponto médio</td><td class="n">(${f(c.med.x)}; ${f(c.med.y)})</td></tr><tr><td>Equação da reta</td><td class="n">${c.eq.txt}</td></tr></tbody></table></div>`).join('') +
    `</div><p><b>Total de caminhos:</b> ${f(tot, 1)} m</p>` +
    (rel.par.length ? `<p>${rel.par.map(([a, b]) => `<span class="tag">Paralelos</span>${esc(nm(a.A))}→${esc(nm(a.B))} e ${esc(nm(b.A))}→${esc(nm(b.B))}`).join('<br>')}</p>` : '') +
    (rel.per.length ? `<p>${rel.per.map(([a, b]) => `<span class="tag">Perpendiculares</span>${esc(nm(a.A))}→${esc(nm(a.B))} e ${esc(nm(b.A))}→${esc(nm(b.B))}`).join('<br>')}</p>` : '');
  el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { marcar(); G.paths.splice(+b.dataset.rm, 1); salvar(); desenhar(); });
}
function painelDes() {
  const ds = desafios(), ok = ds.filter(d => d[0]).length;
  const med = ok === ds.length ? '🥇 Ouro! Parque completo' : ok >= 8 ? '🥈 Prata' : ok >= 4 ? '🥉 Bronze' : 'Sem medalha ainda';
  $('p-des').innerHTML = `<h3>Desafios</h3><ul class="lista">${ds.map(([v, t]) => `<li class="${v ? 'ok' : ''}"><span>${v ? '✔' : '○'}</span><span>${esc(t)}</span></li>`).join('')}</ul>
    <p class="medalha">${ok} de ${ds.length} · ${med}</p><p class="nota">Bronze: 4 desafios · Prata: 8 · Ouro: todos.</p>`;
  const b = document.querySelector('[data-aba="des"]'); b.textContent = `Desafios ${ok}/${ds.length}`;
}
function painelOrc() {
  const grupos = {};
  G.items.forEach(o => { const k = nm(o); grupos[k] = grupos[k] || {n: 0, v: 0, a: isA(o.t)}; grupos[k].n++; grupos[k].v += custo(o); });
  const gasto = G.items.reduce((t, o) => t + custo(o), 0), pct = gasto / ORCAMENTO;
  $('p-orc').innerHTML = `<h3>Orçamento</h3><p>Gasto: <b>${brl(gasto)}</b> de ${brl(ORCAMENTO)} (${f(100 * pct, 1)}%)</p>
    <div class="barra${pct > 1 ? ' estourou' : ''}"><i style="width:${Math.min(100, 100 * pct)}%"></i></div>
    <p class="nota">${pct > 1 ? 'Passou do orçamento em ' + brl(gasto - ORCAMENTO) + '. Diminua ou remova alguma arena.' : 'Sobram ' + brl(ORCAMENTO - gasto) + '.'} As arenas custam por m² de área; as decorações, por peça.</p>
    <table><thead><tr><th>Peça</th><th>Qtd.</th><th>Custo</th></tr></thead><tbody>` +
    Object.entries(grupos).sort((a, b) => b[1].v - a[1].v).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${v.n}</td><td class="n">${brl(v.v)}</td></tr>`).join('') + `</tbody></table>
    <p class="nota">Preços por m²: ${Object.keys(KIND).filter(isA).map(t => KIND[t].n.replace('Criar arena', 'arena criada') + ' R$ ' + f(KIND[t].c)).join(' · ')}.</p>`;
}
function apresResumo() {
  const ar = G.items.filter(p => isA(p.t)), area = ar.reduce((t, p) => t + p.w * p.h * M * M, 0);
  const ds = desafios(), ok = ds.filter(d => d[0]).length, cs = caminhos();
  $('resApres').innerHTML = `<div><b>${esc(G.pais || '—')}</b>País-sede</div><div><b>${ar.length}</b>Arenas</div><div><b>${f(area)} m²</b>Área das arenas</div>
    <div><b>${f(cs.reduce((t, c) => t + c.d, 0), 0)} m</b>De caminhos</div><div><b>${brl(G.items.reduce((t, o) => t + custo(o), 0))}</b>Custo total</div><div><b>${ok}/${ds.length}</b>Desafios</div>`;
}

/* ---------------- interação no mapa ---------------- */
function ponto(e) {
  const s = $('mapa'), pt = s.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
  const p = pt.matrixTransform(s.getScreenCTM().inverse());
  return {cx: (p.x - ML) / U, cy: YM - (p.y - MT) / U};
}
const pecaEm = e => { const g = e.target.closest && e.target.closest('g[data-id]'); return g ? G.items.find(o => o.id === +g.dataset.id) : null; };
$('mapa').addEventListener('pointerdown', e => {
  const {cx, cy} = ponto(e); if (cx < 0 || cy < 0 || cx > XM || cy > YM) return;
  const hit = pecaEm(e); msg('');
  if (tool === 'cam') {
    if (!hit) return;
    if (camA === null) { camA = hit.id; desenhar(); return; }
    if (camA !== hit.id && !G.paths.some(([a, b]) => (a === camA && b === hit.id) || (a === hit.id && b === camA))) { marcar(); G.paths.push([camA, hit.id]); salvar(); }
    camA = null; desenhar(); return;
  }
  if (hit) {
    selId = hit.id; drag = {id: hit.id, dx: cx - hit.x, dy: cy - hit.y, moved: false, antes: JSON.stringify(G)};
    $('mapa').setPointerCapture(e.pointerId); mostrarAba('peca'); desenhar(); return;
  }
  if (tool === 'sel') { selId = null; desenhar(); return; }
  const k = KIND[tool], o = {id: G.next, t: tool, x: Math.floor(cx - (k.w - 1) / 2), y: Math.floor(cy - (k.h - 1) / 2), w: k.w, h: k.h};
  o.x = Math.max(0, Math.min(XM - o.w, o.x)); o.y = Math.max(0, Math.min(YM - o.h, o.y));
  if (overl(o)) { msg('Esse lugar já está ocupado.'); return; }
  marcar(); G.items.push(o); G.next++; selId = o.id; salvar(); mostrarAba('peca'); desenhar();
  if (k.x) { msg('Escreva o nome da peça no quadro ao lado.'); setTimeout(() => { const i = $('pNome'); if (i) i.focus(); }, 50); }
});
$('mapa').addEventListener('pointermove', e => {
  const {cx, cy} = ponto(e);
  if (cx >= 0 && cy >= 0 && cx <= XM && cy <= YM) $('coord').textContent = `x = ${f(cx, 1)} · y = ${f(cy, 1)} quadradinhos (${f(cx * M, 0)} m; ${f(cy * M, 0)} m)`;
  if (!drag) return;
  const o = G.items.find(p => p.id === drag.id); if (!o) return;
  const t = {...o, x: Math.round(cx - drag.dx), y: Math.round(cy - drag.dy)};
  t.x = Math.max(0, Math.min(XM - t.w, t.x)); t.y = Math.max(0, Math.min(YM - t.h, t.y));
  if ((t.x !== o.x || t.y !== o.y) && !overl(t, o.id)) { o.x = t.x; o.y = t.y; drag.moved = true; desenhar(); }
});
const fimArraste = () => { if (drag && drag.moved) { undo.push(drag.antes); redo = []; salvar(); paineis(); } drag = null; };
$('mapa').addEventListener('pointerup', fimArraste);
$('mapa').addEventListener('pointercancel', fimArraste);
document.addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea') return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? refazer() : desfazer(); return; }
  const o = G.items.find(p => p.id === selId); if (!o) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remover(); return; }
  const mv = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key];
  if (mv) { e.preventDefault(); const t = {...o, x: o.x + mv[0], y: o.y + mv[1]}; if (t.x < 0 || t.y < 0 || t.x + t.w > XM || t.y + t.h > YM || overl(t, o.id)) return; marcar(); Object.assign(o, t); salvar(); desenhar(); }
});

/* ---------------- botões ---------------- */
$('palA').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) setTool(b.dataset.t); });
$('palD').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) setTool(b.dataset.t); });
$('tSel').onclick = () => setTool('sel');
$('tCam').onclick = () => setTool('cam');
$('oEixos').onchange = desenhar; $('oMed').onchange = desenhar;
function desfazer() { if (!undo.length) return; redo.push(JSON.stringify(G)); G = JSON.parse(undo.pop()); selId = null; salvar(); sincronizar(); desenhar(); }
function refazer() { if (!redo.length) return; undo.push(JSON.stringify(G)); G = JSON.parse(redo.pop()); selId = null; salvar(); sincronizar(); desenhar(); }
$('bUndo').onclick = desfazer; $('bRedo').onclick = refazer;
function mostrarAba(a) {
  aba = a;
  document.querySelectorAll('.abas button').forEach(b => b.classList.toggle('on', b.dataset.aba === a));
  ['peca', 'cam', 'des', 'orc'].forEach(n => $('p-' + n).hidden = n !== a);
}
document.querySelector('.abas').addEventListener('click', e => { const b = e.target.closest('[data-aba]'); if (b) mostrarAba(b.dataset.aba); });

function sincronizar() {
  $('pais').value = G.pais || ''; $('nome').value = G.nome || '';
  const c = cores(); $('cor1').value = c[0]; $('cor2').value = c[1]; paleta();
}
$('pais').oninput = () => { G.pais = $('pais').value.slice(0, 30); const k = FLAG[G.pais.trim()]; if (k) G.cores = k.slice(); sincronizar(); salvar(); desenhar(); };
$('cor1').oninput = $('cor2').oninput = () => { G.cores = [$('cor1').value, $('cor2').value]; salvar(); paleta(); desenhar(); };
$('nome').oninput = () => { G.nome = $('nome').value.slice(0, 40); salvar(); titulo(); };

/* ---------------- código do parque ---------------- */
const b64e = s => { const by = new TextEncoder().encode(s); let bin = ''; by.forEach(b => bin += String.fromCharCode(b)); return btoa(bin); };
const b64d = b => new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0)));
const codigo = () => 'PARQUE2:' + b64e(JSON.stringify({p: G.pais || '', c: cores(), n: G.nome || '', i: G.items.map(o => [o.t, o.x, o.y, o.w, o.h, o.nome || '', o.id]), k: G.paths}));
function lerCodigo(txt) {
  const m = String(txt).replace(/\s+/g, '').match(/PARQUE[12]:([A-Za-z0-9+/=]+)/); if (!m) throw new Error('sem código');
  const d = JSON.parse(b64d(m[1]));
  const hex = v => /^#[0-9a-fA-F]{6}$/.test(v) ? v : null, str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const items = [], ids = new Set();
  (Array.isArray(d.i) ? d.i : []).slice(0, 600).forEach(a => {
    if (!Array.isArray(a) || !KIND[a[0]]) return;
    const [t, x, y, w, h, nome, id] = a;
    const o = {id: Number.isInteger(id) ? id : items.length + 1, t, x: +x | 0, y: +y | 0, w: Math.max(1, Math.min(XM, +w | 0)), h: Math.max(1, Math.min(YM, +h | 0))};
    o.x = Math.max(0, Math.min(XM - o.w, o.x)); o.y = Math.max(0, Math.min(YM - o.h, o.y));
    if (str(nome, 30)) o.nome = str(nome, 30);
    if (ids.has(o.id)) return; ids.add(o.id); items.push(o);
  });
  const paths = (Array.isArray(d.k) ? d.k : []).filter(q => Array.isArray(q) && ids.has(q[0]) && ids.has(q[1])).map(q => [q[0], q[1]]).slice(0, 600);
  const cc = Array.isArray(d.c) && hex(d.c[0]) && hex(d.c[1]) ? [d.c[0], d.c[1]] : FLAG.Brasil.slice();
  return {pais: str(d.p, 30), cores: cc, nome: str(d.n, 40), items, paths, next: Math.max(0, ...items.map(o => o.id)) + 1};
}
const nomeArquivo = () => ('parque-' + (G.pais || 'pais') + '-' + (G.nome || 'olimpico')).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase() + '.txt';
function dialogo(modo) {
  const d = $('dlg'); $('dlgMsg').textContent = '';
  if (modo === 'salvar') {
    $('dlgT').textContent = 'Salvar o parque';
    $('dlgP').textContent = 'Copie este código e guarde (mande para o professor, por exemplo). Para continuar ou apresentar em outro computador, use “Abrir código” e cole.';
    $('dlgTxt').value = codigo(); $('dlgTxt').readOnly = true; $('dlgFile').hidden = true;
    $('dlgA').textContent = 'Copiar código'; $('dlgB').textContent = 'Baixar arquivo .txt'; $('dlgB').hidden = false;
    $('dlgA').onclick = async () => { try { await navigator.clipboard.writeText($('dlgTxt').value); $('dlgMsg').textContent = 'Código copiado.'; } catch (e) { $('dlgTxt').select(); $('dlgMsg').textContent = 'Selecione o texto e copie (Ctrl+C).'; } };
    $('dlgB').onclick = () => {
      const txt = `${G.nome || 'Parque Olímpico'} – ${G.pais || ''}\n\n${resumoTexto()}\n\nCódigo do parque:\n${codigo()}\n`;
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], {type: 'text/plain'})); a.download = nomeArquivo(); document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); $('dlgMsg').textContent = 'Arquivo baixado.';
    };
  } else {
    $('dlgT').textContent = 'Abrir um parque';
    $('dlgP').textContent = 'Cole o código (começa com PARQUE2: ou PARQUE1:) ou escolha o arquivo .txt salvo. O parque aberto substitui o da tela; use Desfazer para voltar.';
    $('dlgTxt').value = ''; $('dlgTxt').readOnly = false; $('dlgFile').hidden = false;
    $('dlgA').textContent = 'Abrir parque'; $('dlgB').hidden = true;
    $('dlgA').onclick = () => {
      try { const n = lerCodigo($('dlgTxt').value); marcar(); G = n; selId = null; camA = null; salvar(); sincronizar(); desenhar(); d.close(); msg('Parque aberto' + (G.nome ? ': ' + G.nome : '') + '.'); }
      catch (e) { $('dlgMsg').textContent = 'Código inválido. Confira se copiou o código inteiro.'; }
    };
  }
  d.showModal();
}
$('arq').onchange = e => { const fl = e.target.files[0]; if (!fl) return; fl.text().then(t => { $('dlgTxt').value = t; $('dlgMsg').textContent = 'Arquivo carregado. Toque em Abrir parque.'; }); e.target.value = ''; };
$('bSalvar').onclick = () => dialogo('salvar');
$('bAbrir').onclick = () => dialogo('abrir');
function resumoTexto() {
  const cs = caminhos(), ds = desafios();
  return 'Arenas:\n' + G.items.filter(o => isA(o.t)).map(o => { const c = ctr(o); return `- ${nm(o)}: centro (${f(c.x)}; ${f(c.y)}), ${f(o.w * M)} m × ${f(o.h * M)} m = ${f(o.w * o.h * M * M)} m², ${brl(custo(o))}`; }).join('\n') +
    '\n\nCaminhos:\n' + cs.map(c => `- ${nm(c.A)} → ${nm(c.B)}: ${f(c.d, 1)} m, ponto médio (${f(c.med.x)}; ${f(c.med.y)}), ${c.eq.txt}`).join('\n') +
    `\n\nCusto total: ${brl(G.items.reduce((t, o) => t + custo(o), 0))}\nDesafios: ${ds.filter(d => d[0]).length} de ${ds.length}`;
}

/* ---------------- modo apresentação ---------------- */
$('bApres').onclick = async () => {
  const on = !document.body.classList.contains('apres');
  document.body.classList.toggle('apres', on); $('bApres').textContent = on ? 'Sair da apresentação' : 'Modo apresentação';
  selId = null; camA = null;
  try { if (on && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); else if (!on && document.fullscreenElement) await document.exitFullscreen(); } catch (e) {}
  desenhar();
};
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('apres')) { document.body.classList.remove('apres'); $('bApres').textContent = 'Modo apresentação'; desenhar(); } });

sincronizar(); desenhar();
})();
