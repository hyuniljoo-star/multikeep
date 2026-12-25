/* MultiKeep 홈페이지. 아무것도 저장하거나 보내지 않습니다. */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const small = matchMedia('(max-width: 980px)');
const handy = matchMedia('(max-width: 640px)');   /* 휴대폰 폭: 누르지 않아도 보여 주고, 글자는 넣지 않는다 */

/* ── 윗줄 ── */
const top_ = $('.top');
const onScroll = () => top_.classList.toggle('scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();
const navLinks = $$('.nav > a, .feat > a');
const spy = new IntersectionObserver(es => es.forEach(e => {
  const a = navLinks.find(a => a.hash === '#' + e.target.id);
  if (a) a.classList.toggle('on', e.isIntersecting);
}), { rootMargin: '-45% 0px -50% 0px' });
navLinks.forEach(a => { const t = $(a.hash); if (t) spy.observe(t); });

/* ── 스크롤 등장 ── */
const reveal = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target;
  reveal.unobserve(el);
  el.classList.add('in');
  const d = parseFloat(el.style.getPropertyValue('--d')) || 0;
  setTimeout(() => el.classList.add('settled'), 950 + d * 1000);
  if (el.matches('.ex:not(.ex-edit)')) setTimeout(() => { el.classList.add('play'); setTimeout(() => el.classList.remove('play'), 2000); }, 500);
}), { threshold: .15, rootMargin: '0px 0px -40px 0px' });
$$('.rv').forEach(el => {
  const sibs = [...el.parentElement.children].filter(c => c.classList.contains('rv'));
  el.style.setProperty('--d', (sibs.indexOf(el) % 4) * .09 + 's');
  reveal.observe(el);
});

/* 캡처 편집 그림: 보이는 동안 순서대로 다시 그린다 */
const edit = $('.ex-edit');
let editT;
function redraw() {
  edit.classList.remove('play');
  void edit.offsetWidth;
  edit.classList.add('play');
}
new IntersectionObserver(es => {
  clearInterval(editT);
  if (!es[0].isIntersecting || calm.matches) return;
  redraw();
  editT = setInterval(redraw, 6200);
}, { threshold: .5 }).observe($('.ex-art', edit));

/* ───────────────── 써 보기 ───────────────── */
const stage = $('#stage'), drawer = $('#drawer'), mark = $('#mark'), editor = $('#editor'),
      addBtn = $('#addMemo'), doneBtn = $('#doneMemo'), text = $('#memoText'),
      coach = $('#coach'), stageBox = $('.stage-box'), phone = $('#phoneMock'), arrived = $('#arrived'),
      pcCards = $('#pcCards'), phCards = $('#phCards'), screen_ = $('#screen'),
      back = $('#back'), tryLabel = $('#tryLabel'),
      phTitle = $('#phTitle'), phViews = $('#phViews'), phSheet = $('#phSheet'), phEd = $('#phEd'), phText = $('#phText');
const initial = { pc: pcCards.innerHTML, ph: phCards.innerHTML, text: text.value };
const fresh = () => ({ open: false, editing: false, memo: false, checked: false, back: false, edited: false, moved: false, pinned: false, imgPinned: false, tab: false, plus: false });
let state = fresh();
let timers = [], inView = false;
/* 다시 해 보기 때 카드가 새로 만들어지므로 그때그때 찾는다 */
const egg = () => $('#pcCards [data-item="1"]');
const later = (fn, ms) => { const t = setTimeout(fn, calm.matches ? 0 : ms); timers.push(t); return t; };

/* 단계 이름은 늘어놓지 않고, 그 장면에서 잠깐 나왔다 사라진다 (휴대폰 폭) */
const stepNames = ['① 서랍 열기', '② 메모 붙이기', '③ 체크하기', '④ 휴대폰에서 체크', '⑤ 휴대폰에서 고치기', '⑥ 휴대폰 이미지', '⑦ 휴대폰 ＋'];
const cue = $('#stepcue');
let cueT;
function showCue(n) {
  clearTimeout(cueT);
  cue.textContent = stepNames[n - 1];
  cue.classList.add('show');
  cueT = setTimeout(() => cue.classList.remove('show'), 1800);
}

/* 안내 말풍선: 대상 옆으로 미끄러져 이동 */
let target = null, side = 'left';
/* 처음: 서랍이 열린 모습을 잠깐 보여 주고 닫은 뒤, 눌러 주기를 기다린다 */
const ripple = $('#ripple'), goAuto = $('#goAuto'), FIRST = '여기를 눌러 보세요';
let intro = false, introT, waiting = false;   /* waiting: 좁은 화면에서 첫 누름을 기다리는 중 */
let busy = 0;   /* 반대쪽 기기에 반영 중인 일의 수 */
function guide(el, msg, where) {
  if (stage.dataset.show) el = null;   /* 저절로 보여 주는 동안은 「눌러 보세요」 말풍선을 쉰다 */
  $$('.pulse', stage).forEach(e => e.classList.remove('pulse'));
  target = el; side = where;
  ripple.classList.toggle('show', el === mark && msg === FIRST);
  if (!el) { coach.classList.remove('show'); return; }
  coach.dataset.side = where;
  coach.firstElementChild.textContent = msg;
  revealTarget(el);
  if (el !== phone && !ripple.classList.contains('show')) el.classList.add('pulse');
  place();
  coach.classList.add('show');
}
/* 대상이 휴대폰·서랍 목록 밖으로 밀려 있으면 먼저 보이게 한다 (페이지는 안 움직임) */
function revealTarget(el) {
  for (let s = el.parentElement; s && s !== stage; s = s.parentElement) {
    if (s.scrollHeight <= s.clientHeight + 1 || !/auto|scroll|hidden/.test(getComputedStyle(s).overflowY)) continue;
    const a = el.getBoundingClientRect(), b = s.getBoundingClientRect();
    if (a.bottom > b.bottom) s.scrollTop += a.bottom - b.bottom + 8;
    else if (a.top < b.top) s.scrollTop -= b.top - a.top + 8;
  }
}
/* 화면에 그려진 값(이동 중 포함) 대신, 움직임이 끝난 뒤의 자리를 계산 */
function restRect(el) {
  const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
  let x = r.left - s.left, y = r.top - s.top;
  if (drawer.contains(el)) {
    const now = new DOMMatrix(getComputedStyle(drawer).transform).m41;
    const end = drawer.classList.contains('open') ? 0 : drawer.offsetWidth;
    x += end - now;
  }
  if (editor.contains(el)) y -= new DOMMatrix(getComputedStyle(editor).transform).m42;
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}
function place() {
  if (!target) return;
  const r = restRect(target), cw = coach.offsetWidth, ch = coach.offsetHeight;
  let x, y;
  if (side === 'left') { x = r.x - cw - 14; y = r.y + r.h / 2 - ch / 2; }
  else { x = r.x + r.w / 2 - cw / 2; y = side === 'top' ? r.y - ch - 12 : r.y + r.h + 12; }
  const cx = Math.max(4, Math.min(x, stage.offsetWidth - cw - 4));
  coach.style.setProperty('--ax', (r.x + r.w / 2 - cx) + 'px');
  coach.style.transform = `translate(${Math.round(cx)}px,${Math.round(y)}px)`;
  if (target === mark) ripple.style.translate = `${Math.round(r.x + r.w / 2)}px ${Math.round(r.y + r.h / 2)}px`;
}

