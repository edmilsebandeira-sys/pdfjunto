'use strict';
/* PDF Junto — núcleo: utilitários, componentes, navegação */
const PJ = window.PJ = { ferramentas: [] };

/* ---------- DOM ---------- */
function h(tag, attrs, ...filhos) {
  const e = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) e.append(f.nodeType ? f : document.createTextNode(f));
  return e;
}
PJ.h = h;

/* ---------- Ícones (traço simples, 24×24) ---------- */
const ICONES = {
  juntar: 'M8 3v5a4 4 0 0 0 8 0V3M12 12v9M8.5 17.5 12 21l3.5-3.5',
  dividir: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12',
  organizar: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  cortar: 'M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2',
  editar: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  assinar: 'M3 17c2.5-3 4.5-9 6.5-9 2.5 0-1.5 9 1 9 1.5 0 2.5-3.5 4-3.5s1 2.5 2.5 2.5c1 0 2-.7 3-1.5M3 21h18',
  marca: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  ocultar: 'M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 3.9M6.6 6.6A17 17 0 0 0 2.5 12S6 19 12 19a9.7 9.7 0 0 0 5.4-1.6',
  fotos: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5h.01',
  imagens: 'M3 6h11v9H3zM3 12l3-3 3 3 2-2 3 3M17 10h4M19 8l2 2-2 2M10 19h11',
  texto: 'M4 7V5h16v2M12 5v14M9 19h6',
  ocr: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 10h8M8 14h5',
  compactar: 'M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7',
  comprimir: 'M4 5h16v14H4zM12 8v7M9 12l3 3 3-3',
  proteger: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
  desbloquear: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 7.6-1.7M12 15v2',
  reparar: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z',
  doc: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5',
  subir: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  baixar: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  voltar: 'M19 12H5M11 18l-6-6 6-6',
  procurar: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
  lua: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  sol: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  instalar: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  x: 'M18 6 6 18M6 6l12 12',
  cima: 'M12 19V5M6 11l6-6 6 6',
  baixo: 'M12 5v14M6 13l6 6 6-6',
  esq: 'M15 18l-6-6 6-6',
  dir: 'M9 18l6-6-6-6',
  girarD: 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5',
  girarE: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  lixo: 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14',
  repor: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 8v4l3 2',
  cursor: 'M5 3l14 7-6 2-2 6z',
  lapis: 'M3 21l3.8-1 11.7-11.7-2.8-2.8L4 17.2zM14 6.3l2.8 2.8',
  realce: 'M9 11l-6 6v3h4l6-6M21 11l-4.5 4.5a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L13 3',
  ret: 'M4 6h16v12H4z',
  borracha: 'M7 21h10M5 15l9-9 5 5-9 9H8z',
  desfazer: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
  mais: 'M12 5v14M5 12h14',
  copiar: 'M9 9h11v11H9zM5 15H4V4h11v1',
  olho: 'M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  cadeado: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z',
  certo: 'M5 12l5 5 9-10',
  aviso: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  cafe: 'M17 8h1a4 4 0 0 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM6 2v3M10 2v3M14 2v3',
  zip: 'M21 8v13H3V8M1 3h22v5H1zM10 12h4',
  calendario: 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',
  seta: 'M5 12h14M13 6l6 6-6 6',
  menu: 'M4 8h16M4 16h16',
  play: 'M7 5v14l11-7z'
};
function ic(nome) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', ICONES[nome] || ICONES.doc); s.appendChild(p);
  return s;
}
PJ.ic = ic;

/* ---------- Bibliotecas (carregadas só quando são precisas) ---------- */
const LIBS = {
  pdflib: ['https://cdn.jsdelivr.net/npm/@cantoo/pdf-lib@2.11.1/dist/pdf-lib.min.js', () => window.PDFLib],
  pdfjs: ['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', () => window.pdfjsLib],
  zip: ['https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', () => window.JSZip],
  ocr: ['https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js', () => window.Tesseract],
  lenis: ['https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js', () => window.Lenis]
};
const aCarregar = {};
PJ.libs = (...nomes) => Promise.all(nomes.map(n => {
  const [url, pronto] = LIBS[n];
  if (pronto()) return Promise.resolve();
  return aCarregar[n] || (aCarregar[n] = new Promise((ok, falha) => {
    const s = document.createElement('script');
    s.src = url; s.async = true;
    s.onload = () => {
      if (n === 'pdfjs') pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      ok();
    };
    s.onerror = () => { delete aCarregar[n]; s.remove(); falha(new Error('Não foi possível carregar os componentes. Verifica a ligação à internet.')); };
    document.head.appendChild(s);
  }));
}));

