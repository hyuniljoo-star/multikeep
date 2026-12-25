/* 휴대폰 폭의 「보기만 하는 안내」. 화면에 보이는 동안만 흘러가고, 손을 대도 멈추지 않는다. 아무것도 누르지 않고 부르는 쪽이 직접 움직인다. */
window.Tour = (() => {
'use strict';
const HAND = '<svg viewBox="0 0 32 38" width="40" height="48"><path d="M12 2.500c1.500 0 2.600 1.100 2.600 2.600v10.600l1.400.2v-1.500c0-1.200 1-2.100 2.200-2.100s2.100.9 2.100 2.100v2.100l1.100.2v-1c0-1.100.9-2 2.100-2s2 .9 2 2v2l.6.1v-.6c0-1 .8-1.800 1.800-1.800s1.800.8 1.800 1.8v8.300c0 6.300-4.2 10.700-10.4 10.700h-2.1c-3.500 0-5.8-1.6-7.9-4.6L3.500 23c-.9-1.200-.6-2.8.500-3.600 1.100-.8 2.600-.6 3.400.4l2 2.5V5.100c0-1.5 1.100-2.6 2.6-2.6z" fill="#fff" stroke="#232642" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* box: 손가락이 놓일 자리(position 이 static 이 아니어야 한다). script(h): 한 번 분량 */
function make(box, script) {
  let run = 0, seen = false, pos = [0, 0];
  const hand = document.createElement('i');
  hand.className = 'tr-hand';
  hand.setAttribute('aria-hidden', 'true');
  hand.innerHTML = HAND;
  new IntersectionObserver(es => {
    const e = es[0];
    seen = e.isIntersecting && e.intersectionRect.height >= .6 * Math.min(e.boundingClientRect.height, e.rootBounds?.height ?? innerHeight);
  }, { rootMargin: '-60px 0px 0px 0px', threshold: Array.from({ length: 51 }, (_, i) => i / 50) }).observe(box);
  /* 안 보이는 동안은 시간이 흐르지 않는다 */
  const wait = async (ms, id) => {
    let left = ms;
    while (left > 0 || !seen) {
      const step = left > 0 ? Math.min(80, left) : 80;
      await sleep(step);
      if (id !== run) throw 0;
      if (seen && !document.hidden) left -= step;
    }
  };
  /* 대상 안의 한 점을 box 안 좌표로 */
  const point = (el, fx = .5, fy = .5) => {
    const a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    return [a.left - b.left - box.clientLeft + a.width * fx, a.top - b.top - box.clientTop + a.height * fy];
  };
  const set = p => { pos = p; hand.style.translate = `${p[0] - 15}px ${p[1] - 4}px`; };
  function helpers(id) {
    const h = {
      wait: ms => wait(ms, id),
      point,
      async move(el, fx, fy) {
        const to = point(el, fx, fy);
        if (!hand.classList.contains('on')) {
          hand.style.transition = 'none';
          set([to[0] + 50, to[1] + 50]);
          void hand.offsetWidth;
          hand.style.transition = '';
          hand.classList.add('on');
        }
        const there = Math.hypot(to[0] - pos[0], to[1] - pos[1]) < 6;   /* 이미 와 있으면 기다리지 않고 바로 */
        set(to);
        if (!there) await wait(640, id);
      },
      async tap(el, fx, fy) {
        await h.move(el, fx, fy);
        hand.classList.add('down');
        await wait(150, id);
        hand.classList.remove('down');
        await wait(30, id);
      },
      down() { hand.classList.add('down'); },
      up() { hand.classList.remove('down'); },
      /* 손가락을 프레임마다 옮기며, 함께 끌려갈 것에 자리(box 좌표)를 알려 준다 */
      async slide(to, ms, step) {
        const from = pos;
        hand.style.transition = 'opacity .3s';
        for (let t = 0; t <= ms; t += 16) {
          await new Promise(r => requestAnimationFrame(r));
          if (id !== run) throw 0;
          let k = Math.min(1, t / ms);
          k = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          const p = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
          set(p);
          step?.(p, k);
        }
        set(to);
        step?.(to, 1);
        hand.style.transition = '';
      },
      hide() { hand.classList.remove('on', 'down'); },
    };
    return h;
  }
  async function play() {
    const id = ++run;
    if (!hand.isConnected) box.append(hand);
    hand.classList.remove('on', 'down');
    try {
      await wait(100, id);
      await script(helpers(id));
      hand.classList.remove('on', 'down');
    } catch (e) {
      if (e !== 0) console.error(e);
    }
  }
  return { play, stop() { run++; hand.classList.remove('on', 'down'); } };
}
return { make };
})();
