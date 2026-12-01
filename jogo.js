/* Parque Olímpico 3D – o jogo
   Funciona sem servidor: salva no próprio aparelho (localStorage) e por código ou arquivo. */
import * as THREE from './lib/three.min.js';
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
let XM = 30, YM = 20; const M = 10;        // malha (em quadradinhos de 10 m); o tamanho do parque é escolhido pelo aluno
const LIM = {xMin: 100, xMax: 800, yMin: 100, yMax: 600};   // limites do parque, em metros
const esc3 = () => Math.max(XM / 30, YM / 20);              // fator de escala da câmera e dos rótulos
const ORCAMENTO = 40e6;                    // R$ 40 milhões
const U = 30, ML = 38, MB = 32, MT = 12, MR = 12;  // desenho (unidades do viewBox)
const VW = ML + XM * U + MR, VH = MT + YM * U + MB;
// c = custo por m² (arenas) ou por peça de 1 quadradinho (decorações)
// h: oculta = não aparece na paleta (mantida só para abrir códigos antigos); full = decoração desenhada no tamanho todo
const KIND = {
  estadio:   {n: 'Estádio', w: 6, h: 5, a: 1, c: 3000},
  piscina:   {n: 'Piscina', w: 5, h: 3, a: 1, c: 3500},
  ginasio:   {n: 'Ginásio', w: 4, h: 3, a: 1, c: 2500},
  quadra:    {n: 'Quadra', w: 3, h: 2, a: 1, c: 800},
  futebol:   {n: 'Campo de futebol', w: 8, h: 5, a: 1, c: 600},
  velodromo: {n: 'Velódromo', w: 6, h: 4, a: 1, c: 2800},
  tenis:     {n: 'Tênis', w: 4, h: 2, a: 1, c: 900},
  praia:     {n: 'Vôlei de praia', w: 3, h: 2, a: 1, c: 500},
  skate:     {n: 'Pista de skate', w: 3, h: 3, a: 1, c: 1200},
  arco:      {n: 'Tiro com arco', w: 5, h: 2, a: 1, c: 400},
  vila:      {n: 'Vila Olímpica', w: 5, h: 4, a: 1, c: 2000},
  imprensa:  {n: 'Centro de imprensa', w: 3, h: 3, a: 1, c: 2600},
  estac:     {n: 'Estacionamento', w: 4, h: 3, a: 1, c: 300},
  arenaX:    {n: 'Arena criada', w: 3, h: 3, a: 1, x: 1, oculta: 1, c: 1500},
  arvore:    {n: 'Árvore', w: 1, h: 1, c: 2000},
  palmeira:  {n: 'Palmeira', w: 1, h: 1, c: 2500},
  arbusto:   {n: 'Arbusto', w: 1, h: 1, c: 600},
  flores:    {n: 'Flores', w: 1, h: 1, c: 1000},
  lago:      {n: 'Lago', w: 2, h: 2, full: 1, c: 30000},
  banco:     {n: 'Banco', w: 1, h: 1, c: 1500},
  lixeira:   {n: 'Lixeira', w: 1, h: 1, c: 400},
  poste:     {n: 'Poste de luz', w: 1, h: 1, c: 3000},
  bike:      {n: 'Bicicletário', w: 1, h: 1, c: 3000},
  quiosque:  {n: 'Quiosque', w: 1, h: 1, c: 15000},
  bandeira:  {n: 'Bandeira', w: 1, h: 1, c: 1000},
  fonte:     {n: 'Fonte', w: 1, h: 1, c: 50000},
  totem:     {n: 'Totem', w: 1, h: 1, c: 5000},
  telao:     {n: 'Telão', w: 2, h: 1, full: 1, c: 120000},
  aneis:     {n: 'Anéis olímpicos', w: 2, h: 1, full: 1, c: 80000},
  pira:      {n: 'Pira olímpica', w: 1, h: 1, c: 200000},
  decoX:     {n: 'Decoração criada', w: 1, h: 1, x: 1, oculta: 1, c: 5000}
};
const FLAG = {'Brasil': ['#009c3b', '#ffdf00'], 'Japão': ['#ffffff', '#bc002d'], 'França': ['#0055a4', '#ef4135'], 'Estados Unidos': ['#3c3b6e', '#b22234'], 'Austrália': ['#012169', '#e4002b'], 'Itália': ['#009246', '#ce2b37'], 'Alemanha': ['#000000', '#dd0000'], 'China': ['#de2910', '#ffde00']};
const isA = t => !!KIND[t].a;


/* ---------------- estado ---------------- */
const KEY = 'parqueOlimpico-jogo-v2';
const exemplo = () => ({pais: 'Brasil', cores: FLAG.Brasil.slice(), nome: '', items: [
  {id: 1, t: 'estadio', x: 12, y: 8, w: 6, h: 5}, {id: 2, t: 'vila', x: 2, y: 2, w: 5, h: 4},
  {id: 3, t: 'piscina', x: 22, y: 14, w: 5, h: 3}, {id: 4, t: 'arvore', x: 3, y: 15, w: 1, h: 1},
  {id: 5, t: 'arvore', x: 5, y: 15, w: 1, h: 1}, {id: 6, t: 'flores', x: 4, y: 14, w: 1, h: 1}], paths: [[2, 1], [1, 3]], next: 7});
const primeiraVez = !store.get(KEY, null);
let G = store.get(KEY, null) || exemplo();
XM = G.X || 30; YM = G.Y || 20;
let undo = [], redo = [], tool = 'sel', selId = null, selCam = null, camA = null, drag = null, aba = 'peca';
const cores = () => G.cores || FLAG[G.pais] || FLAG.Brasil;
const nm = o => o.nome || KIND[o.t].n;
const ctr = o => ({x: o.x + o.w / 2, y: o.y + o.h / 2});
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * M;
const custo = o => isA(o.t) ? o.w * o.h * M * M * KIND[o.t].c : o.w * o.h * KIND[o.t].c;
const overl = (o, ign) => G.items.some(p => p.id !== ign && o.x < p.x + p.w && o.x + o.w > p.x && o.y < p.y + p.h && o.y + o.h > p.y);
const salvar = () => store.set(KEY, G);
const marcar = () => { undo.push(JSON.stringify(G)); if (undo.length > 100) undo.shift(); redo = []; };
const msg = t => { $('msg').textContent = t || ''; };

/* ---------------- paleta ---------------- */
let icones = {};
const icone = t => icones[t] ? `<img src="${icones[t]}" alt="" width="48" height="48">` : `<span class="ic">${esc(KIND[t].n[0])}</span>`;
function paleta() {
  const mk = t => `<button class="peca${tool === t ? ' on' : ''}" data-t="${t}">${icone(t)}${esc(KIND[t].n)}<small>${isA(t) ? 'R$ ' + f(KIND[t].c) + '/m²' : brl(KIND[t].c)}</small></button>`;
  $('palA').innerHTML = Object.keys(KIND).filter(t => isA(t) && !KIND[t].oculta).map(mk).join('');
  $('palD').innerHTML = Object.keys(KIND).filter(t => !isA(t) && !KIND[t].oculta).map(mk).join('');
  $('tSel').classList.toggle('on', tool === 'sel');
  $('tCam').classList.toggle('on', tool === 'cam');
}
let palAba = 'A';
function abaPaleta(a) { palAba = a; $('palA').hidden = a !== 'A'; $('palD').hidden = a !== 'D'; $('abaA').classList.toggle('on', a === 'A'); $('abaD').classList.toggle('on', a === 'D'); $('abaA').setAttribute('aria-selected', a === 'A'); $('abaD').setAttribute('aria-selected', a === 'D'); }
$('abaA').onclick = () => abaPaleta('A'); $('abaD').onclick = () => abaPaleta('D');
function setTool(t) {
  tool = t; camA = null; paleta(); cursor();
  msg(t === 'cam' ? 'Toque em duas peças para ligar com um caminho.' : t === 'sel' ? '' : 'Toque no mapa para colocar: ' + KIND[t].n + '.');
  desenhar();
}

/* ---------------- cena 3D ---------------- */
// 1 unidade = 1 quadradinho (10 m). Mundo: x = coordenada x; z = −y (o y do plano cresce "para o fundo").
const cena = $('cena');
let luzesPoste = 0;
let R = null, S, CAM, ORTO, ray, chao, raiz, chamas = [], luzesNoite = [], luzSol, luzCeu;
const cam = {az: 0, pol: 0.7, dist: 38.5, alvo: {x: XM / 2, z: -YM / 2 + .8}, topo: false};
function ajustarCamera() { const k = esc3(); cam.dist = 38.5 * k; cam.alvo = {x: XM / 2, z: -YM / 2 + .8 * k}; }
ajustarCamera();
const ALT = {estadio: 1, piscina: .35, ginasio: 2.2, quadra: .2, vila: 2.6, arenaX: 1.2, futebol: .3, velodromo: 1, tenis: .4, praia: .7, skate: .7, arco: .8, imprensa: 2.6, estac: .5};
const mats = {};
const mat = (cor, extra = {}) => { const k = cor + JSON.stringify(extra); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial({color: cor, roughness: .85, ...extra})); };
const texCache = {};
function textoSprite(txt, {cor = '#16181b', fundo = 'rgba(255,255,255,.92)', alt = .55} = {}) {
  const k = txt + cor + fundo; let tex = texCache[k];
  if (!tex) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), fs = 44;
    x.font = `700 ${fs}px Barlow, sans-serif`; const w = Math.ceil(x.measureText(txt).width) + 36;
    c.width = w; c.height = fs + 24; x.font = `700 ${fs}px Barlow, sans-serif`;
    if (fundo) { x.fillStyle = fundo; const r = c.height / 2; x.beginPath(); x.roundRect(0, 0, w, c.height, r); x.fill(); }
    x.fillStyle = cor; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, c.height / 2 + 2);
    tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.userData = {a: w / c.height};
    texCache[k] = tex;
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, depthTest: false, transparent: true}));
  sp.scale.set(alt * tex.userData.a, alt, 1); sp.renderOrder = 10; return sp;
}
let texJanelas = null;
function janelas() {
  if (texJanelas) return texJanelas;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#9fc7e6'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) x.fillRect(8 + i * 30, 8 + j * 30, 18, 20);
  texJanelas = new THREE.CanvasTexture(c); texJanelas.wrapS = texJanelas.wrapT = THREE.RepeatWrapping; texJanelas.colorSpace = THREE.SRGBColorSpace;
  return texJanelas;
}
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; return o; };
const cil = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 20) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; return o; };
function retArred(w, d, r) {
  r = Math.min(r, w / 2, d / 2); const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + d - r);
  s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + d); s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s;
}
const placa = (shape, h, m, y) => { const g = new THREE.ExtrudeGeometry(shape, {depth: h, bevelEnabled: false, curveSegments: 18}); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.y = y; o.receiveShadow = true; o.castShadow = true; return o; };