/* ---------- Utilitários ---------- */
PJ.tamanho = b => b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
PJ.semExt = n => n.replace(/\.[^.]+$/, '');
PJ.ePdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
PJ.eImg = f => f.type.startsWith('image/');
PJ.plural = (n, s, p) => n + ' ' + (n === 1 ? s : p);
PJ.esperar = ms => new Promise(r => setTimeout(r, ms));
PJ.baixar = (dados, nome, tipo) => {
  const blob = dados instanceof Blob ? dados : new Blob([dados], { type: tipo || 'application/pdf' });
  const a = h('a', { href: URL.createObjectURL(blob), download: nome });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
PJ.hexRgb = hex => { const n = parseInt(hex.slice(1), 16); return PDFLib.rgb((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
PJ.copiar = async texto => { try { await navigator.clipboard.writeText(texto); return true; } catch (e) { return false; } };
PJ.guardado = {
  ler(k) { try { return localStorage.getItem('pj-' + k); } catch (e) { return null; } },
  por(k, v) { try { v == null ? localStorage.removeItem('pj-' + k) : localStorage.setItem('pj-' + k, v); } catch (e) {} }
};

/* Abre um PDF com pdf-lib, com mensagens claras */
PJ.abrirPdf = async (bytes, opcoes = {}) => {
  try {
    return await PDFLib.PDFDocument.load(bytes, { updateMetadata: false, ...opcoes });
  } catch (e) {
    if (e && /encrypt/i.test(e.message || e.name || '')) {
      const err = new Error('Este PDF está protegido com senha. Usa primeiro a ferramenta «Desbloquear PDF».');
      err.senha = true; throw err;
    }
    throw new Error('Não foi possível abrir este PDF. Se estiver danificado, experimenta a ferramenta «Reparar PDF».');
  }
};
PJ.abrirPdfjs = (bytes, senha) => pdfjsLib.getDocument({ data: new Uint8Array(bytes.slice(0)), password: senha, isEvalSupported: false }).promise;
PJ.renderPagina = async (doc, n, escala) => {
  const p = await doc.getPage(n);
  const vp = p.getViewport({ scale: escala });
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(vp.width)); c.height = Math.max(1, Math.round(vp.height));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  await p.render({ canvasContext: ctx, viewport: vp }).promise;
  p.cleanup();
  return c;
};
PJ.canvasBlob = (c, tipo = 'image/jpeg', q = 0.9) => new Promise((ok, falha) => c.toBlob(b => b ? ok(b) : falha(new Error('Falha ao criar a imagem.')), tipo, q));

/* Geometria: converte coordenadas «como se vê» (origem em cima à esquerda, em pontos) para as da página */
PJ.geometria = pagina => {
  const cb = pagina.getCropBox();
  const rot = ((pagina.getRotation().angle % 360) + 360) % 360;
  const deitada = rot === 90 || rot === 270;
  const W = deitada ? cb.height : cb.width, H = deitada ? cb.width : cb.height;
  const p = (dx, dy) => {
    let x, y;
    if (rot === 0) { x = dx; y = cb.height - dy; }
    else if (rot === 90) { x = dy; y = dx; }
    else if (rot === 180) { x = cb.width - dx; y = dy; }
    else { x = cb.width - dy; y = cb.height - dx; }
    return { x: x + cb.x, y: y + cb.y };
  };
  return { W, H, rot, p, graus: PDFLib.degrees(rot) };
};

/* ---------- Componentes ---------- */
PJ.zona = ({ texto, sub, accept, multiplo, aoEscolher, compacta, icone }) => {
  const input = h('input', { type: 'file', accept, multiple: multiplo });
  const z = h('label', { class: 'zona' + (compacta ? ' compacta' : '') },
    h('div', { class: 'ico' }, ic(icone || 'subir')),
    h('div', null, h('b', null, texto), compacta ? null : h('br'), h('small', null, sub || 'ou arrasta para aqui')), input);
  const entregar = lista => { const fs = [...lista]; if (fs.length) aoEscolher(multiplo ? fs : [fs[0]]); };
  input.addEventListener('change', () => { entregar(input.files); input.value = ''; });
  z.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); z.classList.add('ativa'); } });
  z.addEventListener('dragleave', () => z.classList.remove('ativa'));
  z.addEventListener('drop', e => { e.preventDefault(); z.classList.remove('ativa'); entregar(e.dataTransfer.files); });
  return z;
};
PJ.zonaPdf = (aoEscolher, multiplo) => PJ.zona({
  texto: multiplo ? 'Escolhe os teus PDFs' : 'Escolhe um PDF', accept: 'application/pdf,.pdf', multiplo,
  aoEscolher: fs => { const pdfs = fs.filter(PJ.ePdf); if (pdfs.length) aoEscolher(multiplo ? pdfs : pdfs[0]); }
});

