/* 흰 손가락 시범. 화면 위에 그려만 주고 아무것도 누르지 않습니다. 무엇이 움직일지는 부르는 쪽이 정합니다. */
window.Hand = (() => {
'use strict';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(.45,0,.2,1)';
const TIP = [15, 4];   /* 그림 안에서 손끝의 자리(px) */
let queue = Promise.resolve();

function make() {
  const el = document.createElement('div');
  el.className = 'tour-hand';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<i class="tour-ring"></i><svg viewBox="0 0 32 38" width="40" height="48"><path d="M12 2.500c1.500 0 2.600 1.100 2.600 2.600v10.600l1.400.2v-1.500c0-1.200 1-2.100 2.200-2.100s2.100.9 2.100 2.100v2.100l1.100.2v-1c0-1.100.9-2 2.100-2s2 .9 2 2v2l.6.1v-.6c0-1 .8-1.800 1.800-1.800s1.800.8 1.800 1.8v8.300c0 6.300-4.200 10.700-10.400 10.700h-2.100c-3.500 0-5.800-1.6-7.900-4.6L3.500 23c-.9-1.2-.6-2.800.5-3.600 1.100-.8 2.600-.6 3.400.4l2 2.500V5.1c0-1.500 1.100-2.600 2.600-2.600z" fill="#fff" stroke="#232642" stroke-width="1.600" stroke-linejoin="round"/></svg>';
  return el;
}
const onScreen = el => { const r = el.getBoundingClientRect(); return r.bottom > 120 && r.top < innerHeight - 120; };
/* 문서 안의 좌표 (스크롤해도 따라간다) */
const point = (el, fx = .5, fy = .5) => { const r = el.getBoundingClientRect(); return [r.left + r.width * fx + scrollX, r.top + r.height * fy + scrollY]; };

/* zone: 이 안을 누르거나 건드리면 시범이 물러난다. script(h): 시범 내용. restore(event): 원래대로 */
function play(zone, script, restore) {
  if (calm.matches) return null;
  let dead = false, el = null, pos = [0, 0], finished = false;
  let stop;
  const stopped = new Promise((_, rej) => { stop = rej; });
  stopped.catch(() => {});
  const alive = () => { if (dead) throw 0; };
  const wait = ms => Promise.race([new Promise(r => setTimeout(r, ms)), stopped]);
  const at = ([x, y]) => `${x - TIP[0]}px ${y - TIP[1]}px`;
  function place(p) { pos = p; el.style.translate = at(p); }
  /* 손가락을 옮기며, 옮기는 동안의 자리를 step 에 알려 준다(함께 끌려갈 것) */
  function glide(to, ms = 700, step) {
    alive();
    const from = pos, t0 = performance.now();
    return Promise.race([stopped, new Promise(done => {
      const tick = now => {
        if (dead) return;
        let k = Math.min(1, (now - t0) / ms);
        k = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        const p = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
        place(p);
        step?.(p[0] - scrollX, p[1] - scrollY, k);
        if (now - t0 < ms) requestAnimationFrame(tick); else done();
      };
      requestAnimationFrame(tick);
    })]);
  }
  const h = {
    point, wait, glide,
    async enter(to) {
      alive();
      el = make();
      document.body.append(el);
      place([to[0] + 90, to[1] + 70]);
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
      await glide(to, 750);
    },
    /* 집은 것은 손가락에 매단다. 손가락과 한 몸이라 화면을 굴려도 떨어지지 않는다. fx, fy: 손끝이 닿는 자리 */
    carry(node, fx = .5, fy = .5) {
      alive();
      const r = node.getBoundingClientRect(), g = node.cloneNode(true);
      Object.assign(g.style, { left: TIP[0] - r.width * fx + 'px', top: TIP[1] - r.height * fy + 'px', width: r.width + 'px', height: r.height + 'px' });
      el.prepend(g);
      return g;
    },
    down() { alive(); el.classList.add('down'); },
    up() { alive(); el.classList.remove('down'); },
    async tap() { h.down(); await wait(170); h.up(); await wait(120); },
  };
  function leave(ms) {
    if (!el) return;
    const gone = el;
    el = null;
    gone.classList.remove('down');
    gone.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate(22px,18px)' }], { duration: ms, easing: EASE, fill: 'forwards' })
      .finished.finally(() => gone.remove());
  }
  function end() {
    finished = true;
    io.disconnect();
    zone.removeEventListener('pointerdown', touch, true);
    zone.removeEventListener('keydown', touch, true);
  }
  function cancel(event) {
    if (finished || dead) return;
    dead = true;
    stop(0);
    leave(220);
    end();
    restore?.(event);
  }
  const touch = e => cancel(e);
  zone.addEventListener('pointerdown', touch, true);
  zone.addEventListener('keydown', touch, true);
  let entered = false;
  const io = new IntersectionObserver(es => {   /* 화면 밖으로 나가면 그만둔다 */
    if (entered && !es[0].isIntersecting) cancel();
  });
  const done = queue.then(async () => {
    if (dead) return false;
    if (!onScreen(zone) || document.hidden) { cancel(); return false; }
    entered = true;
    io.observe(zone);
    try {
      await script(h);
      leave(420);
      end();
      return true;
    } catch (e) {
      if (e !== 0) { console.error(e); cancel(); }
      return false;
    }
  });
  queue = done.catch(() => {});
  return { cancel, done, get running() { return !finished && !dead; } };
}
return { play, point };
})();