function modelo(o, cc, icone = false) {
  const g = new THREE.Group(), W = o.w, D = o.h, t = o.t, noite = !icone && $('oNoite').checked;
  const c0 = new THREE.Color(cc[0]), c1 = new THREE.Color(cc[1]);
  if (t === 'estadio') {
    g.add(box(W, .25, D, mat('#a7adb4')));
    const e = .55, h = ALT.estadio;
    g.add(box(W, h, e, mat('#d9dde2'), 0, .25, -D / 2 + e / 2), box(W, h, e, mat('#d9dde2'), 0, .25, D / 2 - e / 2));
    g.add(box(e, h, D - 2 * e, mat('#d9dde2'), -W / 2 + e / 2, .25, 0), box(e, h, D - 2 * e, mat('#d9dde2'), W / 2 - e / 2, .25, 0));
    g.add(box(W + .02, .12, .2, mat(cc[0]), 0, .25 + h, -D / 2 + .1), box(W + .02, .12, .2, mat(cc[0]), 0, .25 + h, D / 2 - .1));
    const iw = W - 2 * e - .1, id = D - 2 * e - .1;
    g.add(placa(retArred(iw, id, Math.min(iw, id) / 2), .06, mat('#c4462f'), .25));
    const fw = iw - .9, fd = id - .9;
    if (fw > .4 && fd > .4) {
      g.add(placa(retArred(fw, fd, Math.min(fw, fd) / 2), .08, mat('#3f9b5f'), .25));
      const vert = D > W;
      g.add(box(vert ? fw * .7 : .05, .01, vert ? .05 : fd * .7, mat('#ffffff'), 0, .33, 0));
    }
  } else if (t === 'piscina') {
    g.add(box(W, .3, D, mat('#dfe6ea')));
    const ww = W - .5, wd = D - .5;
    g.add(box(ww, .05, wd, mat('#2e8bd8', {roughness: .2, metalness: .1, emissive: noite ? '#0b4a7a' : '#000000'}), 0, .27, 0));
    const longoX = W >= D, n = 8;
    for (let i = 1; i < n; i++) { const p = -0.5 + i / n; g.add(longoX ? box(ww * .96, .01, .03, mat('#ffffff'), 0, .33, p * wd) : box(.03, .01, wd * .96, mat('#ffffff'), p * ww, .33, 0)); }
  } else if (t === 'ginasio') {
    g.add(box(W - .2, 1.3, D - .2, mat('#7f94b0')));
    const longoX = W >= D, comp = (longoX ? W : D) - .2, larg = (longoX ? D : W) - .2;
    const tg = new THREE.CylinderGeometry(larg / 2, larg / 2, comp, 28, 1, false, 0, Math.PI); tg.rotateZ(Math.PI / 2); if (!longoX) tg.rotateY(Math.PI / 2);
    const teto = new THREE.Mesh(tg, mat('#c9d4e3', {side: THREE.DoubleSide})); teto.scale.y = .55;
    teto.position.y = 1.3; teto.castShadow = true; g.add(teto);
    g.add(box(.9, .9, .05, mat('#2b3442'), 0, 0, D / 2 - .09));
    g.add(box(W - .18, .1, .1, mat(cc[0]), 0, 1.2, D / 2 - .1));
  } else if (t === 'quadra') {
    g.add(box(W, .08, D, mat('#e07a2e')));
    const b = .2, lw = .04, y = .08;
    g.add(box(W - 2 * b, .01, lw, mat('#fff'), 0, y, -D / 2 + b), box(W - 2 * b, .01, lw, mat('#fff'), 0, y, D / 2 - b));
    g.add(box(lw, .01, D - 2 * b, mat('#fff'), -W / 2 + b, y, 0), box(lw, .01, D - 2 * b, mat('#fff'), W / 2 - b, y, 0));
    if (W >= D) { g.add(box(lw, .01, D - 2 * b, mat('#fff'), 0, y, 0)); [-1, 1].forEach(s => { g.add(cil(.04, .04, 1, mat('#555'), s * (W / 2 - .1), 0, 0, 8), box(.04, .3, .4, mat('#fff'), s * (W / 2 - .18), .85, 0)); }); }
    else { g.add(box(W - 2 * b, .01, lw, mat('#fff'), 0, y, 0)); [-1, 1].forEach(s => { g.add(cil(.04, .04, 1, mat('#555'), 0, 0, s * (D / 2 - .1), 8), box(.4, .3, .04, mat('#fff'), 0, .85, s * (D / 2 - .18))); }); }
  } else if (t === 'vila') {
    g.add(box(W, .1, D, mat('#6fb35a')));
    const cores = ['#f4c95d', '#ef8d6b', '#8ecae6', '#b5d99c', '#d7b8f3', '#f6a5c0'];
    const nx = Math.max(1, Math.round(W / 1.7)), nz = Math.max(1, Math.round(D / 1.7)), sx = W / nx, sz = D / nz;
    let k = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const h = 1.1 + ((o.id * 7 + i * 3 + j * 5) % 5) * .35, bw = sx * .72, bd = sz * .72;
      const tx = janelas().clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(bw * 1.5)), Math.max(1, Math.round(h * 1.5)));
      const m = new THREE.MeshStandardMaterial({color: cores[k++ % cores.length], map: tx, roughness: .8, emissive: noite ? '#ffd27a' : '#000000', emissiveMap: noite ? tx : null, emissiveIntensity: noite ? .35 : 0});
      g.add(box(bw, h, bd, m, -W / 2 + sx * (i + .5), .1, -D / 2 + sz * (j + .5)));
      g.add(box(bw * 1.02, .08, bd * 1.02, mat('#6b6f75'), -W / 2 + sx * (i + .5), .1 + h, -D / 2 + sz * (j + .5)));
    }
  } else if (t === 'futebol') {
    const listras = Math.max(2, Math.round((W >= D ? W : D) * 1.2));
    for (let i = 0; i < listras; i++) { const comp = (W >= D ? W : D) / listras, m = mat(i % 2 ? '#3f9b5f' : '#48a868'); g.add(W >= D ? box(comp, .08, D, m, -W / 2 + comp * (i + .5), 0, 0) : box(W, .08, comp, m, 0, 0, -D / 2 + comp * (i + .5))); }
    const b = .3, lw = .05, y = .08, br = mat('#ffffff');
    g.add(box(W - 2 * b, .01, lw, br, 0, y, -D / 2 + b), box(W - 2 * b, .01, lw, br, 0, y, D / 2 - b), box(lw, .01, D - 2 * b, br, -W / 2 + b, y, 0), box(lw, .01, D - 2 * b, br, W / 2 - b, y, 0));
    g.add(W >= D ? box(lw, .01, D - 2 * b, br, 0, y, 0) : box(W - 2 * b, .01, lw, br, 0, y, 0));
    const anel = new THREE.Mesh(new THREE.RingGeometry(Math.min(W, D) * .14, Math.min(W, D) * .14 + .05, 32), new THREE.MeshBasicMaterial({color: '#fff'})); anel.rotation.x = -Math.PI / 2; anel.position.y = .095; g.add(anel);
    [-1, 1].forEach(sg => {
      const gol = new THREE.Group(), lg = Math.min(W, D) * .22, h = .45;
      gol.add(box(.05, h, .05, br, 0, .08, -lg / 2), box(.05, h, .05, br, 0, .08, lg / 2), box(.05, .05, lg + .05, br, 0, .08 + h, 0));
      if (W >= D) gol.position.x = sg * (W / 2 - b); else { gol.rotation.y = Math.PI / 2; gol.position.z = sg * (D / 2 - b); }
      g.add(gol);
    });
  } else if (t === 'velodromo') {
    g.add(box(W, .2, D, mat('#a7adb4')));
    const anelForma = (w, d, e) => { const sh = retArred(w, d, Math.min(w, d) / 2), furo = retArred(w - 2 * e, d - 2 * e, Math.min(w, d) / 2 - e); sh.holes.push(furo); return sh; };
    const e = Math.min(W, D) * .2;
    g.add(placa(anelForma(W - .2, D - .2, .18), .9, mat('#d9dde2'), .2));
    g.add(placa(anelForma(W - .5, D - .5, e), .3, mat('#c9955a'), .2));
    g.add(placa(retArred(W - .5 - 2 * e, D - .5 - 2 * e, Math.min(W, D) / 2 - e), .06, mat('#3f9b5f'), .2));
    g.add(placa(anelForma(W - .5 - e * .9, D - .5 - e * .9, .05), .32, mat(cc[0]), .2));
  } else if (t === 'tenis') {
    g.add(box(W, .06, D, mat('#3f8f5f')));
    const iw = W - .5, id = D - .4; g.add(box(iw, .02, id, mat('#2c6fbb'), 0, .06, 0));
    const br = mat('#fff'), y = .08, lw = .04;
    g.add(box(iw, .01, lw, br, 0, y, -id / 2), box(iw, .01, lw, br, 0, y, id / 2), box(lw, .01, id, br, -iw / 2, y, 0), box(lw, .01, id, br, iw / 2, y, 0));
    if (W >= D) { g.add(box(.03, .3, id + .3, mat('#e9edf0', {transparent: true, opacity: .85}), 0, .06, 0), cil(.03, .03, .35, mat('#444'), 0, 0, -id / 2 - .15, 8), cil(.03, .03, .35, mat('#444'), 0, 0, id / 2 + .15, 8)); }
    else { g.add(box(iw + .3, .3, .03, mat('#e9edf0', {transparent: true, opacity: .85}), 0, .06, 0), cil(.03, .03, .35, mat('#444'), -iw / 2 - .15, 0, 0, 8), cil(.03, .03, .35, mat('#444'), iw / 2 + .15, 0, 0, 8)); }
  } else if (t === 'praia') {
    g.add(box(W, .1, D, mat('#e8d39a')));
    const br = mat('#2c6fbb'), lw = .05, y = .1, iw = W - .4, id = D - .4;
    g.add(box(iw, .01, lw, br, 0, y, -id / 2), box(iw, .01, lw, br, 0, y, id / 2), box(lw, .01, id, br, -iw / 2, y, 0), box(lw, .01, id, br, iw / 2, y, 0));
    const longoX = W >= D, comp = longoX ? id + .3 : iw + .3;
    const rede = new THREE.Group(); rede.add(box(.04, .9, .04, mat('#555'), 0, .1, -comp / 2), box(.04, .9, .04, mat('#555'), 0, .1, comp / 2), box(.02, .25, comp, mat('#f2f2f2', {transparent: true, opacity: .8}), 0, .72, 0));
    if (!longoX) rede.rotation.y = Math.PI / 2; g.add(rede);
    const bola = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 8), mat('#f6c445')); bola.position.set(W * .2, .18, D * .1); bola.castShadow = true; g.add(bola);
  } else if (t === 'skate') {
    g.add(box(W, .12, D, mat('#b9bcc0')));
    const cz = mat('#9fa3a8'), rampa = (w, h, d) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(d, 0); sh.quadraticCurveTo(d * .15, 0, 0, h); sh.lineTo(0, 0); const gg = new THREE.ExtrudeGeometry(sh, {depth: w, bevelEnabled: false, curveSegments: 12}); const m = new THREE.Mesh(gg, cz); m.castShadow = m.receiveShadow = true; return m; };
    const r1 = rampa(D - .3, .7, 1); r1.rotation.y = Math.PI / 2; r1.position.set(-W / 2 + .1, .12, D / 2 - .15); g.add(r1);
    const r2 = rampa(D - .3, .7, 1); r2.rotation.y = -Math.PI / 2; r2.position.set(W / 2 - .1, .12, -D / 2 + .15); g.add(r2);
    g.add(box(.9, .25, .6, cz, 0, .12, 0), box(1.2, .04, .05, mat(cc[0]), 0, .45, 0), box(.04, .3, .04, mat('#555'), -.5, .12, 0), box(.04, .3, .04, mat('#555'), .5, .12, 0));
  } else if (t === 'arco') {
    g.add(box(W, .06, D, mat('#5fae5a')));
    const longoX = W >= D, n = Math.max(2, Math.round((longoX ? D : W) / .8));
    for (let i = 0; i < n; i++) {
      const alvo = new THREE.Group(), cores = ['#ffffff', '#222222', '#2c6fbb', '#d43b2f', '#f6c445'];
      cores.forEach((cl, k) => { const dsc = new THREE.Mesh(new THREE.CylinderGeometry(.3 - k * .055, .3 - k * .055, .04 + k * .01, 24), mat(cl)); dsc.rotation.x = Math.PI / 2; alvo.add(dsc); });
      alvo.add(box(.05, .45, .05, mat('#7a4e2d'), 0, -.45, -.06)); alvo.position.y = .5;
      const p = -((longoX ? D : W) / 2) + ((longoX ? D : W) / n) * (i + .5);
      if (longoX) { alvo.rotation.y = -Math.PI / 2; alvo.position.set(W / 2 - .3, .5, p); } else alvo.position.set(p, .5, -D / 2 + .3);
      alvo.traverse(m => { if (m.isMesh) m.castShadow = true; }); g.add(alvo);
    }
    g.add(longoX ? box(.05, .01, D - .2, mat('#fff'), -W / 2 + .4, .06, 0) : box(W - .2, .01, .05, mat('#fff'), 0, .06, D / 2 - .4));
  } else if (t === 'imprensa') {
    const h = 2.2, vidro = new THREE.MeshStandardMaterial({color: '#7fb3d9', roughness: .15, metalness: .3, emissive: noite ? '#ffd27a' : '#000000', emissiveIntensity: noite ? .25 : 0});
    g.add(box(W - .2, .2, D - .2, mat('#d9dde2')), box(W - .5, h, D - .5, vidro, 0, .2, 0));
    for (let k = 1; k < 4; k++) g.add(box(W - .45, .06, D - .45, mat('#eef1f3'), 0, .2 + k * h / 4, 0));
    g.add(box(W - .3, .12, D - .3, mat('#5d646b'), 0, .2 + h, 0));
    const ant = new THREE.Mesh(new THREE.SphereGeometry(.35, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#f2f2f2', {side: THREE.DoubleSide})); ant.rotation.x = -Math.PI * .65; ant.position.set(W / 4, .2 + h + .5, -D / 6); g.add(ant, cil(.03, .03, .45, mat('#666'), W / 4, .2 + h, -D / 6, 8));
    g.add(box(W - .3, .2, .06, mat(cc[0]), 0, .2 + h - .3, D / 2 - .23));
  } else if (t === 'estac') {
    g.add(box(W, .06, D, mat('#4b5056')));
    const br = mat('#ffffff'), carros = ['#c43d2b', '#2c6fbb', '#f6c445', '#eeeeee', '#2f8f4e', '#333333'];
    const longoX = W >= D, n = Math.max(2, Math.floor((longoX ? W : D) / .7));
    for (let i = 0; i <= n; i++) { const p = -((longoX ? W : D) / 2) + ((longoX ? W : D) / n) * i; g.add(longoX ? box(.04, .01, D * .35, br, p, .06, -D / 2 + D * .2) : box(W * .35, .01, .04, br, -W / 2 + W * .2, .06, p)); g.add(longoX ? box(.04, .01, D * .35, br, p, .06, D / 2 - D * .2) : box(W * .35, .01, .04, br, W / 2 - W * .2, .06, p)); }
    for (let i = 0; i < n; i++) { if ((i * 7 + o.id) % 3 === 0) continue; const p = -((longoX ? W : D) / 2) + ((longoX ? W : D) / n) * (i + .5), cl = mat(carros[(i + o.id) % carros.length]);
      [-1, 1].forEach(sg => { if ((i + sg + o.id) % 4 === 0) return; const car = new THREE.Group(); car.add(box(.4, .16, .62, cl, 0, .06, 0), box(.34, .12, .32, mat('#bcd6ea'), 0, .22, -.02)); if (!longoX) car.rotation.y = Math.PI / 2;
        car.position.set(longoX ? p : sg * (W / 2 - W * .2), 0, longoX ? sg * (D / 2 - D * .2) : p); car.traverse(m => { if (m.isMesh) m.castShadow = true; }); g.add(car); }); }
  } else if (t === 'lago') {
    g.add(placa(retArred(W - .1, D - .1, Math.min(W, D) * .45), .12, mat('#a9a196'), 0));
    g.add(placa(retArred(W - .4, D - .4, Math.min(W, D) * .4), .05, mat('#3d8fd1', {roughness: .15, metalness: .1, emissive: noite ? '#0b3a66' : '#000000'}), .1));
    [[.25, .2], [-.2, -.15]].forEach(([x, z]) => { const v = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .02, 12), mat('#4f9a44')); v.position.set(x * W, .17, z * D); g.add(v); });
  } else if (t === 'telao') {
    const longoX = W >= D, L = (longoX ? W : D) - .2, tel = new THREE.Group();
    tel.add(box(.12, 1.4, .12, mat('#555'), -L / 2 + .2, 0, 0), box(.12, 1.4, .12, mat('#555'), L / 2 - .2, 0, 0));
    tel.add(box(L, .95, .14, mat('#22272c'), 0, 1.2, 0));
    const tela = box(L - .14, .8, .02, new THREE.MeshStandardMaterial({color: cc[0], emissive: cc[0], emissiveIntensity: noite ? 1 : .45}), 0, 1.27, .075);
    tel.add(tela, box((L - .14) * .5, .16, .025, new THREE.MeshStandardMaterial({color: cc[1], emissive: cc[1], emissiveIntensity: noite ? 1 : .5}), 0, 1.6, .08));
    if (!longoX) tel.rotation.y = Math.PI / 2; g.add(tel);
  } else if (t === 'aneis') {
    const longoX = W >= D, L = (longoX ? W : D), an = new THREE.Group(), r = Math.min(L / 6.4, .5), e = r * .14;
    const cores = ['#0085c7', '#222222', '#df0024', '#f4c300', '#009f3d'];
    const pos = [[-2.2, 0], [0, 0], [2.2, 0], [-1.1, -1], [1.1, -1]];
    pos.forEach(([x, y], i) => { const tor = new THREE.Mesh(new THREE.TorusGeometry(r, e, 10, 36), mat(cores[i], {metalness: .3, roughness: .4})); tor.position.set(x * r, 1.3 + y * r, (i % 2) * .05); tor.castShadow = true; an.add(tor); });
    an.add(box(L * .7, .25, .5, mat('#d9dde2'), 0, 0, 0), box(.12, .9, .12, mat('#9aa0a6'), 0, .25, 0));
    if (!longoX) an.rotation.y = Math.PI / 2; g.add(an);
  } else if (t === 'arenaX') {
    const m = box(W - .1, ALT.arenaX, D - .1, mat('#f7f7f4')); g.add(m);
    const ed = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({color: '#555'})); ed.position.copy(m.position); g.add(ed);
    g.add(box(W - .1, .08, .14, mat(cc[0]), 0, ALT.arenaX, D / 2 - .12));
  } else {
    // decorações: modelo de 1 quadradinho, ampliado conforme o tamanho
    const d = new THREE.Group(), s = Math.min(W, D);
    if (t === 'arvore') {
      const v = .85 + (o.id % 4) * .1;
      d.add(cil(.07, .1, .6 * v, mat('#7a4e2d'), 0, 0, 0, 8));
      const copa = new THREE.Mesh(new THREE.IcosahedronGeometry(.38 * v, 0), mat(o.id % 3 ? '#2f8f4e' : '#3fa35f', {flatShading: true}));
      copa.position.y = .75 * v; copa.castShadow = true; d.add(copa);
    } else if (t === 'flores') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(.36, .38, .06, 16), mat('#4f8f3a')); base.position.y = .03; base.receiveShadow = true; d.add(base);
      [[.15, .1, '#e84a5f'], [-.14, .12, '#f6c445'], [0, -.16, '#b56fd1'], [-.18, -.12, '#f6c445'], [.18, -.1, '#e84a5f'], [0, .02, '#ffffff']].forEach(([x, z, cl]) => {
        const f = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), mat(cl)); f.position.set(x, .13, z); d.add(f);
      });
    } else if (t === 'banco') {
      d.add(box(.7, .06, .22, mat('#a86b3c'), 0, .25, 0), box(.7, .2, .05, mat('#8b5530'), 0, .3, -.1));
      d.add(box(.05, .25, .2, mat('#555'), -.3, 0, 0), box(.05, .25, .2, mat('#555'), .3, 0, 0));
    } else if (t === 'poste') {
      d.add(cil(.03, .045, 1.6, mat('#444'), 0, 0, 0, 8));
      const l = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), new THREE.MeshStandardMaterial({color: '#ffe27a', emissive: '#ffd23f', emissiveIntensity: noite ? 2.2 : .4})); l.position.y = 1.65; d.add(l);
      if (noite && luzesPoste++ < 8) { const pl = new THREE.PointLight('#ffd98a', 4, 5, 1.6); pl.position.y = 1.5; d.add(pl); }
    } else if (t === 'bandeira') {
      d.add(cil(.025, .03, 1.8, mat('#666'), 0, 0, 0, 8));
      const pano = new THREE.Group(); pano.position.set(.32, 1.45, 0);
      pano.add(box(.6, .36, .02, mat(cc[0]), 0, 0, 0), box(.6, .12, .025, mat(cc[1]), 0, .12, 0));
      d.add(pano); chamas.push({o: pano, tipo: 'pano', fase: o.id});
    } else if (t === 'fonte') {
      d.add(cil(.42, .45, .18, mat('#b8c4cc'), 0, 0, 0, 24));
      d.add(cil(.36, .36, .02, mat('#4aa8e0', {roughness: .2, emissive: noite ? '#0b4a7a' : '#000000'}), 0, .17, 0, 24));
      d.add(cil(.06, .08, .35, mat('#b8c4cc'), 0, .18, 0, 10));
      const jato = new THREE.Mesh(new THREE.ConeGeometry(.12, .45, 12), new THREE.MeshStandardMaterial({color: '#bfe6ff', transparent: true, opacity: .7, emissive: '#7fc8ff', emissiveIntensity: .3}));
      jato.position.y = .75; jato.rotation.x = Math.PI; d.add(jato);
    } else if (t === 'pira') {
      d.add(cil(.3, .36, .3, mat('#8a8f96'), 0, 0, 0, 12), cil(.08, .1, .55, mat('#9a7b2f'), 0, .3, 0, 10), cil(.32, .1, .22, mat('#b8902f', {metalness: .5, roughness: .4}), 0, .85, 0, 16));
      const fogo = new THREE.Group(); fogo.position.y = 1.07;
      const f1 = new THREE.Mesh(new THREE.ConeGeometry(.22, .55, 10), new THREE.MeshStandardMaterial({color: '#ff8a1f', emissive: '#ff6a00', emissiveIntensity: 1.6})); f1.position.y = .27;
      const f2 = new THREE.Mesh(new THREE.ConeGeometry(.12, .36, 10), new THREE.MeshStandardMaterial({color: '#ffd23f', emissive: '#ffcc00', emissiveIntensity: 2})); f2.position.y = .2;
      fogo.add(f1, f2); d.add(fogo); chamas.push({o: fogo, tipo: 'fogo', fase: o.id});
      if (noite) { const pl = new THREE.PointLight('#ff9a3c', 6, 7, 1.6); pl.position.y = 1.4; d.add(pl); }
    } else if (t === 'totem') {
      d.add(box(.32, 1.2, .32, mat(cc[0])), box(.34, .1, .34, mat(cc[1]), 0, 1.2, 0));
      const est = new THREE.Mesh(new THREE.OctahedronGeometry(.13), new THREE.MeshStandardMaterial({color: cc[1], emissive: cc[1], emissiveIntensity: noite ? .8 : .15})); est.position.y = 1.48; d.add(est);
      chamas.push({o: est, tipo: 'gira', fase: o.id});
    } else if (t === 'palmeira') {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(.05, .09, 1.3, 8), mat('#8a6a43')); tr.position.set(.05, .65, 0); tr.rotation.z = -.08; tr.castShadow = true; d.add(tr);
      for (let k = 0; k < 7; k++) { const fo = new THREE.Mesh(new THREE.ConeGeometry(.09, .75, 4), mat('#3a9a4e', {flatShading: true})); fo.position.set(.1 + Math.cos(k / 7 * 6.28) * .28, 1.25, Math.sin(k / 7 * 6.28) * .28); fo.rotation.set(Math.sin(k / 7 * 6.28) * 1.2, 0, -Math.cos(k / 7 * 6.28) * 1.2); fo.castShadow = true; d.add(fo); }
    } else if (t === 'arbusto') {
      [[0, 0, .26], [.18, .1, .18], [-.17, -.08, .2]].forEach(([x, z, r]) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat('#3d8f3f', {flatShading: true})); b.position.set(x, r * .8, z); b.castShadow = true; d.add(b); });
    } else if (t === 'lixeira') {
      d.add(cil(.13, .11, .4, mat('#2f8f4e'), 0, 0, 0, 14), cil(.15, .15, .05, mat('#246f3c'), 0, .4, 0, 14));
    } else if (t === 'bike') {
      d.add(box(.7, .04, .04, mat('#777'), 0, .32, 0), box(.04, .32, .04, mat('#777'), -.32, 0, 0), box(.04, .32, .04, mat('#777'), .32, 0, 0));
      [-.15, .15].forEach(x => { [-.13, .13].forEach(z => { const rd = new THREE.Mesh(new THREE.TorusGeometry(.12, .015, 6, 16), mat('#222')); rd.position.set(x, .14, z); d.add(rd); }); d.add(box(.03, .03, .26, mat(cc[0]), x, .25, 0)); });
    } else if (t === 'quiosque') {
      d.add(box(.62, .55, .5, mat('#f3efe6')), box(.66, .06, .54, mat('#8b5530'), 0, .3, 0));
      for (let k = 0; k < 4; k++) d.add(box(.18, .06, .62, mat(k % 2 ? cc[1] : cc[0]), -.27 + k * .18, .62, .05));
      d.add(box(.1, .14, .1, mat('#e84a5f'), .15, .36, .1));
    } else if (t === 'decoX') {
      const m = box(.8, .6, .8, mat('#f7f7f4')); d.add(m);
      const ed = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({color: '#555'})); ed.position.copy(m.position); d.add(ed);
    }
    d.scale.setScalar(s); g.add(d);
    if (t === 'decoX') { const sp = textoSprite(nm(o), {alt: .6}); sp.position.y = .6 * s + .45; g.add(sp); }
  }
  return g;
}

