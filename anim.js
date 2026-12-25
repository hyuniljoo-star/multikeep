/* 메모 꾸미기·AI 움직이는 그림. 단계마다 화면 상태를 통째로 그려서, 단계 이름을 눌러도 같은 모습이 나옵니다. */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function player(root, scenes) {
  const chips = $$('.scene-list button', root), now = $('.now', root), toggle = $('.play', root);
  let i = 0, run = 0, paused = false, seen = false;
  const phone = matchMedia('(max-width: 640px)').matches;
  const wait = async (ms, id) => {
    let left = ms;
    while (left > 0) {
      await new Promise(r => setTimeout(r, 100));
      if (id !== run) throw 0;
      if (!paused && seen && !document.hidden) left -= 100;
    }
  };
  async function play(from) {
    const id = ++run;
    try {
      for (i = from; ; i = (i + 1) % scenes.length) {
        const s = scenes[i];
        chips.forEach((c, k) => c.setAttribute('aria-current', k === i ? 'step' : 'false'));
        now.textContent = s.name;
        if (calm.matches) { s.draw(async () => {}, true); return; }
        const started = Date.now();
        await s.draw(ms => wait(ms, id), false);
        /* 폰의 메모 꾸미기는 다음 것으로 바로 넘어간다 */
        if (!(phone && root.id === 'memo')) await wait(Math.max(0, s.ms - (Date.now() - started)), id);
      }
    } catch { /* 다른 단계로 넘어감 */ }
  }
  chips.forEach((c, k) => c.addEventListener('click', () => { paused = false; toggle.textContent = '일시정지'; play(k); }));
  toggle.addEventListener('click', () => { paused = !paused; toggle.textContent = paused ? '다시 재생' : '일시정지'; });
  toggle.hidden = calm.matches;
  let started = false;
  new IntersectionObserver(es => {
    seen = es[0].isIntersecting && (!phone || es[0].intersectionRatio >= .6);
    if (seen && !started) { started = true; play(0); }
  }, { threshold: phone ? [0, .6] : .4 }).observe($('.demo', root));
  scenes[0].draw(async () => {}, true, true);
}

/* 글이 바뀔 때: 살짝 흐려졌다가 새 내용으로 */
async function swap(el, html, instant) {
  if (el.dataset.html === html) return;
  el.dataset.html = html;
  if (instant || calm.matches) { el.innerHTML = html; return; }
  const out = el.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -6px' }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
  await out.finished.catch(() => {});
  if (el.dataset.html !== html) return;
  el.innerHTML = html; out.cancel();
  el.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
}

/* AI가 바꾼 글: 한 글자씩 톡톡 올라오며 써진다 (커서 없이) */
function typeIn(el, html, start = 0) {
  el.dataset.html = html;
  el.innerHTML = html;
  if (calm.matches) return start;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), texts = [];
  while (walk.nextNode()) texts.push(walk.currentNode);
  let n = start;
  texts.forEach(node => {
    const frag = document.createDocumentFragment();
    node.textContent.split(/( )/).forEach(word => {
      if (word === ' ' || !word) return frag.append(word);
      const w = document.createElement('span');
      w.className = 'tw';
      for (const ch of word) {
        const s = document.createElement('span');
        s.className = 'tc';
        s.textContent = ch;
        s.style.animationDelay = (n++ * 17) + 'ms';
        w.append(s);
      }
      frag.append(w);
    });
    node.replaceWith(frag);
  });
  return n;
}

