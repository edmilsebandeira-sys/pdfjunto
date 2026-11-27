'use strict';
/* PDF Junto — Converter, otimizar e segurança */
(() => {
const { h, ic } = PJ;

function lerImagem(f, max, tipo = 'image/jpeg', q = 0.9, fundoBranco = true) {
  return new Promise((ok, falha) => {
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      let w = img.naturalWidth, hh = img.naturalHeight;
      if (max && (w > max || hh > max)) { const r = Math.min(max / w, max / hh); w = Math.round(w * r); hh = Math.round(hh * r); }
      const c = h('canvas', { width: w, height: hh });
      const ctx = c.getContext('2d');
      if (fundoBranco) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, hh); }
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, hh);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? ok({ blob: b, w, h: hh, canvas: c }) : falha(new Error('Não foi possível converter ' + f.name + '.')), tipo, q);
    };
    img.onerror = () => { URL.revokeObjectURL(url); falha(new Error('Não consegui abrir ' + f.name + '. Este formato pode não ser suportado.')); };
    img.src = url;
  });
}

/* ---------- Fotos para PDF ---------- */
PJ.registar({
  id: 'fotos-pdf', cat: 'con', icone: 'fotos', nome: 'Fotos para PDF', libs: ['pdflib'],
  desc: 'Junta fotos de documentos num único PDF, pela ordem que quiseres.', chaves: 'imagens jpg png converter digitalizar scanner',
  abrir(p) {
    const fotos = [], cfg = { pag: 'a4', marg: 20 };
    const ul = h('ul', { class: 'lista' }), est = PJ.estado();
    const btn = PJ.botao('Criar PDF', criar, { icone: 'doc', desativado: true });
    const atualizar = () => { btn.disabled = !fotos.length; zona.hidden = !!fotos.length; mais.hidden = !fotos.length; };
    const pintar = PJ.listaOrdenavel(ul, fotos, f => [f.name, h('small', null, PJ.tamanho(f.size))], atualizar);
    const juntar = fs => { fotos.push(...fs.filter(PJ.eImg)); pintar(); atualizar(); est.limpar(); };
    const zona = PJ.zona({ texto: 'Escolhe as tuas fotos', accept: 'image/*', multiplo: true, icone: 'fotos', aoEscolher: juntar });
    const mais = PJ.zona({ texto: 'Adicionar mais fotos', accept: 'image/*', multiplo: true, compacta: true, icone: 'mais', aoEscolher: juntar });
    mais.hidden = true;
    p.append(zona, ul, mais,
      h('div', { class: 'campos' },
        PJ.campo('Tamanho da página', PJ.seletor([['a4', 'A4'], ['carta', 'Carta (EUA)'], ['ajustar', 'Igual à foto']], cfg.pag, e => { cfg.pag = e.target.value; })),
        PJ.campo('Margens', PJ.seletor([['0', 'Sem margem'], ['20', 'Pequenas'], ['40', 'Grandes']], String(cfg.marg), e => { cfg.marg = +e.target.value; }))),
      btn, est);
    async function criar() {
      btn.disabled = true;
      try {
        const pdf = await PDFLib.PDFDocument.create(), m = cfg.marg;
        for (const [k, f] of fotos.entries()) {
          est.progresso(k / fotos.length, 'A juntar ' + f.name + '…');
          const { blob, w, h: hh } = await lerImagem(f, 2500);
          const img = await pdf.embedJpg(await blob.arrayBuffer());
          let pw, ph;
          if (cfg.pag === 'ajustar') { const e = Math.min(1, 842 / Math.max(w, hh)); pw = w * e + 2 * m; ph = hh * e + 2 * m; }
          else { [pw, ph] = cfg.pag === 'a4' ? [595.28, 841.89] : [612, 792]; if (w > hh) [pw, ph] = [ph, pw]; }
          const e = Math.min((pw - 2 * m) / w, (ph - 2 * m) / hh);
          pdf.addPage([pw, ph]).drawImage(img, { x: (pw - w * e) / 2, y: (ph - hh * e) / 2, width: w * e, height: hh * e });
        }
        PJ.baixar(await pdf.save(), 'fotos.pdf');
        est.ok('Pronto! O PDF tem ' + PJ.plural(fotos.length, 'página', 'páginas') + '.');
      } catch (e) { est.erro(e); }
      btn.disabled = !fotos.length;
    }
  }
});