const passo = () => 5 * Math.ceil(esc3());
function construirCena() {
  S = new THREE.Scene();
  CAM = new THREE.PerspectiveCamera(38, 1, .1, 400);
  ORTO = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 200);
  ray = new THREE.Raycaster();
  luzCeu = new THREE.HemisphereLight('#ffffff', '#6d8f5a', 1.1); S.add(luzCeu);
  luzSol = new THREE.DirectionalLight('#fff4e0', 2.2);
  const k = esc3(), ext = Math.max(XM, YM) * .8;
  luzSol.position.set(XM / 2 - 14 * k, 30 * k, -YM / 2 + 18 * k); luzSol.target.position.set(XM / 2, 0, -YM / 2);
  luzSol.castShadow = true; luzSol.shadow.mapSize.set(2048, 2048);
  Object.assign(luzSol.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 80 * k}); luzSol.shadow.camera.updateProjectionMatrix(); luzSol.shadow.bias = -.0006;
  S.add(luzSol, luzSol.target);
  // terreno
  const fora = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), mat('#b7bbb6')); fora.rotation.x = -Math.PI / 2; fora.position.set(XM / 2, -.02, -YM / 2); fora.receiveShadow = true; S.add(fora);
  chao = new THREE.Mesh(new THREE.PlaneGeometry(XM, YM), mat('#a6d98b')); chao.rotation.x = -Math.PI / 2; chao.position.set(XM / 2, 0, -YM / 2); chao.receiveShadow = true; S.add(chao);
  const pts = [];
  for (let i = 0; i <= XM; i++) pts.push(i, .005, 0, i, .005, -YM);
  for (let j = 0; j <= YM; j++) pts.push(0, .005, -j, XM, .005, -j);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  S.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({color: '#ffffff', transparent: true, opacity: .45})));
  const p5 = [];
  const pp = passo();
  for (let i = 0; i <= XM; i += pp) p5.push(i, .008, 0, i, .008, -YM);
  for (let j = 0; j <= YM; j += pp) p5.push(0, .008, -j, XM, .008, -j);
  const g5 = new THREE.BufferGeometry(); g5.setAttribute('position', new THREE.Float32BufferAttribute(p5, 3));
  S.add(new THREE.LineSegments(g5, new THREE.LineBasicMaterial({color: '#ffffff', transparent: true, opacity: .9})));
  cidade();
  raiz = new THREE.Group(); S.add(raiz);
}


