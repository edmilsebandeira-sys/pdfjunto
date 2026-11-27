'use strict';
/* PDF Junto — Organizar: juntar, dividir, organizar páginas, cortar */
(() => {
const { h, ic } = PJ;

/* ---------- Juntar ---------- */
PJ.registar({
  id: 'juntar', cat: 'org', icone: 'juntar', nome: 'Juntar PDFs', libs: ['pdflib'],
  desc: 'Junta vários PDFs num só, pela ordem que quiseres.', chaves: 'mesclar unir combinar merge',
  abrir(p) {
    const itens = [];
    const ul = h('ul', { class: 'lista' });
    const est = PJ.estado();
    const dica = h('p', { class: 'dica', hidden: true }, 'Arrasta os ficheiros ou usa as setas para mudar a ordem.');
    const btn = PJ.botao('Juntar e descarregar', juntar, { icone: 'juntar', desativado: true });
    const atualizar = () => { btn.disabled = itens.length < 2; dica.hidden = itens.length < 2; mais.hidden = !itens.length; zona.hidden = !!itens.length; };
    const pintar = PJ.listaOrdenavel(ul, itens, it => [it.f.name, h('small', null, PJ.tamanho(it.f.size) + (it.n ? ' · ' + PJ.plural(it.n, 'página', 'páginas') : ''))], atualizar);
    const juntarFicheiros = fs => {
      for (const f of fs) {
        const it = { f }; itens.push(it);
        f.arrayBuffer().then(b => PDFLib.PDFDocument.load(b, { ignoreEncryption: true })).then(d => { it.n = d.getPageCount(); pintar(); }).catch(() => {});
      }
      pintar(); atualizar(); est.limpar();
    };
    const zona = PJ.zonaPdf(juntarFicheiros, true);
    const mais = PJ.zona({ texto: 'Adicionar mais PDFs', accept: 'application/pdf,.pdf', multiplo: true, compacta: true, icone: 'mais', aoEscolher: fs => juntarFicheiros(fs.filter(PJ.ePdf)) });
    mais.hidden = true;
    p.append(zona, ul, dica, mais, btn, est);
    async function juntar() {
      btn.disabled = true;
      try {
        const final = await PDFLib.PDFDocument.create();
        for (const [k, it] of itens.entries()) {
          est.progresso(k / itens.length, 'A juntar ' + it.f.name + '…');
          const d = await PJ.abrirPdf(await it.f.arrayBuffer());
          (await final.copyPages(d, d.getPageIndices())).forEach(pg => final.addPage(pg));
        }
        PJ.baixar(await final.save(), 'pdf-juntado.pdf');
        est.ok('Pronto! O PDF juntado tem ' + PJ.plural(final.getPageCount(), 'página', 'páginas') + '.');
      } catch (e) { est.erro(e); }
      btn.disabled = itens.length < 2;
    }
  }
});

/* Abre um PDF para ferramentas de páginas: devolve { f, bytes, doc, docJs, n } */
async function prepararPdf(f, est) {
  est.info('A abrir ' + f.name + '…');
  const bytes = await f.arrayBuffer();
  const doc = await PJ.abrirPdf(bytes);
  const docJs = await PJ.abrirPdfjs(bytes);
  est.limpar();
  return { f, bytes, doc, docJs, n: doc.getPageCount() };
}
PJ.prepararPdf = prepararPdf;

/* ---------- Dividir ---------- */
PJ.registar({
  id: 'dividir', cat: 'org', icone: 'dividir', nome: 'Dividir e extrair', libs: ['pdflib', 'pdfjs', 'zip'],
  desc: 'Tira as páginas que queres para um PDF novo, ou separa todas.', chaves: 'separar extrair partir split paginas excluir apagar',
  abrir(p) {
    const est = PJ.estado();
    const zona = PJ.zonaPdf(carregar);
    const area = h('div');
    p.append(zona, area, est);
    let pdf, sel = new Set(), blocos = [], modo = 'extrair';
    async function carregar(f) {
      try { pdf = await prepararPdf(f, est); } catch (e) { return est.erro(e); }
      zona.hidden = true; sel = new Set();
      const intervalo = h('input', { type: 'text', placeholder: 'ex.: 1-3, 5, 8-', inputmode: 'numeric' });
      const conta = h('p', { class: 'dica' });
      const btn = PJ.botao('', criar, { icone: 'baixar' });
      const pintarSel = () => {
        blocos.forEach((b, i) => b.classList.toggle('sel', sel.has(i)));
        conta.textContent = sel.size ? PJ.plural(sel.size, 'página escolhida', 'páginas escolhidas') + ' de ' + pdf.n + '.' : 'Toca nas páginas ou escreve os números.';
        btn.disabled = !sel.size;
        btn.lastChild.textContent = modo === 'extrair' ? 'Criar PDF só com estas páginas' : 'Criar PDF sem estas páginas';
      };
      intervalo.addEventListener('input', () => { sel = new Set(PJ.lerIntervalo(intervalo.value, pdf.n)); pintarSel(); });
      const grelha = h('div', { class: 'pags' });
      blocos = PJ.grelhaPaginas(grelha, pdf.docJs, pdf.n, (d, i) => {
        d.classList.add('clicavel');
        d.onclick = () => { sel.has(i) ? sel.delete(i) : sel.add(i); intervalo.value = PJ.escreverIntervalo(sel); pintarSel(); };
      });
      area.replaceChildren(
        PJ.infoFicheiro(f, PJ.plural(pdf.n, 'página', 'páginas'), () => { area.replaceChildren(); zona.hidden = false; est.limpar(); }),
        h('div', { class: 'campos' },
          PJ.campo('O que queres fazer?', PJ.segmentado([['extrair', 'Ficar com as escolhidas'], ['apagar', 'Apagar as escolhidas']], modo, v => { modo = v; pintarSel(); })),
          PJ.campo('Páginas', intervalo)),
        h('div', { class: 'acoes-l', style: { marginTop: '14px' } },
          h('button', { class: 'btn-s', onclick: () => { sel = new Set(blocos.map((b, i) => i)); intervalo.value = PJ.escreverIntervalo(sel); pintarSel(); } }, 'Escolher todas'),
          h('button', { class: 'btn-s', onclick: () => { sel.clear(); intervalo.value = ''; pintarSel(); } }, 'Limpar')),
        conta, grelha, btn,
        h('button', { class: 'btn-s', style: { width: '100%', marginTop: '10px', padding: '12px' }, onclick: separarTudo }, ic('zip'), 'Separar cada página num PDF (ZIP)'));
      pintarSel();
    }
    async function criar() {
      const idx = [...Array(pdf.n).keys()].filter(i => modo === 'extrair' ? sel.has(i) : !sel.has(i));
      if (!idx.length) return est.erro('Assim o PDF ficava sem nenhuma página.');
      try {
        est.info('A criar…');
        const novo = await PDFLib.PDFDocument.create();
        (await novo.copyPages(pdf.doc, idx)).forEach(pg => novo.addPage(pg));
        PJ.baixar(await novo.save(), PJ.semExt(pdf.f.name) + (modo === 'extrair' ? '-extrato.pdf' : '-editado.pdf'));
        est.ok('Pronto! O novo PDF tem ' + PJ.plural(idx.length, 'página', 'páginas') + '.');
      } catch (e) { est.erro(e); }
    }
    async function separarTudo() {
      try {
        const zip = new JSZip(), base = PJ.semExt(pdf.f.name), dig = String(pdf.n).length;
        for (let i = 0; i < pdf.n; i++) {
          est.progresso(i / pdf.n, 'A separar a página ' + (i + 1) + ' de ' + pdf.n + '…');
          const um = await PDFLib.PDFDocument.create();
          um.addPage((await um.copyPages(pdf.doc, [i]))[0]);
          zip.file(base + '-pagina-' + String(i + 1).padStart(dig, '0') + '.pdf', await um.save());
        }
        PJ.baixar(await zip.generateAsync({ type: 'blob' }), base + '-paginas.zip');
        est.ok('Pronto! Cada página ficou num PDF separado, dentro do ZIP.');
      } catch (e) { est.erro(e); }
    }
  }
});

/* ---------- Organizar páginas ---------- */
PJ.registar({
  id: 'organizar', cat: 'org', icone: 'organizar', nome: 'Organizar páginas', libs: ['pdflib', 'pdfjs'],
  desc: 'Muda a ordem, roda e apaga páginas, tudo num só sítio.', chaves: 'ordenar reordenar girar rodar rotacao excluir apagar eliminar mover',
  abrir(p) {
    const est = PJ.estado();
    const zona = PJ.zonaPdf(carregar);
    const area = h('div');
    p.append(zona, area, est);
    let pdf, ordem = [], blocos = [], grelha, btn, origem = null;
    async function carregar(f) {
      try { pdf = await prepararPdf(f, est); } catch (e) { return est.erro(e); }
      zona.hidden = true;
      ordem = [...Array(pdf.n).keys()].map(i => ({ i, rot: 0, apagada: false }));
      grelha = h('div', { class: 'pags largas' });
      blocos = PJ.grelhaPaginas(grelha, pdf.docJs, pdf.n, (d, i) => {
        const it = ordem[i];
        const pos = () => ordem.indexOf(it);
        d.draggable = true;
        d.append(h('div', { class: 'mini' },
          PJ.miniBotao('esq', 'Mover para trás', () => mover(pos(), pos() - 1)),
          PJ.miniBotao('girarE', 'Rodar para a esquerda', () => rodar(it, -90)),
          PJ.miniBotao('girarD', 'Rodar para a direita', () => rodar(it, 90)),
          PJ.miniBotao('lixo', 'Apagar ou recuperar', () => { it.apagada = !it.apagada; pintar(); }, 'tirar'),
          PJ.miniBotao('dir', 'Mover para a frente', () => mover(pos(), pos() + 1))));
        d.addEventListener('dragstart', e => { origem = pos(); d.classList.add('a-arrastar'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'p'); });
        d.addEventListener('dragend', () => { origem = null; d.classList.remove('a-arrastar'); grelha.querySelectorAll('.por-cima').forEach(x => x.classList.remove('por-cima')); });
        d.addEventListener('dragover', e => { if (origem !== null) { e.preventDefault(); d.classList.add('por-cima'); } });
        d.addEventListener('dragleave', () => d.classList.remove('por-cima'));
        d.addEventListener('drop', e => { if (origem !== null) { e.preventDefault(); mover(origem, pos()); } });
      });
      btn = PJ.botao('Guardar PDF organizado', guardar, { icone: 'baixar' });
      area.replaceChildren(
        PJ.infoFicheiro(f, PJ.plural(pdf.n, 'página', 'páginas'), () => { area.replaceChildren(); zona.hidden = false; est.limpar(); }),
        h('p', { class: 'dica' }, 'Arrasta as páginas para mudar a ordem (no telemóvel usa as setas). O caixote apaga a página; toca outra vez para a recuperar.'),
        h('div', { class: 'acoes-l', style: { marginTop: '12px' } },
          h('button', { class: 'btn-s', onclick: () => { ordem.forEach(it => rodar(it, 90, true)); pintar(); } }, ic('girarD'), 'Rodar todas'),
          h('button', { class: 'btn-s', onclick: () => { ordem.reverse(); pintar(); } }, 'Inverter ordem'),
          h('button', { class: 'btn-s', onclick: () => { ordem.sort((a, b) => a.i - b.i).forEach(it => { it.rot = 0; it.apagada = false; }); pintar(); } }, ic('repor'), 'Repor tudo')),
        grelha, btn);
      pintar();
    }
    function rodar(it, g, semPintar) { it.rot = (it.rot + g + 360) % 360; if (!semPintar) pintar(); }
    function mover(de, para) {
      if (para < 0 || para >= ordem.length || de === para) return;
      const [x] = ordem.splice(de, 1); ordem.splice(para, 0, x); pintar();
    }
    function pintar() {
      ordem.forEach((it, k) => {
        const d = blocos[it.i];
        grelha.appendChild(d);
        d.style.setProperty('--rot', it.rot + 'deg');
        d.classList.toggle('apagada', it.apagada);
        d.querySelector('.leg').textContent = it.apagada ? 'Apagada' : (k + 1) + '. Página ' + (it.i + 1) + (it.rot ? ' · ' + it.rot + '°' : '');
        const bs = d.querySelectorAll('.mini button');
        bs[0].disabled = k === 0; bs[4].disabled = k === ordem.length - 1;
      });
      const ficam = ordem.filter(it => !it.apagada).length;
      btn.disabled = !ficam;
      btn.lastChild.textContent = ficam ? 'Guardar PDF organizado (' + PJ.plural(ficam, 'página', 'páginas') + ')' : 'Não podes apagar todas as páginas';
    }
    async function guardar() {
      try {
        est.info('A guardar…');
        const novo = await PDFLib.PDFDocument.create();
        const ficam = ordem.filter(it => !it.apagada);
        const pags = await novo.copyPages(pdf.doc, ficam.map(it => it.i));
        pags.forEach((pg, k) => {
          if (ficam[k].rot) pg.setRotation(PDFLib.degrees((pg.getRotation().angle + ficam[k].rot) % 360));
          novo.addPage(pg);
        });
        PJ.baixar(await novo.save(), PJ.semExt(pdf.f.name) + '-organizado.pdf');
        est.ok('Pronto! O PDF organizado foi descarregado.');
      } catch (e) { est.erro(e); }
    }
  }
});

/* ---------- Cortar páginas ---------- */
PJ.registar({
  id: 'cortar', cat: 'org', icone: 'cortar', nome: 'Cortar páginas', libs: ['pdflib', 'pdfjs'],
  desc: 'Recorta as margens ou fica só com uma parte da página.', chaves: 'recortar crop margens aparar',
  abrir(p) {
    const est = PJ.estado();
    const zona = PJ.zonaPdf(carregar);
    const area = h('div');
    p.append(zona, area, est);
    let pdf, atual = 0, modo = 'todas', geral, cortes = [], folha, caixa, rotulo, aoRedim;
    const inteiro = () => ({ l: 0.06, t: 0.06, r: 0.94, b: 0.94 });
    const corteAtual = () => modo === 'todas' ? geral : (cortes[atual] || (cortes[atual] = { l: 0, t: 0, r: 1, b: 1 }));
    async function carregar(f) {
      try { pdf = await prepararPdf(f, est); } catch (e) { return est.erro(e); }
      zona.hidden = true; atual = 0; geral = inteiro(); cortes = [];
      folha = h('div', { class: 'folha recorte' });
      caixa = h('div', { class: 'corte' }, h('i', { class: 'nw' }), h('i', { class: 'ne' }), h('i', { class: 'sw' }), h('i', { class: 'se' }));
      rotulo = h('span');
      const ant = PJ.miniBotao('esq', 'Página anterior', () => irPara(atual - 1), 'btn-s');
      const seg = PJ.miniBotao('dir', 'Página seguinte', () => irPara(atual + 1), 'btn-s');
      const palco = h('div', { class: 'palco' }, folha);
      area.replaceChildren(
        PJ.infoFicheiro(f, PJ.plural(pdf.n, 'página', 'páginas'), () => { area.replaceChildren(); zona.hidden = false; est.limpar(); }),
        h('div', { class: 'campos' },
          PJ.campo('Aplicar o corte a', PJ.segmentado([['todas', 'Todas as páginas'], ['esta', 'Página a página']], modo, v => { modo = v; pintarCaixa(); }))),
        h('p', { class: 'dica' }, 'Arrasta os cantos do retângulo para escolher a parte que fica. O que está fora é cortado.'),
        h('div', { class: 'nav-p' }, ant, rotulo, seg), palco,
        h('div', { class: 'acoes-l centro', style: { marginTop: '12px' } }, h('button', { class: 'btn-s', onclick: () => { Object.assign(corteAtual(), { l: 0, t: 0, r: 1, b: 1 }); pintarCaixa(); } }, ic('repor'), 'Página inteira')),
        PJ.botao('Cortar e descarregar', guardar, { icone: 'cortar' }));
      prepararArraste();
      aoRedim = () => irPara(atual);
      addEventListener('resize', aoRedim);
      PJ.aoSair(() => removeEventListener('resize', aoRedim));
      irPara(0);
    }
    async function irPara(i) {
      if (i < 0 || i >= pdf.n) return;
      atual = i;
      rotulo.textContent = 'Página ' + (i + 1) + ' de ' + pdf.n;
      const pg = await pdf.docJs.getPage(i + 1);
      const v = pg.getViewport({ scale: 1 });
      const largura = Math.min(folha.parentElement.clientWidth - 32, 720);
      const esc = Math.min(largura / v.width, Math.max(innerHeight - 190, 420) / v.height);
      folha.style.width = v.width * esc + 'px'; folha.style.height = v.height * esc + 'px';
      const c = await PJ.renderPagina(pdf.docJs, i + 1, esc * Math.min(devicePixelRatio || 1, 2));
      if (atual !== i) return;
      folha.replaceChildren(c, caixa);
      pintarCaixa();
    }
    function pintarCaixa() {
      const c = corteAtual();
      Object.assign(caixa.style, { left: c.l * 100 + '%', top: c.t * 100 + '%', width: (c.r - c.l) * 100 + '%', height: (c.b - c.t) * 100 + '%' });
    }
    function prepararArraste() {
      let ini = null;
      caixa.addEventListener('pointerdown', e => {
        e.preventDefault();
        caixa.setPointerCapture(e.pointerId);
        ini = { x: e.clientX, y: e.clientY, c: { ...corteAtual() }, canto: e.target.tagName === 'I' ? e.target.className : 'mover', r: folha.getBoundingClientRect() };
      });
      caixa.addEventListener('pointermove', e => {
        if (!ini) return;
        const dx = (e.clientX - ini.x) / ini.r.width, dy = (e.clientY - ini.y) / ini.r.height;
        const c = corteAtual(), o = ini.c, min = 0.04, lim = v => Math.max(0, Math.min(1, v));
        if (ini.canto === 'mover') {
          const w = o.r - o.l, hh = o.b - o.t;
          c.l = Math.max(0, Math.min(1 - w, o.l + dx)); c.t = Math.max(0, Math.min(1 - hh, o.t + dy)); c.r = c.l + w; c.b = c.t + hh;
        } else {
          if (ini.canto.includes('w')) c.l = Math.min(lim(o.l + dx), c.r - min);
          if (ini.canto.includes('e')) c.r = Math.max(lim(o.r + dx), c.l + min);
          if (ini.canto.includes('n')) c.t = Math.min(lim(o.t + dy), c.b - min);
          if (ini.canto.includes('s')) c.b = Math.max(lim(o.b + dy), c.t + min);
        }
        pintarCaixa();
      });
      const fim = () => { ini = null; };
      caixa.addEventListener('pointerup', fim); caixa.addEventListener('pointercancel', fim);
    }
    async function guardar() {
      try {
        est.info('A cortar…');
        const doc = await PJ.abrirPdf(pdf.bytes);
        let feitas = 0;
        doc.getPages().forEach((pg, i) => {
          const c = modo === 'todas' ? geral : cortes[i];
          if (!c || (c.l <= 0 && c.t <= 0 && c.r >= 1 && c.b >= 1)) return;
          const g = PJ.geometria(pg);
          const a = g.p(c.l * g.W, c.t * g.H), b = g.p(c.r * g.W, c.b * g.H);
          const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
          pg.setCropBox(x, y, Math.abs(a.x - b.x), Math.abs(a.y - b.y));
          feitas++;
        });
        if (!feitas) return est.erro('Ainda não escolheste nenhum corte.');
        PJ.baixar(await doc.save(), PJ.semExt(pdf.f.name) + '-cortado.pdf');
        est.ok('Pronto! ' + PJ.plural(feitas, 'página cortada', 'páginas cortadas') + '.');
      } catch (e) { est.erro(e); }
    }
  }
});
})();