PJ.estado = () => {
  const e = h('div', { class: 'estado', role: 'status', 'aria-live': 'polite' });
  const por = (cls, icone, msg) => { e.className = 'estado ' + cls; e.replaceChildren(icone, h('div', null, msg)); };
  e.info = msg => por('info', h('div', { class: 'girar' }), msg);
  e.ok = msg => por('ok', ic('certo'), msg);
  e.erro = msg => por('erro', ic('aviso'), msg && msg.message ? msg.message : msg);
  e.progresso = (frac, msg) => {
    const barra = h('div', { class: 'barra-p' }, h('div', { style: { width: Math.round(frac * 100) + '%' } }));
    por('info', h('div', { class: 'girar' }), h('div', null, msg, barra));
  };
  e.limpar = () => { e.className = 'estado'; e.replaceChildren(); };
  return e;
};
PJ.botao = (texto, onclick, { icone, classe = 'btn largo', desativado } = {}) =>
  h('button', { class: classe, onclick, disabled: desativado }, icone ? ic(icone) : null, texto);
PJ.campo = (rotulo, controlo, extra) => h('label', { class: 'campo' }, h('span', null, rotulo, extra || null), controlo);
PJ.seletor = (opcoes, valor, onchange) => {
  const s = h('select', { onchange }, opcoes.map(([v, t]) => h('option', { value: v }, t)));
  if (valor != null) s.value = valor;
  return s;
};
PJ.segmentado = (opcoes, valor, aoMudar) => {
  const el = h('div', { class: 'seg', role: 'tablist' });
  const pinta = () => el.querySelectorAll('button').forEach(b => b.classList.toggle('ativo', b.dataset.v === valor));
  opcoes.forEach(([v, t]) => el.append(h('button', { type: 'button', 'data-v': v, onclick: () => { valor = v; pinta(); aoMudar(v); } }, t)));
  pinta();
  return el;
};
PJ.cores = (lista, valor, aoMudar) => {
  const el = h('div', { class: 'cores' });
  lista.forEach(c => el.append(h('button', { type: 'button', class: 'cor' + (c === valor ? ' ativa' : ''), style: { background: c }, title: c, onclick: e => {
    el.querySelectorAll('.cor').forEach(b => b.classList.remove('ativa')); e.currentTarget.classList.add('ativa'); aoMudar(c);
  } })));
  return el;
};
PJ.infoFicheiro = (f, extra, aoTrocar) => h('div', { class: 'ficheiro-i' },
  h('div', { class: 'ico' }, ic('doc')),
  h('div', null, h('b', null, f.name), h('small', null, PJ.tamanho(f.size) + (extra ? ' · ' + extra : ''))),
  aoTrocar ? h('button', { class: 'btn-s', onclick: aoTrocar }, 'Trocar') : null);
PJ.miniBotao = (icone, titulo, onclick, classe) => h('button', { type: 'button', title: titulo, 'aria-label': titulo, onclick, class: classe }, ic(icone));