/* cidade em volta do parque: muro, rua, calçada e prédios (só cenário) */
let janelasCidade = [];
function cidade() {
  let sem = 7; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const muro = mat('#e6dccb'), topo = mat('#c9bba3'), H = .7, E = .3;
  // muro com portão na frente
  const porta = [XM / 2 - 2, XM / 2 + 2];
  S.add(box(porta[0] + E, H, E, muro, (porta[0] - E) / 2, 0, E / 2), box(XM - porta[1] + E, H, E, muro, (porta[1] + XM + E) / 2, 0, E / 2));
  S.add(box(XM + 2 * E, H, E, muro, XM / 2, 0, -YM - E / 2), box(E, H, YM, muro, -E / 2, 0, -YM / 2), box(E, H, YM, muro, XM + E / 2, 0, -YM / 2));
  [[XM / 2, E / 2, XM + 2 * E, E], [XM / 2, -YM - E / 2, XM + 2 * E, E]].forEach(([x, z, w, d], i) => { if (i === 0) { S.add(box(porta[0] + E, .08, E + .06, topo, (porta[0] - E) / 2, H, E / 2), box(XM - porta[1] + E, .08, E + .06, topo, (porta[1] + XM + E) / 2, H, E / 2)); } else S.add(box(w, .08, d + .06, topo, x, H, z)); });
  S.add(box(E + .06, .08, YM, topo, -E / 2, H, -YM / 2), box(E + .06, .08, YM, topo, XM + E / 2, H, -YM / 2));
  // calçada e rua em volta
  const cal = mat('#d6d2c8'), rua = mat('#4a4f55'), faixa = mat('#f2f2f2');
  const anel = (m, d0, d1, y) => { const w = XM + 2 * d1, d = YM + 2 * d1, e = d1 - d0;
    [[XM / 2, d1 - e / 2, w, e], [XM / 2, -YM - d1 + e / 2, w, e]].forEach(([x, z, ww, dd]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(ww, .02, dd), m); p.position.set(x, y, z); p.receiveShadow = true; S.add(p); });
    [[-d1 + e / 2], [XM + d1 - e / 2]].forEach(([x]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(e, .02, YM + 2 * d0), m); p.position.set(x, y, -YM / 2); p.receiveShadow = true; S.add(p); }); };
  anel(cal, .3, 1.5, .0); anel(rua, 1.5, 4.5, -.005); anel(cal, 4.5, 6, .0);
  for (let x = -4; x <= XM + 4; x += 2) { S.add(box(1, .01, .1, faixa, x, .01, 3)); S.add(box(1, .01, .1, faixa, x, .01, -YM - 3)); }
  for (let z = -YM - 3; z <= 3; z += 2) { S.add(box(.1, .01, 1, faixa, -3, .01, z)); S.add(box(.1, .01, 1, faixa, XM + 3, .01, z)); }
  // árvores da calçada
  const copa = mat('#3d8f4a', {flatShading: true}), tronco = mat('#7a4e2d');
  const arv = (x, z) => { S.add(cil(.06, .08, .5, tronco, x, 0, z, 6)); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(.45, 0), copa); c.position.set(x, .85, z); c.castShadow = true; S.add(c); };
  for (let x = -1; x <= XM + 1; x += 3) { if (x < porta[0] - 1 || x > porta[1] + 1) arv(x, .9); arv(x, -YM - .9); }
  for (let z = -YM; z <= 0; z += 3) { arv(-.9, z); arv(XM + .9, z); }
  // prédios
  janelasCidade = [];
  const cores = ['#d9d4c7', '#c7cfd6', '#e7d3b5', '#b9c6d3', '#d8c3c0', '#c3d3c1', '#9fb3c8', '#e0e0dc'];
  const predio = (x, z, w, d, h) => {
    const tx = janelas().clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(w * 1.2)), Math.max(1, Math.round(h * 1.2)));
    const m = new THREE.MeshStandardMaterial({color: cores[Math.floor(rnd() * cores.length)], map: tx, roughness: .85, emissiveMap: tx, emissive: '#000000'});
    janelasCidade.push(m);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, h / 2, z); S.add(b);
    const t = new THREE.Mesh(new THREE.BoxGeometry(w + .1, .15, d + .1), mat('#6b6f75')); t.position.set(x, h + .07, z); S.add(t);
    if (rnd() < .25) S.add(cil(.03, .03, 1.2, mat('#888'), x + w * .2, h, z, 6));
  };
  const quadra = (x0, x1, z0, z1, hMin, hMax) => {
    for (let x = x0; x < x1;) { const w = 2 + rnd() * 2.5; for (let z = z0; z > z1;) { const d = 2 + rnd() * 2.5, h = hMin + rnd() * (hMax - hMin); predio(x + w / 2, z - d / 2, w * .85, d * .85, h); z -= d + .4; } x += w + .4; }
  };
  quadra(-22, XM + 22, -YM - 6.5, -YM - 30, 2.5, 11);           // fundo
  quadra(-22, -6.5, 6, -YM - 6.5, 2, 8);                        // esquerda
  quadra(XM + 6.5, XM + 22, 6, -YM - 6.5, 2, 8);                 // direita
}
function reconstruir() {
  if (!R) return;
  S.traverse(n => { if (n.geometry) n.geometry.dispose(); }); janelasCidade.forEach(m => { if (m.map) m.map.dispose(); });
  construirCena(); ajustarCamera(); redimensionar();
}
function conferirTamanho() { const x = G.X || 30, y = G.Y || 20; if (x !== XM || y !== YM) { XM = x; YM = y; reconstruir(); } }
function aplicarTamanho(lm, cm) {
  if (!isFinite(lm) || !isFinite(cm)) { msg('Digite a largura e o comprimento do parque em metros.'); return; }
  const r10 = v => Math.round(v / 10) * 10;
  const L = Math.max(LIM.xMin, Math.min(LIM.xMax, r10(lm))), C = Math.max(LIM.yMin, Math.min(LIM.yMax, r10(cm)));
  const fora = G.items.filter(o => o.x + o.w > L / M + 1e-9 || o.y + o.h > C / M + 1e-9);
  if (fora.length) { msg(`Não cabe: ${fora.slice(0, 3).map(nm).join(', ')}${fora.length > 3 ? '…' : ''} ficaria fora do parque. Mova ou diminua essas peças antes.`); paineis(); return; }
  if (L === XM * M && C === YM * M) { paineis(); return; }
  marcar(); G.X = L / M; G.Y = C / M; salvar(); conferirTamanho(); sincronizar(); desenhar();
  msg(`Parque com ${f(L)} m × ${f(C)} m.` + (L !== lm || C !== cm ? ' As medidas foram ajustadas para múltiplos de 10 m, dentro dos limites.' : ''));
}
function iniciar3D() {
  try {
    R = new THREE.WebGLRenderer({antialias: true});
  } catch (e) {
    $('carregando').textContent = 'Este navegador não conseguiu abrir o 3D. Tente atualizar o navegador ou usar outro computador.'; return false;
  }
  R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  cena.appendChild(R.domElement);
  construirCena(); redimensionar(); $('carregando').hidden = true;
  new ResizeObserver(redimensionar).observe(cena);
  const loop = t => { animar(t / 1000); R.render(S, ativa()); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  return true;
}
function redimensionar() {
  if (!R) return; const w = cena.clientWidth, h = cena.clientHeight; if (!w || !h) return;
  R.setSize(w, h, false); CAM.aspect = w / h; CAM.updateProjectionMatrix(); posCamera();
}
const ativa = () => cam.topo ? ORTO : CAM;
function posCamera() {
  if (luzSol) luzSol.castShadow = !cam.topo;
  if (cam.topo) {
    const asp = CAM.aspect, k = cam.dist / 44, mw = (XM + 4) / 2 * k, mh = (YM + 4) / 2 * k;
    let hw = mw, hh = mw / asp; if (hh < mh) { hh = mh; hw = mh * asp; }
    Object.assign(ORTO, {left: -hw, right: hw, top: hh, bottom: -hh}); ORTO.updateProjectionMatrix();
    ORTO.position.set(cam.alvo.x - .5, 60, cam.alvo.z + .3); ORTO.up.set(0, 0, -1); ORTO.lookAt(cam.alvo.x - .5, 0, cam.alvo.z + .3); return;
  }
  const pol = cam.pol, az = cam.az;
  const d = cam.dist * Math.max(1, 1.3 / CAM.aspect) * (document.body.classList.contains('apres') ? .85 : 1);
  CAM.position.set(cam.alvo.x + d * Math.sin(pol) * Math.sin(az), d * Math.cos(pol), cam.alvo.z + d * Math.sin(pol) * Math.cos(az));
  CAM.up.set(0, 1, 0); if (cam.topo) CAM.up.set(0, 0, -1);
  CAM.lookAt(cam.alvo.x, 0, cam.alvo.z);
}
function animar(t) {
  chamas.forEach(c => {
    if (c.tipo === 'fogo') { const k = 1 + .12 * Math.sin(t * 9 + c.fase) + .06 * Math.sin(t * 23 + c.fase * 2); c.o.scale.set(1 / k * 1.05, k, 1 / k * 1.05); }
    else if (c.tipo === 'pano') c.o.rotation.y = .18 * Math.sin(t * 2.4 + c.fase);
    else if (c.tipo === 'gira') c.o.rotation.y = t * 1.4 + c.fase;
  });
}
function limpar(obj) { obj.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material && n.material.map && !Object.values(texCache).includes(n.material.map) && n.material.map !== texJanelas) n.material.map.dispose(); }); }