/* ---------- PDF para imagens ---------- */
PJ.registar({
  id: 'pdf-imagens', cat: 'con', icone: 'imagens', nome: 'PDF para imagens', libs: ['pdflib', 'pdfjs', 'zip'],
  desc: 'Transforma cada página numa imagem JPG ou PNG.', chaves: 'converter jpg png foto exportar imagem',
  abrir(p) {
    const est = PJ.estado(), area = h('div');
    const cfg = { fmt: 'image/jpeg', ppp: 150, pags: '' };
    let pdf;
    const zona = PJ.zonaPdf(async f => {
      try { pdf = await PJ.prepararPdf(f, est); } catch (e) { return est.erro(e); }
      zona.hidden = true;
      const pags = h('input', { type: 'text', placeholder: 'Todas', inputmode: 'numeric', oninput: e => { cfg.pags = e.target.value; } });
      area.replaceChildren(
        PJ.infoFicheiro(f, PJ.plural(pdf.n, 'página', 'páginas'), () => { area.replaceChildren(); zona.hidden = false; est.limpar(); }),
        h('div', { class: 'campos' },
          PJ.campo('Formato', PJ.segmentado([['image/jpeg', 'JPG'], ['image/png', 'PNG']], cfg.fmt, v => { cfg.fmt = v; })),
          PJ.campo('Qualidade', PJ.seletor([['96', 'Leve (para ecrã)'], ['150', 'Normal'], ['300', 'Alta (para imprimir)']], String(cfg.ppp), e => { cfg.ppp = +e.target.value; })),
          PJ.campo('Páginas (vazio = todas)', pags)),
        PJ.botao('Converter e descarregar', converter, { icone: 'baixar' }));
    });
    p.append(zona, area, est);
    async function converter() {
      const idx = cfg.pags.trim() ? PJ.lerIntervalo(cfg.pags, pdf.n) : [...Array(pdf.n).keys()];
      if (!idx.length) return est.erro('Não percebi as páginas. Escreve, por exemplo, 1-3, 5.');
      try {
        const ext = cfg.fmt === 'image/png' ? 'png' : 'jpg', base = PJ.semExt(pdf.f.name), dig = String(pdf.n).length;
        const zip = idx.length > 1 ? new JSZip() : null;
        for (const [k, i] of idx.entries()) {
          est.progresso(k / idx.length, 'A converter a página ' + (i + 1) + '…');
          const c = await PJ.renderPagina(pdf.docJs, i + 1, cfg.ppp / 72);
          const blob = await PJ.canvasBlob(c, cfg.fmt, 0.9);
          const nome = base + '-pagina-' + String(i + 1).padStart(dig, '0') + '.' + ext;
          zip ? zip.file(nome, blob) : PJ.baixar(blob, nome);
        }
        if (zip) PJ.baixar(await zip.generateAsync({ type: 'blob' }), base + '-imagens.zip');
        est.ok(zip ? 'Pronto! As ' + idx.length + ' imagens estão dentro do ZIP.' : 'Pronto! A imagem foi descarregada.');
      } catch (e) { est.erro(e); }
    }
  }
});