/* 처음부터 끝까지의 안내. 순서를 건너뛰어 해도, 남은 것 가운데 첫 번째를 알려 준다 */
const inDrawer = (el, msg, where = 'left') => () => state.open ? [el(), msg, where] : [mark, '서랍을 다시 열어요', 'left'];
/* 휴대폰 메모 카드를 가리키는 단계: 이미지 탭이면 먼저 「메모」 탭을 가리킨다 */
const onMemoTab = fn => () => phViews.classList.contains('img') ? [$('#tabMemo'), '휴대폰의 「메모」를 눌러 돌아가세요', 'top'] : fn();
const steps = [
  ['memo', () => !state.open ? [mark, FIRST, 'left']
    : state.editing ? [doneBtn, '내용을 고친 뒤 「완료」를 눌러 보세요', 'top']
    : [addBtn, '「+ 메모」를 눌러 보세요', 'top']],
  ['checked', inDrawer(() => egg(), '달걀을 체크해 보세요')],
  ['back', onMemoTab(() => [$('[data-item="2"]', phCards), '이번엔 휴대폰에서 「귤」을 눌러 보세요', 'left'])],
  ['edited', onMemoTab(() => [$('[data-id="lake"] p', phCards), '휴대폰에서 「경포호」 글을 눌러 고쳐 보세요', 'top'])],
  ['moved', inDrawer(() => pcCards.children[2], '서랍의 메모를 끌어 순서를 바꿔 보세요')],
  ['pinned', inDrawer(() => pcCards.firstElementChild, '이번엔 메모를 바탕화면으로 끌어 보세요')],
  ['imgPinned', inDrawer(() => $('.thumbs figure', drawer), '이미지도 바탕화면으로 끌어 보세요')],
  ['tab', () => [$('#tabImg'), '휴대폰의 「이미지」를 눌러 보세요', 'top']],
  ['plus', () => phSheet.classList.contains('open') ? [$('#phClose'), '새로 쓰고 가져오는 곳이에요. 닫아 보세요', 'top']
    : [$('#phPlus'), '휴대폰의 ＋ 를 눌러 보세요', 'top']],
];
const coreDone = () => state.memo && state.checked && state.back;
const allDone = () => steps.every(([k]) => state[k]) && !phSheet.classList.contains('open');
function refreshGuide() {
  if (intro) return guide(null);
  if (small.matches) return waiting ? guide(mark, FIRST, 'left') : guide(null);
  if (drag_ || busy || phPress?.moved) return guide(null);
  if (coreDone()) setLabel('다시 체험하기');
  if (allDone()) { guide(null); return later(finish, 600); }
  if (phSheet.classList.contains('open')) return guide(...steps[8][1]());
  if (phEd.classList.contains('open')) return guide($('#phText'), '글을 고치고 「완료」를 눌러요', 'left');
  const next = steps.find(([k]) => !state[k]);
  if (!next) return;
  /* PC 글 창이 열려 있으면 서랍의 카드는 가려져 있다 */
  if (state.editing && state.open && ['checked', 'moved', 'pinned', 'imgPinned'].includes(next[0])) return guide(doneBtn, '「완료」를 눌러 글 창을 닫아 주세요', 'top');
  guide(...next[1]());
}

stage.addEventListener('scroll', () => place(), { capture: true, passive: true });

function setOpen(v) {
  intro = false; clearTimeout(introT); peekDemo?.cancel();
  state.open = v;
  drawer.classList.toggle('open', v);
  screen_.classList.toggle('opened', v);
  mark.setAttribute('aria-expanded', v);
  $('#dw').inert = !v;
  if (!v && state.editing) setEditing(false);
  settleGuide(v ? 560 : 420);
}
/* 서랍·메모 창이 움직이는 동안에는 말풍선을 잠깐 감췄다가 자리 잡은 뒤 보여 준다 */
let guideT;
function settleGuide(ms) {
  clearTimeout(guideT);
  guide(null);
  guideT = setTimeout(refreshGuide, calm.matches ? 0 : ms);
}
function setEditing(v) {
  state.editing = v;
  editor.classList.toggle('open', v);
  editor.inert = !v;
  editor.setAttribute('aria-hidden', !v);
  settleGuide(v ? 450 : 500);
}

/* ── PC ↔ 휴대폰 ── */
function sendToPhone(apply, from) {
  busy++;
  if (small.matches) stage.classList.add('sync');
  later(() => glow(from && from()), 280);
  later(() => { busy--; const el = apply(); arrive(el); }, small.matches ? 1250 : 1050);
}
/* 휴대폰 → PC: 빛이 휴대폰에서 먼저, 이어서 PC */
let backT;
function sendToPC(apply, from) {
  busy++;
  flashPhone();
  later(() => glow(from()), 120);
  later(() => {
    glow((busy--, apply()));
    back.classList.add('show');
    clearTimeout(backT);
    backT = setTimeout(() => back.classList.remove('show'), 1900);
  }, 1050);
}
/* 흰 빛이 먼저 PC 쪽, 이어서 휴대폰 쪽에서 번쩍 */
function glow(el) {
  if (!el || calm.matches) return;
  const halo = '0 0 0 3px rgba(255,255,255,1), 0 0 18px 9px rgba(255,255,255,1), 0 0 38px 17px rgba(96,110,190,.5)';
  const none = '0 0 0 0 rgba(255,255,255,0), 0 0 0 0 rgba(255,255,255,0), 0 0 0 0 rgba(96,110,190,0)';
  el.animate([
    { boxShadow: none, scale: 1 },
    { boxShadow: halo, scale: 1.07, offset: .2 },
    { boxShadow: halo, scale: 1.04, offset: .5 },
    { boxShadow: none, scale: 1 },
  ], { duration: 1200, easing: 'cubic-bezier(.4,0,.2,1)' });
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const f = document.createElement('i');
  f.className = 'flash';
  el.append(f);
  f.animate([
    { opacity: 0, backgroundPosition: '130% 0' },
    { opacity: .96, offset: .2 },
    { opacity: .5, offset: .45 },
    { opacity: 0, backgroundPosition: '-60% 0' },
  ], { duration: 1100, easing: 'ease-out' }).finished.finally(() => f.remove());
}
let arriveT;
function arrive(el) {
  flashPhone();
  arrived.classList.add('show');
  clearTimeout(arriveT);
  arriveT = setTimeout(() => arrived.classList.remove('show'), 1900);
  glow(el);
}
function flashPhone() {
  phone.classList.add('hl');
  later(() => phone.classList.remove('hl'), 900);
}