function desenhar() {
  if (R) desenhar3D();
  paineis();
}
/* portão de entrada (na frente do parque, com o nome do parque) */
function placaTexto(txt, fundo, cor) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = fundo; x.fillRect(0, 0, 1024, 128); x.strokeStyle = '#e0a91b'; x.lineWidth = 10; x.strokeRect(5, 5, 1014, 118);
  let fs = 72; x.font = `700 ${fs}px "Barlow Condensed", Barlow, sans-serif`; while (x.measureText(txt).width > 940 && fs > 30) { fs -= 4; x.font = `700 ${fs}px "Barlow Condensed", Barlow, sans-serif`; }
  x.fillStyle = cor; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 512, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function portal(cc, noite) {
  const p0 = XM / 2 - 2, p1 = XM / 2 + 2, z = .15, H = 2.5, g = new THREE.Group();
  const pedra = mat('#f3efe6'), ouro = mat('#d9a520', {metalness: .5, roughness: .35});
  [p0 - .2, p1 + .2].forEach(x => {
    g.add(box(.9, .2, .9, mat('#cfc6b4'), x, 0, z), box(.7, H, .7, pedra, x, .2, z), box(.86, .14, .86, ouro, x, H + .2, z));
    g.add(box(.5, 1.3, .03, mat(cc[0]), x, .75, z + .37), box(.5, .3, .035, mat(cc[1]), x, 1.3, z + .37));
    const luz = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 10), new THREE.MeshStandardMaterial({color: '#fff3c4', emissive: '#ffd25a', emissiveIntensity: noite ? 2.4 : .5})); luz.position.set(x, H + .5, z); g.add(luz);
    if (noite) { const pl = new THREE.PointLight('#ffd98a', 5, 6, 1.6); pl.position.set(x, H + .4, z + .6); g.add(pl); }
  });
  const larg = p1 - p0 + 1.3;
  g.add(box(larg, .55, .5, mat('#c43d2b'), XM / 2, H - .1, z), box(larg + .1, .08, .56, ouro, XM / 2, H + .45, z), box(larg + .1, .08, .56, ouro, XM / 2, H - .15, z));
  const tex = placaTexto((G.nome || 'Parque Olímpico').toUpperCase(), '#c43d2b', '#ffffff');
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(larg - .3, (larg - .3) / 8), new THREE.MeshBasicMaterial({map: tex})); placa.position.set(XM / 2, H + .175, z + .26); g.add(placa);
  const cores = ['#0085c7', '#222222', '#df0024', '#f4c300', '#009f3d'], r = .17;
  [[-2.2, 0], [0, 0], [2.2, 0], [-1.1, -1], [1.1, -1]].forEach(([x, y], i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, .03, 8, 28), mat(cores[i], {metalness: .3, roughness: .4})); t.position.set(XM / 2 + x * r, H + .9 + y * r, z + (i % 2) * .03); g.add(t); });
  g.add(box(.08, .35, .08, ouro, XM / 2, H + .45, z));
  const piso = new THREE.Mesh(new THREE.BoxGeometry(p1 - p0, .03, 1.4), mat('#e8dcc2')); piso.position.set(XM / 2, .015, .85); piso.receiveShadow = true; g.add(piso);
  for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(p1 - p0, .035, .06), mat('#cdbf9f')); f.position.set(XM / 2, .02, .3 + k * .37); g.add(f); }
  g.traverse(m => { if (m.isMesh && m !== placa) m.castShadow = true; });
  raiz.add(g);
}
function desenhar3D() {
  const cc = cores(), noite = $('oNoite').checked, eixos = $('oEixos').checked, med = $('oMed').checked, nomes = $('oNomes').checked;
  limpar(raiz); S.remove(raiz); raiz = new THREE.Group(); S.add(raiz); chamas = []; luzesPoste = 0;
  // dia e noite
  S.background = new THREE.Color(noite ? '#0f1830' : '#bfe3f5');
  S.fog = new THREE.Fog(noite ? '#0f1830' : '#bfe3f5', 55 * esc3(), 125 * esc3());
  const k = esc3(), pp = passo();
  janelasCidade.forEach(m => { m.emissive.set(noite ? '#ffd27a' : '#000000'); m.emissiveIntensity = noite ? .55 : 0; });
  luzSol.intensity = noite ? .25 : 2.2; luzCeu.intensity = noite ? .35 : 1.1; luzCeu.color.set(noite ? '#9fb4ff' : '#ffffff');
  // eixos
  if (eixos) {
    for (let i = 0; i <= XM; i += pp) { const s = textoSprite(String(i), {alt: .8 * k}); s.position.set(i, .05, .85 * k); raiz.add(s); }
    for (let j = pp; j <= YM; j += pp) { const s = textoSprite(String(j), {alt: .8 * k}); s.position.set(-.9 * k, .05, -j); raiz.add(s); }
    const sx = textoSprite('x', {alt: .6, fundo: '#16181b', cor: '#fff'}); sx.position.set(XM + 1.2 * k, .05, .85 * k); raiz.add(sx);
    const sy = textoSprite('y', {alt: .6, fundo: '#16181b', cor: '#fff'}); sy.position.set(-.9, .05, -YM - 1); raiz.add(sy);
  }
  portal(cc, noite);
  // caminhos
  G.paths.forEach(([a, b], i) => {
    const A = G.items.find(o => o.id === a), B = G.items.find(o => o.id === b); if (!A || !B) return;
    const p = ctr(A), q = ctr(B), L = Math.hypot(q.x - p.x, q.y - p.y); if (L < .01) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(L, .04, .6), i === selCam ? new THREE.MeshBasicMaterial({color: '#e0a91b'}) : mat('#e6d8b8')); m.userData.cam = i;
    m.position.set((p.x + q.x) / 2, .03, -(p.y + q.y) / 2); m.rotation.y = Math.atan2(q.y - p.y, q.x - p.x); m.receiveShadow = true; raiz.add(m);
    const l = new THREE.Mesh(new THREE.BoxGeometry(L, .045, .05), mat('#b9a37a')); l.position.copy(m.position); l.rotation.copy(m.rotation); l.userData.cam = i; raiz.add(l);
    if (med) { const s = textoSprite(f(dist(p, q), 1) + ' m', {fundo: 'rgba(22,24,27,.85)', cor: '#fff', alt: .8 * k}); s.position.set((p.x + q.x) / 2, 1.1, -(p.y + q.y) / 2); raiz.add(s); }
  });
  // peças
  G.items.forEach(o => {
    const g = modelo(o, cc); g.position.set(o.x + o.w / 2, 0, -(o.y + o.h / 2)); g.userData.id = o.id;
    g.traverse(n => { n.userData.id = o.id; });
    raiz.add(g);
    if (isA(o.t) && nomes) { const s = textoSprite(nm(o), {alt: .85 * Math.min(k, 1.8)}); s.position.set(o.x + o.w / 2, (ALT[o.t] || 1) + 1.1 * Math.min(k, 1.8), -(o.y + o.h / 2)); s.userData.id = o.id; raiz.add(s); }
    if (o.id === selId || o.id === camA) {
      const cor = o.id === camA ? '#c43d2b' : '#e0a91b', e = .08, y = .06, W = o.w + .2, D = o.h + .2, cx = o.x + o.w / 2, cz = -(o.y + o.h / 2);
      const mm = new THREE.MeshBasicMaterial({color: cor});
      [[W, e, cx, cz - D / 2], [W, e, cx, cz + D / 2]].forEach(([w, d, x, z]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, .05, d * 2), mm); b.position.set(x, y, z); raiz.add(b); });
      [[e, D, cx - W / 2, cz], [e, D, cx + W / 2, cz]].forEach(([w, d, x, z]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * 2, .05, d), mm); b.position.set(x, y, z); raiz.add(b); });
    }
  });
}