/* ---------- PDF para texto ---------- */
PJ.registar({
  id: 'pdf-texto', cat: 'con', icone: 'texto', nome: 'PDF para texto', libs: ['pdflib', 'pdfjs'],
  desc: 'Tira todo o texto do PDF para copiares ou guardares.', chaves: 'extrair texto copiar txt converter word',
  abrir(p) {
    const est = PJ.estado(), area = h('div');
    const zona = PJ.zonaPdf(async f => {
      let pdf;
      try { pdf = await PJ.prepararPdf(f, est); } catch (e) { return est.erro(e); }
      zona.hidden = true;
      const partes = [];
      for (let i = 1; i <= pdf.n; i++) {
        est.progresso((i - 1) / pdf.n, 'A ler a página ' + i + '…');
        const tc = await (await pdf.docJs.getPage(i)).getTextContent();
        let t = '';
        for (const it of tc.items) t += it.str + (it.hasEOL ? '\n' : '');
        partes.push(t.replace(/[ \t]+\n/g, '\n').trim());
      }
      const texto = partes.map((t, i) => pdf.n > 1 ? `— Página ${i + 1} —\n${t}` : t).join('\n\n');
      const vazio = partes.join('').replace(/\s/g, '').length < 20 * pdf.n;
      est.limpar();
      const saida = h('textarea', { class: 'saida', readonly: true }, texto);
      area.replaceChildren(
        PJ.infoFicheiro(f, PJ.plural(pdf.n, 'página', 'páginas'), () => { area.replaceChildren(); zona.hidden = false; est.limpar(); }),
        h('div', { class: 'aviso', hidden: !vazio }, ic('aviso'), h('div', null, 'Este PDF tem pouco ou nenhum texto, talvez porque é uma digitalização. Experimenta ', h('a', { href: '#/ocr' }, 'Reconhecer texto (OCR)'), '.')),
        saida,
        h('div', { class: 'acoes-l', style: { marginTop: '12px' } },
          h('button', { class: 'btn', onclick: async e => { const ok = await PJ.copiar(saida.value); e.currentTarget.lastChild.textContent = ok ? 'Copiado!' : 'Seleciona e copia'; } }, ic('copiar'), 'Copiar texto'),
          h('button', { class: 'btn-s', style: { padding: '13px 18px' }, onclick: () => PJ.baixar(new Blob([saida.value], { type: 'text/plain;charset=utf-8' }), PJ.semExt(f.name) + '.txt') }, ic('baixar'), 'Descarregar .txt')));
    });
    p.append(zona, area, est);
  }
});

/* ---------- Reconhecer texto (OCR) ---------- */
PJ.registar({
  id: 'ocr', cat: 'con', icone: 'ocr', nome: 'Reconhecer texto (OCR)', libs: ['pdflib', 'pdfjs'],
  desc: 'Lê o texto de digitalizações e fotos e cria um PDF pesquisável.', chaves: 'ocr digitalizacao scanner foto texto pesquisavel reconhecer ler',
  abrir(p) {
    const est = PJ.estado(), area = h('div');
    const cfg = { lingua: 'por', pdf: true };
    let fontes = [], nome = 'documento';
    const resultado = h('div');
    const zona = PJ.zona({ texto: 'Escolhe um PDF ou fotos', sub: 'Digitalizações, fotos de documentos, capturas de ecrã…', accept: 'application/pdf,.pdf,image/*', multiplo: true, icone: 'ocr', aoEscolher: fs => {
      const pdfF = fs.find(PJ.ePdf);
      fontes = pdfF ? [pdfF] : fs.filter(PJ.eImg);
      if (!fontes.length) return;
      nome = PJ.semExt(fontes[0].name);
      zona.hidden = true;
      area.replaceChildren(
        ...fontes.slice(0, 3).map(f => PJ.infoFicheiro(f)), h('p', { class: 'dica', hidden: fontes.length <= 3 }, '… e mais ' + (fontes.length - 3) + '.'),
        h('div', { class: 'campos' },
          PJ.campo('Língua do documento', PJ.seletor([['por', 'Português'], ['eng', 'Inglês'], ['spa', 'Espanhol'], ['fra', 'Francês'], ['deu', 'Alemão'], ['ita', 'Italiano']], cfg.lingua, e => { cfg.lingua = e.target.value; })),
          PJ.campo('Resultado', PJ.segmentado([['pdf', 'Texto + PDF pesquisável'], ['txt', 'Só o texto']], cfg.pdf ? 'pdf' : 'txt', v => { cfg.pdf = v === 'pdf'; }))),
        h('p', { class: 'dica' }, 'Na primeira utilização são descarregados alguns megabytes para o reconhecimento funcionar. Depois fica mais rápido.'),
        PJ.botao('Reconhecer texto', correr, { icone: 'ocr' }), resultado);
    } });
    p.append(zona, area, est);
    async function correr(e) {
      const btn = e.currentTarget; btn.disabled = true;
      resultado.replaceChildren();
      let worker;
      try {
        est.info('A preparar o reconhecimento…');
        await PJ.libs('ocr');
        let paginaAtual = 0, total = 1;
        worker = await Tesseract.createWorker(cfg.lingua, 1, {
          logger: m => {
            if (m.status === 'recognizing text') est.progresso((paginaAtual + m.progress) / total, 'A ler a página ' + (paginaAtual + 1) + ' de ' + total + '…');
            else if (/load|initializ/.test(m.status)) est.progresso(m.progress || 0, 'A descarregar o reconhecimento de texto…');
          }
        });
        const imagens = [];
        if (PJ.ePdf(fontes[0])) {
          const bytes = await fontes[0].arrayBuffer();
          let docJs;
          try { docJs = await PJ.abrirPdfjs(bytes); } catch (err) { throw new Error('Não foi possível abrir este PDF. Se tiver senha, usa primeiro «Desbloquear PDF».'); }
          total = docJs.numPages;
          for (let i = 1; i <= total; i++) imagens.push(() => PJ.renderPagina(docJs, i, 3));
        } else {
          total = fontes.length;
          for (const f of fontes) imagens.push(async () => (await lerImagem(f, 3000)).canvas);
        }
        const textos = [], pdfs = [];
        for (let i = 0; i < total; i++) {
          paginaAtual = i;
          const c = await imagens[i]();
          const { data } = await worker.recognize(c, { pdfTitle: nome }, { text: true, pdf: cfg.pdf });
          textos.push(data.text.trim());
          if (cfg.pdf && data.pdf) pdfs.push(Uint8Array.from(data.pdf));
        }
        const texto = textos.map((t, i) => total > 1 ? `— Página ${i + 1} —\n${t}` : t).join('\n\n');
        const saida = h('textarea', { class: 'saida' }, texto);
        const acoes = h('div', { class: 'acoes-l', style: { marginTop: '12px' } },
          h('button', { class: 'btn-s', onclick: async ev => { const ok = await PJ.copiar(saida.value); ev.currentTarget.lastChild.textContent = ok ? 'Copiado!' : 'Seleciona e copia'; } }, ic('copiar'), 'Copiar texto'),
          h('button', { class: 'btn-s', onclick: () => PJ.baixar(new Blob([saida.value], { type: 'text/plain;charset=utf-8' }), nome + '.txt') }, ic('baixar'), 'Descarregar .txt'));
        if (pdfs.length) {
          const final = await PDFLib.PDFDocument.create();
          for (const b of pdfs) { const d = await PDFLib.PDFDocument.load(b); (await final.copyPages(d, d.getPageIndices())).forEach(pg => final.addPage(pg)); }
          const bytesPdf = await final.save();
          acoes.prepend(h('button', { class: 'btn', onclick: () => PJ.baixar(bytesPdf, nome + '-pesquisavel.pdf') }, ic('baixar'), 'Descarregar PDF pesquisável'));
          PJ.baixar(bytesPdf, nome + '-pesquisavel.pdf');
        }
        resultado.replaceChildren(saida, acoes);
        est.ok(texto.replace(/\s|—|Página \d+/g, '').length ? 'Pronto! Revê o texto: o reconhecimento automático pode ter pequenos erros.' : 'Não encontrei texto. Experimenta com uma imagem mais nítida ou outra língua.');
      } catch (err) { est.erro(err); }
      if (worker) worker.terminate().catch(() => {});
      btn.disabled = false;
    }
  }
});