/* Lista ordenável (arrastar no computador, setas no telemóvel) */
PJ.listaOrdenavel = (ul, itens, desenhar, aoMudar) => {
  let origem = null;
  const mover = (de, para) => { if (para < 0 || para >= itens.length || de === para) return; const [x] = itens.splice(de, 1); itens.splice(para, 0, x); pintar(); aoMudar(); };
  const pintar = () => {
    ul.replaceChildren();
    itens.forEach((it, i) => {
      const li = h('li', { class: 'arrasta', draggable: 'true' }, h('span', { class: 'num' }, i + 1), h('div', { class: 'nome' }, desenhar(it, i)),
        h('div', { class: 'mini' },
          PJ.miniBotao('cima', 'Subir', () => mover(i, i - 1)),
          PJ.miniBotao('baixo', 'Descer', () => mover(i, i + 1)),
          PJ.miniBotao('x', 'Tirar', () => { itens.splice(i, 1); pintar(); aoMudar(); }, 'tirar')));
      const [c, b] = li.querySelectorAll('.mini button');
      c.disabled = i === 0; b.disabled = i === itens.length - 1;
      li.addEventListener('dragstart', e => { origem = i; li.classList.add('a-arrastar'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); });
      li.addEventListener('dragend', () => { origem = null; li.classList.remove('a-arrastar'); });
      li.addEventListener('dragover', e => { if (origem !== null) { e.preventDefault(); li.classList.add('por-cima'); } });
      li.addEventListener('dragleave', () => li.classList.remove('por-cima'));
      li.addEventListener('drop', e => { if (origem !== null) { e.preventDefault(); e.stopPropagation(); mover(origem, i); } });
      ul.appendChild(li);
    });
  };
  pintar();
  return pintar;
};

/* Grelha de miniaturas, desenhadas à medida que aparecem no ecrã */
PJ.grelhaPaginas = (alvo, docJs, n, preparar) => {
  alvo.replaceChildren();
  const blocos = [];
  const fila = []; let ocupado = false;
  const seguinte = async () => {
    if (ocupado || !fila.length) return;
    ocupado = true;
    const i = fila.shift();
    try {
      const p = await docJs.getPage(i + 1);
      const v = p.getViewport({ scale: 1 });
      const esc = Math.min(172 / v.width, 216 / v.height);
      const c = await PJ.renderPagina(docJs, i + 1, esc);
      const m = blocos[i] && blocos[i].querySelector('.mold');
      if (m) m.replaceChildren(c);
    } catch (e) {}
    ocupado = false; seguinte();
  };
  const obs = 'IntersectionObserver' in window ? new IntersectionObserver(ents => {
    ents.forEach(en => { if (en.isIntersecting) { obs.unobserve(en.target); fila.push(+en.target.dataset.i); seguinte(); } });
  }, { root: alvo, rootMargin: '200px' }) : null;
  for (let i = 0; i < n; i++) {
    const d = h('div', { class: 'pag', 'data-i': i },
      h('span', { class: 'marca-p' }, ic('certo')),
      h('div', { class: 'mold' }, h('div', { class: 'ph' }, i + 1)),
      h('div', { class: 'leg' }, 'Página ' + (i + 1)));
    preparar && preparar(d, i);
    alvo.appendChild(d); blocos.push(d);
    obs ? obs.observe(d) : fila.push(i);
  }
  if (!obs) seguinte();
  return blocos;
};

/* Converte um intervalo escrito ("1-3, 5") em índices */
PJ.lerIntervalo = (txt, n) => {
  const r = new Set();
  for (const parte of txt.split(/[,;\s]+/).filter(Boolean)) {
    const m = parte.match(/^(\d+)(?:-(\d*))?$/);
    if (!m) continue;
    let a = +m[1], b = m[2] === undefined ? a : (m[2] === '' ? n : +m[2]);
    if (a > b) [a, b] = [b, a];
    for (let i = Math.max(1, a); i <= Math.min(n, b); i++) r.add(i - 1);
  }
  return [...r].sort((x, y) => x - y);
};
PJ.escreverIntervalo = idx => {
  const s = [...idx].sort((a, b) => a - b), partes = [];
  for (let i = 0; i < s.length; i++) {
    let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
    partes.push(j > i ? (s[i] + 1) + '-' + (s[j] + 1) : String(s[i] + 1)); i = j;
  }
  return partes.join(', ');
};