/* ---------------- interação no 3D ---------------- */
const ndc = new THREE.Vector2(), planoChao = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tmp = new THREE.Vector3();
function raio(e) { const r = R.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, ativa()); }
function ponto(e) { raio(e); const p = ray.ray.intersectPlane(planoChao, tmp); return p ? {cx: p.x, cy: -p.z} : {cx: -1, cy: -1}; }
function pecaEm(e) {
  raio(e); const hits = ray.intersectObjects(raiz.children, true);
  for (const h of hits) { const id = h.object.userData.id; if (id !== undefined) { const o = G.items.find(p => p.id === id); if (o) return o; } }
  return null;
}
function caminhoEm(e) {
  raio(e); const hits = ray.intersectObjects(raiz.children, true);
  for (const h of hits) { if (h.object.userData.id !== undefined) return null; if (h.object.userData.cam !== undefined) return h.object.userData.cam; }
  return null;
}

/* cursores: mãozinha (Mover), ruazinha (Caminho) e martelinho (construir) */
const svgCur = (svg, x, y, alt) => `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${alt}`;
const CUR_RUA = svgCur('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g transform="rotate(-35 16 16)"><rect x="4" y="11" width="24" height="10" rx="2" fill="#4a4f55" stroke="#fff" stroke-width="1.5"/><rect x="6" y="15.2" width="4" height="1.6" fill="#fff"/><rect x="14" y="15.2" width="4" height="1.6" fill="#fff"/><rect x="22" y="15.2" width="4" height="1.6" fill="#fff"/></g><circle cx="3" cy="3" r="2.5" fill="#c43d2b" stroke="#fff"/></svg>', 3, 3, 'crosshair');
const CUR_MARTELO = svgCur('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g transform="rotate(-40 16 16)"><rect x="14" y="10" width="4" height="20" rx="1.5" fill="#a86b3c" stroke="#5a3a1e" stroke-width="1"/><rect x="7" y="4" width="18" height="7" rx="1.5" fill="#8a9099" stroke="#3f444a" stroke-width="1"/><rect x="7" y="4" width="4" height="7" fill="#6d737b"/></g></svg>', 6, 4, 'copy');
function cursor() {
  if (!R) return;
  R.domElement.style.cursor = tool === 'cam' ? CUR_RUA : tool !== 'sel' ? CUR_MARTELO : drag ? 'grabbing' : 'grab';
}
function ligarEventos() {
  const el = R.domElement;
  el.addEventListener('pointerdown', e => {
    const {cx, cy} = ponto(e), hit = pecaEm(e); msg('');
    if (tool === 'cam') {
      if (!hit) return;
      if (camA === null) { camA = hit.id; desenhar(); return; }
      if (camA !== hit.id && !G.paths.some(([a, b]) => (a === camA && b === hit.id) || (a === hit.id && b === camA))) { marcar(); G.paths.push([camA, hit.id]); salvar(); }
      camA = null; desenhar(); return;
    }
    if (hit && tool === 'sel') { selId = hit.id; drag = {id: hit.id, dx: cx - hit.x, dy: cy - hit.y, moved: false, antes: JSON.stringify(G)}; el.setPointerCapture(e.pointerId); cursor(); mostrarAba('peca'); desenhar(); return; }
    const dentro = cx >= 0 && cy >= 0 && cx <= XM && cy <= YM;
    if (tool === 'sel') { const ci = caminhoEm(e); if (ci !== null) { selId = null; selCam = ci; mostrarAba('peca'); desenhar(); msg('Caminho selecionado. Para apagar, use o botão no painel ou a tecla Delete.'); return; } if (selId !== null || selCam !== null) { selId = null; selCam = null; desenhar(); } return; }
    if (!dentro) return;
    const k = KIND[tool], o = {id: G.next, t: tool, x: Math.floor(cx - (k.w - 1) / 2), y: Math.floor(cy - (k.h - 1) / 2), w: k.w, h: k.h};
    o.x = Math.max(0, Math.min(XM - o.w, o.x)); o.y = Math.max(0, Math.min(YM - o.h, o.y));
    if (overl(o)) { msg('Esse lugar já está ocupado. Escolha outro lugar.'); return; }
    marcar(); G.items.push(o); G.next++; selId = o.id; salvar();
    tool = 'sel'; paleta(); cursor(); mostrarAba('peca'); desenhar();
    msg(k.n + ' colocado(a). Para colocar outra peça, escolha de novo na lista.');
  });
  el.addEventListener('pointermove', e => {
    const {cx, cy} = ponto(e);
    if (cx >= 0 && cy >= 0 && cx <= XM && cy <= YM) $('coord').textContent = `x = ${f(cx, 1)} · y = ${f(cy, 1)} quadradinhos (${f(cx * M, 0)} m; ${f(cy * M, 0)} m)`;
    if (!drag) return;
    const o = G.items.find(p => p.id === drag.id); if (!o) return;
    const t = {...o, x: Math.round(cx - drag.dx), y: Math.round(cy - drag.dy)};
    t.x = Math.max(0, Math.min(XM - t.w, t.x)); t.y = Math.max(0, Math.min(YM - t.h, t.y));
    if ((t.x !== o.x || t.y !== o.y) && !overl(t, o.id)) { o.x = t.x; o.y = t.y; drag.moved = true; desenhar3D(); }
  });
  const fim = () => { if (drag && drag.moved) { undo.push(drag.antes); redo = []; salvar(); paineis(); } drag = null; cursor(); };
  cursor();
  el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
}