/* ---------- Compactar PDF ---------- */
PJ.registar({
  id: 'compactar', cat: 'oti', icone: 'compactar', nome: 'Compactar PDF', libs: ['pdflib', 'pdfjs'],
  desc: 'Deixa o PDF mais leve para enviar por email ou WhatsApp.', chaves: 'comprimir reduzir tamanho leve diminuir otimizar',
  abrir(p) {
    const est = PJ.estado(), area = h('div');
    let pdf, nivel = 'media';
    const NIVEIS = [
      ['leve', 'Sem perder qualidade', 'Limpa e reorganiza o ficheiro. O texto continua igual; a redução costuma ser pequena.'],
      ['media', 'Recomendada', 'Boa redução com aspeto quase igual. As páginas passam a imagem (o texto deixa de se poder copiar).'],
      ['forte', 'Máxima', 'O ficheiro mais pequeno possível, com menos nitidez. Ideal para enviar por mensagem.']
    ];
    const zona = PJ.zonaPdf(async f => {
      try { pdf = await PJ.prepararPdf(f, est); } catch (e) { return est.erro(e); }
      zona.hidden = true;
      const niveis = h('div', { class: 'niveis' });
      const pintar = () => niveis.querySelectorAll('.nivel').forEach(n => { n.classList.toggle('ativo', n.dataset.v === nivel); n.querySelector('input').checked = n.dataset.v === nivel; });
      NIVEIS.forEach(([v, t, d]) => niveis.append(h('label', { class: 'nivel', 'data-v': v, onclick: () => { nivel = v; pintar(); } }, h('input', { type: 'radio', name: 'nivel' }), h('div', null, h('b', null, t), h('small', null, d)))));
      area.replaceChildren(PJ.infoFicheiro(f, PJ.plural(pdf.n, 'página', 'páginas'), () => { area.replaceChildren(); zona.hidden = false; est.limpar(); }), niveis, PJ.botao('Compactar', compactar, { icone: 'compactar' }));
      pintar();
    });
    p.append(zona, area, est);
    async function compactar(e) {
      const btn = e.currentTarget; btn.disabled = true;
      try {
        let bytes;
        if (nivel === 'leve') {
          est.info('A compactar…');
          const novo = await PDFLib.PDFDocument.create();
          (await novo.copyPages(pdf.doc, pdf.doc.getPageIndices())).forEach(pg => novo.addPage(pg));
          bytes = await novo.save({ useObjectStreams: true });
        } else {
          const [esc, q] = nivel === 'media' ? [130 / 72, 0.62] : [90 / 72, 0.45];
          const novo = await PDFLib.PDFDocument.create();
          for (let i = 1; i <= pdf.n; i++) {
            est.progresso((i - 1) / pdf.n, 'A compactar a página ' + i + ' de ' + pdf.n + '…');
            const c = await PJ.renderPagina(pdf.docJs, i, esc);
            const img = await novo.embedJpg(await (await PJ.canvasBlob(c, 'image/jpeg', q)).arrayBuffer());
            const v = (await pdf.docJs.getPage(i)).getViewport({ scale: 1 });
            novo.addPage([v.width, v.height]).drawImage(img, { x: 0, y: 0, width: v.width, height: v.height });
          }
          bytes = await novo.save({ useObjectStreams: true });
        }
        const antes = pdf.f.size, depois = bytes.length;
        if (depois >= antes * 0.97) est.erro('Este PDF já está bem compactado: com este nível não ficava mais leve (' + PJ.tamanho(antes) + '). ' + (nivel !== 'forte' ? 'Experimenta um nível mais forte.' : ''));
        else {
          PJ.baixar(bytes, PJ.semExt(pdf.f.name) + '-compactado.pdf');
          est.ok('Pronto! De ' + PJ.tamanho(antes) + ' para ' + PJ.tamanho(depois) + ' (menos ' + Math.round((1 - depois / antes) * 100) + '%).');
        }
      } catch (err) { est.erro(err); }
      btn.disabled = false;
    }
  }
});