let made = 0;
function makeCard(body, id) {
  const a = document.createElement('article');
  a.className = 'card c-lav enter';
  a.dataset.id = id;
  const h = document.createElement('h5'), p = document.createElement('p');
  const lines = body.split('\n');
  h.textContent = lines.length > 1 ? lines[0].slice(0, 14) : '새 메모';
  p.textContent = lines.length > 1 ? lines.slice(1).join('\n') : lines[0];
  a.append(h, p);
  return a;
}
/* 자리가 바뀌는 카드는 미끄러져 간다 */
function glide(list, change) {
  const olds = [...list.children], before = new Map(olds.map(c => [c, c.getBoundingClientRect()]));
  change();
  if (calm.matches) return;
  olds.forEach(c => {
    const a = before.get(c), n = c.getBoundingClientRect();
    if (a.left !== n.left || a.top !== n.top)
      c.animate([{ translate: `${a.left - n.left}px ${a.top - n.top}px` }, { translate: '0 0' }],
        { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
  });
}
function insert(list, card) {
  [...list.children].forEach(c => c.classList.remove('fresh'));
  glide(list, () => list.prepend(card));
  void card.offsetWidth;
  card.classList.remove('enter');
  card.classList.add('fresh');
}
const count = () => { $('#count').textContent = pcCards.children.length + '개'; };
function addBoth(body) {
  const id = 'new' + (++made);
  later(() => { insert(pcCards, makeCard(body, id)); count(); }, 200);
  sendToPhone(() => { const c = makeCard(body, id); insert(phCards, c); later(refreshGuide, 500); return c; }, () => pcCards.firstElementChild);
}
function addMemo() {
  if (!state.editing) return;
  state.memo = true;
  setEditing(false);
  addBoth(text.value.trim() || initial.text);
}
function paintCheck(root) {
  const card = $('[data-card="shop"]', root);
  const lis = $$('li', card), n = lis.filter(l => l.classList.contains('done')).length;
  $('.bar em', card).textContent = `${n}/${lis.length}`;
  $('.bar u', card).style.setProperty('--p', n / lis.length);
}
function setItem(root, i, on) {
  const b = $(`button.box[data-item="${i}"]`, root);
  b.parentElement.classList.toggle('done', on);
  b.setAttribute('aria-pressed', on);
  paintCheck(root);
  return b.parentElement;
}
/* 바탕화면에 붙인 메모도 같은 내용으로 */
function syncNote(id) {
  const card = $(`[data-id="${id}"]`, pcCards);
  if (card) $$('.pn', screen_).filter(n => n.dataset.id === id).forEach(n => { n.innerHTML = noteBody(card); });
}
function toggleItem(i) {
  const on = !$(`button.box[data-item="${i}"]`, pcCards).parentElement.classList.contains('done');
  const li = setItem(pcCards, i, on);
  syncNote('shop');
  if (on) state.checked = true;
  settleGuide(700);
  sendToPhone(() => { const pli = setItem(phCards, i, on); later(refreshGuide, 500); return pli; }, () => li);
}
function toggleFromPhone(i) {
  if (!state.open) setOpen(true);
  const on = !$(`button.box[data-item="${i}"]`, phCards).parentElement.classList.contains('done');
  const li = setItem(phCards, i, on);
  clearTimeout(guideT);
  guide(null);
  sendToPC(() => {
    if (on) state.back = true;
    const pli = setItem(pcCards, i, on);
    syncNote('shop');
    later(refreshGuide, 700);
    return pli;
  }, () => li);
}

/* ── 휴대폰: 탭 · ＋ · 글 고치기 ── */
function setTab(name) {
  const img = name === 'img';
  phViews.classList.toggle('img', img);
  phTitle.textContent = img ? '최근 이미지' : '미분류';
  $('#tabMemo').classList.toggle('on', !img);
  $('#tabImg').classList.toggle('on', img);
  phCards.inert = img;
  if (img) state.tab = true;
  settleGuide(500);
}
function setSheet(v) {
  phSheet.classList.toggle('open', v);
  phSheet.inert = !v;
  if (v) state.plus = true;
  settleGuide(520);
}
let editing = null;
/* 줄바꿈(<br>)을 살려서 읽는다 */
const bodyText = p => [...p.childNodes].map(n => n.nodeName === 'BR' ? '\n' : n.textContent).join('');
function openPhoneEditor(card) {
  editing = card;
  phText.value = card ? bodyText($('p', card)) : '';
  $('#phEdTitle').textContent = card ? $('h5', card).textContent : '새 메모';
  phEd.classList.add('open');
  phEd.inert = false;
  settleGuide(520);
}
function closePhoneEditor() {
  phEd.classList.remove('open');
  phEd.inert = true;
  settleGuide(520);
}
/* 저장 없이 닫아도 열어 본 것으로 치고 같은 안내를 되풀이하지 않는다 */
function dismissPhoneEditor() {
  if (editing) state.edited = true;
  closePhoneEditor();
}
function savePhone() {
  const value = phText.value.trim(), card = editing;
  closePhoneEditor();
  if (!state.open) setOpen(true);
  if (!card) { if (value) addBoth(value); return; }
  const p = $('p', card);
  if (!value || value === bodyText(p)) { state.edited = true; return; }   /* 안 고치고 닫아도 다음 안내로 */
  p.textContent = value;
  const id = card.dataset.id;
  sendToPC(() => {
    const pc = $(`[data-id="${id}"]`, pcCards);
    $('p', pc).textContent = value;
    syncNote(id);
    state.edited = true;
    later(refreshGuide, 800);
    return pc;
  }, () => card);
}

function finish() {
  if (EndCue.on(stageBox) || !allDone()) return;
  showEnd();
}
let showT = 0, showing = false, eatShow = 0;   /* showing: 넓은 화면에서 저절로 보여 주는 중 */
async function startShow() {
  if (handy.matches || calm.matches) return;
  if (small.matches) { await again(); goAuto.click(); return; }
  stopLoop(); peekDemo?.cancel(); hideEnd();
  showing = true; stage.dataset.show = 1; guide(null);
  loop();
}
function showEnd() {
  clearTimeout(showT);
  showT = setTimeout(startShow, 3000);
  EndCue.show(stageBox, again);
  stage.inert = true;
  /* 화면 아래로 잘리면 그만큼만 부드럽게 올려 보여 준다 */
  later(() => {
    const over = stageBox.getBoundingClientRect().bottom + 14 - innerHeight;
    if (over > 0) scrollBy({ top: over, behavior: calm.matches ? 'instant' : 'smooth' });
  }, 800);
}
function hideEnd() {
  if (!EndCue.on(stageBox)) return;
  EndCue.hide(stageBox);
  stage.inert = small.matches;
}
/* 처음부터 다시: 막이 걷히고, 손가락 시범부터 */
let restarting = false;
async function again() {
  if (restarting) return;
  restarting = true;
  stopLoop(); peekDemo?.cancel(); hideEnd();
  await softReset();
  mode(true);
  restarting = false;
}
/* 단추 글자는 흐려졌다가 바뀐다 */
function setLabel(t) {
  if (tryLabel.textContent === t) return;
  tryLabel.textContent = t;
  if (!calm.matches) tryLabel.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: 'ease-out' });
}
function reset() {
  timers.forEach(clearTimeout); timers = []; busy = 0; endPress();
  pcCards.innerHTML = initial.pc; phCards.innerHTML = initial.ph; text.value = initial.text; phImgs.innerHTML = phImgsHome;
  count();
  hideEnd(); phone.classList.remove('hl'); arrived.classList.remove('show');
  stage.classList.remove('sync'); back.classList.remove('show');
  $$('.pn', screen_).forEach(n => n.remove());
  setLabel('직접 눌러 보기');
  setTab('memo'); setSheet(false); closePhoneEditor();
  state = fresh();
  setEditing(false); setOpen(false);
}