/* ícones da paleta: cada peça desenhada em 3D numa imagem pequena */
let tIcone = null;
function gerarIcones() {
  let r;
  try { r = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true}); } catch (e) { return; }
  r.setPixelRatio(1); r.setSize(96, 96); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#8a9a80', 1.5));
  const dl = new THREE.DirectionalLight('#ffffff', 2.2); dl.position.set(-3, 8, 5); sc.add(dl);
  const cm = new THREE.PerspectiveCamera(30, 1, .05, 200), cc = cores(), salvo = chamas, bx = new THREE.Box3(), cen = new THREE.Vector3(), tam = new THREE.Vector3();
  const novo = {};
  Object.keys(KIND).forEach(t => {
    if (KIND[t].oculta) return;
    const k = KIND[t], m = modelo({id: 3, t, x: 0, y: 0, w: k.w, h: k.h, nome: ''}, cc, true);
    sc.add(m); bx.setFromObject(m); bx.getCenter(cen); bx.getSize(tam);
    const raio = Math.max(tam.x, tam.y, tam.z) * .5, d = raio / Math.sin(Math.PI * 15 / 180) * 1.05;
    cm.position.set(cen.x, cen.y + d * .62, cen.z + d * .78); cm.lookAt(cen);
    r.render(sc, cm); novo[t] = r.domElement.toDataURL('image/png');
    sc.remove(m); limpar(m);
  });
  chamas = salvo; icones = novo; r.dispose(); if (r.forceContextLoss) r.forceContextLoss(); paleta();
}
const iconesDepois = () => { clearTimeout(tIcone); tIcone = setTimeout(gerarIcones, 400); };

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
    [new Set(it.filter(o => !isA(o.t)).map(o => o.t)).size >= 8, `Use pelo menos 8 tipos diferentes de decoração (${new Set(it.filter(o => !isA(o.t)).map(o => o.t)).size}/8).`]
  ];
}