/* Modal simples */
PJ.modal = (titulo, corpo, botoes, aoFechar) => {
  const fundo = h('div', { class: 'fundo-m' });
  let fechado = false;
  const fechar = () => { if (fechado) return; fechado = true; fundo.remove(); document.removeEventListener('keydown', tecla); aoFechar && aoFechar(); };
  const tecla = e => { if (e.key === 'Escape') fechar(); };
  fundo.append(h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' }, h('h2', null, titulo), corpo, h('div', { class: 'fim-m' }, botoes(fechar))));
  fundo.addEventListener('pointerdown', e => { if (e.target === fundo) fechar(); });
  document.addEventListener('keydown', tecla);
  document.body.appendChild(fundo);
  return fechar;
};

/* ---------- Categorias e registo ---------- */
PJ.categorias = [
  { id: 'org', nome: 'Organizar', desc: 'Juntar, separar e arrumar páginas' },
  { id: 'edi', nome: 'Editar e assinar', desc: 'Escrever, desenhar, assinar e proteger informação' },
  { id: 'con', nome: 'Converter', desc: 'De e para PDF, e reconhecimento de texto' },
  { id: 'oti', nome: 'Otimizar e segurança', desc: 'Ficheiros mais leves, senhas e reparação' }
];
PJ.registar = def => PJ.ferramentas.push(def);

/* ---------- Navegação ---------- */
let aoSair = null;
PJ.aoSair = fn => { aoSair = fn; };
const corCat = (el, cat) => { el.style.setProperty('--cc', `var(--c-${cat})`); el.style.setProperty('--cs', `var(--c-${cat}-s)`); };

/* Mosaico com o ícone de uma ferramenta, na cor da categoria */
PJ.tile = (icone, cat, extra) => h('span', { class: 'tile t-' + cat + (extra ? ' ' + extra : '') }, ic(icone));

function desenharInicio() {
  const inicio = document.getElementById('inicio');
  if (inicio.dataset.pronto) return;
  inicio.dataset.pronto = '1';
  if (PJ.desenharInicio) PJ.desenharInicio(inicio);
}

async function abrirFerramenta(f) {
  const vista = document.getElementById('vista');
  const painel = h('div', { class: 'painel' }, h('div', { class: 'carregar' }, h('div', { class: 'girar' }), 'A preparar…'));
  const cab = h('div', { class: 'cab-f' }, PJ.tile(f.icone, f.cat), h('div', null, h('h1', null, f.nome), h('p', null, f.desc)));
  corCat(cab, f.cat);
  vista.replaceChildren(h('a', { class: 'voltar', href: '#/' }, ic('voltar'), 'Todas as ferramentas'), cab, painel);
  document.title = f.nome + ' · PDF Junto';
  const minha = vista.dataset.vez = String(Date.now());
  try {
    await PJ.libs(...(f.libs || []));
    if (vista.dataset.vez !== minha) return;
    painel.replaceChildren();
    await f.abrir(painel);
  } catch (e) {
    painel.replaceChildren(Object.assign(PJ.estado(), {}));
    painel.firstChild.erro(e);
  }
}

let posInicio = null, irDepois = null;
function rota() {
  if (aoSair) { try { aoSair(); } catch (e) {} aoSair = null; }
  document.querySelectorAll('.fundo-m').forEach(m => m.remove());
  const id = location.hash.replace(/^#\/?/, '');
  const f = PJ.ferramentas.find(x => x.id === id);
  const inicio = document.getElementById('inicio'), vista = document.getElementById('vista');
  if (f) {
    if (!inicio.hidden) posInicio = scrollY;
    PJ.inicioAtivo && PJ.inicioAtivo(false);
    inicio.hidden = true; vista.hidden = false; document.body.classList.add('em-ferramenta');
    abrirFerramenta(f);
    window.scrollTo(0, 0);
  } else {
    vista.hidden = true; vista.replaceChildren(); inicio.hidden = false; document.body.classList.remove('em-ferramenta');
    desenharInicio(); document.title = 'PDF Junto · Ferramentas grátis de PDF';
    window.scrollTo(0, irDepois ? 0 : (posInicio || 0)); posInicio = null;
    PJ.inicioAtivo && PJ.inicioAtivo(true);
    if (irDepois) { const alvo = irDepois; irDepois = null; requestAnimationFrame(() => PJ.irPara(alvo, true)); }
  }
}

/* Leva a uma secção da página inicial (mesmo vindo de uma ferramenta) */
PJ.irPara = (alvo, imediato) => {
  const inicio = document.getElementById('inicio');
  if (inicio.hidden) { irDepois = alvo; location.hash = '#/'; return; }
  const el = document.getElementById(alvo);
  if (!el) return;
  if (PJ.rolarPara) PJ.rolarPara(el, imediato);
  else el.scrollIntoView({ behavior: imediato ? 'auto' : 'smooth' });
};

/* ---------- Arranque ---------- */
function iniciar() {
  const bTema = document.getElementById('tema');
  const porTema = escuro => {
    document.body.classList.toggle('escuro', escuro);
    bTema.replaceChildren(ic(escuro ? 'sol' : 'lua'));
    bTema.title = escuro ? 'Modo claro' : 'Modo escuro';
    document.documentElement.className = escuro ? 'e' : '';
    document.querySelector('meta[name=theme-color]').content = escuro ? '#0d0d0c' : '#f3f2ee';
  };
  const guardadoTema = PJ.guardado.ler('tema');
  porTema(guardadoTema ? guardadoTema === 'escuro' : matchMedia('(prefers-color-scheme: dark)').matches);
  bTema.onclick = () => { const e = !document.body.classList.contains('escuro'); porTema(e); PJ.guardado.por('tema', e ? 'escuro' : 'claro'); };

  const bInst = document.getElementById('instalar'), bComecar = document.getElementById('comecar');
  bInst.prepend(ic('instalar'));
  let pedido = null;
  const mostrarInst = v => { bInst.hidden = !v; bComecar.hidden = v; document.body.classList.toggle('instalavel', v); };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; mostrarInst(true); });
  PJ.podeInstalar = () => !!pedido;
  PJ.instalar = async () => { if (!pedido) return false; pedido.prompt(); let r = null; try { r = await pedido.userChoice; } catch (e) {} pedido = null; mostrarInst(false); return r && r.outcome === 'accepted'; };
  bInst.onclick = PJ.instalar;
  addEventListener('appinstalled', () => mostrarInst(false));
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

  /* Navegação do cabeçalho */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ir]');
    if (b) { e.preventDefault(); fecharMenu(); PJ.irPara(b.dataset.ir); }
  });
  const topo = document.getElementById('topo'), bMais = document.getElementById('mais');
  bMais.append(ic('menu'));
  let menu = null;
  const fecharMenu = () => { if (menu) { menu.remove(); menu = null; bMais.setAttribute('aria-expanded', 'false'); } };
  bMais.onclick = e => {
    e.stopPropagation();
    if (menu) return fecharMenu();
    menu = h('div', { class: 'menu-n' }, [...document.querySelectorAll('.nav-l .ln')].map(l => h('button', { class: 'ln', 'data-ir': l.dataset.ir }, l.textContent)));
    bMais.parentNode.append(menu); bMais.setAttribute('aria-expanded', 'true');
  };
  document.addEventListener('pointerdown', e => { if (menu && !menu.contains(e.target) && e.target !== bMais && !bMais.contains(e.target)) fecharMenu(); });
  const compactar = () => topo.classList.toggle('compacto', scrollY > 60);
  addEventListener('scroll', compactar, { passive: true }); compactar();

  document.querySelector('.kofi').prepend(ic('cafe'));
  addEventListener('hashchange', rota);
  rota();
}
/* Os scripts das ferramentas usam "defer" e correm antes do DOMContentLoaded */
document.readyState === 'complete' ? iniciar() : document.addEventListener('DOMContentLoaded', iniciar);