/* 글쇠로 누른 경우에는 다음 단추로 초점을 옮긴다 */
const follow = (e, el) => { if (e.detail === 0) setTimeout(() => el().focus({ preventScroll: true }), 80); };
mark.addEventListener('click', e => { setOpen(true); follow(e, () => addBtn); });
$('#dwClose').addEventListener('click', () => { setOpen(false); });
screen_.addEventListener('click', e => { if (state.open && !drawer.contains(e.target) && !e.target.closest('.pn')) setOpen(false); });
phCards.addEventListener('click', e => {
  if (performance.now() < phDragged) return;           /* 끌어 놓은 뒤의 누름 */
  if (e.detail && Math.hypot(e.clientX - phDown[0], e.clientY - phDown[1]) > SLOP) return;   /* 밀다가 뗀 것 */
  const b = e.target.closest('button.box');
  if (b) return toggleFromPhone(+b.dataset.item);
  const card = e.target.closest('.card');
  if (card && $('p', card)) openPhoneEditor(card);
});
phCards.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.card')) { e.preventDefault(); openPhoneEditor(e.target); }
});
/* 마우스는 누른 채 끌면 바로, 터치는 잠깐 눌렀다가 끌면 옮긴다(그냥 쓸면 스크롤). 안 움직이고 떼면 글 열기 */
const TOUCH_HOLD_MS = 220, SLOP = 8;
let phPress = null, phDragged = 0, phDown = [0, 0];
const phImgs = $('.ph-imgs');
/* 화면 확대(.hl)와 상관없는 목록 안 좌표 */
const inList = (list, e) => {
  const r = list.getBoundingClientRect(), z = r.width / list.offsetWidth || 1;
  return [(e.clientX - r.left) / z, (e.clientY - r.top) / z + list.scrollTop];
};
/* 움직이는 중의 모습이 아니라 놓일 칸의 자리 */
const slot = (list, it) => it.offsetParent === list ? [it.offsetLeft, it.offsetTop] : [it.offsetLeft - list.offsetLeft, it.offsetTop - list.offsetTop];
function followCard(p, e) {
  const [x, y] = inList(p.list, e), [sx, sy] = slot(p.list, p.card);
  p.at = `${x - p.gx - sx}px ${y - p.gy - sy}px`;
  p.card.style.translate = p.at;
}
function lift(p) {
  if (p.lifted) return;
  p.lifted = true;
  const [x, y] = inList(p.list, p.start), [sx, sy] = slot(p.list, p.card);
  p.gx = x - sx;
  p.gy = y - sy;
  p.card.classList.add('lifted');
}
const slideId = 'slide';
/* 손가락이 들어간 칸으로 내 자리를 옮기면, 다른 것들이 미끄러져 비켜 준다 */
function swapUnder(p, e) {
  const [x, y] = inList(p.list, e);
  const over = [...p.list.children].find(o => {
    if (o === p.card) return false;
    const [sx, sy] = slot(p.list, o);
    return x > sx - 4 && x < sx + o.offsetWidth + 4 && y > sy - 4 && y < sy + o.offsetHeight + 4;
  });
  if (!over) { p.last = null; return; }
  if (over === p.last) return;            /* 방금 바꾼 것 위에 머무는 동안은 그대로 */
  p.last = over;
  const list = [...p.list.children], down = list.indexOf(p.card) < list.indexOf(over);
  const others = list.filter(o => o !== p.card), before = new Map(others.map(o => [o, o.getBoundingClientRect()]));
  down ? over.after(p.card) : over.before(p.card);
  followCard(p, e);
  if (calm.matches) return;
  others.forEach(o => {
    o.getAnimations().forEach(an => { if (an.id === slideId) an.cancel(); });
    const a = before.get(o), n = o.getBoundingClientRect();
    if (a.left !== n.left || a.top !== n.top)
      o.animate([{ translate: `${a.left - n.left}px ${a.top - n.top}px` }, { translate: '0 0' }], { duration: 340, easing: 'cubic-bezier(.22,1,.36,1)', id: slideId });
  });
}
function endPress(e) {
  const p = phPress;
  if (!p || (e && e.pointerId !== p.id)) return;
  phPress = null;
  clearTimeout(p.timer);
  removeEventListener('pointermove', onPhMove);
  removeEventListener('pointerup', endPress);
  removeEventListener('pointercancel', endPress);
  if (!p.lifted) return;
  p.card.classList.remove('lifted');
  p.card.style.translate = '';
  if (!p.moved) return;                     /* 들기만 하고 안 움직였으면 누름으로 친다 */
  phDragged = performance.now() + 80;       /* 끌고 뗄 때의 누름은 글을 열지 않는다 */
  if (!calm.matches) p.card.animate([{ translate: p.at || '0 0', scale: 1.06 }, { translate: '0 0', scale: 1 }], { duration: 360, easing: 'cubic-bezier(.3,1.25,.5,1)' });
  settleGuide(450);
}
function onPhMove(e) {
  const p = phPress;
  if (!p || e.pointerId !== p.id) return;
  if (!p.moved) {
    if (Math.hypot(e.clientX - p.start.clientX, e.clientY - p.start.clientY) <= SLOP) return;
    if (p.touch && !p.lifted) return endPress(e);      /* 바로 쓸면 스크롤 */
    p.moved = true;
    lift(p);
    clearTimeout(guideT);
    guide(null);
  }
  followCard(p, e);
  swapUnder(p, e);
}
[[phCards, '.card'], [phImgs, 'figure']].forEach(([list, sel]) => {
  list.addEventListener('pointerdown', e => {
    phDown = [e.clientX, e.clientY];
    const card = e.target.closest(sel);
    if (!card || e.button || phPress || e.target.closest('button')) return;
    const p = phPress = { list, card, id: e.pointerId, touch: e.pointerType !== 'mouse', start: { clientX: e.clientX, clientY: e.clientY } };
    if (p.touch) p.timer = setTimeout(() => lift(p), TOUCH_HOLD_MS);
    else e.preventDefault();                  /* 끌 때 글자가 선택되지 않게 */
    addEventListener('pointermove', onPhMove);
    addEventListener('pointerup', endPress);
    addEventListener('pointercancel', endPress);
  });
  /* 든 뒤에만 페이지 스크롤을 잠깐 막는다 */
  list.addEventListener('touchmove', e => { if (phPress && phPress.lifted && e.cancelable) e.preventDefault(); }, { passive: false });
  list.addEventListener('contextmenu', e => e.preventDefault());
});
const phImgsHome = phImgs.innerHTML;
$('#phDone').addEventListener('click', savePhone);
$('#phCancel').addEventListener('click', dismissPhoneEditor);
$('#tabMemo').addEventListener('click', () => setTab('memo'));
$('#tabImg').addEventListener('click', () => setTab('img'));
$('#phPlus').addEventListener('click', () => setSheet(!phSheet.classList.contains('open')));
$('#phClose').addEventListener('click', () => setSheet(false));
$('#phDim').addEventListener('click', () => setSheet(false));
$('#phWrite').addEventListener('click', () => { setSheet(false); setTab('memo'); openPhoneEditor(null); });
addBtn.addEventListener('click', e => { setEditing(true); follow(e, () => doneBtn); });
doneBtn.addEventListener('click', e => { addMemo(); follow(e, egg); });
stage.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (phSheet.classList.contains('open')) return setSheet(false);
  if (phEd.classList.contains('open')) return dismissPhoneEditor();
  if (!state.open) return;
  if (state.editing) { setEditing(false); addBtn.focus({ preventScroll: true }); }
  else { setOpen(false); mark.focus({ preventScroll: true }); }
});
pcCards.addEventListener('click', e => {
  const b = e.target.closest('button.box');
  if (b && b.tabIndex !== -1) toggleItem(+b.dataset.item);
});

