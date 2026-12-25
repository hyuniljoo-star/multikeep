/* 끌어다 놓기 · 두 줄 흐름: 보이는 동안만 되풀이 */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const nap = ms => new Promise(r => setTimeout(r, ms));
  function whileSeen(el, run) {
    let id = 0;
    new IntersectionObserver(es => {
      const seen = es[0].isIntersecting;
      if (!seen) { id++; el.dataset.on = ''; return; }
      if (el.dataset.on) return;
      el.dataset.on = '1';
      const mine = ++id;
      run(() => mine === id);
    }, { threshold: .4 }).observe(el);
  }

  const drag = document.querySelector('#drag');
  const q = s => drag.querySelector(s);
  const cur = q('.dg-cur'), win = q('.dg-win');
  if (matchMedia('(max-width: 640px)').matches) {   /* 폰에는 화살표가 없다: 손가락 */
    cur.setAttribute('viewBox', '0 0 32 38');
    cur.classList.add('dg-finger');
    cur.innerHTML = '<path d="M12 2.5c1.5 0 2.6 1.1 2.6 2.6v10.6l1.4.2v-1.5c0-1.2 1-2.1 2.2-2.1s2.1.9 2.1 2.1v2.1l1.1.2v-1c0-1.1.9-2 2.1-2s2 .9 2 2v2l.6.1v-.6c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8v8.3c0 6.3-4.2 10.7-10.4 10.7h-2.1c-3.500 0-5.8-1.6-7.9-4.600L3.500 23c-.9-1.2-.6-2.800.5-3.600 1.100-.8 2.600-.6 3.400.4l2 2.5V5.1c0-1.5 1.100-2.600 2.600-2.600z" fill="#fff" stroke="#232642" stroke-width="1.6" stroke-linejoin="round"/>';
  }
  const mid = el => {
    const a = el.getBoundingClientRect(), b = drag.getBoundingClientRect();
    return [a.left - b.left + a.width / 2, a.top - b.top + a.height / 2];
  };
  const at = ([x, y]) => `${x}px ${y}px`;
  function move(el, from, to, ms, extra = {}) {
    return el.animate([{ translate: at(from), ...extra }, { translate: at(to), ...extra }],
      { duration: ms, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
  }
  function clear() {
    drag.getAnimations({ subtree: true }).forEach(a => { if (a.effect.target !== null && /dg-(ghost|cur)/.test(a.effect.target.getAttribute('class'))) a.cancel(); });
    drag.classList.remove('got1', 'got2');
    win.classList.remove('over');
    drag.querySelectorAll('.pick').forEach(e => e.classList.remove('pick'));
  }
  async function carry(src, ghost, done, alive) {
    const a = mid(src), b = mid(q(done === 'got1' ? '.dg-file' : '.dg-input'));
    const half = [ghost.offsetWidth / 2, ghost.offsetHeight / 2];
    drag.classList.add('carry');
    move(cur, [a[0] + 40, a[1] + 60], a, 700, { opacity: 1 });
    await nap(850); if (!alive()) return;
    src.classList.add('pick');
    await nap(350); if (!alive()) return;
    move(ghost, [a[0] - half[0], a[1] - half[1]], [b[0] - half[0], b[1] - half[1]], 1300, { opacity: .96 });
    move(cur, a, b, 1300, { opacity: 1 });
    await nap(800); if (!alive()) return;
    win.classList.add('over');
    await nap(650); if (!alive()) return;
    ghost.getAnimations().forEach(x => x.cancel());
    win.classList.remove('over');
    src.classList.remove('pick');
    drag.classList.add(done);
    drag.classList.remove('carry');
    await nap(900);
  }
  let manual = false;                /* 방문자가 직접 해 보기 시작하면 시연은 끝 */
  async function dragLoop(seen) {
    const alive = () => seen() && !manual;
    while (alive()) {
      clear();
      await nap(600); if (!alive()) return;
      await carry(q('.dg-img'), q('.dg-g1'), 'got1', alive); if (!alive()) return;
      await carry(q('.dg-memo'), q('.dg-g2'), 'got2', alive); if (!alive()) return;
      await nap(2200);
    }
  }

  const hint = q('.dg-hint'), tidy = q('.dg-clear');
  const sources = [[q('.dg-img'), q('.dg-g1'), 'got1'], [q('.dg-memo'), q('.dg-g2'), 'got2']];
  const say = t => { hint.textContent = t; };
  function takeOver() {
    if (manual) return;
    manual = true;
    /* 커서와 끌던 조각은 있던 자리에서 흐려진다 */
    [cur, ...sources.map(s => s[1])].forEach(el => {
      const now = getComputedStyle(el), from = { translate: now.translate, opacity: now.opacity };
      el.getAnimations().forEach(x => x.cancel());
      if (+from.opacity) el.animate([from, { translate: from.translate, opacity: 0 }], { duration: 450, easing: 'ease' });
    });
    drag.classList.remove('got1', 'got2', 'carry');
    win.classList.remove('over');
    drag.querySelectorAll('.pick').forEach(e => e.classList.remove('pick'));
    drag.classList.add('hands');   /* 'try' 는 첫 화면 등장 효과의 이름이라 쓰면 안 된다 */
    say('끌어서 아래 창에 놓아 보세요');
  }
  function land(done) {
    drag.classList.remove(done); void drag.offsetWidth;   /* 다시 넣어도 새로 나타난다 */
    drag.classList.add(done, 'sent');
    say(done === 'got1' ? '이미지는 파일로 들어갔어요' : '메모는 글자로 들어갔어요');
  }
  tidy.addEventListener('click', () => {
    drag.classList.remove('got1', 'got2', 'sent');
    say('끌어서 아래 창에 놓아 보세요');
  });
  sources.forEach(([src, ghost, done]) => {
    src.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault(); takeOver(); land(done);
    });
    src.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault();
      takeOver();
      const start = [e.clientX, e.clientY], home = mid(src);
      let moved = false, over = false, spot = home;
      const half = () => [ghost.offsetWidth / 2, ghost.offsetHeight / 2];
      const put = p => { const [w_, h_] = half(); ghost.style.translate = `${p[0] - w_}px ${p[1] - h_}px`; };
      src.setPointerCapture(e.pointerId);
      src.classList.add('pick');
      const move = ev => {
        if (!moved && Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) < 5) return;
        moved = true;
        const b = drag.getBoundingClientRect(), r = win.getBoundingClientRect();
        spot = [ev.clientX - b.left, ev.clientY - b.top];
        ghost.getAnimations().forEach(x => x.cancel());
        put(spot);
        ghost.classList.add('held');
        over = ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top - 12 && ev.clientY < r.bottom + 12;
        win.classList.toggle('over', over);
      };
      const up = ev => {
        src.removeEventListener('pointermove', move);
        src.removeEventListener('pointerup', up);
        src.removeEventListener('pointercancel', up);
        src.classList.remove('pick');
        win.classList.remove('over');
        if (!moved) return;
        ghost.classList.remove('held');
        const [w_, h_] = half(), to = over && ev.type === 'pointerup' ? mid(q(done === 'got1' ? '.dg-file' : '.dg-input')) : home;
        if (!still.matches) ghost.animate([{ translate: `${spot[0] - w_}px ${spot[1] - h_}px`, opacity: .96 }, { translate: `${to[0] - w_}px ${to[1] - h_}px`, opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.3,0,.2,1)' });
        if (to !== home) land(done);
      };
      src.addEventListener('pointermove', move);
      src.addEventListener('pointerup', up);
      src.addEventListener('pointercancel', up);
    });
  });
  /* 마우스는 누르는 순간, 터치는 톡 누를 때 (쓸어 넘기는 것은 그냥 스크롤) */
  drag.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') takeOver(); });
  drag.addEventListener('click', takeOver);
  if (still.matches) takeOver(); else whileSeen(drag, dragLoop);

  const flow = document.querySelector('#flow');
  const steps = [...flow.querySelectorAll('.fl-row li')];
  let turn = 0, seen = () => false;
  /* i번째 단계를 지금으로: 앞 단계는 지나온 것으로 두고, 같은 단계를 다시 골라도 움직임이 처음부터 */
  function show(i) {
    steps.forEach((x, k) => { x.classList.toggle('on', still.matches || k <= i); x.classList.remove('cur'); });
    void steps[i].offsetWidth;
    steps[i].classList.add('cur');
  }
  async function play(from, wait) {
    const mine = ++turn, ok = () => mine === turn && seen();
    await nap(wait);
    for (let i = from; ok(); i++) {
      if (i >= steps.length) {
        steps.forEach(x => x.classList.remove('cur'));
        await nap(3000); if (!ok()) return;
        steps.forEach(x => x.classList.remove('on'));
        await nap(600); if (!ok()) return;
        i = 0;
      }
      show(i);
      await nap(1500);
    }
  }
  steps.forEach((s, i) => {
    /* 마우스를 올리면 그 단계로 바로, 올려 둔 동안은 거기 머문다. 떼면 다음 단계부터 이어 간다 */
    s.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { turn++; show(i); } });
    s.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !still.matches) play(i + 1, 900); });
    s.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { turn++; show(i); if (!still.matches) play(i + 1, 2200); } });
  });
  whileSeen(flow, alive => {
    seen = alive;
    if (still.matches) return steps.forEach(s => s.classList.add('on'));
    steps.forEach(s => s.classList.remove('on', 'cur'));
    if (!steps.some(s => s.matches(':hover'))) play(0, 600);
  });
})();
