'use strict';
/* PDF Junto — página inicial: secções, animações ao rolar e perguntas frequentes */
(() => {
const { h, ic } = PJ;
const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rato = matchMedia('(hover: hover) and (pointer: fine)').matches;
const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const semAcentos = s => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const tile = PJ.tile;

/* Palavras com máscara (sobem uma a uma) */
const mascarar = (txt, base = 0) => txt.split(' ').map((p, i) => [h('span', { class: 'pal' }, h('span', { style: { '--i': base + i } }, p)), ' ']);

const PERGUNTAS = [
  ['O PDF Junto é mesmo grátis?', 'Sim. Todas as ferramentas são gratuitas, sem limites escondidos, sem publicidade e sem marca de água nos teus ficheiros. Se quiseres apoiar o projeto, podes pagar-me um café no Ko-fi, mas não é preciso para nada.'],
  ['Os meus ficheiros são enviados para algum servidor?', 'Não. Tudo é feito dentro do teu navegador, no teu telemóvel ou computador. Os ficheiros nunca são enviados, nem para nós. Podes até desligar a internet depois de abrir a ferramenta.'],
  ['Preciso de criar conta?', 'Não. Abres a ferramenta, escolhes o ficheiro e guardas o resultado. Não há registo, nem e-mail, nem palavra-passe.'],
  ['Funciona no telemóvel?', 'Sim. Funciona em Android, iPhone, iPad e computador, em qualquer navegador recente. Também podes instalá-lo como aplicação no ecrã principal.'],
  ['Funciona sem internet?', 'Em grande parte, sim. Depois de usares uma ferramenta uma vez com internet, ela fica guardada e volta a funcionar sem ligação. O reconhecimento de texto (OCR) precisa de internet para descarregar o dicionário de português.'],
  ['Há limite de tamanho ou de ficheiros?', 'Não impomos limites. Como tudo corre no teu aparelho, o limite é a memória dele: ficheiros com centenas de páginas funcionam bem num computador, e num telemóvel mais antigo podem demorar um pouco mais.'],
  ['Como abro PDFs do computador diretamente no PDF Junto?', 'Instala o PDF Junto como aplicação no Chrome ou no Edge. Depois, clica com o botão direito num PDF, escolhe «Abrir com» e seleciona PDF Junto. Se quiseres, podes defini-lo como aplicação predefinida para PDFs.'],
  ['A assinatura tem validade legal?', 'A ferramenta «Assinar PDF» coloca a imagem da tua assinatura no documento, como farias à mão. Não é uma assinatura digital qualificada. Para documentos que a exijam, usa o Cartão de Cidadão ou a Chave Móvel Digital.'],
  ['Posso tirar a senha de qualquer PDF?', 'Só de PDFs que são teus ou que tens autorização para abrir. Para documentos protegidos para abrir, precisas de saber a senha. Para documentos que só têm restrições de impressão ou cópia, o PDF Junto consegue removê-las.'],
  ['Como posso ajudar o projeto?', 'Partilha o PDF Junto com quem precisa, deixa sugestões e, se quiseres, paga-me um café no Ko-fi. Cada ajuda conta para manter o site gratuito.']
];

/* ---------- Construção ---------- */
function construir(inicio) {
  const fs = PJ.ferramentas;
  const porId = id => fs.find(f => f.id === id);

  /* Herói com o porta-chaves de ferramentas */
  const pend = [
    ['juntar', 'org', -150, 70, -6, 4.2, 0], ['assinar', 'edi', -75, 112, 4, 3.6, -.6], ['compactar', 'oti', 0, 58, -3, 4.6, -1.2],
    ['proteger', 'con', 78, 100, 7, 3.9, -.3], ['ocr', 'ama', 152, 64, -8, 4.4, -.9]
  ];
  const chaveiro = h('div', { class: 'chaveiro', 'aria-hidden': 'true' }, h('div', { class: 'argola' }),
    pend.map(([icone, cat, x, alt, r, dur, at], i) => h('div', { class: 'pend', style: { marginLeft: `calc(${x}px * var(--esc, 1))`, '--r': r + 'deg' } },
      h('div', { class: 'pend-in', style: { '--dur': dur + 's', '--atraso': at + 's', '--amp': (3 + i % 3) + 'deg' } },
        h('div', { class: 'cai', style: { transitionDelay: (i * 90 + 100) + 'ms' } },
          h('div', { class: 'elo', style: { '--h': `calc(${alt}px * var(--esc, 1))` } }), tile(icone, cat))))));
  const heroi = h('section', { class: 'heroi' },
    chaveiro,
    h('p', { class: 'eti' }, 'Ferramentas de PDF · grátis · sem conta'),
    h('h1', null, mascarar('Os teus PDFs, resolvidos aqui mesmo.')),
    h('p', { class: 'txt-l' }, 'Junta, divide, assina, comprime e converte no navegador. Os ficheiros nunca saem do teu telemóvel ou computador.'),
    h('div', { class: 'acoes-h' },
      h('button', { class: 'btn-p', 'data-ir': 'ferramentas' }, 'Escolher ferramenta', h('span', { class: 'seta' }, ic('seta'))),
      h('a', { class: 'btn-q', href: '#/juntar' }, 'Juntar PDFs agora')),
    h('div', { class: 'dica-rolar', 'aria-hidden': 'true' }, 'rolar', h('i')));

  /* Faixa */
  const itens = ['JPG → PDF', 'PDF → PNG', 'Assinaturas', 'Senhas', 'OCR em português', 'Marca de água', 'Juntar', 'Dividir', 'Ocultar dados', 'Ler em voz alta', 'Reparar', 'Comprimir'];
  const icFaixa = ['fotos', 'imagens', 'assinar', 'proteger', 'ocr', 'marca', 'juntar', 'dividir', 'ocultar', 'ler', 'reparar', 'compactar'];
  const catFaixa = ['con', 'con', 'edi', 'oti', 'con', 'edi', 'org', 'org', 'edi', 'con', 'oti', 'oti'];
  const linha = () => itens.map((t, i) => h('span', null, tile(icFaixa[i], catFaixa[i]), t));
  const faixa = h('div', { class: 'faixa', 'aria-hidden': 'true' }, h('div', { class: 'faixa-in' }, linha(), linha()));

  /* Frase com mosaicos que voam para a mesa */
  const voos = [['juntar', 'org', 'Juntar'], ['dividir', 'org', 'Dividir'], ['assinar', 'edi', 'Assinar'], ['compactar', 'oti', 'Compactar'], ['proteger', 'con', 'Proteger']];
  const vagas = voos.map(([i, c]) => h('span', { class: 'vaga', 'aria-hidden': 'true' }, reduzido ? tile(i, c) : null));
  const frase = h('p', { class: 'grande' }, 'O PDF Junto ', vagas[0], ' junta, ', vagas[1], ' divide, ', vagas[2], ' assina, ', vagas[3], ' compacta e ', vagas[4], ' protege os teus documentos sem os enviar para lado nenhum.');
  const ranhuras = voos.map(([i, c, nome]) => h('div', { class: 'ranhura' }, h('div', { class: 'caixa' }, reduzido ? tile(i, c) : null), h('small', null, nome)));
  const mesa = h('div', { class: 'mesa' },
    h('div', { class: 'mesa-topo' }, h('span', { class: 'play' }, ic('play')), h('span', { class: 'doc-n' }, 'contrato.pdf'), h('span', null, '· 4 páginas · 2,3 MB'),
      h('span', { class: 'pilha' }, h('b', null, 'No aparelho'), h('b', null, '0 envios'))),
    h('div', { class: 'regua' }, ['01', '02', '03', '04', '05', '06', '07', '08'].map(n => h('span', null, n))),
    h('div', { class: 'ranhuras' }, ranhuras),
    h('div', { class: 'mesa-fundo' }, h('span', { class: 'ok-l' }, h('i'), 'Pronto a guardar'), h('span', null, 'contrato-final.pdf · 1,1 MB')));
  const voadores = reduzido ? [] : voos.map(([i, c]) => h('div', { class: 'voa', 'aria-hidden': 'true' }, tile(i, c)));
  const afirma = h('section', { class: 'afirma' }, frase, mesa, voadores);

  /* Texto que se acende + privacidade */
  const acende = h('p', { class: 'acende' }, 'Tudo acontece no teu navegador. Nada é enviado. Nem sequer para nós.'.split(' ').map(p => [h('span', null, p), ' ']));
  const numeros = [[0, 'ficheiros enviados para servidores', 9381], [0, 'contas para criar', 12], [0, '€ a pagar, agora e sempre', 49], [fs.length, 'ferramentas num só sítio', 0]];
  const cofre = h('div', { class: 'cofre', 'data-rev': '' },
    h('div', null, h('p', { class: 'eti' }, 'Privado por natureza'), h('h2', { class: 'tit' }, 'O ficheiro fica contigo, do início ao fim.'),
      h('p', { class: 'txt-l' }, 'Os sites habituais recebem o teu documento, tratam-no nos servidores deles e devolvem o resultado. Aqui, o trabalho é feito pelo teu próprio aparelho. É mais rápido, funciona sem rede e não deixa cópias em lado nenhum.')),
    h('div', { class: 'numeros' }, numeros.map(([n, t, de]) => h('div', { class: 'numero' }, h('b', { 'data-n': n, 'data-de': de }, String(de || 0)), h('small', null, t)))));
  /* Confirma tu mesmo: três formas de verificar que nada é enviado */
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const verif = [
    ['M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.8M19 13a10 10 0 0 0-2.1-1.6M2 8.8a15 15 0 0 1 4.2-2.7M22 8.8A15 15 0 0 0 10.7 5M12 20h.01',
      'Desliga a internet', 'Abre uma ferramenta, liga o modo de avião e usa-a com um ficheiro. Continua a funcionar, porque nada precisa de sair do teu aparelho.'],
    ['M22 12h-4l-3 9L9 3l-3 9H2',
      'Espreita o tráfego', 'No computador, carrega em F12 e abre o separador «Rede». Usa uma ferramenta: o teu ficheiro não aparece em nenhum pedido.'],
    ['M16 18l6-6-6-6M8 6l-6 6 6 6',
      'Lê o código', 'O código do PDF Junto é público e o site tem uma regra de segurança que impede o envio de dados para outros servidores.', ['Ver o código no GitHub', 'https://github.com/edmilsebandeira-sys/pdfjunto']]
  ];
  const confirma = h('div', { class: 'confirma' },
    h('div', { class: 'cab-sec' }, h('div', null,
      h('p', { class: 'eti', 'data-rev': '' }, 'Não acredites só em nós'),
      h('h2', { class: 'tit', 'data-rev': '', style: { '--d': 1 } }, 'Confirma tu mesmo. ', h('em', null, 'Em 30 segundos.')))),
    h('div', { class: 'verifs' }, verif.map(([d, t, txt, link], i) => h('div', { class: 'verif', 'data-rev': '', style: { '--d': i } },
      h('span', { class: 'verif-ic', html: svg(d) }),
      h('h3', null, h('small', null, '0' + (i + 1)), t),
      h('p', null, txt),
      link ? h('a', { class: 'verif-l', href: link[1], target: '_blank', rel: 'noopener' }, link[0], h('span', { class: 'seta' }, ic('seta'))) : null))));
  const privacidade = h('section', { class: 'sec', id: 'privacidade' }, acende, cofre, confirma);

  /* Como funciona */
  const passos = h('section', { class: 'sec', id: 'como' },
    h('div', { class: 'cab-sec' }, h('div', null, h('p', { class: 'eti', 'data-rev': '' }, 'Como funciona'), h('h2', { class: 'tit', 'data-rev': '', style: { '--d': 1 } }, 'Três passos. ', h('em', null, 'Nenhuma espera.')))),
    h('div', { class: 'passos' },
      h('div', { class: 'passo', 'data-rev': '', style: { '--d': 0 } },
        h('div', { class: 'ilu', 'data-anim': '' }, h('div', { class: 'ilu-zona' }, 'larga aqui', h('div', { class: 'ilu-doc' }, h('i'), h('i'), h('i'), h('b', null, 'PDF')))),
        h('h3', null, h('small', null, '01'), 'Escolhe'), h('p', null, 'Abre a ferramenta e escolhe ou arrasta os teus ficheiros. Não há envio: o ficheiro abre logo.')),
      h('div', { class: 'passo', 'data-rev': '', style: { '--d': 1 } },
        h('div', { class: 'ilu', 'data-anim': '' }, h('div', { class: 'ilu-aj' },
          h('div', { class: 'ilu-seg' }, h('i'), h('span', null, 'Leve'), h('span', null, 'Média'), h('span', null, 'Forte')),
          h('div', null, h('div', { class: 'ilu-barra' }, h('i')), h('div', { class: 'ilu-val', style: { marginTop: '12px' } }, h('span', null, 'Qualidade'), h('span', null, '82%'))))),
        h('h3', null, h('small', null, '02'), 'Ajusta'), h('p', null, 'Ordena páginas, escolhe a qualidade, assina ou escreve. Vês o resultado à medida que mudas.')),
      h('div', { class: 'passo', 'data-rev': '', style: { '--d': 2 } },
        h('div', { class: 'ilu', 'data-anim': '' }, h('div', { class: 'ilu-gu' },
          h('div', { class: 'ilu-btn' }, h('i'), h('span', null, ic('baixar'), 'Guardar PDF')),
          h('div', { class: 'ilu-ok' }, ic('certo'), 'guardado em Transferências'))),
        h('h3', null, h('small', null, '03'), 'Guarda'), h('p', null, 'O ficheiro novo vai direto para as tuas transferências. O original fica intacto.'))));

  /* Ferramentas */
  const procura = h('input', { type: 'search', placeholder: 'Procurar: assinar, rodar, senha…', 'aria-label': 'Procurar ferramenta' });
  let catAtiva = 'todas';
  const nCat = id => fs.filter(f => f.cat === id).length;
  const filtros = h('div', { class: 'filtros', role: 'tablist' },
    [['todas', 'Todas', fs.length], ...PJ.categorias.map(c => [c.id, c.nome, nCat(c.id)])].map(([id, nome, n]) => {
      const b = h('button', { class: 'filtro' + (id === 'todas' ? ' ativo' : ''), 'data-c': id, role: 'tab' }, id === 'todas' ? null : h('i'), nome, h('small', null, n));
      if (id !== 'todas') b.style.setProperty('--cc', `var(--c-${id})`);
      return b;
    }));
  const nomeCat = id => (PJ.categorias.find(c => c.id === id) || {}).nome || '';
  const ordem = PJ.categorias.map(c => c.id);
  const lista = [...fs].sort((a, b) => ordem.indexOf(a.cat) - ordem.indexOf(b.cat));
  const grelha = h('div', { class: 'grelha-f' }, lista.map((f, i) => h('a', { class: 'cartao', href: '#/' + f.id, 'data-cat': f.cat, 'data-rev': '', style: { '--d': i % 4 },
      'data-q': semAcentos(f.nome + ' ' + f.desc + ' ' + (f.chaves || '') + ' ' + nomeCat(f.cat)) },
    h('span', { class: 'cat-c' }, nomeCat(f.cat)), h('span', { class: 'ir' }, ic('seta')),
    tile(f.icone, f.cat),
    h('div', null, h('h3', null, f.nome, f.novo ? h('span', { class: 'novo' }, 'Novo') : null), h('p', null, f.desc)))));
  const vazio = h('p', { class: 'vazio', hidden: true }, 'Nenhuma ferramenta encontrada. Experimenta outra palavra.');
  const filtrar = () => {
    const q = semAcentos(procura.value).trim();
    let algum = false;
    grelha.querySelectorAll('.cartao').forEach(c => {
      const v = (catAtiva === 'todas' || c.dataset.cat === catAtiva) && (!q || c.dataset.q.includes(q));
      c.classList.toggle('sai', !v); if (v) { algum = true; c.classList.add('vis'); }
    });
    vazio.hidden = algum;
  };
  procura.addEventListener('input', filtrar);
  filtros.addEventListener('click', e => {
    const b = e.target.closest('.filtro'); if (!b) return;
    catAtiva = b.dataset.c;
    filtros.querySelectorAll('.filtro').forEach(x => x.classList.toggle('ativo', x === b));
    filtrar();
    grelha.animate([{ opacity: .4, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.16,1,.3,1)' });
  });
  const ferramentas = h('section', { class: 'sec', id: 'ferramentas' },
    h('div', { class: 'ferr-cab' },
      h('div', null, h('p', { class: 'eti', 'data-rev': '' }, fs.length + ' ferramentas'), h('h2', { class: 'tit', 'data-rev': '', style: { '--d': 1 } }, 'Escolhe o que ', h('em', null, 'precisas.'))),
      h('div', { class: 'procura', 'data-rev': '', style: { '--d': 2 } }, ic('procurar'), procura)),
    filtros, grelha, vazio);

  /* Aplicação */
  const bApp = h('button', { class: 'btn-p', hidden: true, onclick: () => PJ.instalar && PJ.instalar() }, 'Instalar o PDF Junto', h('span', { class: 'seta' }, ic('instalar')));
  const notaApp = h('p', { class: 'dica', style: { marginTop: '18px' } }, 'No Chrome ou no Edge: menu ⋮ › Instalar PDF Junto. No iPhone: botão Partilhar › Adicionar ao ecrã principal.');
  const app = h('section', { class: 'sec', id: 'app' },
    h('div', { class: 'app-g' },
      h('div', { class: 'ilu-app', 'data-anim': '', 'data-rev': '', 'aria-hidden': 'true' },
        h('div', { class: 'ficheiro' }, h('b'), 'fatura.pdf'),
        h('div', { class: 'menu-c' }, h('div', null, 'Abrir'), h('div', { class: 'abrir-com' }, 'Abrir com', h('span', null, '›')), h('hr'), h('div', null, 'Copiar'), h('div', null, 'Mudar o nome')),
        h('div', { class: 'sub-c' }, h('div', { class: 'pj' }, h('img', { src: '/icon.svg', alt: '' }), 'PDF Junto'), h('div', null, h('span', { class: 'bola' }), 'Microsoft Edge'), h('div', null, h('span', { class: 'bola' }), 'Outra aplicação…')),
        h('div', { class: 'janela' }, h('i'), h('i'), h('i'), h('i'), h('i')),
        h('svg', { class: 'cursor-m', viewBox: '0 0 24 24', html: '<path d="M4 2l16 9-7 2-3 7z" fill="#fff" stroke="#141413" stroke-width="1.5" stroke-linejoin="round"/>' })),
      h('div', null,
        h('p', { class: 'eti', 'data-rev': '' }, 'Aplicação'),
        h('h2', { class: 'tit', 'data-rev': '', style: { '--d': 1 } }, 'Instala uma vez. ', h('em', null, 'Abre PDFs com um clique.')),
        h('p', { class: 'txt-l', 'data-rev': '', style: { '--d': 2 } }, 'O PDF Junto instala-se como uma aplicação normal, sem loja e sem ocupar espaço. No computador aparece em «Abrir com», ao lado dos outros programas.'),
        h('ul', { class: 'pontos', 'data-rev': '', style: { '--d': 3 } },
          h('li', null, h('span', null, '01'), h('div', null, h('b', null, 'Ícone no ecrã principal. '), 'Abre como uma app, sem barra do navegador.')),
          h('li', null, h('span', null, '02'), h('div', null, h('b', null, '«Abrir com» no PC. '), 'Clica com o botão direito num PDF e escolhe PDF Junto.')),
          h('li', null, h('span', null, '03'), h('div', null, h('b', null, 'Funciona offline. '), 'As ferramentas ficam guardadas no aparelho.'))),
        h('div', { style: { marginTop: '26px' } }, bApp, notaApp))));
  const verInst = () => { const p = PJ.podeInstalar && PJ.podeInstalar(); bApp.hidden = !p; notaApp.hidden = !!p; };
  addEventListener('beforeinstallprompt', () => setTimeout(verInst)); addEventListener('appinstalled', () => setTimeout(verInst)); verInst();

  /* Perguntas frequentes */
  const perguntas = h('div', { class: 'perguntas' }, PERGUNTAS.map(([q, r], i) => {
    const id = 'r' + i;
    const item = h('div', { class: 'pergunta', 'data-rev': '', style: { '--d': i % 3 } });
    const b = h('button', { 'aria-expanded': 'false', 'aria-controls': id }, q, h('span', { class: 'mais-m', 'aria-hidden': 'true' }));
    b.onclick = () => { const a = item.classList.toggle('aberta'); b.setAttribute('aria-expanded', String(a)); };
    item.append(b, h('div', { class: 'resposta', id, role: 'region' }, h('div', null, h('p', null, r))));
    return item;
  }));
  const faq = h('section', { class: 'sec', id: 'perguntas' },
    h('div', { class: 'faq' },
      h('div', { class: 'faq-l' }, h('p', { class: 'eti', 'data-rev': '' }, 'Perguntas frequentes'),
        h('h2', { class: 'tit', 'data-rev': '', style: { '--d': 1 } }, 'Dúvidas? ', h('em', null, 'Respostas.')),
        h('p', { class: 'txt-l', 'data-rev': '', style: { '--d': 2 } }, 'Não encontras o que procuras? Escreve-me para ', h('a', { href: 'mailto:ola@pdfjunto.com' }, 'ola@pdfjunto.com'), '.')),
      perguntas));

  /* Final */
  const final = h('section', { class: 'final' },
    h('p', { class: 'eti', 'data-rev': '' }, 'Pronto?'),
    h('h2', { class: 'tit', 'data-rev': '', style: { '--d': 1 } }, 'Abre um PDF. Resolve. ', h('em', null, 'Segue em frente.')),
    h('div', { class: 'acoes-h', 'data-rev': '', style: { '--d': 2 } },
      h('button', { class: 'btn-p', 'data-ir': 'ferramentas' }, 'Escolher ferramenta', h('span', { class: 'seta' }, ic('seta')))),
    h('a', { class: 'feito-por', href: '/sobre.html', 'data-rev': '', style: { '--d': 3 } },
      h('img', { src: '/edmilse.jpg', alt: '', width: 36, height: 36, loading: 'lazy' }),
      h('span', null, 'Feito ', h('span', { class: 'pais' }, 'em Portugal '), 'por ', h('b', null, 'Edmilse Bandeira')), h('span', { class: 'seta' }, ic('seta'))));

  inicio.append(heroi, faixa, afirma, privacidade, passos, ferramentas, app, faq, final);
  return { heroi, chaveiro, frase, vagas, ranhuras, voadores, mesa, afirma, acende, cofre };
}

/* ---------- Movimento ---------- */
let el = null, lenis = null, ativo = false, laco = 0, medidas = null, ultimoY = -1, sujo = true;
const io = 'IntersectionObserver' in window ? new IntersectionObserver(ents => ents.forEach(en => {
  const anim = en.target.dataset.anim !== undefined;
  if (anim) en.target.classList.toggle('anda', en.isIntersecting);
  if (!en.isIntersecting) return;
  en.target.classList.add('vis');
  if (!anim) io.unobserve(en.target);
  if (en.target === el.cofre) contar();
}), { rootMargin: '0px 0px -10% 0px', threshold: .12 }) : null;

function contar() {
  if (contar.feito) return; contar.feito = true;
  el.cofre.querySelectorAll('[data-n]').forEach((b, i) => {
    const fim = +b.dataset.n, ini = +b.dataset.de || 0, dur = 1600 + i * 180, t0 = performance.now() + i * 120;
    if (reduzido) { b.textContent = fim; return; }
    const passo = t => {
      const p = limitar((t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      b.textContent = Math.round(ini + (fim - ini) * e).toLocaleString('pt-PT');
      if (p < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  });
}

const absoluto = r => ({ x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height });
function medir() {
  const sec = absoluto(el.afirma.getBoundingClientRect());
  const vh = innerHeight;
  const ini = el.vagas.map(v => absoluto(v.getBoundingClientRect()));
  const fim = el.ranhuras.map(r => absoluto(r.querySelector('.caixa').getBoundingClientRect()));
  const fr = absoluto(el.frase.getBoundingClientRect()), me = absoluto(el.mesa.getBoundingClientRect());
  const pals = [...el.acende.children].map(s => absoluto(s.getBoundingClientRect()));
  const ac = absoluto(el.acende.getBoundingClientRect());
  medidas = {
    sec, ini, fim, vh,
    a: fr.y + fr.h * .5 - vh * .42,
    b: me.y + me.h * .5 - vh * .55,
    ac: { a: ac.y - vh * .82, b: ac.y + ac.h - vh * .42 }, n: pals.length
  };
  el.voadores.forEach((v, i) => { v.style.setProperty('--fim', fim[i].w + 'px'); });
  sujo = false; ultimoY = -1;
}

function pintar(y) {
  const m = medidas; if (!m) return;
  /* mosaicos que voam */
  if (el.voadores.length) {
    const p = (y - m.a) / (m.b - m.a);
    el.voadores.forEach((v, i) => {
      const pi = limitar((p - i * .06) / .76), e = suave(pi);
      const s = m.ini[i], f = m.fim[i];
      const x = s.x + (f.x - s.x) * e - m.sec.x, yy = s.y + (f.y - s.y) * e - m.sec.y - Math.sin(Math.PI * e) * 60;
      const esc = (s.w + (f.w - s.w) * e) / f.w;
      const rot = Math.sin(Math.PI * e) * (i % 2 ? 16 : -14);
      v.style.transform = `translate3d(${x.toFixed(1)}px,${yy.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${esc.toFixed(4)})`;
      el.ranhuras[i].classList.toggle('cheia', pi > .98);
    });
  }
  /* palavras que se acendem */
  const q = limitar((y - m.ac.a) / (m.ac.b - m.ac.a)) * (m.n + 2) - 1;
  [...el.acende.children].forEach((s, i) => s.style.setProperty('--o', reduzido ? 1 : (.14 + .86 * limitar(q - i)).toFixed(3)));
  /* porta-chaves inclina com a rolagem */
  if (y < innerHeight) el.chaveiro.style.transform = `translateY(${(y * .18).toFixed(1)}px)`;
}

function tique(t) {
  if (!ativo) return;
  if (lenis) lenis.raf(t);
  if (sujo) medir();
  const y = scrollY;
  if (y !== ultimoY) { ultimoY = y; pintar(y); }
  laco = requestAnimationFrame(tique);
}

function arrancarLenis() {
  if (reduzido || !rato || lenis) return;
  PJ.libs('lenis').then(() => {
    if (!ativo || lenis) return;
    lenis = new Lenis({ lerp: .09, wheelMultiplier: .95, smoothWheel: true });
  }).catch(() => {});
}
PJ.rolarPara = (alvo, imediato) => {
  const destino = alvo.getBoundingClientRect().top + scrollY - 86;
  if (lenis && !imediato) lenis.scrollTo(destino, { duration: 1.4, easing: t => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: destino, behavior: imediato ? 'auto' : 'smooth' });
};

PJ.inicioAtivo = on => {
  if (!el) return;
  ativo = on;
  cancelAnimationFrame(laco);
  if (on) { sujo = true; arrancarLenis(); laco = requestAnimationFrame(tique); }
  else if (lenis) { lenis.destroy(); lenis = null; }
};

PJ.desenharInicio = inicio => {
  el = construir(inicio);
  if (io) inicio.querySelectorAll('[data-rev],[data-anim]').forEach(x => io.observe(x));
  else inicio.querySelectorAll('[data-rev]').forEach(x => x.classList.add('vis'));
  if (io) io.observe(el.cofre); else contar();
  addEventListener('resize', () => { sujo = true; });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { sujo = true; });
  addEventListener('load', () => { sujo = true; });
  /* o porta-chaves segue o rato, de leve */
  if (rato && !reduzido) el.heroi.addEventListener('pointermove', e => {
    const dx = (e.clientX / innerWidth - .5) * 2;
    el.chaveiro.querySelectorAll('.pend').forEach((p, i) => { p.style.transform = `rotate(${(-dx * (4 + i)).toFixed(2)}deg)`; p.style.transition = 'transform 1.2s cubic-bezier(.16,1,.3,1)'; });
  });
  requestAnimationFrame(() => requestAnimationFrame(() => el.heroi.classList.add('entrou')));
};
})();