/* ── 서랍에서 끌기: 서랍 안에서는 순서 바꾸기, 바탕화면에 놓으면 포스트잇 ── */
let noteZ = 2, drag_ = null;
const local = e => {
  const r = screen_.getBoundingClientRect();
  return [e.clientX - r.left - screen_.clientLeft, e.clientY - r.top - screen_.clientTop];
};
const limit = () => screen_.clientWidth - (state.open ? drawer.offsetWidth : 0);
function move(el, x, y) { el.pos = { x, y }; el.style.translate = `${x}px ${y}px`; }
function setAt(el, x, y) {
  const maxX = limit() - el.offsetWidth - 8, maxY = screen_.clientHeight - el.offsetHeight - 50;
  move(el, Math.max(8, Math.min(x, maxX)), Math.max(8, Math.min(y, maxY)));
}
function draggable(note) {
  let grab = null;
  note.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' && !e.target.closest('h5')) return;
    e.preventDefault();
    const [x, y] = local(e);
    grab = [x - note.pos.x, y - note.pos.y];
    note.style.zIndex = Math.min(++noteZ, 9);
    note.setPointerCapture(e.pointerId);
    note.classList.add('held');
  });
  note.addEventListener('pointermove', e => { if (grab) { const [x, y] = local(e); setAt(note, x - grab[0], y - grab[1]); } });
  const up = () => { grab = null; note.classList.remove('held'); };
  note.addEventListener('pointerup', up);
  note.addEventListener('pointercancel', up);
  note.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
    if (d) { e.preventDefault(); setAt(note, note.pos.x + d[0], note.pos.y + d[1]); }
  });
}
function noteBody(card) {
  const box = document.createElement('div');
  box.innerHTML = card.innerHTML;
  $$('button', box).forEach(b => { const s = document.createElement('span'); s.className = 'box'; b.replaceWith(s); });
  $$('[id]', box).forEach(x => x.removeAttribute('id'));
  $$('.flash', box).forEach(x => x.remove());
  return box.innerHTML;
}
function makeNote(src) {
  const n = document.createElement('div');
  n.tabIndex = 0;
  n.setAttribute('aria-label', '바탕화면 포스트잇. 끌거나 방향키로 옮길 수 있어요');
  if (src.matches('figure')) {
    n.className = 'pn pn-img';
    n.innerHTML = `<h5></h5><img alt="" draggable="false" src="${$('img', src).getAttribute('src')}">`;
    $('h5', n).textContent = $('figcaption', src).textContent;
  } else {
    n.className = 'pn ' + [...src.classList].filter(x => /^c-/.test(x) || x === 'check').join(' ');
    n.dataset.id = src.dataset.id;
    n.innerHTML = noteBody(src);
  }
  return n;
}
/* 서랍 안에서 끄는 동안 지나는 카드와 자리를 바꾼다 */
function reorder(card, e) {
  const over = [...pcCards.children].find(c => {
    if (c === card || c.getAnimations().length) return false;
    const r = c.getBoundingClientRect();
    return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
  });
  if (!over) return;
  const list = [...pcCards.children];
  glide(pcCards, () => list.indexOf(card) < list.indexOf(over) ? over.after(card) : over.before(card));
}
function startDrag(e, src) {
  if (e.button || e.target.closest('button') || drag_) return;
  if (e.pointerType === 'touch' && !e.target.closest('h5, figcaption')) return;
  e.preventDefault();
  const isCard = !src.matches('figure'), start = [e.clientX, e.clientY];
  const home = isCard ? [...pcCards.children] : null;
  const restore = () => { if (home && home.some((c, i) => pcCards.children[i] !== c)) glide(pcCards, () => pcCards.append(...home)); };
  let note = null, offset = [60, 16];
  const onMove = ev => {
    if (!note) {
      if (Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) < 6) return;
      note = makeNote(src);
      note.classList.add('held');
      screen_.append(note);
      src.classList.add('lift');
      drag_ = note;
      guide(null);
    }
    const [x, y] = local(ev);
    move(note, x - offset[0], y - offset[1]);
    if (isCard) x > limit() ? reorder(src, ev) : restore();
  };
  const up = ev => {
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
    if (!note) return;
    drag_ = null;
    /* 끌어다 놓은 뒤의 누름은 「바깥 누르기」로 치지 않는다 (서랍이 접히지 않게) */
    const eat = c => c.stopPropagation();
    addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', eat, { capture: true }), 60);
    note.classList.remove('held');
    const [x, y] = local(ev);
    const ok = ev.type === 'pointerup' && x > 0 && y > 0 && x < limit() && y < screen_.clientHeight - 42;
    if (ok) {
      restore();
      src.classList.remove('lift');
      setAt(note, note.pos.x, note.pos.y);
      draggable(note);
      state[isCard ? 'pinned' : 'imgPinned'] = true;
    } else {
      /* 서랍 위에 놓으면 그 자리(또는 원래 자리)로 들어간다 */
      if (isCard && home.some((c, i) => pcCards.children[i] !== c)) state.moved = true;
      const r = src.getBoundingClientRect(), [cx, cy] = local({ clientX: r.left, clientY: r.top });
      const gone = note;
      gone.animate([{ translate: gone.style.translate, opacity: 1 }, { translate: `${cx}px ${cy}px`, opacity: 0 }],
        { duration: calm.matches ? 0 : 320, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' })
        .finished.finally(() => { gone.remove(); src.classList.remove('lift'); });
    }
    settleGuide(450);
  };
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
}
pcCards.addEventListener('pointerdown', e => { const c = e.target.closest('.card'); if (c) startDrag(e, c); });
$('.thumbs', drawer).addEventListener('pointerdown', e => { const f = e.target.closest('figure'); if (f) startDrag(e, f); });

/* ── 첫 화면: 열린 서랍을 잠깐 보여 주고 부드럽게 닫는다. 그다음은 방문자가 누를 때까지 기다린다 ── */
let peekDemo = null;
function peek(smooth) {
  intro = true;
  if (!smooth) drawer.style.transition = 'none';
  drawer.classList.add('open'); screen_.classList.add('opened');
  void drawer.offsetWidth;
  drawer.style.transition = '';
  if (inView) closePeek(smooth ? 1100 : 1300);
}
function closePeek(ms) {
  if (!intro || peekDemo?.running) return;
  clearTimeout(introT);
  introT = setTimeout(() => {
    if (!intro || !inView || document.hidden) return;
    peekDemo = Hand.play($('.stage-box'), async h => {
      const s = screen_.getBoundingClientRect();
      await h.enter(h.point(screen_, (s.width - drawer.offsetWidth) / 2 / s.width, .52));
      await h.wait(250);
      h.down(); await h.wait(180); h.up();
      endPeek();
      await h.wait(550);
    });
    if (!peekDemo) return endPeek();
    peekDemo.done.then(ok => { if (!ok) endPeek(); });
  }, ms);
}
function endPeek() {
  if (!intro) return;
  clearTimeout(introT);
  drawer.classList.remove('open'); screen_.classList.remove('opened');
  introT = setTimeout(() => { intro = false; refreshGuide(); }, 800);
}
stage.addEventListener('pointerdown', endPeek);
stage.addEventListener('keydown', endPeek);
document.addEventListener('visibilitychange', () => { if (!document.hidden) closePeek(600); });
/* 글 칸 표시는 Tab 으로 옮겨 다니는 사람에게만, 메모 바깥선에 */
document.addEventListener('keydown', e => { if (e.key === 'Tab') document.documentElement.classList.add('by-key'); }, true);
document.addEventListener('pointerdown', () => document.documentElement.classList.remove('by-key'), true);
$('#heroTry').addEventListener('click', e => {
  e.preventDefault();
  $('#try').scrollIntoView({ block: small.matches ? 'start' : 'center' });
  if (handy.matches) return;
  if (showing || EndCue.on(stageBox) || (!small.matches && tryLabel.textContent === '다시 체험하기')) again();
});
addEventListener('resize', place);
drawer.addEventListener('transitionend', e => { if (e.target === drawer) place(); });

/* 처음으로 되돌릴 때: 카드가 툭 사라지지 않게 흐려졌다가 다시 나타난다 */
async function softReset() {
  const lists = [pcCards, phCards];
  lists.forEach(l => l.classList.add('gone'));
  $$('.pn', screen_).forEach(n => n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm.matches ? 0 : 350, fill: 'forwards' }));
  await new Promise(r => setTimeout(r, calm.matches ? 0 : 380));
  reset();
  lists.forEach(l => l.classList.remove('gone'));
}

/* ── 좁은 화면: 저절로 돌아가는 화면 ── */
let paused = false, looping = false, run = 0;
const autoBtn = $('#autoBtn');
const wait = async (ms, id) => {
  let left = ms;
  while (left > 0) {
    await new Promise(r => setTimeout(r, 100));
    if (id !== run) throw 0;
    if (!paused && inView && !document.hidden) left -= 100;
  }
};
async function type(el, value, id) {
  el.value = '';
  for (const ch of value) { el.value += ch; await wait(90, id); }
}
async function loop() {
  if (looping || waiting || (!small.matches && !showing) || calm.matches) return;
  looping = true;
  const id = ++run;
  try {
    for (;;) {
      await softReset();
      if (showing) intro = true;   /* 보여 주는 동안은 안내 말풍선을 쉰다 */
      await wait(500, id); showCue(1); setOpen(true);
      await wait(1300, id); showCue(2); setEditing(true);
      await wait(600, id); await type(text, initial.text, id);
      await wait(600, id); stage.classList.add('sync'); await wait(650, id); addMemo();
      await wait(2100, id); showCue(3); await wait(500, id); toggleItem(1);
      await wait(2100, id); showCue(4); await wait(700, id); toggleFromPhone(2);
      await wait(2600, id); showCue(5); await wait(500, id); openPhoneEditor($('[data-id="lake"]', phCards));
      await wait(900, id); await type(phText, '저녁 7시에 산책\n노을 보기', id);
      await wait(600, id); savePhone();
      await wait(2600, id); showCue(6); await wait(500, id); setTab('img');
      await wait(2200, id); showCue(7); await wait(500, id); setSheet(true);
      await wait(2400, id); setSheet(false); setTab('memo');
      await wait(700, id); setOpen(false);
      if (showing) { await wait(2400, id); continue; }
      await wait(900, id); showEnd(); autoBtn.style.visibility = 'hidden';
      break;                                   /* 「다시 하기」를 누를 때까지 그대로 */
    }
    looping = false;
  } catch { /* 멈춤 */ }
}
function stopLoop() { run++; looping = false; showing = false; delete stage.dataset.show; clearTimeout(showT); }
/* 보여 주는 중에 손을 대면 처음 상태로 돌려 직접 해 보게 한다. 그 누름은 멈추는 데만 쓴다 */
['pointerdown', 'keydown'].forEach(t => stage.addEventListener(t, e => {
  if (!showing || e.key === 'Tab') return;
  e.stopPropagation(); e.preventDefault();
  if (t === 'pointerdown') eatShow = performance.now() + 600;
  again();
}, true));
stage.addEventListener('click', e => { if (performance.now() < eatShow) { e.stopPropagation(); e.preventDefault(); } }, true);
autoBtn.addEventListener('click', () => {
  paused = !paused;
  autoBtn.textContent = paused ? '다시 재생' : '일시정지';
});
new IntersectionObserver(es => {
  inView = es[0].intersectionRatio >= .4;
  if (inView) closePeek(1300);
}, { threshold: [0, .4] }).observe(stage);

