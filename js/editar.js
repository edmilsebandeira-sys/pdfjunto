'use strict';
/* PDF Junto — Editar e assinar: editor de páginas, assinatura, marca d'água, ocultar */
(() => {
const { h, ic } = PJ;

/* ---------- Assinatura (desenhar, escrever ou imagem) ---------- */
function aparar(c, margem = 8) {
  const ctx = c.getContext('2d'), { width: w, height: hh } = c;
  const d = ctx.getImageData(0, 0, w, hh).data;
  let x0 = w, y0 = hh, x1 = -1, y1 = -1;
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 12) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - margem); y0 = Math.max(0, y0 - margem); x1 = Math.min(w - 1, x1 + margem); y1 = Math.min(hh - 1, y1 + margem);
  const o = h('canvas', { width: x1 - x0 + 1, height: y1 - y0 + 1 });
  o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o;
}
const FONTES = ['Dancing Script', 'Great Vibes', 'Caveat'];

PJ.modalAssinatura = () => new Promise(resolve => {
  let aba = 'desenhar', cor = '#1d1b2c', fonte = FONTES[0], tracos = [], imgFonte = null, tirarFundo = true, devolvido = false;
  const devolver = v => { if (!devolvido) { devolvido = true; resolve(v); } };
  const guardada = PJ.guardado.ler('assinatura');
  const msg = h('p', { class: 'dica', style: { color: 'var(--erro)' } });

  const quadro = h('canvas', { class: 'quadro-a' });
  let rato = null;
  const ptQ = e => { const r = quadro.getBoundingClientRect(); return [(e.clientX - r.left) * quadro.width / r.width, (e.clientY - r.top) * quadro.height / r.height]; };
  const pintarQuadro = () => {
    const ctx = quadro.getContext('2d');
    ctx.clearRect(0, 0, quadro.width, quadro.height);
    ctx.strokeStyle = cor; ctx.lineWidth = 3.6 * (quadro.width / quadro.clientWidth || 1); ctx.lineCap = ctx.lineJoin = 'round';
    for (const t of tracos) {
      ctx.beginPath(); ctx.moveTo(t[0][0], t[0][1]);
      if (t.length === 1) ctx.lineTo(t[0][0] + 0.1, t[0][1]);
      for (let i = 1; i < t.length - 1; i++) ctx.quadraticCurveTo(t[i][0], t[i][1], (t[i][0] + t[i + 1][0]) / 2, (t[i][1] + t[i + 1][1]) / 2);
      if (t.length > 1) ctx.lineTo(t[t.length - 1][0], t[t.length - 1][1]);
      ctx.stroke();
    }
  };
  quadro.addEventListener('pointerdown', e => { e.preventDefault(); quadro.setPointerCapture(e.pointerId); rato = [ptQ(e)]; tracos.push(rato); pintarQuadro(); });
  quadro.addEventListener('pointermove', e => { if (rato) { rato.push(ptQ(e)); pintarQuadro(); } });
  ['pointerup', 'pointercancel'].forEach(t => quadro.addEventListener(t, () => { rato = null; }));

  const nome = h('input', { type: 'text', placeholder: 'Escreve o teu nome', maxlength: 60 });
  const letras = h('div', { class: 'letras' });
  const pintarLetras = () => {
    letras.replaceChildren(...FONTES.map(fn => h('button', { type: 'button', class: fn === fonte ? 'ativo' : '', style: { fontFamily: `"${fn}", cursive`, color: cor }, onclick: () => { fonte = fn; pintarLetras(); } }, nome.value || 'A tua assinatura')));
  };
  nome.addEventListener('input', pintarLetras);

  const prev = h('div', { class: 'prev-a' }, h('small', { style: { color: '#888' } }, 'Ainda não escolheste nenhuma imagem'));
  const escolherImg = PJ.zona({ texto: 'Escolher imagem da assinatura', sub: 'De preferência numa folha branca', accept: 'image/*', compacta: true, icone: 'fotos', aoEscolher: fs => {
    const img = new Image();
    img.onload = () => { imgFonte = img; pintarImg(); };
    img.src = URL.createObjectURL(fs[0]);
  } });
  const caixaFundo = h('input', { type: 'checkbox', checked: true, onchange: e => { tirarFundo = e.target.checked; pintarImg(); } });
  const canvasImagem = () => {
    if (!imgFonte) return null;
    const esc = Math.min(1, 1400 / Math.max(imgFonte.naturalWidth, imgFonte.naturalHeight));
    const c = h('canvas', { width: Math.round(imgFonte.naturalWidth * esc), height: Math.round(imgFonte.naturalHeight * esc) });
    const ctx = c.getContext('2d');
    ctx.drawImage(imgFonte, 0, 0, c.width, c.height);
    if (tirarFundo) {
      const id = ctx.getImageData(0, 0, c.width, c.height), d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        d[i + 3] = l > 200 ? 0 : l > 150 ? Math.round(d[i + 3] * (200 - l) / 50) : d[i + 3];
      }
      ctx.putImageData(id, 0, 0);
    }
    return c;
  };
  const pintarImg = () => { const c = canvasImagem(); if (c) prev.replaceChildren(h('img', { src: c.toDataURL('image/png'), alt: 'Pré-visualização' })); };

  const zonas = {
    desenhar: h('div', null, quadro, h('div', { class: 'acoes-l', style: { marginTop: '8px', justifyContent: 'space-between' } },
      h('small', { class: 'dica', style: { margin: 0 } }, 'Assina com o dedo ou com o rato.'),
      h('button', { type: 'button', class: 'btn-s', onclick: () => { tracos = []; pintarQuadro(); } }, ic('lixo'), 'Limpar'))),
    escrever: h('div', null, PJ.campo('O teu nome', nome), letras),
    imagem: h('div', null, escolherImg, h('label', { class: 'dica', style: { display: 'flex', gap: '8px', alignItems: 'center' } }, caixaFundo, 'Tirar o fundo branco'), prev)
  };
  const corpoAba = h('div', { style: { marginTop: '14px' } });
  const mostrar = () => {
    corpoAba.replaceChildren(zonas[aba]); msg.textContent = '';
    if (aba === 'desenhar') requestAnimationFrame(() => {
      const r = Math.min(devicePixelRatio || 1, 2);
      quadro.width = quadro.clientWidth * r; quadro.height = quadro.clientHeight * r; tracos = []; pintarQuadro();
    });
    if (aba === 'escrever') { pintarLetras(); setTimeout(() => nome.focus(), 50); }
  };
  const corpo = h('div', null,
    guardada ? h('button', { type: 'button', class: 'btn-s', style: { width: '100%', marginBottom: '14px', padding: '10px', justifyContent: 'flex-start', gap: '12px' }, onclick: () => { fechar(); devolver(guardada); } },
      h('img', { src: guardada, alt: '', style: { height: '36px', maxWidth: '160px', background: '#fff', borderRadius: '6px' } }), 'Usar a última assinatura') : null,
    h('div', { class: 'acoes-l', style: { justifyContent: 'space-between' } },
      PJ.segmentado([['desenhar', 'Desenhar'], ['escrever', 'Escrever'], ['imagem', 'Imagem']], aba, v => { aba = v; mostrar(); }),
      PJ.cores(['#1d1b2c', '#1f4fd8', '#0b2e7a'], cor, c => { cor = c; pintarQuadro(); pintarLetras(); })),
    corpoAba, msg);

  async function gerar() {
    let c;
    if (aba === 'desenhar') { if (!tracos.length) return null; c = quadro; }
    else if (aba === 'escrever') {
      const t = nome.value.trim(); if (!t) return null;
      try { await document.fonts.load(`120px "${fonte}"`); } catch (e) {}
      const tmp = h('canvas', { width: 10, height: 10 }).getContext('2d');
      tmp.font = `120px "${fonte}", cursive`;
      c = h('canvas', { width: Math.ceil(tmp.measureText(t).width + 80), height: 260 });
      const ctx = c.getContext('2d');
      ctx.font = `120px "${fonte}", cursive`; ctx.fillStyle = cor; ctx.textBaseline = 'middle';
      ctx.fillText(t, 40, 135);
    } else { c = canvasImagem(); if (!c) return null; }
    const a = aparar(c);
    return a && a.toDataURL('image/png');
  }
  const fechar = PJ.modal('A tua assinatura', corpo, f => [
    h('button', { class: 'btn-s', onclick: f }, 'Cancelar'),
    h('button', { class: 'btn', onclick: async () => {
      const url = await gerar();
      if (!url) { msg.textContent = aba === 'desenhar' ? 'Desenha a tua assinatura primeiro.' : aba === 'escrever' ? 'Escreve o teu nome primeiro.' : 'Escolhe uma imagem primeiro.'; return; }
      PJ.guardado.por('assinatura', url);
      devolver(url); f();
    } }, ic('certo'), 'Usar esta assinatura')
  ], () => devolver(null));
  mostrar();
});