/* ---------- Comprimir imagens ---------- */
PJ.registar({
  id: 'comprimir-imagens', cat: 'oti', icone: 'comprimir', nome: 'Comprimir imagens', libs: ['zip'],
  desc: 'Deixa fotos mais leves e muda o formato (WebP, JPG ou PNG).', chaves: 'fotos reduzir tamanho webp jpg png converter imagem',
  abrir(p) {
    let imagens = [], prontas = [], pedido = 0, tempo;
    const cfg = { fmt: 'image/webp', max: 1280, q: 60 };
    const est = PJ.estado(), ul = h('ul', { class: 'lista' });
    const vQ = h('span', { class: 'val' }, ' 60%');
    const q = h('input', { type: 'range', min: 10, max: 95, value: cfg.q, oninput: () => { cfg.q = +q.value; vQ.textContent = ' ' + q.value + '%'; mudou(); } });
    const btnZip = h('button', { class: 'btn largo', hidden: true, onclick: baixarZip }, ic('zip'), 'Descarregar todas (ZIP)');
    const juntar = fs => { imagens.push(...fs.filter(PJ.eImg)); zona.hidden = true; mais.hidden = false; processar(); };
    const zona = PJ.zona({ texto: 'Escolhe as tuas imagens', accept: 'image/*', multiplo: true, icone: 'fotos', aoEscolher: juntar });
    const mais = PJ.zona({ texto: 'Adicionar mais imagens', accept: 'image/*', multiplo: true, compacta: true, icone: 'mais', aoEscolher: juntar });
    mais.hidden = true;
    const qCampo = PJ.campo('Qualidade', q, vQ);
    const mudou = () => { if (!imagens.length) return; clearTimeout(tempo); tempo = setTimeout(processar, 300); };
    p.append(zona,
      h('div', { class: 'campos' },
        PJ.campo('Formato', PJ.seletor([['image/webp', 'WebP (mais leve)'], ['image/jpeg', 'JPG'], ['image/png', 'PNG (sem perda)']], cfg.fmt, e => { cfg.fmt = e.target.value; qCampo.hidden = cfg.fmt === 'image/png'; mudou(); })),
        PJ.campo('Tamanho máximo', PJ.seletor([['0', 'Original'], ['1920', 'Grande (1920 px)'], ['1280', 'Médio (1280 px)'], ['800', 'Pequeno (800 px)']], String(cfg.max), e => { cfg.max = +e.target.value; mudou(); })),
        qCampo),
      h('p', { class: 'dica' }, 'Muda as opções e o resultado atualiza sozinho.'),
      ul, mais, btnZip, est);
    PJ.aoSair(() => prontas.forEach(x => URL.revokeObjectURL(x.url)));
    async function processar() {
      const meu = ++pedido;
      if (!imagens.length) { ul.replaceChildren(); est.limpar(); btnZip.hidden = true; zona.hidden = false; mais.hidden = true; return; }
      est.info('A processar…');
      try {
        const ext = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }[cfg.fmt];
        const res = [], usados = new Set();
        let antes = 0, depois = 0;
        for (const f of imagens) {
          const r = await lerImagem(f, cfg.max, cfg.fmt, cfg.q / 100, cfg.fmt === 'image/jpeg');
          if (meu !== pedido) return;
          antes += f.size; depois += r.blob.size;
          let nome = PJ.semExt(f.name) + '-leve.' + ext, k = 2;
          while (usados.has(nome)) nome = PJ.semExt(f.name) + '-leve-' + k++ + '.' + ext;
          usados.add(nome);
          res.push({ f, r, nome });
        }
        prontas.forEach(x => URL.revokeObjectURL(x.url));
        prontas = res.map(({ r, nome }) => ({ nome, blob: r.blob, url: URL.createObjectURL(r.blob) }));
        ul.replaceChildren(...res.map(({ f, r }, i) => h('li', null,
          h('div', { class: 'nome' }, f.name, h('small', null, PJ.tamanho(f.size) + ' → ', h('span', { class: 'verde' }, PJ.tamanho(r.blob.size)), ' · ' + r.w + '×' + r.h)),
          h('div', { class: 'mini' },
            h('a', { href: prontas[i].url, download: prontas[i].nome, title: 'Descarregar' }, ic('baixar')),
            PJ.miniBotao('x', 'Tirar', () => { imagens.splice(i, 1); processar(); }, 'tirar')))));
        const dif = Math.round((1 - depois / antes) * 100);
        est[dif > 0 ? 'ok' : 'erro'](dif > 0 ? 'Poupaste ' + dif + '% de espaço (' + PJ.tamanho(antes) + ' → ' + PJ.tamanho(depois) + '). Toca na seta para descarregar.' : 'Com estas opções as imagens ficavam maiores. Experimenta WebP ou um tamanho menor.');
        btnZip.hidden = prontas.length < 2;
      } catch (e) { if (meu === pedido) est.erro(e); }
    }
    async function baixarZip() {
      const zip = new JSZip();
      prontas.forEach(x => zip.file(x.nome, x.blob));
      PJ.baixar(await zip.generateAsync({ type: 'blob' }), 'imagens-leves.zip');
    }
  }
});