/* ---------------- painéis ---------------- */
function paineis() {
  painelPeca(); painelCam(); painelDes(); painelOrc(); apresResumo(); titulo();
  $('bUndo').disabled = !undo.length; $('bRedo').disabled = !redo.length;
}
function titulo() {
  $('titulo').textContent = G.nome || 'Parque Olímpico';
  $('titulo').title = (G.nome || 'Parque Olímpico') + (G.pais ? ' – ' + G.pais : '') + ' · cada quadradinho tem 10 m × 10 m';
}
const minM = o => isA(o.t) ? 20 : 5;   // medida mínima em metros
function painelPeca() {
  const o = G.items.find(p => p.id === selId), el = $('p-peca');
  if (!o && selCam !== null) {
    const c = caminhos().find(k => k.i === selCam);
    if (!c) { selCam = null; } else {
      el.innerHTML = `<h3>Caminho</h3><p><b>${esc(nm(c.A))} → ${esc(nm(c.B))}</b></p>
        <table><tbody><tr><td>De → até</td><td class="n">(${f(c.p.x)}; ${f(c.p.y)}) → (${f(c.q.x)}; ${f(c.q.y)})</td></tr><tr><td>Distância</td><td class="n">${f(c.d, 1)} m</td></tr><tr><td>Ponto médio</td><td class="n">(${f(c.med.x)}; ${f(c.med.y)})</td></tr><tr><td>Equação da reta</td><td class="n">${c.eq.txt}</td></tr></tbody></table>
        <div class="linha"><button id="pDelCam" class="pri">Apagar caminho</button></div>`;
      $('pDelCam').onclick = remover; return;
    }
  }
  if (!o) {
    const ar = G.items.filter(p => isA(p.t)), area = ar.reduce((t, p) => t + p.w * p.h * M * M, 0), tot = XM * YM * M * M;
    el.innerHTML = `<h3>Tamanho do parque</h3>
      <p class="nota">Vocês decidem o tamanho do parque. Pensem nas arenas que vão construir e nas medidas oficiais (Fichas de Dados 3 e 5): elas cabem?</p>
      <div class="tam"><label for="pqX">Largura</label><input type="text" id="pqX" inputmode="numeric" value="${XM * M}"><span>m</span></div>
      <div class="tam"><label for="pqY">Comprimento</label><input type="text" id="pqY" inputmode="numeric" value="${YM * M}"><span>m</span></div>
      <div class="linha"><button id="pqOk" class="pri">Aplicar tamanho</button></div>
      <p class="nota">De ${LIM.xMin} a ${LIM.xMax} m de largura e de ${LIM.yMin} a ${LIM.yMax} m de comprimento, de 10 em 10 m (cada quadradinho tem 10 m).</p>
      <h3 style="margin-top:16px">Como jogar</h3><p class="nota">Escolha uma peça à esquerda e toque no mapa para colocar. Toque numa peça para mudar o tamanho, girar, dar um nome ou remover. Arraste para mudar de lugar. Use <b>Caminho</b> para ligar duas peças. Para apagar um caminho, toque nele com a mãozinha.</p>
      <table><tbody><tr><td>Área do parque</td><td class="n">${f(XM * M)} m × ${f(YM * M)} m = ${f(tot)} m²</td></tr>
      <tr><td>Área das arenas</td><td class="n">${f(area)} m² (${f(100 * area / tot, 1)}%)</td></tr>
      <tr><td>Arenas</td><td class="n">${ar.length}</td></tr><tr><td>Decorações</td><td class="n">${G.items.length - ar.length}</td></tr>
      <tr><td>Caminhos</td><td class="n">${G.paths.length}</td></tr></tbody></table>`;
    const lerN = id => parseFloat(String($(id).value).replace(/\./g, '').replace(',', '.'));
    $('pqOk').onclick = () => aplicarTamanho(lerN('pqX'), lerN('pqY'));
    ['pqX', 'pqY'].forEach(id => $(id).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('pqOk').click(); } });
    return;
  }
  const k = KIND[o.t], c = ctr(o);
  const lig = G.paths.filter(([a, b]) => a === o.id || b === o.id).map(([a, b]) => { const ot = G.items.find(p => p.id === (a === o.id ? b : a)); return ot ? `<tr><td>até ${esc(nm(ot))}</td><td class="n">${f(dist(c, ctr(ot)), 1)} m</td></tr>` : ''; }).join('');
  el.innerHTML = `<h3>${esc(nm(o))}</h3>
    <label style="display:block">Nome no mapa<input type="text" id="pNome" maxlength="30" value="${esc(o.nome || '')}" placeholder="${esc(k.x ? 'Escreva o nome' : k.n)}" style="width:100%"></label>
    <div class="tam"><label for="pW">Largura</label><button data-sz="w-1" aria-label="Diminuir largura">−</button><input type="text" id="pW" inputmode="decimal" value="${f(o.w * M, 1)}"><span>m</span><button data-sz="w1" aria-label="Aumentar largura">+</button></div>
    <div class="tam"><label for="pH">Comprimento</label><button data-sz="h-1" aria-label="Diminuir comprimento">−</button><input type="text" id="pH" inputmode="decimal" value="${f(o.h * M, 1)}"><span>m</span><button data-sz="h1" aria-label="Aumentar comprimento">+</button></div>
    <p class="nota">Digite a medida em metros (pode ter vírgula) ou use − e + para mudar de 10 em 10 m.</p>
    <table><tbody><tr><td>Centro (quadradinhos)</td><td class="n">(${f(c.x)}; ${f(c.y)})</td></tr>
    <tr><td>Medidas</td><td class="n">${f(o.w * M)} m × ${f(o.h * M)} m</td></tr>
    <tr><td>Área</td><td class="n">${f(o.w * o.h * M * M)} m²</td></tr>
    <tr><td>Perímetro</td><td class="n">${f(2 * (o.w + o.h) * M)} m</td></tr>
    <tr><td>Custo</td><td class="n">${brl(custo(o))}</td></tr>${lig}</tbody></table>
    <div class="linha"><button id="pGirar">Girar</button><button id="pDup">Duplicar</button><button id="pDel">Remover</button></div>`;
  $('pNome').oninput = e => { o.nome = e.target.value.slice(0, 30); salvar(); redesenharDepois(); };
  const mudar = (dim, metros) => {
    if (!isFinite(metros)) { msg('Digite um número.'); paineis(); return; }
    const lim = dim === 'w' ? XM * M : YM * M, m = Math.max(minM(o), Math.min(lim, Math.round(metros * 10) / 10));
    const t = {...o}; t[dim] = m / M;
    if (t.x + t.w > XM) t.x = XM - t.w; if (t.y + t.h > YM) t.y = YM - t.h;
    if (Math.abs(t[dim] - o[dim]) < 1e-9) { paineis(); return; }
    if (overl(t, o.id)) { msg('Não há espaço para esse tamanho aqui: mova a peça ou as vizinhas antes.'); paineis(); return; }
    if (m !== metros) msg(`Medida ajustada para ${f(m, 1)} m (mínimo ${minM(o)} m e máximo ${lim} m).`);
    marcar(); Object.assign(o, t); salvar(); desenhar();
  };
  el.querySelectorAll('[data-sz]').forEach(b => b.onclick = () => { const dim = b.dataset.sz[0], v = +b.dataset.sz.slice(1); mudar(dim, o[dim] * M + v * 10); });
  [['pW', 'w'], ['pH', 'h']].forEach(([id, dim]) => {
    const i = $(id), ler = () => mudar(dim, parseFloat(String(i.value).replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')));
    i.onchange = ler; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ler(); } };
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
  if (selCam !== null && G.paths[selCam]) { marcar(); G.paths.splice(selCam, 1); selCam = null; salvar(); desenhar(); msg('Caminho apagado.'); return; }
  const o = G.items.find(p => p.id === selId); if (!o) return;
  marcar(); G.items = G.items.filter(p => p.id !== o.id); G.paths = G.paths.filter(([a, b]) => a !== o.id && b !== o.id); selId = null; selCam = null; salvar(); desenhar();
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
  el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { marcar(); G.paths.splice(+b.dataset.rm, 1); selCam = null; salvar(); desenhar(); });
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
  const gasto = G.items.reduce((t, o) => t + custo(o), 0), arenas = G.items.filter(o => isA(o.t)).reduce((t, o) => t + custo(o), 0);
  $('p-orc').innerHTML = `<h3>Orçamento</h3><p class="medalha">${brl(gasto)}</p><p class="nota">Valor total do parque. Arenas: ${brl(arenas)} · Decorações: ${brl(gasto - arenas)}. As arenas custam por m² de área; as decorações, por peça.</p>
    <table><thead><tr><th>Peça</th><th>Qtd.</th><th>Custo</th></tr></thead><tbody>` +
    Object.entries(grupos).sort((a, b) => b[1].v - a[1].v).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${v.n}</td><td class="n">${brl(v.v)}</td></tr>`).join('') + `</tbody></table>
    <p class="nota">Preços por m²: ${Object.keys(KIND).filter(t => isA(t) && !KIND[t].oculta).map(t => KIND[t].n + ' R$ ' + f(KIND[t].c)).join(' · ')}.</p>`;
}
function apresResumo() {
  const ar = G.items.filter(p => isA(p.t)), area = ar.reduce((t, p) => t + p.w * p.h * M * M, 0);
  const ds = desafios(), ok = ds.filter(d => d[0]).length, cs = caminhos();
  $('resApres').innerHTML = `<div><b>${esc(G.pais || '—')}</b>País-sede</div><div><b>${ar.length}</b>Arenas</div><div><b>${f(area)} m²</b>Área das arenas</div>
    <div><b>${f(cs.reduce((t, c) => t + c.d, 0), 0)} m</b>De caminhos</div><div><b>${brl(G.items.reduce((t, o) => t + custo(o), 0))}</b>Custo total</div><div><b>${ok}/${ds.length}</b>Desafios</div>`;
}

document.addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea') return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? refazer() : desfazer(); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && (selId !== null || selCam !== null)) { e.preventDefault(); remover(); return; }
  const o = G.items.find(p => p.id === selId); if (!o) return;
  const mv = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key];
  if (mv) { e.preventDefault(); const t = {...o, x: o.x + mv[0], y: o.y + mv[1]}; if (t.x < 0 || t.y < 0 || t.x + t.w > XM || t.y + t.h > YM || overl(t, o.id)) return; marcar(); Object.assign(o, t); salvar(); desenhar(); }
});

/* ---------------- botões ---------------- */
$('palA').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) setTool(b.dataset.t); });
$('palD').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) setTool(b.dataset.t); });
$('tSel').onclick = () => setTool('sel');
$('tCam').onclick = () => setTool('cam');
$('oEixos').onchange = desenhar; $('oMed').onchange = desenhar; $('oNomes').onchange = desenhar; $('oNoite').onchange = desenhar;
function desfazer() { if (!undo.length) return; redo.push(JSON.stringify(G)); G = JSON.parse(undo.pop()); selId = null; selCam = null; salvar(); conferirTamanho(); sincronizar(); desenhar(); }
function refazer() { if (!redo.length) return; undo.push(JSON.stringify(G)); G = JSON.parse(redo.pop()); selId = null; selCam = null; salvar(); conferirTamanho(); sincronizar(); desenhar(); }
$('bUndo').onclick = desfazer; $('bRedo').onclick = refazer;
function mostrarAba(a, alternar) {
  const g = $('gaveta');
  if (alternar && aba === a && !g.hidden) { g.hidden = true; marcarMenu(null); return; }
  aba = a; g.hidden = false; marcarMenu(a);
  ['peca', 'cam', 'des', 'orc'].forEach(n => $('p-' + n).hidden = n !== a);
}
function marcarMenu(a) { document.querySelectorAll('.menu [data-aba]').forEach(b => { b.classList.toggle('on', b.dataset.aba === a); b.setAttribute('aria-selected', b.dataset.aba === a); }); }
$('fecharGaveta').onclick = () => { $('gaveta').hidden = true; marcarMenu(null); };
document.querySelector('.menu').addEventListener('click', e => { const b = e.target.closest('[data-aba]'); if (b) mostrarAba(b.dataset.aba, true); });

function sincronizar() {
  $('pais').value = G.pais || ''; $('nome').value = G.nome || ''; $('bTam').textContent = `${f(XM * M)} × ${f(YM * M)} m`;
  const c = cores(); $('cor1').value = c[0]; $('cor2').value = c[1]; paleta();
}
$('pais').oninput = () => { G.pais = $('pais').value.slice(0, 30); const k = FLAG[G.pais.trim()]; if (k) { G.cores = k.slice(); iconesDepois(); } sincronizar(); salvar(); desenhar(); };
$('cor1').oninput = $('cor2').oninput = () => { G.cores = [$('cor1').value, $('cor2').value]; salvar(); paleta(); desenhar(); iconesDepois(); };
$('bTam').onclick = () => { selId = null; selCam = null; mostrarAba('peca'); desenhar(); setTimeout(() => { const i = $('pqX'); if (i) i.focus(); }, 30); };
$('nome').oninput = () => { G.nome = $('nome').value.slice(0, 40); salvar(); titulo(); clearTimeout(tNome); tNome = setTimeout(desenhar, 400); };
let tNome = null;

/* ---------------- código do parque ---------------- */
const b64e = s => { const by = new TextEncoder().encode(s); let bin = ''; by.forEach(b => bin += String.fromCharCode(b)); return btoa(bin); };
const b64d = b => new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0)));
const codigo = () => 'PARQUE2:' + b64e(JSON.stringify({X: XM, Y: YM, p: G.pais || '', c: cores(), n: G.nome || '', i: G.items.map(o => [o.t, o.x, o.y, o.w, o.h, o.nome || '', o.id]), k: G.paths}));
function lerCodigo(txt) {
  const m = String(txt).replace(/\s+/g, '').match(/PARQUE[12]:([A-Za-z0-9+/=]+)/); if (!m) throw new Error('sem código');
  const d = JSON.parse(b64d(m[1]));
  const hex = v => /^#[0-9a-fA-F]{6}$/.test(v) ? v : null, str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const ent = (v, a, b, pd) => { const n = Math.round(parseFloat(v)); return isFinite(n) ? Math.max(a, Math.min(b, n)) : pd; };
  const X = ent(d.X, LIM.xMin / M, LIM.xMax / M, 30), Y = ent(d.Y, LIM.yMin / M, LIM.yMax / M, 20);
  const items = [], ids = new Set();
  (Array.isArray(d.i) ? d.i : []).slice(0, 600).forEach(a => {
    if (!Array.isArray(a) || !KIND[a[0]]) return;
    const [t, x, y, w, h, nome, id] = a;
    const num = (v, a, b) => Math.max(a, Math.min(b, Math.round((parseFloat(v) || a) * 100) / 100)), mn = isA(t) ? 2 : .5;
    const o = {id: Number.isInteger(id) ? id : items.length + 1, t, x: num(x, 0, X), y: num(y, 0, Y), w: num(w, mn, X), h: num(h, mn, Y)};
    o.x = Math.max(0, Math.min(X - o.w, o.x)); o.y = Math.max(0, Math.min(Y - o.h, o.y));
    if (str(nome, 30)) o.nome = str(nome, 30);
    if (ids.has(o.id)) return; ids.add(o.id); items.push(o);
  });
  const paths = (Array.isArray(d.k) ? d.k : []).filter(q => Array.isArray(q) && ids.has(q[0]) && ids.has(q[1])).map(q => [q[0], q[1]]).slice(0, 600);
  const cc = Array.isArray(d.c) && hex(d.c[0]) && hex(d.c[1]) ? [d.c[0], d.c[1]] : FLAG.Brasil.slice();
  return {X, Y, pais: str(d.p, 30), cores: cc, nome: str(d.n, 40), items, paths, next: Math.max(0, ...items.map(o => o.id)) + 1};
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
      try { const n = lerCodigo($('dlgTxt').value); marcar(); G = n; selId = null; selCam = null; camA = null; salvar(); conferirTamanho(); sincronizar(); desenhar(); d.close(); msg('Parque aberto' + (G.nome ? ': ' + G.nome : '') + '.'); }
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
  document.body.classList.toggle('apres', on); $('bApres').textContent = on ? 'Sair' : 'Apresentar';
  selId = null; selCam = null; camA = null;
  try { if (on && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); else if (!on && document.fullscreenElement) await document.exitFullscreen(); } catch (e) {}
  desenhar();
};
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('apres')) { document.body.classList.remove('apres'); $('bApres').textContent = 'Apresentar'; desenhar(); } });

sincronizar(); if (iniciar3D()) { ligarEventos(); gerarIcones(); } desenhar(); if (primeiraVez) mostrarAba('peca');
})();