/* ---------- Editor de páginas ---------- */
const PALETA = ['#1d1b2c', '#1f4fd8', '#d62828', '#0a8f4f', '#e8871e'];
const PALETA_REALCE = ['#ffe14d', '#7cf29c', '#ff9ecb', '#8ecbff'];
const NOMES = { selecionar: 'Mover', texto: 'Texto', desenhar: 'Desenhar', realce: 'Realçar', ret: 'Caixa', corretor: 'Corretor', imagem: 'Imagem', assinatura: 'Assinatura', data: 'Data', ocultar: 'Ocultar' };
const ICONE = { selecionar: 'cursor', texto: 'texto', desenhar: 'lapis', realce: 'realce', ret: 'ret', corretor: 'borracha', imagem: 'fotos', assinatura: 'assinar', data: 'calendario', ocultar: 'ocultar' };
const DICAS = {
  selecionar: 'Toca num elemento para o escolher; arrasta para o mover e usa a bolinha do canto para mudar o tamanho.',
  texto: 'Toca na página onde queres escrever.',
  desenhar: 'Desenha à vontade com o dedo ou o rato.',
  realce: 'Arrasta por cima do texto que queres realçar.',
  ret: 'Arrasta para desenhar uma caixa.',
  corretor: 'Tapa um texto com branco. Depois podes escrever por cima com a ferramenta Texto.',
  ocultar: 'Arrasta por cima da informação que queres esconder (nomes, números, moradas…).'
};