/* ── 손글씨 설명: 창 바깥에 글씨, 꼬리 화살표 끝만 창 안으로 살짝 ── */
const f1 = v => Math.round(v * 10) / 10;
/* 돼지꼬리 화살표: 가운데서 한 번 감고 끝에 화살촉 */
function pigtail(x0, y0, x1, y1) {
  const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len;
  const s = Math.min(1, len / 100);
  const P = (u, v) => `${f1((x0 + x1) / 2 + ux * u - uy * v)} ${f1((y0 + y1) / 2 + uy * u + ux * v)}`;
  const h = len / 2;
  const tail = `M${f1(x0)} ${f1(y0)}C${P(-h * .5, 10 * s)} ${P(2 * s, 12 * s)} ${P(9 * s, 0)}C${P(17 * s, -14 * s)} ${P(0, -22 * s)} ${P(-7 * s, -12 * s)}C${P(-12 * s, -2 * s)} ${P(10 * s, 12 * s)} ${f1(x1)} ${f1(y1)}`;
  const from = [(x0 + x1) / 2 + ux * 10 * s - uy * 12 * s, (y0 + y1) / 2 + uy * 10 * s + ux * 12 * s];
  const ang = Math.atan2(y1 - from[1], x1 - from[0]);
  const tip = t => `${f1(x1 - 8 * Math.cos(ang + t))} ${f1(y1 - 8 * Math.sin(ang + t))}`;
  return [tail, `M${tip(.55)}L${f1(x1)} ${f1(y1)}L${tip(-.55)}`];
}
let inkRun = 0, inkLast = null;
/* 고르는 줄 옆에 자리가 없으면 줄 아래에 쓴다 */
const inkLayout = deco => deco.classList.toggle('ink-below', (deco.offsetWidth - 300) / 2 < 165);
/* sel: 가리킬 고르는 줄, fromLeft: 왼쪽에서 나오기 */
async function annotate(deco, word, sel, fromLeft, still) {
  const svg = $('.ink', deco), hand = $('.hand', deco), id = ++inkRun;
  inkLast = [deco, word, sel, fromLeft];
  const quick = still || calm.matches;
  if (!quick && svg.firstChild) {
    [svg, hand].forEach(el => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }));
    await new Promise(r => setTimeout(r, 230));
  }
  await document.fonts.load('32px "Nanum Pen Script"', word).catch(() => {});
  if (!quick) await new Promise(r => setTimeout(r, 180));
  if (id !== inkRun) return;
  [svg, hand].forEach(el => el.getAnimations().forEach(x => x.cancel()));
  svg.textContent = '';
  hand.textContent = word;
  inkLayout(deco);
  const W = deco.offsetWidth;
  if (!W) return;
  /* 옮김 효과의 영향을 받지 않도록 배치 값(offset)으로 잰다 */
  const tools = $('.tools', deco), row = $(sel, deco);
  const rw = row.offsetWidth, rh = row.offsetHeight;
  const rl = tools.offsetLeft + (tools.offsetWidth - rw) / 2, rt = tools.offsetTop + row.offsetTop;
  const hw = hand.offsetWidth, hh = hand.offsetHeight;
  const dir = fromLeft ? -1 : 1;
  let lx, ly, ax, ay, tx, ty;
  if (!deco.classList.contains('ink-below')) { /* 넓을 때: 줄 옆에서 */
    tx = fromLeft ? rl - 3 : rl + rw + 3;
    ty = rt + rh / 2;
    lx = fromLeft ? Math.max(14, rl - 94 - hw) : Math.min(W - hw - 14, rl + rw + 94);
    ly = ty - hh / 2 + 4;
    ax = fromLeft ? lx + hw + 8 : lx - 8;
    ay = ly + hh / 2 - 3;
  } else { /* 좁을 때: 줄 아래에서 */
    tx = rl + rw / 2 + dir * rw * .22;
    ty = rt + rh + 3;
    lx = Math.max(14, Math.min(W - hw - 14, tx + dir * 70 - (fromLeft ? hw : 0)));
    ly = rt + rh + 30;
    ax = fromLeft ? lx + hw + 7 : lx - 7;
    ay = ly + hh / 2 - 2;
  }
  hand.style.left = lx + 'px';
  hand.style.top = ly + 'px';
  pigtail(ax, ay, tx, ty).forEach((d, i) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('d', d);
    el.setAttribute('pathLength', '1');
    svg.append(el);
    if (quick) return;
    el.animate([{ strokeDashoffset: 1, opacity: 0 }, { opacity: 1, offset: .02 }, { strokeDashoffset: 0, opacity: 1 }],
      { duration: i ? 150 : 560, delay: i ? 1060 : 540, fill: 'backwards', easing: 'ease-in-out' });
  });
  if (!quick) hand.animate([{ clipPath: 'inset(-20% 100% -20% -8%)' }, { clipPath: 'inset(-20% -8% -20% -8%)' }],
    { duration: 620, fill: 'backwards', easing: 'cubic-bezier(.45,0,.3,1)' });
}
let inkW = innerWidth;
addEventListener('resize', () => { if (innerWidth === inkW) return; inkW = innerWidth; $$('.demo-memo').forEach(inkLayout); if (inkLast) annotate(...inkLast, true); });
$$('.demo-memo').forEach(inkLayout);

