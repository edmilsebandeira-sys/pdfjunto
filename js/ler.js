'use strict';
/* PDF Junto — Ler PDF: leitor com zoom, pesquisa, texto selecionável e leitura em voz alta */
(() => {
const { h, ic } = PJ;
Object.assign(ICONES, {
  ler: 'M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z',
  som: 'M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14',
  pausa: 'M7 5h3v14H7zM14 5h3v14h-3z',
  parar: 'M6 6h12v12H6z',
  menos: 'M5 12h14',
  ecra: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'
});

const estilo = `
.leitor-barra{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px;background:var(--sup2);border-radius:14px;position:sticky;top:80px;z-index:5}
.leitor-barra .grupo{display:flex;align-items:center;gap:4px;background:var(--sup);border-radius:11px;padding:3px}
.leitor-barra .grupo button{width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;border:none;background:none;border-radius:8px;cursor:pointer;color:var(--txt)}
.leitor-barra .grupo button:hover:not(:disabled){background:var(--marca-s);color:var(--marca)}
.leitor-barra .grupo button:disabled{opacity:.3;cursor:default}
.leitor-barra .grupo button.ativo{background:var(--marca);color:var(--sobre-marca)}
.leitor-barra input[type=number]{width:52px;text-align:center;border:none;background:none;font-weight:600;font-size:14px;color:var(--txt);-moz-appearance:textfield}
.leitor-barra input::-webkit-inner-spin-button{display:none}
.leitor-barra .total,.leitor-barra .zv{font-size:13px;color:var(--sub);padding:0 4px;white-space:nowrap}
.leitor-barra .procurar-l{flex:1;min-width:170px;display:flex;align-items:center;gap:6px;background:var(--sup);border-radius:11px;padding:3px 3px 3px 10px}
.leitor-barra .procurar-l input{flex:1;min-width:0;border:none;background:none;outline:none;font-size:14px;color:var(--txt);padding:7px 0}
.leitor-barra .procurar-l button{width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;border:none;background:none;border-radius:8px;cursor:pointer;color:var(--sub)}
.leitor-barra .procurar-l button:hover{color:var(--marca);background:var(--marca-s)}
.leitor-barra .procurar-l small{color:var(--sub);white-space:nowrap;font-size:12px}
.leitor-voz{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px;font-size:13px;color:var(--sub)}
.leitor-voz select{border:1px solid var(--borda);background:var(--sup);color:var(--txt);border-radius:9px;padding:6px 8px;font-size:13px;max-width:220px}
.leitor-voz .falar{display:inline-flex;align-items:center;gap:8px;border:none;border-radius:11px;padding:9px 14px;font-weight:600;font-size:14px;cursor:pointer;background:var(--marca);color:var(--sobre-marca)}
.leitor-voz .falar.sec{background:var(--sup);color:var(--txt);border:1px solid var(--borda)}
.leitor-voz .estado-voz{margin-left:auto}
.leitor{height:72vh;min-height:380px;overflow:auto;background:var(--sup2);border-radius:16px;margin-top:12px;padding:14px 0;scroll-behavior:auto}
.leitor:fullscreen{height:100vh;border-radius:0}
.lpag{position:relative;margin:0 auto 14px;background:#fff;box-shadow:0 2px 12px rgba(0,0,0,.16)}
.lpag canvas{position:absolute;inset:0;width:100%;height:100%}
.lpag .ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#bbb;font-size:22px}
.lpag.a-ler{box-shadow:0 0 0 3px var(--marca),0 2px 12px rgba(0,0,0,.16)}
.textLayer{position:absolute;inset:0;overflow:hidden;line-height:1;text-size-adjust:none;forced-color-adjust:none;transform-origin:0 0;z-index:2}
.textLayer span,.textLayer br{color:transparent;position:absolute;white-space:pre;cursor:text;transform-origin:0% 0%}
.textLayer span.achado{background:rgba(255,210,0,.45);border-radius:2px}
.textLayer ::selection{background:rgba(255,74,28,.28)}
.textLayer .endOfContent{display:block;position:absolute;inset:100% 0 0;z-index:-1;cursor:default;user-select:none}
@media (max-width:640px){.leitor-barra{top:70px}.leitor{height:66vh}.leitor-voz .estado-voz{margin-left:0;width:100%}}
`;
let estiloPosto = false;

/* «Abrir com» no computador: a aplicação instalada recebe o PDF e abre-o no leitor */
let pendente = null;
const pegarPendente = () => { const f = pendente; pendente = null; return f; };
if ('launchQueue' in window) {
  window.launchQueue.setConsumer(async params => {
    if (!params.files || !params.files.length) return;
    try { pendente = await params.files[0].getFile(); } catch (e) { return; }
    if (location.hash === '#/ler') dispatchEvent(new HashChangeEvent('hashchange'));
    else location.hash = '#/ler';
  });
}
const semAcentos = s => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

PJ.registar({
  id: 'ler', cat: 'con', icone: 'ler', nome: 'Ler PDF', libs: ['pdfjs'],
  desc: 'Abre e lê PDFs com zoom e pesquisa, ou ouve-os em voz alta.', chaves: 'ler abrir ver visualizar leitor ouvir voz alta audio falar pesquisar procurar',
  abrir(p) {
    if (!estiloPosto) { document.head.append(h('style', null, estilo)); estiloPosto = true; }
    const est = PJ.estado(), area = h('div');
    const zona = PJ.zonaPdf(f => carregar(f));
    p.append(zona, area, est);
    setTimeout(() => { const pend = pegarPendente(); if (pend) carregar(pend); }, 0);

    let doc = null, n = 0, f, tamanhos = [], blocos = [], textos = [], zoom = 1, esc = 1, atual = 1;
    let fila = [], ocupado = false, obs = null, geracao = 0, consulta = '', achados = [], posAchado = -1;
    let falaId = 0, aFalar = false, vel = 1, voz = null;
    const fala = 'speechSynthesis' in window ? window.speechSynthesis : null;

    const aoRedim = () => { clearTimeout(aoRedim.t); aoRedim.t = setTimeout(() => doc && disposicao(true), 200); };
    PJ.aoSair(() => { pararFala(); removeEventListener('resize', aoRedim); if (doc) doc.destroy(); });

    async function carregar(fich, senha, bytes) {
      f = fich;
      bytes = bytes || await f.arrayBuffer();
      try {
        est.info('A abrir ' + f.name + '…');
        doc = await PJ.abrirPdfjs(bytes, senha);
      } catch (e) {
        if (e && e.name === 'PasswordException') return pedirSenha(bytes, e.code === 2);
        return est.erro('Não foi possível abrir este PDF. Se estiver danificado, experimenta «Reparar PDF».');
      }
      n = doc.numPages; zoom = 1; atual = 1; textos = []; consulta = '';
      tamanhos = [];
      for (let i = 1; i <= n; i++) { const v = (await doc.getPage(i)).getViewport({ scale: 1 }); tamanhos.push([v.width, v.height]); }
      est.limpar(); zona.hidden = true;
      montar();
    }

    function pedirSenha(bytes, errada) {
      zona.hidden = true;
      const s = h('input', { type: 'password', placeholder: 'Senha do PDF', autocomplete: 'current-password' });
      const ir = () => { if (s.value) { area.replaceChildren(); carregar(f, s.value, bytes); } };
      s.addEventListener('keydown', e => { if (e.key === 'Enter') ir(); });
      area.replaceChildren(PJ.infoFicheiro(f, 'protegido com senha', () => { area.replaceChildren(); zona.hidden = false; est.limpar(); }),
        h('div', { class: 'campos' }, PJ.campo('Este PDF tem senha. Escreve-a para o leres:', s)),
        PJ.botao('Abrir', ir, { icone: 'desbloquear' }));
      errada ? est.erro('A senha não está certa. Tenta outra vez.') : est.limpar();
      setTimeout(() => s.focus(), 50);
    }

    let leitor, numero, zv, bAnt, bSeg, procura, contador, bFalar, bParar, estadoVoz, selVoz;
    function montar() {
      numero = h('input', { type: 'number', min: 1, max: n, value: 1, 'aria-label': 'Página' });
      numero.addEventListener('change', () => irPara(Math.max(1, Math.min(n, +numero.value || 1))));
      bAnt = h('button', { title: 'Página anterior', onclick: () => irPara(atual - 1) }, ic('esq'));
      bSeg = h('button', { title: 'Página seguinte', onclick: () => irPara(atual + 1) }, ic('dir'));
      zv = h('span', { class: 'zv' }, '100%');
      procura = h('input', { type: 'search', placeholder: 'Procurar no PDF…', 'aria-label': 'Procurar no PDF' });
      contador = h('small');
      procura.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); procurar(e.shiftKey ? -1 : 1); } });
      procura.addEventListener('input', () => { if (!procura.value.trim()) limparProcura(); });
      leitor = h('div', { class: 'leitor', tabindex: '0' });
      leitor.addEventListener('scroll', () => { clearTimeout(leitor.t); leitor.t = setTimeout(atualizarAtual, 60); });

      const barra = h('div', { class: 'leitor-barra' },
        h('div', { class: 'grupo' }, bAnt, numero, h('span', { class: 'total' }, 'de ' + n), bSeg),
        h('div', { class: 'grupo' },
          h('button', { title: 'Diminuir', onclick: () => mudarZoom(zoom / 1.2) }, ic('menos')), zv,
          h('button', { title: 'Aumentar', onclick: () => mudarZoom(zoom * 1.2) }, ic('mais')),
          h('button', { title: 'Ajustar à largura', onclick: () => mudarZoom(1) }, ic('repor')),
          h('button', { title: 'Ecrã inteiro', onclick: ecraInteiro }, ic('ecra'))),
        h('div', { class: 'procurar-l' }, ic('procurar'), procura, contador,
          h('button', { title: 'Anterior', onclick: () => procurar(-1) }, ic('cima')),
          h('button', { title: 'Seguinte', onclick: () => procurar(1) }, ic('baixo'))));

      bFalar = h('button', { class: 'falar', onclick: alternarFala }, ic('som'), h('span', null, 'Ouvir a partir desta página'));
      bParar = h('button', { class: 'falar sec', hidden: true, onclick: () => { pararFala(); } }, ic('parar'), 'Parar');
      estadoVoz = h('span', { class: 'estado-voz' });
      selVoz = h('select', { 'aria-label': 'Voz', onchange: () => { voz = vozes()[+selVoz.value] || null; if (aFalar) lerDesde(atual); } });
      const selVel = PJ.seletor([['0.8', 'Devagar'], ['1', 'Normal'], ['1.25', 'Rápido'], ['1.5', 'Muito rápido']], '1', e => { vel = +e.target.value; if (aFalar) lerDesde(atual); });
      selVel.setAttribute('aria-label', 'Velocidade');
      const zonaVoz = fala
        ? h('div', { class: 'leitor-voz' }, bFalar, bParar, selVoz, selVel, estadoVoz)
        : h('p', { class: 'dica' }, 'O teu navegador não permite ler em voz alta.');
      if (fala) { encherVozes(); fala.addEventListener('voiceschanged', encherVozes); }

      area.replaceChildren(
        PJ.infoFicheiro(f, PJ.plural(n, 'página', 'páginas'), () => { pararFala(); area.replaceChildren(); zona.hidden = false; est.limpar(); if (doc) { doc.destroy(); doc = null; } }),
        h('div', { style: { height: '14px' } }), barra, zonaVoz, leitor,
        h('p', { class: 'dica' }, 'Podes selecionar e copiar o texto diretamente nas páginas.'));
      addEventListener('resize', aoRedim);
      disposicao(false);
      leitor.focus({ preventScroll: true });
    }

    /* Páginas e zoom */
    function disposicao(manterPosicao) {
      const rel = manterPosicao && blocos[atual - 1] ? (leitor.scrollTop - blocos[atual - 1].offsetTop) / blocos[atual - 1].offsetHeight : 0;
      const larguraMax = Math.max(...tamanhos.map(t => t[0]));
      esc = Math.min((leitor.clientWidth - 28) / larguraMax, 2.2) * zoom;
      zv.textContent = Math.round(zoom * 100) + '%';
      geracao++; fila = [];
      if (obs) obs.disconnect();
      obs = new IntersectionObserver(ents => ents.forEach(en => { if (en.isIntersecting) { obs.unobserve(en.target); pedir(+en.target.dataset.i); } }), { root: leitor, rootMargin: '600px 0px' });
      if (!blocos.length) blocos = tamanhos.map((t, i) => h('div', { class: 'lpag', 'data-i': i + 1 }));
      blocos.forEach((b, i) => {
        b.style.width = tamanhos[i][0] * esc + 'px'; b.style.height = tamanhos[i][1] * esc + 'px';
        b.replaceChildren(h('div', { class: 'ph' }, i + 1)); b.dataset.feita = '';
        obs.observe(b);
      });
      if (!leitor.childElementCount) leitor.append(...blocos);
      if (manterPosicao && blocos[atual - 1]) leitor.scrollTop = blocos[atual - 1].offsetTop + rel * blocos[atual - 1].offsetHeight;
      atualizarControlos();
    }
    function mudarZoom(z) { zoom = Math.max(0.4, Math.min(4, z)); disposicao(true); }
    function pedir(i) { if (!fila.includes(i)) fila.push(i); seguinte(); }
    async function seguinte() {
      if (ocupado || !fila.length) return;
      ocupado = true;
      const i = fila.shift(), minha = geracao, b = blocos[i - 1];
      try {
        const pg = await doc.getPage(i);
        const r = Math.min(devicePixelRatio || 1, 2);
        const vp = pg.getViewport({ scale: esc * r }), vpTexto = pg.getViewport({ scale: esc });
        const c = h('canvas', { width: Math.round(vp.width), height: Math.round(vp.height) });
        await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        if (minha === geracao) {
          const camada = h('div', { class: 'textLayer' });
          camada.style.setProperty('--scale-factor', esc);
          b.replaceChildren(c, camada);
          b.dataset.feita = '1';
          const tc = await pg.getTextContent();
          if (!textos[i]) textos[i] = textoDe(tc);
          await pdfjsLib.renderTextLayer({ textContentSource: tc, container: camada, viewport: vpTexto, textDivs: [] }).promise;
          if (consulta) realcar(b);
        }
      } catch (e) {}
      ocupado = false;
      seguinte();
    }
    function irPara(i) {
      if (i < 1 || i > n) return;
      atual = i;
      leitor.scrollTop = blocos[i - 1].offsetTop - 8;
      atualizarControlos();
    }
    function atualizarAtual() {
      const meio = leitor.scrollTop + leitor.clientHeight / 3;
      let i = 1;
      for (const b of blocos) { if (b.offsetTop <= meio) i = +b.dataset.i; else break; }
      if (i !== atual) { atual = i; atualizarControlos(); }
    }
    function atualizarControlos() {
      numero.value = atual; bAnt.disabled = atual <= 1; bSeg.disabled = atual >= n;
      if (bFalar && !aFalar) bFalar.lastChild.textContent = atual > 1 ? 'Ouvir a partir da página ' + atual : 'Ouvir o PDF';
    }
    function ecraInteiro() {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (leitor.requestFullscreen) leitor.requestFullscreen().then(() => setTimeout(() => disposicao(true), 150)).catch(() => {});
    }
    document.addEventListener('fullscreenchange', () => { if (doc && leitor && !document.fullscreenElement) setTimeout(() => disposicao(true), 150); });

    /* Texto */
    function textoDe(tc) {
      let t = '';
      for (const it of tc.items) t += it.str + (it.hasEOL ? '\n' : (it.str && !/\s$/.test(it.str) ? '' : ''));
      return t.replace(/-\n(?=\p{Ll})/gu, '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
    }
    async function textoPagina(i) {
      if (textos[i] == null) textos[i] = textoDe(await (await doc.getPage(i)).getTextContent());
      return textos[i];
    }

    /* Pesquisa */
    function limparProcura() {
      consulta = ''; achados = []; posAchado = -1; contador.textContent = '';
      leitor.querySelectorAll('.achado').forEach(s => s.classList.remove('achado'));
    }
    async function procurar(dir) {
      const q = semAcentos(procura.value.trim());
      if (!q) return limparProcura();
      if (q !== consulta) {
        consulta = q; achados = []; posAchado = -1;
        contador.textContent = '…';
        for (let i = 1; i <= n; i++) {
          const t = semAcentos((await textoPagina(i)).replace(/\n/g, ' '));
          let k = t.indexOf(q), c = 0;
          while (k >= 0) { c++; k = t.indexOf(q, k + q.length); }
          if (c) achados.push({ i, c });
        }
        leitor.querySelectorAll('.lpag').forEach(b => b.dataset.feita && realcar(b));
        if (!achados.length) { contador.textContent = 'Sem resultados'; return; }
        posAchado = Math.max(-1, achados.findIndex(a => a.i >= atual) - 1);
        if (posAchado === -2) posAchado = -1;
      }
      if (!achados.length) return;
      posAchado = (posAchado + dir + achados.length) % achados.length;
      const total = achados.reduce((s, a) => s + a.c, 0);
      contador.textContent = 'pág. ' + achados[posAchado].i + ' · ' + total + (total === 1 ? ' resultado' : ' resultados');
      irPara(achados[posAchado].i);
    }
    function realcar(b) {
      b.querySelectorAll('.textLayer span').forEach(s => s.classList.toggle('achado', !!consulta && semAcentos(s.textContent).includes(consulta)));
    }

    /* Leitura em voz alta */
    function vozes() {
      const todas = fala.getVoices();
      const pt = v => /^pt/i.test(v.lang);
      return [...todas.filter(v => /^pt-PT/i.test(v.lang)), ...todas.filter(v => pt(v) && !/^pt-PT/i.test(v.lang)), ...todas.filter(v => !pt(v))];
    }
    function encherVozes() {
      if (!selVoz) return;
      const lista = vozes();
      selVoz.replaceChildren(...lista.map((v, k) => h('option', { value: k }, v.name.replace(/\s*\(.*?\)\s*/g, ' ').trim() + ' · ' + v.lang)));
      selVoz.hidden = !lista.length;
      if (!voz && lista.length) voz = lista[0];
      const k = lista.indexOf(voz); if (k >= 0) selVoz.value = k;
    }
    function partir(t) {
      const frases = t.replace(/\n+/g, ' ').match(/[^.!?;:]+[.!?;:]*\s*/g) || [t];
      const partes = []; let atualP = '';
      for (const fr of frases) {
        if ((atualP + fr).length > 220 && atualP) { partes.push(atualP); atualP = ''; }
        if (fr.length > 220) { for (let k = 0; k < fr.length; k += 200) partes.push(fr.slice(k, k + 200)); } else atualP += fr;
      }
      if (atualP.trim()) partes.push(atualP);
      return partes.filter(x => x.trim());
    }
    const dizer = (t, id) => new Promise(ok => {
      if (id !== falaId) return ok();
      const u = new SpeechSynthesisUtterance(t);
      if (voz) { u.voice = voz; u.lang = voz.lang; } else u.lang = 'pt-PT';
      u.rate = vel;
      u.onend = u.onerror = () => ok();
      fala.speak(u);
    });
    function marcarLeitura(i) { blocos.forEach(b => b.classList.toggle('a-ler', +b.dataset.i === i)); }
    async function lerDesde(i) {
      fala.cancel();
      const id = ++falaId;
      aFalar = true; bParar.hidden = false;
      bFalar.replaceChildren(ic('pausa'), h('span', null, 'Pausa'));
      let algum = false;
      for (let k = i; k <= n; k++) {
        if (id !== falaId) return;
        irPara(k); marcarLeitura(k);
        estadoVoz.textContent = 'A ler a página ' + k + ' de ' + n;
        const t = await textoPagina(k);
        if (!t.trim()) continue;
        algum = true;
        for (const parte of partir(t)) { if (id !== falaId) return; await dizer(parte, id); }
      }
      if (id !== falaId) return;
      terminarFala(algum ? 'Leitura terminada.' : 'Não encontrei texto para ler. Se for uma digitalização, usa primeiro «Reconhecer texto (OCR)».');
    }
    function alternarFala() {
      if (!aFalar) return lerDesde(atual);
      if (fala.paused) { fala.resume(); bFalar.replaceChildren(ic('pausa'), h('span', null, 'Pausa')); estadoVoz.textContent = estadoVoz.textContent.replace(' (em pausa)', ''); }
      else { fala.pause(); bFalar.replaceChildren(ic('som'), h('span', null, 'Continuar')); estadoVoz.textContent += ' (em pausa)'; }
    }
    function terminarFala(msg) {
      aFalar = false;
      if (bParar) { bParar.hidden = true; bFalar.replaceChildren(ic('som'), h('span', null, '')); atualizarControlos(); estadoVoz.textContent = msg || ''; }
      marcarLeitura(0);
    }
    function pararFala() {
      falaId++;
      if (fala) { fala.cancel(); if (fala.paused) fala.resume(); }
      if (aFalar) terminarFala('');
    }
  }
});
})();