function endState() {
  state = { ...fresh(), open: true, memo: true, checked: true, back: true };
  drawer.classList.add('open'); screen_.classList.add('opened'); $('#dw').inert = false; stage.classList.add('sync');
  [pcCards, phCards].forEach(list => {
    const c = makeCard(initial.text, 'new0'); c.classList.remove('enter'); list.prepend(c);
    ['1', '2'].forEach(i => $(`[data-item="${i}"]`, list).parentElement.classList.add('done')); paintCheck(list);
  });
}
/* ── 휴대폰 폭: PC 와 휴대폰을 위아래로 따로 보여 준다 ── */
const pcBox = $('.pc'), phBox = $('#phBox');
async function typeAt(h, el, value) {
  el.value = '';
  for (const ch of value) { el.value += ch; await h.wait(28); }
}
/* 한 바퀴가 끝나면 잠깐 보여 주고, 카드가 흐려진 뒤 처음부터 */
async function loopTour(h, cards, reset_, tour) {
  h.hide();
  await h.wait(1800);
  const out = cards.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' });
  await out.finished;
  reset_();
  out.cancel();
  cards.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
  tour.play();
}
function pcReset() {
  pcCards.innerHTML = initial.pc; text.value = initial.text; count();
  setEditing(false); setOpen(false);
}
const pcTour = Tour.make(pcBox, async h => {
  pcReset();
  await h.wait(200); await h.tap(mark); setOpen(true);
  await h.wait(420); await h.tap(addBtn); setEditing(true);
  await h.wait(300); await Promise.all([h.move(doneBtn), typeAt(h, text, initial.text)]);
  await h.wait(120); await h.tap(doneBtn); setEditing(false);
  insert(pcCards, makeCard(initial.text, 'new0')); count();
  await h.wait(380); await h.tap($('#pcCards [data-card="shop"] [data-item="1"]')); setItem(pcCards, 1, true);
  await loopTour(h, pcCards, pcReset, pcTour);
});
function phReset() {
  phCards.innerHTML = initial.ph; setSheet(false); closePhoneEditor(); setTab('memo'); phCards.scrollTop = 0;
}
function checkCard(title, items) {
  const c = document.createElement('article');
  c.className = 'card c-yellow check enter';
  c.innerHTML = '<h5><i class="ck-ic">✓</i></h5><ul></ul>';
  $('h5', c).append(title);
  items.forEach(t => {
    const li = document.createElement('li');
    li.innerHTML = '<button type="button" class="box" aria-pressed="false" tabindex="-1"></button><span></span>';
    $('span', li).textContent = t;
    $('ul', c).append(li);
  });
  return c;
}
const phTour = Tour.make(phBox, async h => {
  const write = async (kind, title, body) => {
    await h.tap($('#phPlus')); setSheet(true);
    await h.wait(330); await h.tap($(kind)); setSheet(false); openPhoneEditor(null); $('#phEdTitle').textContent = title;
    await h.wait(300); await Promise.all([h.move($('#phDone')), typeAt(h, phText, body)]);
    await h.wait(120); await h.tap($('#phDone')); closePhoneEditor();
    await h.wait(260);
  };
  phReset();
  await h.wait(200);
  await write('#phWrite', '새 메모', initial.text);
  insert(phCards, makeCard(initial.text, 'new0'));
  await h.wait(150);
  await write('.w-check', '체크리스트', '칫솔\n충전기\n우산');
  const list = checkCard('챙길 것', ['칫솔', '충전기', '우산']);
  insert(phCards, list);
  await h.wait(350);
  for (const li of [...list.querySelectorAll('li')].slice(0, 2)) {
    await h.tap($('.box', li)); li.classList.add('done'); $('.box', li).setAttribute('aria-pressed', 'true');
  }
  await loopTour(h, phCards, phReset, phTour);
});
function phoneMode() {
  intro = false;
  stage.inert = false;
  stage.classList.remove('wait', 'sync'); goAuto.hidden = true; autoBtn.style.visibility = 'hidden';
  EndCue.hide(pcBox); EndCue.hide(phBox);
  screen_.inert = true; $('.ph-screen').inert = true;
  if (calm.matches) { setOpen(true); return; }
  pcTour.play(); phTour.play();
}

function mode(smooth) {
  stopLoop(); waiting = false; reset();
  if (handy.matches) return phoneMode();
  const auto = small.matches;
  mark.tabIndex = auto ? -1 : 0;
  stage.setAttribute('aria-label', auto ? 'PC 서랍과 휴대폰에서 메모와 체크가 서로 이어지는 화면' : '');
  stage.inert = auto;
  waiting = auto && !calm.matches;
  stage.classList.toggle('wait', waiting);
  goAuto.hidden = !waiting;
  autoBtn.style.visibility = waiting ? 'hidden' : '';
  if (auto && calm.matches) endState();
  else if (!calm.matches) peek(smooth === true);
}
goAuto.addEventListener('click', () => {
  waiting = false; intro = false; clearTimeout(introT); peekDemo?.cancel();
  stage.classList.remove('wait'); goAuto.hidden = true;
  autoBtn.style.visibility = '';
  guide(null);
  loop();
});
small.addEventListener('change', () => mode());
/* 폰 폭을 넘나들면 화면 구성이 통째로 달라 새로 연다 */
const wasHandy = handy.matches;
let flipT;   /* 화면 찍기·인쇄처럼 잠깐 바뀌는 것은 넘긴다 */
handy.addEventListener('change', () => { clearTimeout(flipT); flipT = setTimeout(() => { if (handy.matches !== wasHandy) location.reload(); }, 700); });
mode();
/* 처음 안내는 화면이 자리 잡은 뒤에 */
setTimeout(refreshGuide, 1700);
document.fonts && document.fonts.ready.then(place);

/* ── 포스트잇 끌기 ── */
const desk = $('#desk'), stickies = $$('.sticky', desk);
let topZ = 1;
/* 처음 자리: 바탕화면 크기에 대한 비율 */
const spots = { wide: [[.14, .07], [.56, .17], [.22, .62]], narrow: [[.06, .05], [.44, .34], [.03, .64]] };
function put(el, x, y) {
  const maxX = desk.clientWidth - el.offsetWidth - 8, maxY = desk.clientHeight - el.offsetHeight - 44;
  el.pos = { x: Math.max(6, Math.min(x, maxX)), y: Math.max(6, Math.min(y, maxY)) };
  el.style.setProperty('--x', el.pos.x + 'px');
  el.style.setProperty('--y', el.pos.y + 'px');
}
function layout() {
  const set = desk.clientWidth < 480 ? spots.narrow : spots.wide;
  stickies.forEach((el, i) => el.moved ? put(el, el.pos.x, el.pos.y) : put(el, set[i][0] * desk.clientWidth, set[i][1] * desk.clientHeight));
}
stickies.forEach(el => {
  let grab = null;
  el.addEventListener('pointerdown', e => {
    el.style.zIndex = ++topZ;
    if (e.target.closest('textarea, label, input')) return;
    if (!el.classList.contains('s-img') && !e.target.closest('.grip')) return;   /* 메모·체크는 상단바, 이미지는 아무 곳이나 */
    e.preventDefault();
    grab = { x: e.clientX - el.pos.x, y: e.clientY - el.pos.y };
    el.setPointerCapture(e.pointerId);
    el.classList.add('drag');
  });
  el.addEventListener('pointermove', e => { if (grab) { el.moved = true; put(el, e.clientX - grab.x, e.clientY - grab.y); } });
  const drop = () => { grab = null; el.classList.remove('drag'); };
  el.addEventListener('pointerup', drop);
  el.addEventListener('pointercancel', drop);
  el.addEventListener('keydown', e => {
    if (e.target !== el) return;
    const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
    if (d) { e.preventDefault(); el.moved = true; put(el, el.pos.x + d[0], el.pos.y + d[1]); }
  });
});
layout();
addEventListener('resize', layout);
addEventListener('load', layout);

/* ── 홈 화면 위젯 → 팝업에서 바로 수정 ── */
const home = $('#home'), wg = $('#wg'), pop = $('#pop'), popList = $('#popList'), popAdd = $('#popAdd');
function paintWidget() {
  const rows = $$('label', popList), done = rows.filter(l => $('input', l).checked).length;
  $('#popCount').textContent = `${done}/${rows.length} 완료`;
  $('#wgCount').textContent = `${done}/${rows.length}`;
  /* 누르는 도중에 글자를 새로 만들면 누름이 사라진다. 있는 줄은 고쳐 쓴다 */
  const list = $('#wgList'), show = rows.slice(0, 4);
  show.forEach((l, i) => {
    const s = list.children[i] || list.appendChild(document.createElement('span'));
    s.textContent !== $('span', l).textContent && (s.textContent = $('span', l).textContent);
    s.className = $('input', l).checked ? 'done' : '';
  });
  while (list.children.length > show.length) list.lastChild.remove();
}
/* 작은 창은 누른 위젯 자리에서 커져 나오고, 닫으면 그 자리로 돌아간다.
   켜짐은 창의 .on 하나뿐이다. 뒤를 어둡게 하는 것도 그 창의 바탕이라, 어두운데 창이 없는 상태가 생기지 않는다.
   움직임은 CSS 가 맡는다. */