/* ── 메모 꾸미기 ── */
const deco = $('#deco');
if (deco) {
  const paper = $('.paper-memo', deco), tools = $$('.tool', deco), thumbs = $$('.attach i', deco), count = $('.attach em', deco);
  const colors = ['yellow', 'pink', 'blue', 'green', 'purple'];
  const fonts = ['malgun', 'batang', 'gungsuh', 'gulim'];
  const color = c => { paper.dataset.color = c; $$('.t-color i', deco).forEach(s => s.classList.toggle('on', s.dataset.c === c)); };
  const marks = n => $$('mark', paper).forEach((m, k) => m.classList.toggle('on', k < n));
  const font = f => {
    paper.dataset.font = f || '';
    $$('.paper-fonts img', deco).forEach(img => img.classList.toggle('on', img.dataset.f === (f || '')));
    $$('.t-font span', deco).forEach(s => s.classList.toggle('on', s.dataset.f === f));
  };
  const attach = n => { thumbs.forEach((t, k) => t.classList.toggle('on', k < n)); count.textContent = n + '/10'; paper.classList.toggle('has-img', n > 0); };
  const tool = k => tools.forEach((t, n) => t.classList.toggle('on', n === k));
  player($('#memo'), [
    { name: '메모 색', ms: 4000, async draw(wait, still) {
      tool(0); marks(0); font(''); attach(0);
      annotate(deco, '메모 색', '.t-color', false, still);
      for (const c of still ? ['yellow'] : ['yellow', 'pink', 'blue', 'green', 'purple']) { color(c); await wait(550); }
    } },
    { name: '형광펜', ms: 4000, async draw(wait, still) {
      tool(1); color('yellow'); font(''); attach(0);
      annotate(deco, '형광펜', '.t-hl', true, still);
      if (still) return marks(2);
      marks(0); await wait(500); marks(1); await wait(900); marks(2);
      if (innerWidth <= 640) await wait(600);   /* 화살표가 다 그려질 만큼만 */
    } },
    { name: '글꼴', ms: 4200, async draw(wait, still) {
      tool(2); color('yellow'); marks(2); attach(0);
      annotate(deco, '글꼴', '.t-font', false, still);
      for (const f of still ? ['gungsuh'] : fonts) { font(f); await wait(850); }
    } },
    { name: '이미지 첨부', ms: 4200, async draw(wait, still) {
      tool(3); color('yellow'); marks(2); font('');
      annotate(deco, '이미지', '.t-img', false, still);
      if (still) return attach(10);
      attach(0);
      for (let n = 1; n <= 10; n++) { await wait(n < 4 ? 420 : 190); attach(n); }
      if (innerWidth <= 640) await wait(700);   /* 열 장이 다 붙은 모습은 잠깐 보이고 넘어간다 */
    } },
  ]);
}