function criarEditor(p, pdf, cfg) {
  const est = PJ.estado();
  const anot = Array.from({ length: pdf.n }, () => []);
  const hist = [];
  let modo = cfg.inicial, atual = 0, W = 1, H = 1, sel = null;
  let cor = PALETA[0], corRealce = PALETA_REALCE[0], tam = 14, esp = 3;

  const folha = h('div', { class: 'folha' });
  const camada = h('div', { class: 'camada' });
  const palco = h('div', { class: 'palco' }, folha);
  const rotulo = h('span');
  const dica = h('p', { class: 'dica', style: { textAlign: 'center' } });
  const bAnt = PJ.miniBotao('esq', 'Página anterior', () => irPara(atual - 1), 'btn-s');
  const bSeg = PJ.miniBotao('dir', 'Página seguinte', () => irPara(atual + 1), 'btn-s');
  const entradaImg = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: e => { const f = e.target.files[0]; e.target.value = ''; if (f) porImagem(f); } });

  /* Barra de ferramentas */
  const botoesModo = {};
  const barra = h('div', { class: 'barra-ed' });
  for (const m of cfg.ferramentas) {
    const acao = m === 'imagem' ? () => entradaImg.click() : m === 'assinatura' ? porAssinatura : m === 'data' ? porData : () => mudarModo(m);
    botoesModo[m] = h('button', { type: 'button', class: 'fe', title: NOMES[m], onclick: acao }, ic(ICONE[m]), h('span', { class: 't' }, NOMES[m]));
    barra.append(botoesModo[m]);
  }
  const zonaCores = h('div', { class: 'cores', style: { marginLeft: '4px' } });
  const selTam = h('select', { title: 'Tamanho', onchange: () => {
    if (modo === 'texto' || (sel && sel.tipo === 'texto')) tam = +selTam.value; else esp = +selTam.value;
    if (sel && 'tam' in sel && sel.tipo === 'texto') { guardarHist(); sel.tam = tam; pintarAnots(); }
    else if (sel && 'esp' in sel) { guardarHist(); sel.esp = esp; pintarAnots(); }
  } });
  const bDesfazer = h('button', { type: 'button', class: 'fe', title: 'Desfazer', onclick: desfazer }, ic('desfazer'), h('span', { class: 't' }, 'Desfazer'));
  const bApagar = h('button', { type: 'button', class: 'fe', title: 'Apagar o elemento escolhido', onclick: () => sel && apagar(sel) }, ic('lixo'));
  barra.append(h('span', { class: 'sep' }), zonaCores, selTam, h('span', { class: 'sep' }), bDesfazer, bApagar);

  const btn = PJ.botao(cfg.textoBotao, guardar, { icone: 'baixar' });
  p.append(...[barra, h('div', { class: 'nav-p' }, bAnt, rotulo, bSeg), dica, palco, entradaImg, cfg.nota, btn, est].filter(Boolean));

  function pintarControlos() {
    Object.entries(botoesModo).forEach(([m, b]) => b.classList.toggle('ativo', m === modo));
    dica.textContent = DICAS[modo] || '';
    const tipo = sel ? sel.tipo : modo;
    const usaCor = ['texto', 'desenhar', 'ret', 'realce'].includes(tipo);
    zonaCores.hidden = !usaCor;
    if (usaCor) {
      const realce = tipo === 'realce';
      zonaCores.replaceChildren(PJ.cores(realce ? PALETA_REALCE : PALETA, sel ? sel.cor : (realce ? corRealce : cor), c => {
        if (realce) corRealce = c; else cor = c;
        if (sel && sel.cor) { guardarHist(); sel.cor = c; pintarAnots(); }
      }));
    }
    const opTam = tipo === 'texto' ? [8, 10, 12, 14, 16, 20, 24, 32, 48, 64].map(v => [v, v + ' pt'])
      : ['desenhar', 'ret'].includes(tipo) ? [[1.5, 'Traço fino'], [3, 'Traço médio'], [6, 'Traço grosso']] : null;
    selTam.hidden = !opTam;
    if (opTam) {
      selTam.replaceChildren(...opTam.map(([v, t]) => h('option', { value: v }, t)));
      selTam.value = sel ? (sel.tipo === 'texto' ? sel.tam : sel.esp) : (tipo === 'texto' ? tam : esp);
    }
    bApagar.disabled = !sel;
    bDesfazer.disabled = !hist.length;
    camada.className = 'camada' + (['desenhar', 'realce', 'ret', 'corretor', 'ocultar'].includes(modo) ? ' cria' : modo === 'texto' ? ' cria cria-t' : '');
    bAnt.disabled = atual === 0; bSeg.disabled = atual === pdf.n - 1;
    const total = anot.reduce((s, l) => s + l.length, 0);
    btn.disabled = !total;
  }
  function mudarModo(m) { modo = m; selecionar(null); pintarControlos(); }

  /* Histórico */
  function guardarHist() { hist.push(JSON.stringify(anot)); if (hist.length > 40) hist.shift(); }
  function desfazer() {
    if (!hist.length) return;
    const antes = JSON.parse(hist.pop());
    antes.forEach((l, i) => { anot[i] = l; });
    sel = null; pintarAnots(); pintarControlos();
  }

  /* Páginas */
  async function irPara(i) {
    if (i < 0 || i >= pdf.n) return;
    atual = i; sel = null;
    rotulo.textContent = 'Página ' + (i + 1) + ' de ' + pdf.n;
    pintarControlos();
    const pg = await pdf.docJs.getPage(i + 1);
    const v = pg.getViewport({ scale: 1 });
    W = v.width; H = v.height;
    const largura = Math.min(palco.clientWidth - 32, 860);
    const esc = Math.min(largura / W, Math.max(innerHeight - 190, 420) / H);
    folha.style.width = W * esc + 'px'; folha.style.height = H * esc + 'px';
    folha.style.setProperty('--e', esc);
    const c = await PJ.renderPagina(pdf.docJs, i + 1, esc * Math.min(devicePixelRatio || 1, 2));
    if (atual !== i) return;
    folha.replaceChildren(c, camada);
    pintarAnots();
  }
  let tempoRedim;
  const aoRedim = () => { clearTimeout(tempoRedim); tempoRedim = setTimeout(() => irPara(atual), 200); };
  addEventListener('resize', aoRedim);
  const tecla = e => {
    if (!sel || document.activeElement && document.activeElement.isContentEditable) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); apagar(sel); }
  };
  document.addEventListener('keydown', tecla);
  PJ.aoSair(() => { removeEventListener('resize', aoRedim); document.removeEventListener('keydown', tecla); });

  /* Desenho dos elementos */
  const pct = (v, t) => (v / t * 100) + '%';
  function pintarAnots() {
    camada.replaceChildren(...anot[atual].map(elemento));
    pintarControlos();
  }
  function elemento(a) {
    const el = h('div', { class: 'anot ' + a.tipo + (a === sel ? ' sel' : '') });
    el._a = a;
    el.style.left = pct(a.x, W); el.style.top = pct(a.y, H);
    if (a.tipo !== 'texto') { el.style.width = pct(a.w, W); el.style.height = pct(a.h, H); }
    if (a.tipo === 'texto') {
      const tx = h('div', { class: 'tx', contenteditable: 'true', spellcheck: 'false', style: { fontSize: `calc(var(--e) * ${a.tam}px)`, color: a.cor } });
      tx.textContent = a.texto;
      tx.addEventListener('input', () => { a.texto = tx.innerText.replace(/\n$/, ''); });
      tx.addEventListener('focus', () => { if (sel !== a) { sel = a; camada.querySelectorAll('.anot.sel').forEach(x => x !== el && x.classList.remove('sel')); el.classList.add('sel'); pintarControlos(); } });
      tx.addEventListener('blur', () => { if (!a.texto.trim()) { const l = anot[atual]; const k = l.indexOf(a); if (k >= 0) { l.splice(k, 1); if (sel === a) sel = null; pintarAnots(); } } });
      tx.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text')); });
      el.append(tx);
    } else if (a.tipo === 'imagem') el.append(h('img', { src: a.src, alt: '' }));
    else if (a.tipo === 'ret') Object.assign(el.style, { borderColor: a.cor, borderWidth: `calc(var(--e) * ${a.esp}px)` });
    else if (a.tipo === 'realce') el.style.background = a.cor;
    else if (a.tipo === 'desenho') {
      el.innerHTML = `<svg viewBox="0 0 ${a.w0} ${a.h0}" preserveAspectRatio="none"><path d="${caminho(a.pts)}" fill="none" stroke="${a.cor}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" style="stroke-width:calc(var(--e) * ${a.esp}px)"/></svg>`;
    }
    el.append(h('span', { class: 'alca' }), h('button', { type: 'button', class: 'x-anot', title: 'Apagar', onclick: e => { e.stopPropagation(); apagar(a); } }, '✕'));
    return el;
  }
  const caminho = pts => pts.map((q, k) => (k ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' ');
  function selecionar(a) {
    sel = a;
    camada.querySelectorAll('.anot').forEach(el => el.classList.toggle('sel', el._a === a));
    pintarControlos();
  }
  function apagar(a) {
    const l = anot[atual], k = l.indexOf(a);
    if (k < 0) return;
    guardarHist(); l.splice(k, 1); sel = null; pintarAnots();
  }
  function juntarAnot(a, pagina = atual) {
    guardarHist(); anot[pagina].push(a);
    if (pagina === atual) { sel = a; pintarAnots(); } else pintarControlos();
  }

  /* Interação */
  const ponto = e => { const r = folha.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  camada.addEventListener('pointerdown', e => {
    if (e.button > 0 || e.target.closest('.x-anot')) return;
    const elA = e.target.closest('.anot');
    if (elA) return mexer(e, elA);
    const pt = ponto(e);
    if (modo === 'texto') {
      e.preventDefault();
      if (sel && sel.tipo === 'texto') { document.activeElement.blur(); selecionar(null); return; }
      const a = { tipo: 'texto', x: pt.x, y: Math.max(0, pt.y - tam * 0.6), texto: '', tam, cor };
      juntarAnot(a);
      const tx = camada.querySelector('.anot.sel .tx');
      if (tx) tx.focus();
      return;
    }
    if (sel) selecionar(null);
    if (modo === 'desenhar') return desenhar(e, pt);
    if (['realce', 'ret', 'corretor', 'ocultar'].includes(modo)) return caixa(e, pt);
  });

  function mexer(e, el) {
    const a = el._a;
    const tx = el.querySelector('.tx');
    if (tx && document.activeElement === tx) return;
    e.preventDefault();
    if (sel !== a) selecionar(a);
    const redim = e.target.classList.contains('alca');
    const ini = ponto(e), o = { ...a };
    let mexeu = false;
    el.setPointerCapture(e.pointerId);
    const mov = ev => {
      const q = ponto(ev), dx = q.x - ini.x, dy = q.y - ini.y;
      if (!mexeu && Math.hypot(dx, dy) < 3) return;
      if (!mexeu) { guardarHist(); mexeu = true; }
      if (redim) {
        let w = Math.max(8, o.w + dx), hh = Math.max(6, o.h + dy);
        if (a.tipo === 'imagem' || a.tipo === 'desenho') { const r = o.w / o.h; if (w / hh > r) hh = w / r; else w = hh * r; }
        a.w = Math.min(w, W - a.x); a.h = Math.min(hh, H - a.y);
        el.style.width = pct(a.w, W); el.style.height = pct(a.h, H);
      } else {
        const lw = a.tipo === 'texto' ? el.offsetWidth / folha.clientWidth * W : a.w;
        a.x = Math.max(-lw * 0.5, Math.min(W - lw * 0.5, o.x + dx));
        a.y = Math.max(0, Math.min(H - 4, o.y + dy));
        el.style.left = pct(a.x, W); el.style.top = pct(a.y, H);
      }
    };
    const fim = () => {
      el.removeEventListener('pointermove', mov); el.removeEventListener('pointerup', fim); el.removeEventListener('pointercancel', fim);
      if (!mexeu && tx) { tx.focus(); const r = document.createRange(); r.selectNodeContents(tx); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      pintarControlos();
    };
    el.addEventListener('pointermove', mov); el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
  }

  function desenhar(e, pt) {
    e.preventDefault();
    camada.setPointerCapture(e.pointerId);
    const pts = [[pt.x, pt.y]];
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    Object.assign(svg.style, { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' });
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('fill', 'none'); path.setAttribute('stroke', cor); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('stroke-width', esp);
    svg.appendChild(path); camada.appendChild(svg);
    const mov = ev => {
      const evs = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev];
      for (const c of (evs.length ? evs : [ev])) { const q = ponto(c); const u = pts[pts.length - 1]; if (Math.hypot(q.x - u[0], q.y - u[1]) > 0.6) pts.push([q.x, q.y]); }
      path.setAttribute('d', caminho(pts));
    };
    const fim = () => {
      camada.removeEventListener('pointermove', mov); camada.removeEventListener('pointerup', fim); camada.removeEventListener('pointercancel', fim);
      svg.remove();
      if (pts.length === 1) pts.push([pts[0][0] + 0.5, pts[0][1] + 0.5]);
      const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), m = esp;
      const x = Math.min(...xs) - m, y = Math.min(...ys) - m;
      const w = Math.max(...xs) + m - x, hh = Math.max(...ys) + m - y;
      juntarAnot({ tipo: 'desenho', x, y, w, h: hh, w0: w, h0: hh, pts: pts.map(q => [q[0] - x, q[1] - y]), cor, esp });
      sel = null; pintarAnots();
    };
    camada.addEventListener('pointermove', mov); camada.addEventListener('pointerup', fim); camada.addEventListener('pointercancel', fim);
  }

  function caixa(e, pt) {
    e.preventDefault();
    camada.setPointerCapture(e.pointerId);
    const esb = h('div', { class: 'esboco' });
    camada.appendChild(esb);
    let q = pt;
    const ret = () => ({ x: Math.min(pt.x, q.x), y: Math.min(pt.y, q.y), w: Math.abs(q.x - pt.x), h: Math.abs(q.y - pt.y) });
    const mov = ev => { q = ponto(ev); const r = ret(); Object.assign(esb.style, { left: pct(r.x, W), top: pct(r.y, H), width: pct(r.w, W), height: pct(r.h, H) }); };
    const fim = () => {
      camada.removeEventListener('pointermove', mov); camada.removeEventListener('pointerup', fim); camada.removeEventListener('pointercancel', fim);
      esb.remove();
      let r = ret();
      if (r.w < 5 && r.h < 5) {
        const pad = { realce: [170, 16], ret: [150, 90], corretor: [150, 20], ocultar: [160, 20] }[modo];
        r = { x: pt.x - pad[0] / 2, y: pt.y - pad[1] / 2, w: pad[0], h: pad[1] };
      }
      const a = { tipo: modo, ...r };
      if (modo === 'realce') a.cor = corRealce;
      if (modo === 'ret') { a.cor = cor; a.esp = esp; }
      juntarAnot(a);
    };
    camada.addEventListener('pointermove', mov); camada.addEventListener('pointerup', fim); camada.addEventListener('pointercancel', fim);
  }

  function porImagemUrl(src, larguraRel) {
    const img = new Image(), pagina = atual;
    img.onload = () => {
      const w = Math.min(W * larguraRel, img.naturalWidth), hh = w * img.naturalHeight / img.naturalWidth;
      mudarModo('selecionar');
      juntarAnot({ tipo: 'imagem', src, x: (W - w) / 2, y: Math.max(0, (H - hh) / 2), w, h: hh }, pagina);
    };
    img.src = src;
  }
  function porImagem(f) {
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const esc = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = h('canvas', { width: Math.round(img.naturalWidth * esc), height: Math.round(img.naturalHeight * esc) });
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      porImagemUrl(f.type === 'image/jpeg' ? c.toDataURL('image/jpeg', 0.9) : c.toDataURL('image/png'), 0.45);
    };
    img.onerror = () => est.erro('Não foi possível abrir essa imagem.');
    img.src = url;
  }
  async function porAssinatura() {
    const url = await PJ.modalAssinatura();
    if (url) porImagemUrl(url, 0.3);
  }
  function porData() {
    const t = new Date().toLocaleDateString('pt-PT');
    mudarModo('selecionar');
    juntarAnot({ tipo: 'texto', x: W * 0.42, y: H * 0.64, texto: t, tam: 12, cor });
  }

  /* Exportar */
  async function guardar() {
    btn.disabled = true;
    try {
      est.info('A preparar o PDF…');
      const bytes = cfg.raster ? await exportarImagem() : await exportarVetor();
      PJ.baixar(bytes, PJ.semExt(pdf.f.name) + cfg.sufixo);
      est.ok(cfg.textoOk);
    } catch (e) { est.erro(e); }
    btn.disabled = false;
  }
  async function exportarVetor() {
    const doc = await PJ.abrirPdf(pdf.bytes);
    const fonte = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
    const imgs = new Map(), suportado = new Map();
    const limpar = t => [...t].map(ch => {
      if (ch === '\n') return ch;
      if (!suportado.has(ch)) { try { fonte.encodeText(ch); suportado.set(ch, true); } catch (e) { suportado.set(ch, false); } }
      return suportado.get(ch) ? ch : '?';
    }).join('');
    for (const [i, lista] of anot.entries()) {
      if (!lista.length) continue;
      const pg = doc.getPage(i), g = PJ.geometria(pg);
      for (const a of lista) {
        const cor = PJ.hexRgb(a.cor || '#000000');
        if (a.tipo === 'texto') {
          limpar(a.texto).split('\n').forEach((l, k) => {
            if (!l.trim()) return;
            const o = g.p(a.x, a.y + a.tam * (0.9465 + 1.2 * k));
            pg.drawText(l, { x: o.x, y: o.y, size: a.tam, font: fonte, color: cor, rotate: g.graus });
          });
        } else if (a.tipo === 'imagem') {
          let img = imgs.get(a.src);
          if (!img) { img = a.src.startsWith('data:image/jpeg') ? await doc.embedJpg(a.src) : await doc.embedPng(a.src); imgs.set(a.src, img); }
          const o = g.p(a.x, a.y + a.h);
          pg.drawImage(img, { x: o.x, y: o.y, width: a.w, height: a.h, rotate: g.graus });
        } else if (a.tipo === 'ret') {
          const m = a.esp / 2, o = g.p(a.x + m, a.y + a.h - m);
          pg.drawRectangle({ x: o.x, y: o.y, width: a.w - a.esp, height: a.h - a.esp, rotate: g.graus, borderColor: cor, borderWidth: a.esp });
        } else if (a.tipo === 'realce' || a.tipo === 'corretor') {
          const o = g.p(a.x, a.y + a.h);
          pg.drawRectangle({ x: o.x, y: o.y, width: a.w, height: a.h, rotate: g.graus,
            color: a.tipo === 'realce' ? cor : PDFLib.rgb(1, 1, 1), opacity: a.tipo === 'realce' ? 0.45 : 1,
            blendMode: a.tipo === 'realce' ? PDFLib.BlendMode.Multiply : undefined });
        } else if (a.tipo === 'desenho') {
          const sx = a.w / a.w0, sy = a.h / a.h0;
          const d = a.pts.map((q, k) => { const o = g.p(a.x + q[0] * sx, a.y + q[1] * sy); return (k ? 'L' : 'M') + o.x.toFixed(2) + ' ' + (-o.y).toFixed(2); }).join(' ');
          pg.drawSvgPath(d, { x: 0, y: 0, borderColor: cor, borderWidth: a.esp, borderLineCap: PDFLib.LineCapStyle.Round });
        }
      }
    }
    return doc.save();
  }
  async function exportarImagem() {
    const orig = await PJ.abrirPdf(pdf.bytes);
    const out = await PDFLib.PDFDocument.create();
    for (let i = 0; i < pdf.n; i++) {
      est.progresso(i / pdf.n, 'A processar a página ' + (i + 1) + ' de ' + pdf.n + '…');
      if (!anot[i].length) { out.addPage((await out.copyPages(orig, [i]))[0]); continue; }
      const esc = 2.5;
      const c = await PJ.renderPagina(pdf.docJs, i + 1, esc);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#000';
      for (const a of anot[i]) ctx.fillRect(a.x * esc, a.y * esc, a.w * esc, a.h * esc);
      const img = await out.embedJpg(await (await PJ.canvasBlob(c, 'image/jpeg', 0.9)).arrayBuffer());
      const pg = await pdf.docJs.getPage(i + 1), v = pg.getViewport({ scale: 1 });
      out.addPage([v.width, v.height]).drawImage(img, { x: 0, y: 0, width: v.width, height: v.height });
    }
    return out.save();
  }

  pintarControlos();
  irPara(0).then(() => { if (cfg.aoAbrir) cfg.aoAbrir({ porAssinatura }); });
}

function ferramentaEditor(def, cfg) {
  PJ.registar({
    ...def, cat: 'edi', libs: ['pdflib', 'pdfjs'],
    abrir(p) {
      const est = PJ.estado();
      const zona = PJ.zonaPdf(async f => {
        let pdf;
        try { pdf = await PJ.prepararPdf(f, est); } catch (e) { return est.erro(e); }
        zona.hidden = true; est.remove();
        p.append(PJ.infoFicheiro(f, PJ.plural(pdf.n, 'página', 'páginas'), () => dispatchEvent(new HashChangeEvent('hashchange'))));
        const zonaEd = h('div', { style: { marginTop: '16px' } });
        p.append(zonaEd);
        criarEditor(zonaEd, pdf, cfg);
      });
      p.append(zona, est);
    }
  });
}

ferramentaEditor(
  { id: 'editar', icone: 'editar', nome: 'Editar e anotar', desc: 'Escreve, desenha, realça, tapa texto e junta imagens.', chaves: 'anotar escrever texto desenhar realcar sublinhar imagem formas corretor editar' },
  { ferramentas: ['selecionar', 'texto', 'desenhar', 'realce', 'ret', 'corretor', 'imagem', 'assinatura'], inicial: 'texto',
    textoBotao: 'Guardar PDF editado', sufixo: '-editado.pdf', textoOk: 'Pronto! O PDF editado foi descarregado.',
    nota: h('div', { class: 'aviso' }, ic('aviso'), h('div', null, 'Para mudar um texto que já está no PDF: tapa-o com o ', h('b', null, 'Corretor'), ' e escreve o novo por cima com ', h('b', null, 'Texto'), '.')) });

ferramentaEditor(
  { id: 'assinar', icone: 'assinar', nome: 'Assinar PDF', desc: 'Desenha, escreve ou carrega a tua assinatura e coloca-a no documento.', chaves: 'assinatura rubrica firmar sign' },
  { ferramentas: ['selecionar', 'assinatura', 'texto', 'data'], inicial: 'selecionar',
    textoBotao: 'Guardar PDF assinado', sufixo: '-assinado.pdf', textoOk: 'Pronto! O PDF assinado foi descarregado.',
    aoAbrir: ({ porAssinatura }) => porAssinatura() });

ferramentaEditor(
  { id: 'ocultar', icone: 'ocultar', nome: 'Ocultar informação', desc: 'Tapa de vez dados sensíveis, como nomes, moradas ou números.', chaves: 'rasurar censurar esconder redigir apagar dados sensiveis privacidade redact' },
  { ferramentas: ['selecionar', 'ocultar'], inicial: 'ocultar', raster: true,
    textoBotao: 'Guardar PDF com a informação ocultada', sufixo: '-ocultado.pdf', textoOk: 'Pronto! A informação ocultada foi mesmo removida do PDF.',
    nota: h('div', { class: 'aviso' }, ic('cadeado'), h('div', null, 'As páginas onde ocultares alguma coisa são guardadas como imagem, para que o texto escondido desapareça mesmo e não possa ser copiado. As outras páginas ficam iguais.')) });

/* ---------- Marca d'água ---------- */
PJ.registar({
  id: 'marca', cat: 'edi', icone: 'marca', nome: "Marca d'água", libs: ['pdflib', 'pdfjs'],
  desc: 'Põe um texto como «CONFIDENCIAL» ou «CÓPIA» em todas as páginas.', chaves: 'marca dagua carimbo watermark confidencial copia',
  abrir(p) {
    const est = PJ.estado();
    const zona = PJ.zonaPdf(carregar);
    const area = h('div');
    p.append(zona, area, est);
    const cfg = { texto: 'CONFIDENCIAL', tam: 60, opac: 25, cor: '#d62828', ang: 'diagonal', disp: 'centro', pags: '' };
    let pdf, tempo, vez = 0;
    async function carregar(f) {
      try { pdf = await PJ.prepararPdf(f, est); } catch (e) { return est.erro(e); }
      zona.hidden = true;
      const previa = h('div', { class: 'previa' }, h('div', { class: 'girar' }));
      const texto = h('input', { type: 'text', value: cfg.texto, maxlength: 60 });
      const tam = h('input', { type: 'range', min: 16, max: 140, value: cfg.tam });
      const opac = h('input', { type: 'range', min: 8, max: 90, value: cfg.opac });
      const vTam = h('span', { class: 'val' }, ' ' + cfg.tam), vOpac = h('span', { class: 'val' }, ' ' + cfg.opac + '%');
      const pags = h('input', { type: 'text', placeholder: 'Todas', inputmode: 'numeric' });
      const mudou = () => { clearTimeout(tempo); tempo = setTimeout(previsualizar, 250); };
      texto.oninput = () => { cfg.texto = texto.value; mudou(); };
      tam.oninput = () => { cfg.tam = +tam.value; vTam.textContent = ' ' + tam.value; mudou(); };
      opac.oninput = () => { cfg.opac = +opac.value; vOpac.textContent = ' ' + opac.value + '%'; mudou(); };
      pags.oninput = () => { cfg.pags = pags.value; };
      area.replaceChildren(
        PJ.infoFicheiro(f, PJ.plural(pdf.n, 'página', 'páginas'), () => { area.replaceChildren(); zona.hidden = false; est.limpar(); }),
        h('div', { class: 'campos' },
          PJ.campo('Texto', texto),
          PJ.campo('Cor', PJ.cores(['#d62828', '#1d1b2c', '#8a8a8a', '#1f4fd8', '#6c5ce7', '#0a8f4f'], cfg.cor, c => { cfg.cor = c; mudou(); })),
          PJ.campo('Tamanho', tam, vTam),
          PJ.campo('Transparência', opac, vOpac),
          PJ.campo('Direção', PJ.segmentado([['diagonal', 'Diagonal'], ['horizontal', 'Horizontal']], cfg.ang, v => { cfg.ang = v; mudou(); })),
          PJ.campo('Disposição', PJ.segmentado([['centro', 'Uma ao centro'], ['mosaico', 'Repetida']], cfg.disp, v => { cfg.disp = v; mudou(); })),
          PJ.campo('Páginas (vazio = todas)', pags)),
        h('p', { class: 'dica' }, 'Pré-visualização da primeira página:'), previa,
        PJ.botao('Aplicar e descarregar', aplicar, { icone: 'baixar' }));
      area._previa = previa;
      previsualizar();
    }
    async function desenharMarca(doc, indices) {
      const fonte = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      const t = [...cfg.texto.trim()].map(ch => { try { fonte.encodeText(ch); return ch; } catch (e) { return '?'; } }).join('');
      if (!t) return;
      const cor = PJ.hexRgb(cfg.cor), opacity = cfg.opac / 100;
      for (const i of indices) {
        const pg = doc.getPage(i), g = PJ.geometria(pg);
        const size = cfg.tam, tw = fonte.widthOfTextAtSize(t, size), capH = size * 0.7;
        const angG = cfg.ang === 'horizontal' ? 0 : cfg.disp === 'centro' ? Math.atan2(g.H, g.W) * 180 / Math.PI : 40;
        const th = angG * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th);
        const em = (cx, cy) => {
          const ox = cx - (cs * tw / 2 - sn * capH / 2), oy = cy - (sn * tw / 2 + cs * capH / 2);
          const o = g.p(ox, g.H - oy);
          pg.drawText(t, { x: o.x, y: o.y, size, font: fonte, color: cor, opacity, rotate: PDFLib.degrees(angG + g.rot) });
        };
        if (cfg.disp === 'centro') em(g.W / 2, g.H / 2);
        else {
          const passoA = tw + size * 1.6, passoB = size * 3.4, L = Math.hypot(g.W, g.H) / 2 + tw;
          let linha = 0;
          for (let b = -L; b <= L; b += passoB, linha++) for (let a = -L + (linha % 2) * passoA / 2; a <= L; a += passoA) {
            const cx = g.W / 2 + a * cs - b * sn, cy = g.H / 2 + a * sn + b * cs;
            if (cx > -tw && cx < g.W + tw && cy > -tw && cy < g.H + tw) em(cx, cy);
          }
        }
      }
    }
    async function previsualizar() {
      const minha = ++vez, previa = area._previa;
      if (!previa) return;
      try {
        const um = await PDFLib.PDFDocument.create();
        um.addPage((await um.copyPages(pdf.doc, [0]))[0]);
        await desenharMarca(um, [0]);
        const docJs = await PJ.abrirPdfjs(await um.save());
        const v = (await docJs.getPage(1)).getViewport({ scale: 1 });
        const c = await PJ.renderPagina(docJs, 1, Math.min(2, 520 / v.height) * Math.min(devicePixelRatio || 1, 2));
        if (minha === vez) previa.replaceChildren(c);
        docJs.destroy();
      } catch (e) {}
    }
    async function aplicar() {
      if (!cfg.texto.trim()) return est.erro('Escreve o texto da marca d\'água.');
      try {
        est.info('A aplicar…');
        const doc = await PJ.abrirPdf(pdf.bytes);
        const idx = cfg.pags.trim() ? PJ.lerIntervalo(cfg.pags, pdf.n) : [...Array(pdf.n).keys()];
        if (!idx.length) return est.erro('Não percebi as páginas. Escreve, por exemplo, 1-3, 5.');
        await desenharMarca(doc, idx);
        PJ.baixar(await doc.save(), PJ.semExt(pdf.f.name) + '-marca.pdf');
        est.ok('Pronto! Marca d\'água aplicada a ' + PJ.plural(idx.length, 'página', 'páginas') + '.');
      } catch (e) { est.erro(e); }
    }
  }
});
})();