const wgMemo = $('#wgMemo'), popMemo = $('#popMemo'), popText = $('#popText');
function popup(v, box = pop, from = wg) {
  const boxes = [pop, popMemo];
  if (v) boxes.forEach(b => { if (b !== box && b.dataset.on) popup(false, b); });
  else if (!box.dataset.on) return;
  if (v && getComputedStyle(box).visibility === 'hidden') {   /* 다 닫혀 있을 때만 출발 자리를 새로 잰다 */
    const card = $('.pop-card', box), a = from.getBoundingClientRect(), p = box.getBoundingClientRect();
    card.style.transition = 'none';
    box.style.setProperty('--dx', a.left + a.width / 2 - (p.left + p.width / 2) + 'px');
    box.style.setProperty('--dy', a.top + a.height / 2 - (p.top + p.height / 2) + 'px');
    box.style.setProperty('--sx', a.width / card.offsetWidth);
    box.style.setProperty('--sy', a.height / card.offsetHeight);
    card.getBoundingClientRect();
    card.style.transition = '';
  }
  if (v) [wg, wgMemo].forEach(w => w.classList.toggle('from', w === from));
  box.dataset.on = v ? '1' : '';
  box.classList.toggle('on', v);
  box.inert = !v;
  home.classList.add('used');
  $('#homeIn').inert = boxes.some(b => b.dataset.on);
  if (!v && box === pop) paintWidget();
}
wg.addEventListener('click', e => { popup(true); if (e.detail === 0) setTimeout(() => $('input', popList).focus({ preventScroll: true }), 60); });
$('#popDone').addEventListener('click', e => { popup(false); if (e.detail === 0) wg.focus({ preventScroll: true }); });
pop.addEventListener('click', e => { if (e.target === pop) popup(false); });
wgMemo.addEventListener('click', () => popup(true, popMemo, wgMemo));
function closeMemo() {
  $('#wgMemoText').textContent = popText.value.trim() || '빈 메모';
  popup(false, popMemo, wgMemo);
}
$('#popMemoDone').addEventListener('click', e => { closeMemo(); if (e.detail === 0) wgMemo.focus({ preventScroll: true }); });
popMemo.addEventListener('click', e => { if (e.target === popMemo) closeMemo(); });
/* 마우스로 열면 초점이 팝업 밖이라 문서에서 듣는다 */
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (pop.dataset.on) { popup(false); wg.focus({ preventScroll: true }); }
  else if (popMemo.dataset.on) { closeMemo(); wgMemo.focus({ preventScroll: true }); }
});
popList.addEventListener('change', paintWidget);
popAdd.addEventListener('submit', e => {
  e.preventDefault();
  const input = $('input', popAdd), v = input.value.trim();
  if (!v || $$('label', popList).length >= 6) return;
  const l = document.createElement('label'), c = document.createElement('input'), t = document.createElement('span');
  c.type = 'checkbox'; t.textContent = v; l.append(c, t); popList.append(l);
  l.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: calm.matches ? 0 : 420, easing: 'cubic-bezier(.22,1,.36,1)' });
  input.value = '';
  popList.scrollTop = popList.scrollHeight;
  paintWidget();
});
paintWidget();