/* ---------- Proteger com senha ---------- */
function campoSenha(rotulo, ph) {
  const input = h('input', { type: 'password', placeholder: ph || '', autocomplete: 'new-password' });
  const olho = h('button', { type: 'button', class: 'btn-s', title: 'Mostrar ou esconder', style: { padding: '0 12px' }, onclick: () => { input.type = input.type === 'password' ? 'text' : 'password'; } }, ic('olho'));
  return [PJ.campo(rotulo, h('div', { style: { display: 'flex', gap: '8px' } }, input, olho)), input];
}
PJ.registar({
  id: 'proteger', cat: 'oti', icone: 'proteger', nome: 'Proteger com senha', libs: ['pdflib'],
  desc: 'Põe uma senha no PDF para que só quem a sabe o consiga abrir.', chaves: 'senha password palavra-passe encriptar cifrar bloquear seguranca',
  abrir(p) {
    const est = PJ.estado(), area = h('div');
    const zona = PJ.zonaPdf(async f => {
      let doc;
      try { doc = await PJ.abrirPdf(await f.arrayBuffer()); } catch (e) { return est.erro(e.senha ? 'Este PDF já tem senha.' : e); }
      zona.hidden = true; est.limpar();
      const [c1, s1] = campoSenha('Senha', 'Pelo menos 4 caracteres');
      const [c2, s2] = campoSenha('Repete a senha');
      const restringir = h('input', { type: 'checkbox', checked: true });
      area.replaceChildren(
        PJ.infoFicheiro(f, PJ.plural(doc.getPageCount(), 'página', 'páginas'), () => { area.replaceChildren(); zona.hidden = false; est.limpar(); }),
        h('div', { class: 'campos' }, c1, c2),
        h('label', { class: 'dica', style: { display: 'flex', gap: '8px', alignItems: 'center', cursor: 'pointer' } }, restringir, 'Impedir também que copiem o texto ou alterem o PDF'),
        h('div', { class: 'aviso' }, ic('aviso'), h('div', null, 'Guarda bem a senha: se a esqueceres, não há forma de a recuperar.')),
        PJ.botao('Proteger e descarregar', async () => {
          if (s1.value.length < 4) return est.erro('A senha tem de ter pelo menos 4 caracteres.');
          if (s1.value !== s2.value) return est.erro('As duas senhas não são iguais.');
          try {
            est.info('A proteger…');
            const d = await PJ.abrirPdf(await f.arrayBuffer());
            d.encrypt({ userPassword: s1.value, ownerPassword: s1.value + '·' + Math.random().toString(36).slice(2),
              permissions: restringir.checked ? { printing: 'highResolution', modifying: false, copying: false, annotating: false, fillingForms: true, contentAccessibility: true, documentAssembly: false } : { printing: 'highResolution', modifying: true, copying: true, annotating: true, fillingForms: true, contentAccessibility: true, documentAssembly: true } });
            PJ.baixar(await d.save(), PJ.semExt(f.name) + '-protegido.pdf');
            est.ok('Pronto! O PDF só abre com a senha que escolheste.');
          } catch (e) { est.erro(e); }
        }, { icone: 'proteger' }));
    });
    p.append(zona, area, est);
  }
});

