'use strict';
/* Títulos em dois tons: a parte cinzenta acende-se palavra a palavra ao rolar */
(() => {
if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
const css = document.createElement('style');
css.textContent = '.tit em .cz{color:color-mix(in oklab,var(--txt) calc(var(--o,0) * 100%),var(--sub2));transition:color .2s linear}';
document.head.append(css);
const lim = v => Math.min(1, Math.max(0, v));
let itens = [], pedido = 0;
function preparar() {
  document.querySelectorAll('#inicio .tit em:not([data-cz])').forEach(em => {
    em.dataset.cz = '';
    const pals = em.textContent.trim().split(/\s+/).map(p => { const s = document.createElement('span'); s.className = 'cz'; s.textContent = p; return s; });
    em.textContent = ''; pals.forEach((s, i) => { if (i) em.append(' '); em.append(s); });
    itens.push({ em, pals });
  });
}
function pintar() {
  pedido = 0;
  const vh = innerHeight;
  itens.forEach(({ em, pals }) => {
    const r = em.getBoundingClientRect();
    if (!r.height) return;
    /* começa quando o título entra pelo fundo e termina perto do meio do ecrã */
    const q = lim((vh * .88 - r.top) / (vh * .36 + r.height)) * (pals.length + 1.5) - .75;
    pals.forEach((s, i) => s.style.setProperty('--o', lim(q - i).toFixed(3)));
  });
}
const pedir = () => { if (!pedido) pedido = requestAnimationFrame(pintar); };
const iniciar = () => {
  preparar();
  if (!itens.length) return setTimeout(iniciar, 120);
  pintar();
};
addEventListener('scroll', pedir, { passive: true });
addEventListener('resize', pedir);
addEventListener('hashchange', () => setTimeout(() => { preparar(); pintar(); }, 60));
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
