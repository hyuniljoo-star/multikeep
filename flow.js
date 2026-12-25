/* 끌어다 놓기 · 두 줄 흐름: 보이는 동안만 되풀이 */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const nap = ms => new Promise(r => setTimeout(r, ms));
  const phone = matchMedia('(max-width: 640px)').matches;
  function whileSeen(el, run) {
    let id = 0;
    new IntersectionObserver(es => {
      const seen = es[0].isIntersecting && (!phone || es[0].intersectionRatio >= .6);
      if (!seen) { id++; el.dataset.on = ''; return; }
      if (el.dataset.on) return;
      el.dataset.on = '1';
      const mine = ++id;
      run(() => mine === id);
    }, { threshold: phone ? [0, .6] : .4 }).observe(el);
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
    drag.classList.remove('got1', 'got2', 'mailed');
    win.classList.remove('over');
    drag.querySelectorAll('.pick').forEach(e => e.classList.remove('pick'));
  }
  const quick = matchMedia('(max-width: 640px)').matches;   /* 폰: 손가락이 멈추지 않게 */
  let last = null;
  async function carry(src, ghost, done, alive) {
    const a = mid(src), b = mid(q(done === 'got1' ? '.dg-file' : '.dg-input'));
    const half = [ghost.offsetWidth / 2, ghost.offsetHeight / 2];
    drag.classList.add('carry');
    move(cur, quick && last ? last : [a[0] + 40, a[1] + 60], a, 700, { opacity: 1 });
    last = b;
    await nap(quick ? 700 : 850); if (!alive()) return;
    src.classList.add('pick');
    await nap(quick ? 120 : 350); if (!alive()) return;
    move(ghost, [a[0] - half[0], a[1] - half[1]], [b[0] - half[0], b[1] - half[1]], 1300, { opacity: .96 });
    move(cur, a, b, 1300, { opacity: 1 });
    await nap(800); if (!alive()) return;
    win.classList.add('over');
    await nap(quick ? 500 : 650); if (!alive()) return;
    ghost.getAnimations().forEach(x => x.cancel());
    win.classList.remove('over');
    src.classList.remove('pick');
    drag.classList.add(done);
    drag.classList.remove('carry');
    await nap(quick ? 100 : 900);
  }
  /* 마지막: 전송 단추를 눌러 보낸다 */
  const send = q('.dg-send');
  async function press(alive) {
    await nap(quick ? 100 : 500); if (!alive()) return;
    move(cur, last, mid(send), 650, { opacity: 1 });
    await nap(700); if (!alive()) return;
    send.classList.add('press'); drag.classList.add('carry');
    await nap(180); if (!alive()) return;
    send.classList.remove('press'); drag.classList.remove('carry');
    drag.classList.add('mailed');
  }
  send.addEventListener('click', e => {
    e.stopPropagation();
    takeOver();
    if (!drag.classList.contains('got1') && !drag.classList.contains('got2')) return say('먼저 끌어다 놓아 보세요');
    drag.classList.add('mailed', 'sent');
    say('전송했어요');
    rearm(3000);
  });
  send.addEventListener('pointerdown', e => e.stopPropagation());
  let manual = false;                /* 방문자가 직접 해 보기 시작하면 시연은 끝 */
  async function dragLoop(seen) {
    const alive = () => seen() && !manual;
    while (seen()) {
      if (manual) { await nap(200); continue; }   /* 직접 해 보는 동안은 쉰다 */
      clear(); last = null;
      await nap(quick ? 150 : 600); if (!alive()) continue;
      await carry(q('.dg-img'), q('.dg-g1'), 'got1', alive); if (!alive()) continue;
      await carry(q('.dg-memo'), q('.dg-g2'), 'got2', alive); if (!alive()) continue;
      await press(alive); if (!alive()) continue;
      await nap(quick ? 900 : 2200);
    }
  }

  const hint = q('.dg-hint'), tidy = q('.dg-clear');
  const sources = [[q('.dg-img'), q('.dg-g1'), 'got1'], [q('.dg-memo'), q('.dg-g2'), 'got2']];
  const say = t => { hint.textContent = t; };
  const firstHint = hint.textContent;
  let back = 0;
  function rearm(ms) {
    clearTimeout(back);
    if (still.matches || quick) return;
    back = setTimeout(async () => {
      /* 받은 것과 안내 글이 먼저 흐려지고, 빈 화면이 다시 떠오른다 */
      const soft = [q('.dg-file'), q('.dg-msg'), q('.dg-input'), hint, tidy];
      const out = soft.map(e => e.animate([{ opacity: 0 }], { duration: 380, easing: 'ease', fill: 'forwards' }));
      const mine = back;
      await out[0].finished;
      if (mine !== back) return out.forEach(a => a.cancel());   /* 그 사이 다시 만졌다 */
      manual = false;
      drag.classList.remove('hands', 'sent', 'got1', 'got2', 'mailed');
      sources.forEach(([, g]) => { g.style.translate = ''; g.classList.remove('held'); });
      say(firstHint);
      out.forEach(a => a.cancel());
      soft.forEach(e => e.animate([{ opacity: 0 }, {}], { duration: 420, easing: 'ease-out' }));
    }, ms);
  }
  drag.addEventListener('pointerdown', () => { clearTimeout(back); back = 0; }, true);
  ['pointerup', 'pointercancel', 'click'].forEach(t => drag.addEventListener(t, () => { if (manual) rearm(10000); }));
  drag.addEventListener('keyup', e => { if (manual && e.target !== send) rearm(10000); });
  function takeOver() {
    if (manual) return;
    manual = true;
    /* 커서와 끌던 조각은 있던 자리에서 흐려진다 */
    [cur, ...sources.map(s => s[1])].forEach(el => {
      const now = getComputedStyle(el), from = { translate: now.translate, opacity: now.opacity };
      el.getAnimations().forEach(x => x.cancel());
      if (+from.opacity) el.animate([from, { translate: from.translate, opacity: 0 }], { duration: 450, easing: 'ease' });
    });
    drag.classList.remove('got1', 'got2', 'carry', 'mailed');
    win.classList.remove('over');
    drag.querySelectorAll('.pick').forEach(e => e.classList.remove('pick'));
    drag.classList.add('hands');   /* 'try' 는 첫 화면 등장 효과의 이름이라 쓰면 안 된다 */
    say('끌어서 아래 창에 놓아 보세요');
  }
  function land(done) {
    drag.classList.remove(done, 'mailed'); void drag.offsetWidth;   /* 다시 넣어도 새로 나타난다 */
    drag.classList.add(done, 'sent');
    say(done === 'got1' ? '이미지는 파일로 들어갔어요' : '메모는 글자로 들어갔어요');
  }
  tidy.addEventListener('click', () => {
    drag.classList.remove('got1', 'got2', 'sent', 'mailed');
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
  if (matchMedia('(max-width: 640px)').matches) { drag.inert = true; flow.querySelectorAll('.fl-row').forEach(r => { r.inert = true; }); }
  /* ── 휴대폰 폭: 여섯 단계를 한 장씩 크게. 오른쪽에서 나타나고 왼쪽으로 사라진다 ── */
  if (matchMedia('(max-width: 640px)').matches) {
    const first = flow.querySelector('.fl-row li > span');
    first.textContent = '화면 캡처';
    if (!still.matches) return slides();
  }
  function slides() {
    const TEXT = [
      ['화면 캡처', '원하는 부분만 끌어서 찍어요'],
      ['화살표 표시', '중요한 곳을 바로 짚어 줘요'],
      ['PDF로 묶기', '여러 장을 파일 하나로 만들어요'],
      ['<kbd>Ctrl</kbd>+<kbd>V</kbd>로 저장', '붙여넣으면 바로 담겨요'],
      ['휴대폰에서 열기', 'PC에서 담은 것이 바로 보여요'],
      ['「공유」로 보내기', '메신저나 메일로 바로 전달해요'],
    ];
    /* 낱말마다 차례로 떠오른다 (kbd 가 든 첫 낱말은 통째로) */
    let n = 0;
    const words = t => t.split(' ').map(w => `<i style="--i:${n++}">${w}</i>`).join(' ');
    const lis = [...flow.querySelectorAll('.fl-row li')];
    const stage = document.createElement('ol');
    stage.className = 'fl-row fs-stage';
    lis.forEach((li, k) => {
      li.querySelector(':scope > span').remove();
      n = 0;
      const t = document.createElement('strong'), d = document.createElement('p');
      t.className = 'fs-t'; t.innerHTML = words(TEXT[k][0]);
      d.className = 'fs-d'; d.innerHTML = words(TEXT[k][1]);
      li.append(t, d);
      stage.append(li);
    });
    const group = document.createElement('p'), dots = document.createElement('div');
    group.className = 'fs-group';
    dots.className = 'fs-dots';
    dots.setAttribute('aria-hidden', 'true');
    dots.innerHTML = '<i></i>'.repeat(lis.length);
    flow.querySelectorAll(':scope > .fl-name, :scope > .fl-row').forEach(e => e.remove());
    flow.append(group, stage, dots);
    let seen = false;
    new IntersectionObserver(es => { seen = es[0].intersectionRatio >= .6; }, { threshold: [0, .6] }).observe(stage);
    /* 보이는 동안만 시간이 흐른다: 벗어나면 그 장에 멈췄다가 이어 간다 */
    const rest = async ms => {
      let left = ms;
      while (left > 0 || !seen) {
        await nap(left > 0 ? Math.min(100, left) : 100);
        if (seen && !document.hidden) left -= 100;
      }
    };
    const name = k => k < 3 ? '캡처 → PDF' : '캡처 → 공유';
    group.textContent = name(0);
    /* 장 하나를 올린다. back 이면 왼쪽에서 들어오고 오른쪽으로 나간다 */
    let at = -1, prev = null, left = 0, held = false;
    function show(k, back) {
      const li = lis[k];
      stage.classList.toggle('fs-rev', !!back);
      lis.forEach(x => { if (x !== prev) x.classList.remove('fs-on', 'fs-out', 'cur', 'on'); });
      if (li === prev) li.classList.remove('fs-on', 'fs-out', 'cur', 'on');
      void li.offsetWidth;                         /* 들어오는 쪽 자리에 놓고 다시 시작 */
      if (prev && prev !== li) prev.classList.replace('fs-on', 'fs-out');
      li.classList.add('fs-on', 'cur', 'on');
      if (group.textContent !== name(k)) {
        group.textContent = name(k);
        group.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 380, easing: 'ease-out' });
      }
      [...dots.children].forEach((x, i) => x.classList.toggle('on', i === k));
      prev = li; at = k;
      left = k === lis.length - 1 ? 3400 : 2600;
    }
    /* 보이고, 손을 올리고 있지 않은 동안만 시간이 흐른다 */
    (async () => {
      let gap = false;
      for (;;) {
        await nap(100);
        if (!seen || document.hidden || held) continue;
        if (at < 0) { show(0); continue; }
        if (!prev) gap = true;
        if ((left -= 100) > 0) continue;
        if (at === lis.length - 1 && !gap) {       /* 한 바퀴 끝: 비우고 한 박자 쉰다 */
          prev.classList.replace('fs-on', 'fs-out');
          prev = null; left = 800;
          continue;
        }
        gap = false;
        show((at + 1) % lis.length);
      }
    })();

    /* 손을 올리면 멈추고, 옆으로 쓸면 앞뒤 장으로. 위아래로 미는 것은 그냥 스크롤 */
    let touch = null;
    stage.addEventListener('pointerdown', e => {
      if (at < 0) return;
      held = true;
      touch = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, side: false };
    });
    stage.addEventListener('pointermove', e => {
      if (!touch || e.pointerId !== touch.id) return;
      const dx = e.clientX - touch.x;
      if (!touch.side) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - touch.y)) return;
        touch.side = true;
        stage.setPointerCapture(e.pointerId);
      }
      touch.dx = dx;
      const li = lis[at];                          /* 손가락을 따라 조금 밀린다 */
      li.style.transition = 'none';
      li.style.translate = `${dx * .6}px 0`;
      li.style.opacity = prev ? Math.max(.35, 1 - Math.abs(dx) / 420) : 0;
    });
    const release = e => {
      if (!touch || e.pointerId !== touch.id) return;
      const { dx, side } = touch;
      touch = null; held = false;
      if (!side) return;
      const li = lis[at];
      void li.offsetWidth;
      li.style.transition = li.style.translate = li.style.opacity = '';
      if (e.type === 'pointerup' && Math.abs(dx) > 45) show((at + (dx < 0 ? 1 : lis.length - 1)) % lis.length, dx > 0);
    };
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
    stage.addEventListener('contextmenu', e => e.preventDefault());
  }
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