/* ── 붙여 두기: 한 번 저절로 보여 주기 ── */
const pin = $('#pin'), strip = $('#strip');
let pinStop = false;
['pointerdown', 'keydown'].forEach(t => $('.pin-ph').addEventListener(t, () => { pinStop = true; }, true));   /* 포스트잇을 만진 것은 위젯 시범과 상관없다 */
function stickIn() {
  const from = strip.getBoundingClientRect();
  stickies.forEach((el, i) => {
    el.classList.remove('wait');
    const r = el.getBoundingClientRect();
    el.animate([
      { translate: `${from.left + from.width / 2 - r.left - r.width / 2}px ${from.top + from.height / 2 - r.top - r.height / 2}px`, scale: .3, opacity: 0 },
      { opacity: 1, offset: .25 },
      { translate: '0 0', scale: 1, opacity: 1 },
    ], { duration: 900, delay: i * 420, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
  });
}
/* 포스트잇 하나를 끌었다가 제자리에 */
const desk_ = $('#desk'), deskCoach = $('#deskCoach'), memoNote = stickies[0];
let deskTouched = false, said = null, tidied = false;
function deskSay(note, text) {
  if (deskTouched) return;
  said = [note, text];
  const span = deskCoach.firstElementChild;
  span.textContent = text;
  const dy = small.matches ? 10 : 14, x = note.pos.x + 8, left = Math.max(6, Math.min(x, desk_.clientWidth - span.offsetWidth - 6));
  let y = note.pos.y + note.offsetHeight + dy;
  const above = y + span.offsetHeight > desk_.clientHeight - 40 || (handy.matches && note.pos.y - span.offsetHeight - dy >= 4);
  if (above) y = note.pos.y - span.offsetHeight - dy;
  deskCoach.dataset.side = above ? 'top' : 'bottom';
  deskCoach.style.transform = `translate(${Math.round(left)}px,${Math.round(y)}px)`;
  deskCoach.style.setProperty('--ax', Math.round(34 + x - left) + 'px');
  deskCoach.classList.add('show');
}
const deskHint = () => deskSay(memoNote, handy.matches ? '상단바를 끌면 옮겨져요' : '상단바는 옮기기, 안쪽은 바로 수정');
['pointerdown', 'keydown'].forEach(t => desk_.addEventListener(t, () => { deskTouched = true; deskCoach.classList.remove('show'); }, true));
/* 시범이 끝난 자리: 오른쪽에 위아래로 가지런히, 사진은 왼쪽 아래 그대로. 말풍선은 둘 사이에 */
function tidySpots() {
  const W = desk_.clientWidth, H = desk_.clientHeight, pic = stickies[2];
  const x = Math.max(W - memoNote.offsetWidth - 70, pic.pos.x + pic.offsetWidth + 2);
  return { memo: [x, handy.matches ? 60 : small.matches ? 14 : H * .11], check: [x, small.matches ? H : H * .5] };   /* H: 맨 아래(put 이 맞춰 줌) */
}
function tidy() {
  const spot = tidySpots();
  put(stickies[1], ...spot.check); put(memoNote, ...spot.memo);
  tidied = true;
}
/* 바탕화면 크기가 바뀌면(창 크기·확대·글꼴) 정돈한 자리와 말풍선을 함께 다시 잡는다. 말풍선만 옛 자리에 남으면 잘린다 */
function deskFit() {
  if (deskTouched) return;
  layout();
  if (tidied) tidy();
  if (said && deskCoach.classList.contains('show')) deskSay(...said);
}
/* 창 크기가 바뀌면 layout() 이 포스트잇을 처음 자리로 돌려놓으므로, 바탕화면 크기가 그대로여도 다시 잡는다 */
addEventListener('resize', deskFit);
addEventListener('load', deskFit);
new ResizeObserver(deskFit).observe(desk_);
document.fonts && document.fonts.ready.then(deskFit);
function deskShow() {
  if (deskTouched) return;
  const W = desk_.clientWidth, H = desk_.clientHeight, spot = tidySpots();
  const moves = [[stickies[1], spot.check], [memoNote, spot.memo]];
  const ta = $('textarea', memoNote), was = ta.value;
  let typed = false;
  const drop = () => {
    moves.forEach(([n]) => n.classList.remove('drag'));
    ta.classList.remove('typing');
    if (!typed) ta.value = was;   /* 쓰다 만 글은 남기지 않는다 */
    if (!deskTouched) deskCoach.classList.remove('show');
  };
  const demo = Hand.play(desk_, async h => {
    for (const [i, [note, [tx, ty]]] of moves.entries()) {
      const grip = $('.grip', note), home = { ...note.pos };
      const dx = Math.min(tx, W - note.offsetWidth - 8) - home.x, dy = Math.min(ty, H - note.offsetHeight - 44) - home.y;
      const from = h.point(grip, .55, .6);
      const pull = (x, y) => put(note, home.x + x + scrollX - from[0], home.y + y + scrollY - from[1]);
      if (i) await h.glide(from, 650); else await h.enter(from);
      await h.wait(250);
      h.down(); note.style.zIndex = ++topZ; note.classList.add('drag'); await h.wait(250);
      await h.glide([from[0] + dx, from[1] + dy], 1100, pull);
      h.up(); note.classList.remove('drag'); await h.wait(450);
    }
    /* 옮긴 자리에서 이어서: 메모에 한 줄 적고, 체크 하나 */
    const box = $$('input', stickies[1])[1];
    await h.glide(h.point(ta, .7, .55), 650);
    deskSay(memoNote, handy.matches ? '붙인 채로 고쳐져요' : '눌러서 바로 고쳐요');
    await h.tap(); ta.classList.add('typing');
    await h.wait(250);
    for (const c of '\n늦지 않기') { ta.value += c; await h.wait(120); }
    typed = true;
    await h.wait(800); ta.classList.remove('typing');
    await h.glide(h.point(box), 750);
    deskSay(stickies[1], '체크도 바로 돼요');
    await h.wait(250);
    await h.tap(); box.checked = true;
    await h.wait(1100);
  }, drop);
  if (demo) demo.done.then(() => { if (!deskTouched) { tidy(); deskHint(); } }); else { tidy(); deskHint(); }
}
/* 휴대폰 폭: 포스트잇을 붙이고 → 상단바로 옮기고 → 적고 → 체크, 되풀이 */
async function phoneDesk(h) {
  const memo = stickies[0], check = stickies[1], ta = $('textarea', memo), box = $$('input', check)[1], was = ta.value;
  for (;;) {
    deskCoach.classList.remove('show');
    ta.value = was; box.checked = false; ta.classList.remove('typing');
    stickies.forEach(el => { el.moved = false; });
    layout();
    await h.wait(100);
    if (memo.classList.contains('wait')) { stickIn(); await h.wait(1300); } else await h.wait(300);
    const spot = tidySpots();
    for (const [note, to] of [[check, spot.check], [memo, spot.memo]]) {
      const grip = $('.grip', note), home = { ...note.pos };
      await h.move(grip, .55, .6);
      h.down(); note.style.zIndex = ++topZ; note.classList.add('drag'); note.moved = true; await h.wait(120);
      const from = h.point(grip, .55, .6);
      const dx = Math.max(6, Math.min(to[0], desk_.clientWidth - note.offsetWidth - 8)) - home.x;
      const dy = Math.max(6, Math.min(to[1], desk_.clientHeight - note.offsetHeight - 44)) - home.y;
      deskCoach.classList.remove('show');
      await h.slide([from[0] + dx, from[1] + dy], 1100, p => put(note, home.x + p[0] - from[0], home.y + p[1] - from[1]));
      h.up(); note.classList.remove('drag');
      if (note === memo) deskSay(memo, '상단바를 끌면 옮겨져요');
    }
    await h.tap(ta, .7, .55); deskSay(memo, '붙인 채로 적어요'); ta.classList.add('typing');
    const typing = async () => { for (const c of '\n늦지 않기') { ta.value += c; await h.wait(45); } };
    await Promise.all([typing(), h.wait(500).then(() => h.move(box))]);
    ta.classList.remove('typing');
    deskSay(check, '체크도 바로 돼요'); await h.tap(box); box.checked = true;
    await h.wait(150); h.hide();
    await h.wait(1200); deskCoach.classList.remove('show');
    await h.wait(300);
  }
}
/* 휴대폰 폭: 위젯 → 작은 창 → 체크 → 완료, 되풀이 */
async function phoneHome(h) {
  const box = $$('input', popList)[1];
  for (;;) {
    box.checked = false; paintWidget();
    await h.wait(200);
    await h.tap(wg, .55, .55); popup(true);
    await h.wait(420);
    await h.tap(box); box.checked = true; paintWidget();
    await h.wait(120);
    await h.tap($('#popDone')); popup(false);
    await h.wait(420);
    await h.tap(wgMemo, .55, .55); popup(true, popMemo, wgMemo);
    await h.wait(420);
    await h.tap($('#popMemoDone')); closeMemo();
    await h.wait(150); h.hide(); await h.wait(700);
  }
}
/* 위젯을 눌러 작은 창을 열고, 체크했다가 되돌리고, 닫는다 */
function phoneShow() {
  if (pinStop) return;
  const box = $$('input', popList)[1];
  const back = e => {
    wg.classList.remove('press');
    const inPop = e && pop.contains(e.target);
    if (!inPop || e.target !== box) { box.checked = false; paintWidget(); }
    if (!inPop && pop.dataset.on) popup(false);
    if (!inPop) home.classList.remove('used');
  };
  const demo = Hand.play($('.pin-ph'), async h => {
    home.classList.add('used');
    await h.enter(h.point(wg, .55, .55));
    await h.wait(200);
    h.down(); wg.classList.add('press'); await h.wait(220); h.up(); wg.classList.remove('press');
    popup(true);
    await h.wait(850);
    await h.glide(h.point(box), 650);
    await h.tap(); box.checked = true; paintWidget();
    await h.wait(900);
    await h.tap(); box.checked = false; paintWidget();
    await h.wait(600);
    await h.glide(h.point($('#popDone')), 600);
    await h.tap(); popup(false); home.classList.remove('used');
    await h.wait(300);
  }, back);
  if (demo) $('.pin-ph').addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { pinStop = true; demo.cancel(); } }, { once: true });
}
if (handy.matches) {
  $('#desk').inert = true; $('#home').inert = true;
}
if (handy.matches && !calm.matches) {
  stickies.forEach(el => el.classList.add('wait'));
  Tour.make(desk_, phoneDesk).play();
  Tour.make($('#home'), phoneHome).play();
} else if (!calm.matches) {
  stickies.forEach(el => el.classList.add('wait'));
  const once = (el, ratio, fn) => {
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); fn(); } }, { threshold: ratio });
    io.observe(el);
  };
  once(desk, .45, () => { stickIn(); setTimeout(deskShow, 1900); });
  /* PC 쪽 시범이 먼저, 그다음 휴대폰 (손가락은 한 번에 하나) */
  once($('#home'), .7, () => setTimeout(phoneShow, 2100));
} else {
  /* 움직임 줄이기: 처음부터 정돈된 자리. 화면 크기가 바뀌어 다시 놓인 뒤에도 */
  const still = () => { if (!deskTouched) { tidy(); deskHint(); } };
  still();
  addEventListener('load', still);
  addEventListener('resize', still);
}

/* ── 폰: 글자 넣기 없음. 읽기 전용이면 눌러도 자판이 뜨지 않는다 (시연은 값을 직접 넣는다) ── */
$$('textarea, #popAdd input').forEach(t => { t.readOnly = handy.matches; });

/* ── 요금 ── */
const plans = {
  month: { i: 0, was: '', now: '3,900원', per: '/ 월', why: '매달 결제', others: '연간 33,000원 · 평생 59,000원' },
  year:  { i: 1, was: '39,000원', now: '33,000원', per: '/ 년', why: '출시가', others: '월간 3,900원 · 평생 59,000원' },
  life:  { i: 2, was: '79,000원', now: '59,000원', per: '한 번', why: '출시 후 3개월 한정가 (잠정)', others: '월간 3,900원 · 연간 33,000원' },
};
const seg = $('#seg'), box = $('#pricebox');
if (handy.matches) box.before(seg);
let swapT;
function pick(key) {
  const p = plans[key];
  seg.style.setProperty('--i', p.i);
  $$('button', seg).forEach(b => { const on = b.dataset.plan === key; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  box.classList.add('swap');
  clearTimeout(swapT);
  swapT = setTimeout(() => {
    $('#was').textContent = p.was; $('#now').textContent = p.now; $('#per').textContent = p.per; $('#why').textContent = p.why; $('#others').textContent = p.others;
    box.classList.remove('swap');
  }, calm.matches ? 0 : 200);
}
seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b.dataset.plan); });
seg.addEventListener('keydown', e => {
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (!d) return;
  e.preventDefault();
  const list = $$('button', seg), i = list.findIndex(b => b.getAttribute('aria-checked') === 'true');
  const next = list[(i + d + 3) % 3];
  next.focus(); pick(next.dataset.plan);
});
$$('button', seg).forEach(b => b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1);

/* ── 질문 ── */
$$('.q > button').forEach(b => b.addEventListener('click', () => {
  const open = b.parentElement.classList.toggle('open');
  b.setAttribute('aria-expanded', open);
}));

/* ── 아직 없는 문서 링크 ── */
const soon = $('#soon');
let soonT;
$$('[data-soon]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  soon.classList.add('show');
  clearTimeout(soonT);
  soonT = setTimeout(() => soon.classList.remove('show'), 1800);
}));
})();