/* ---------- Desbloquear ---------- */
PJ.registar({
  id: 'desbloquear', cat: 'oti', icone: 'desbloquear', nome: 'Desbloquear PDF', libs: ['pdflib'],
  desc: 'Tira a senha ou as restrições de um PDF teu (precisas de saber a senha).', chaves: 'remover senha password tirar restricoes desproteger abrir',
  abrir(p) {
    const est = PJ.estado(), area = h('div');
    const copiaLimpa = async doc => {
      const novo = await PDFLib.PDFDocument.create();
      (await novo.copyPages(doc, doc.getPageIndices())).forEach(pg => novo.addPage(pg));
      return novo.save();
    };
    const zona = PJ.zonaPdf(async f => {
      const bytes = await f.arrayBuffer();
      try { await PDFLib.PDFDocument.load(bytes); return est.ok('Este PDF não tem senha nem restrições: já podes usá-lo à vontade.'); } catch (e) {}
      try {
        const doc = await PDFLib.PDFDocument.load(bytes, { password: '' });
        PJ.baixar(await copiaLimpa(doc), PJ.semExt(f.name) + '-desbloqueado.pdf');
        return est.ok('Pronto! Este PDF só tinha restrições (sem senha para abrir) e foram removidas.');
      } catch (e) {}
      zona.hidden = true; est.limpar();
      const [c1, s1] = campoSenha('Senha do PDF');
      s1.autocomplete = 'current-password';
      const tentar = async () => {
        if (!s1.value) return est.erro('Escreve a senha do PDF.');
        try {
          est.info('A desbloquear…');
          const doc = await PDFLib.PDFDocument.load(bytes, { password: s1.value });
          PJ.baixar(await copiaLimpa(doc), PJ.semExt(f.name) + '-desbloqueado.pdf');
          est.ok('Pronto! O PDF sem senha foi descarregado.');
        } catch (e) { est.erro('A senha não está certa. Tenta outra vez.'); }
      };
      s1.addEventListener('keydown', e => { if (e.key === 'Enter') tentar(); });
      area.replaceChildren(
        PJ.infoFicheiro(f, 'protegido com senha', () => { area.replaceChildren(); zona.hidden = false; est.limpar(); }),
        h('div', { class: 'campos' }, c1),
        PJ.botao('Desbloquear e descarregar', tentar, { icone: 'desbloquear' }));
      setTimeout(() => s1.focus(), 50);
    });
    p.append(zona, area, h('p', { class: 'dica' }, 'Usa esta ferramenta só em documentos que são teus ou que tens autorização para abrir.'), est);
  }
});