/* ── AI ── */
const ai = $('#aiDemo');
if (ai) {
  const title = $('.ai-title', ai), body = $('.ai-body', ai), pane = $('.ai-pane', ai), view = $('.ai-views', ai),
        bar = $('.ai-bar', ai), trigger = $('.ai-go', ai), choices = $$('.ai-menu [data-k]', ai), field = $('.ai-field span', ai);
  const lines = a => a.map(t => `<p>${t}</p>`).join('');
  const original = lines(['강릉 1박2일 토욜 9시 서울역에서 만나서 감', '경포호 걷고 점심은 초당순두부 3시 체크인', '일욜엔 안목해변 카페 갔다가 2시 기차', '카메라랑 충전기 챙기고 숙소 예약 확인해야됨']);
  const summary = lines(['· 토요일 9시 서울역에서 출발', '· 경포호 산책, 초당순두부, 3시 체크인', '· 일요일 안목해변 카페 후 2시 기차']);
  const todo = ['카메라 챙기기', '충전기 챙기기', '숙소 예약 확인하기'].map(t => `<p class="todo"><i></i>${t}</p>`).join('');
  const english = lines(['Two days in Gangneung. Meet at Seoul Station, 9 a.m. Saturday.', 'Walk around Gyeongpo Lake, tofu lunch, check in at 3.', 'Sunday: Anmok Beach cafés, then the 2 p.m. train.']);
  const polished = lines(['강릉 1박 2일 여행은 토요일 오전 9시, 서울역에서 출발합니다.', '경포호를 산책하고 초당순두부로 점심을 먹은 뒤 3시에 체크인합니다.', '일요일에는 안목해변 카페에 들렀다가 2시 기차를 탑니다.']);
  const friendly = lines(['우리 토요일 9시에 서울역에서 만나자! 🚄', '경포호 걷고 순두부 먹고, 3시에 숙소 들어가면 돼.', '카메라랑 충전기 잊지 마!']);
  const name = '강릉 1박 2일 일정';
  const show = v => { pane.classList.toggle('open', !!v); pane.setAttribute('aria-hidden', !v); if (v) view.dataset.view = v; };
  const pick = k => choices.forEach(c => c.classList.toggle('on', c.dataset.k === k));
  const banner = (t, link) => { bar.classList.toggle('show', !!t); if (t) bar.innerHTML = `<span>${t}</span><b>${link} ›</b>`; };
  /* 원문을 잠깐 보여 주고 → 메뉴에서 고르고 → 창이 닫히며 결과가 빛난다 */
  async function step(wait, still, key, head, html, before) {
    if (still) { pick(''); show(''); swap(title, head, true); swap(body, html, true); banner('AI로 바꿨어요', '원문 보기'); return; }
    pick(''); show(''); banner(''); swap(title, name, false); swap(body, original, false);
    await wait(1100);
    trigger.classList.add('press'); await wait(350); trigger.classList.remove('press');
    show('menu'); await wait(800); pick(key); await wait(1200);
    if (before) await before(wait);
    show(''); await wait(350);
    const n = typeIn(title, head); typeIn(body, html, n); banner('AI로 바꿨어요', '원문 보기');
    await wait(300);
    body.animate([
      { backgroundColor: 'rgba(255,224,90,0)', boxShadow: '0 0 0 0 rgba(255,196,0,0)' },
      { backgroundColor: 'rgba(255,224,90,.42)', boxShadow: '0 0 0 3px rgba(240,180,0,.85)', offset: .3 },
      { backgroundColor: 'rgba(255,224,90,.32)', boxShadow: '0 0 0 3px rgba(240,180,0,.55)', offset: .7 },
      { backgroundColor: 'rgba(255,224,90,0)', boxShadow: '0 0 0 0 rgba(255,196,0,0)' },
    ], { duration: 1800, easing: 'ease-in-out' });
  }
  player($('#ai'), [
    { name: '요약하기', ms: 7600, draw: (w, s) => step(w, s, 'summary', name, summary) },
    { name: '번역하기', ms: 8600, draw: (w, s) => step(w, s, 'translate', 'Gangneung trip', english, async wait => {
      const l = $$('.ai-langs div span', ai); l.forEach(x => x.classList.remove('on')); show('langs'); await wait(1000); l[0].classList.add('on'); await wait(900);
    }) },
    { name: '문장 다듬기', ms: 7800, draw: (w, s) => step(w, s, 'polish', name, polished) },
    { name: 'AI에게 요청하기', ms: 9600, draw: (w, s) => step(w, s, 'custom', name, friendly, async wait => {
      field.textContent = ''; show('ask'); await wait(500);
      for (const ch of '친구에게 보낼 말투로') { field.textContent += ch; await wait(100); }
      await wait(800);
    }) },
  ]);
}
})();
