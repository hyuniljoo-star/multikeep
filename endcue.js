/* 끝 안내. 첫 화면과 폴더 구역이 같은 부품을 부른다.
   EndCue.show(체험 창의 바깥 상자, 다시 하기) · EndCue.hide(상자) · EndCue.on(상자) */
window.EndCue = (() => {
'use strict';
const live = new Map();
const HTML = `<div class="ec-in">
  <button type="button" class="ec-again"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.500 10a5.500 5.500 0 1 0 1.700-4M4.500 3v3.600H8"/></svg>다시 하기</button>
  <svg class="ec-check" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" pathLength="1"/><path d="M19 33l9 9 17-19" pathLength="1"/></svg>
  <p class="ec-a">잘 하셨어요</p><p class="ec-b">아래에 더 많은 기능들이 있어요!</p></div>
  <span class="ec-drop" aria-hidden="true"><i></i></span>`;
function hide(host) {
  const el = live.get(host);
  if (!el) return;
  live.delete(host);
  el.classList.remove('on');
  setTimeout(() => el.remove(), 600);
}
function show(host, again) {
  if (live.has(host)) return live.get(host);
  const el = document.createElement('div');
  el.className = 'ec';
  el.setAttribute('role', 'status');
  el.innerHTML = HTML;
  if (matchMedia('(max-width: 640px)').matches) el.querySelector('.ec-again').lastChild.textContent = '다시 보기';
  el.querySelector('.ec-again').addEventListener('click', () => { hide(host); again(); });
  host.append(el);
  live.set(host, el);
  void el.offsetWidth;
  el.classList.add('on');
  return el;
}
return { show, hide, on: host => live.has(host) };
})();