/* ---------- Reparar ---------- */
PJ.registar({
  id: 'reparar', cat: 'oti', icone: 'reparar', nome: 'Reparar PDF', libs: ['pdflib', 'pdfjs'],
  desc: 'Tenta recuperar PDFs danificados ou que não abrem bem.', chaves: 'recuperar corrompido danificado estragado arranjar consertar',
  abrir(p) {
    const est = PJ.estado();
    /* Para ficheiros cortados a meio: guarda os objetos completos e refaz o final do ficheiro */
    const reconstruir = buf => {
      const u = new Uint8Array(buf); let txt = '';
      for (let i = 0; i < u.length; i += 32768) txt += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
      const fim = txt.lastIndexOf('endobj');
      const cat = [...txt.matchAll(/(\d+)\s+(\d+)\s+obj\s*<<(?:(?!endobj)[\s\S]){0,400}?\/Type\s*\/Catalog/g)].pop();
      if (fim < 0 || !cat) return null;
      const corpo = txt.slice(0, fim + 6) + '\ntrailer\n<< /Root ' + cat[1] + ' ' + cat[2] + ' R >>\n%%EOF\n';
      const out = new Uint8Array(corpo.length);
      for (let i = 0; i < corpo.length; i++) out[i] = corpo.charCodeAt(i) & 255;
      return out.buffer;
    };
    const zona = PJ.zonaPdf(async f => {
      const original = await f.arrayBuffer(), base = PJ.semExt(f.name);
      est.info('A analisar o ficheiro…');
      const candidatos = [original, reconstruir(original)].filter(Boolean);
      for (const bytes of candidatos) {
        try {
          const doc = await PDFLib.PDFDocument.load(bytes, { throwOnInvalidObject: false, updateMetadata: false });
          if (doc.getPageCount() > 0) {
            const novo = await PDFLib.PDFDocument.create();
            (await novo.copyPages(doc, doc.getPageIndices())).forEach(pg => novo.addPage(pg));
            PJ.baixar(await novo.save(), base + '-reparado.pdf');
            return est.ok('Pronto! Reconstruí a estrutura do ficheiro (' + PJ.plural(doc.getPageCount(), 'página', 'páginas') + '). Abre o PDF reparado para confirmar.');
          }
        } catch (e) { if (/encrypt/i.test(e.message || '')) return est.erro('Este PDF tem senha. Usa primeiro «Desbloquear PDF».'); }
      }
      for (const bytes of candidatos) try {
        const docJs = await PJ.abrirPdfjs(bytes);
        const novo = await PDFLib.PDFDocument.create();
        let ok = 0;
        for (let i = 1; i <= docJs.numPages; i++) {
          est.progresso((i - 1) / docJs.numPages, 'A recuperar a página ' + i + '…');
          try {
            const c = await PJ.renderPagina(docJs, i, 2);
            const img = await novo.embedJpg(await (await PJ.canvasBlob(c, 'image/jpeg', 0.88)).arrayBuffer());
            const v = (await docJs.getPage(i)).getViewport({ scale: 1 });
            novo.addPage([v.width, v.height]).drawImage(img, { x: 0, y: 0, width: v.width, height: v.height }); ok++;
          } catch (e) {}
        }
        if (!ok) throw new Error();
        PJ.baixar(await novo.save(), base + '-reparado.pdf');
        return est.ok('Recuperei ' + PJ.plural(ok, 'página', 'páginas') + (ok < docJs.numPages ? ' de ' + docJs.numPages : '') + '. Foram guardadas como imagem, por isso o texto não se pode copiar.');
      } catch (e) {}
      est.erro('Infelizmente este ficheiro está demasiado danificado para ser recuperado.');
    });
    p.append(zona, est);
  }
});
})();
