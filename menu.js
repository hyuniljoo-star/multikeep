/* 윗줄 「주요 기능」 펼침과 좁은 화면 메뉴 */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
function menu(wrap, btn, pop, hover) {
  let t, open = false;
  const set = v => {
    clearTimeout(t);
    if (v === open) return;
    open = v;
    wrap.classList.toggle('open', v);
    btn.setAttribute('aria-expanded', v);
  };
  const later = (v, ms) => { clearTimeout(t); t = setTimeout(() => set(v), ms); };
  let touch = false;
  btn.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; });
  if (hover) {
    wrap.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') later(true, 80); });
    /* 살짝 벗어나도 바로 닫히지 않게 */
    wrap.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') later(false, 360); });
    btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) set(true); });
  }
  btn.addEventListener('click', e => {
    if (!hover || touch) { e.preventDefault(); set(!open); }   /* 터치·좁은 화면: 누르면 펼치고 접기 */
    else set(false);                                          /* 마우스·키보드: 「주요 기능」 자리로 */
    touch = false;
  });
  btn.addEventListener('keydown', e => {
    if (e.key !== 'ArrowDown') return;
    e.preventDefault();
    set(true);
    requestAnimationFrame(() => $('a', pop).focus({ preventScroll: true }));
  });
  wrap.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { set(false); btn.focus({ preventScroll: true }); } });
  wrap.addEventListener('focusout', e => { if (e.relatedTarget && !wrap.contains(e.relatedTarget)) set(false); });
  pop.addEventListener('click', e => { if (e.target.closest('a')) { set(false); document.activeElement?.blur(); } });
  document.addEventListener('pointerdown', e => { if (!wrap.contains(e.target)) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  return set;
}
menu($('#feat'), $('#featBtn'), $('#featPop'), true);
const narrow = menu($('#mnav'), $('#mnavBtn'), $('#mnavPop'), false);
matchMedia('(max-width: 1080px)').addEventListener('change', () => narrow(false));
})();
