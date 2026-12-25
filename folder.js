/* 폴더 체험. 아무것도 저장하거나 보내지 않습니다. */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const handy = matchMedia('(max-width: 640px)');
const sec = $('#folder');
if (!sec) return;
const win = $('#fd'), rail = $('#fdList'), grid = $('#fdGrid'), title = $('#fdTitle'), hint = $('#fdHint'), add = $('#fdAdd'), top = $('#fdTop');
const EASE = 'cubic-bezier(.22,1,.36,1)', HINT = 'PC는 끌어다 놓고, 휴대폰은 꾹 눌러 끌면 돼요.';
const CARDS = [
  ['a', '강릉 일정', '토요일 9시 출발', 'y', 'trip'], ['b', '순두부 맛집', '경포호 근처', 'b', null],
  ['c', '회의 메모', '금요일까지 초안', 'p', 'work'], ['d', '챙길 것', '카메라, 충전기', 'g', null],
  ['e', '숙소', '체크인 오후 3시', 'b', 'trip'], ['f', '아이디어', '주말에 정리', 'y', null],
  ['g', '선물 목록', '귤 한 상자', 'p', null],
];
let folders, cards, view, picked = null, made = 0;
/* 안내: 해 본 단계는 「처음으로」를 누르기 전까지 다시 안 나온다 */
const coach = $('#fdCoach'), wrap = $('#fdWrap');
const done = {};
let demoing = false, endT, guideT, target = null, side = 'bottom';
const mark_ = key => { if (!demoing) done[key] = true; };

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
const rows = new Map(), tiles = new Map();
const depth = f => { let d = 0; for (let p = f.parent; p; p = folders.find(x => x.id === p)?.parent) d++; return d; };
const inside = (id, root) => { for (let c = id; c; c = folders.find(x => x.id === c)?.parent) if (c === root) return true; return false; };
/* 위에서부터, 하위 폴더는 부모 바로 아래 */
const ordered = (parent = null) => folders.filter(f => f.parent === parent).flatMap(f => [f, ...ordered(f.id)]);
const nameOf = id => id === 'recent' ? '최근' : id === 'inbox' ? '미분류' : folders.find(f => f.id === id).name;
const shown = c => view === 'recent' || (view === 'inbox' ? !c.folder : c.folder === view);

/* 앞서 움직이던 것은 그 자리(before)에서 이어서 새 자리로 미끄러진다 */
const settleNow = n => n.getAnimations().forEach(a => { if (a.id === 'flip') a.cancel(); });
function flip(nodes, change) {
  const before = new Map(nodes().filter(n => n.isConnected).map(n => [n, n.getBoundingClientRect()]));
  change();
  if (calm.matches) return;
  nodes().forEach(settleNow);
  nodes().forEach(n => {
    const a = before.get(n);
    if (!a) return n.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 380, easing: EASE });
    const b = n.getBoundingClientRect();
    if (a.left !== b.left || a.top !== b.top) n.animate([{ translate: `${a.left - b.left}px ${a.top - b.top}px` }, { translate: '0 0' }], { duration: 340, easing: EASE, id: 'flip' });
  });
}
function row(id) {
  let r = rows.get(id);
  if (!r) {
    r = el('button', 'fd-row'); r.type = 'button'; r.dataset.f = id;
    r.append(el('i', id === 'recent' ? 'ic-clock' : id === 'inbox' ? 'ic-box' : 'ic-folder'), el('span'), el('em'));
    rows.set(id, r);
  }
  return r;
}
function paintRail() {
  const list = ordered();
  flip(() => [...rail.children], () => {
    rail.replaceChildren(...list.map(f => row(f.id)));
  });
  ['recent', 'inbox', ...list.map(f => f.id)].forEach(id => {
    const r = row(id), f = folders.find(x => x.id === id);
    $('span', r).textContent = nameOf(id);
    $('em', r).textContent = cards.filter(c => id === 'recent' || (id === 'inbox' ? !c.folder : c.folder === id)).length;
    r.style.setProperty('--d', f ? depth(f) : 0);
    r.classList.toggle('on', view === id);
    r.setAttribute('aria-current', view === id);
  });
}
function tile(c) {
  let t = tiles.get(c.id);
  if (!t) {
    t = el('button', 'fd-card ' + c.color); t.type = 'button'; t.dataset.c = c.id;
    t.append(el('b', '', c.title), el('span', '', c.text), el('small'));
    tiles.set(c.id, t);
  }
  $('small', t).textContent = view === 'recent' && c.folder ? nameOf(c.folder) : '';
  t.classList.toggle('picked', picked === c.id);
  t.setAttribute('aria-pressed', picked === c.id);
  return t;
}
function paint() {
  paintRail();
  title.textContent = nameOf(view);
  const list = cards.filter(shown);
  flip(() => $$('.fd-card', grid), () => {
    grid.replaceChildren(...list.map(tile));
    if (!list.length) grid.append(el('p', 'fd-empty', '여기로 메모를 옮겨 보세요'));
  });
}
function go(id) { view = id; paint(); settle(); }
function say(t) { hint.textContent = t; }
function pickCard(id) {
  picked = picked === id ? null : id;
  say(picked ? '옮길 폴더를 누르세요.' : HINT);
  cards.forEach(c => { if (tiles.has(c.id)) tile(c); });
  settle();
}
/* 조각이 폴더 줄로 날아간다 */
function fly(from, to) {
  if (calm.matches || !from.isConnected) return Promise.resolve();
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), g = from.cloneNode(true);
  g.classList.add('fd-ghost'); g.classList.remove('picked', 'held', 'in-wrap');
  Object.assign(g.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', translate: '', scale: '' });   /* 놓은 자리에서 이어서 날아간다 */
  document.body.append(g);
  return g.animate([{ translate: '0 0', scale: 1, opacity: 1 },
    { translate: `${b.left + b.width / 2 - a.left - a.width / 2}px ${b.top + b.height / 2 - a.top - a.height / 2}px`, scale: .18, opacity: .2 }],
    { duration: 520, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.finally(() => g.remove());
}
function bump(id) {
  if (!calm.matches) rowOf(id).animate([{ scale: 1 }, { scale: 1.08 }, { scale: 1 }], { duration: 420, easing: 'ease-out' });
}
function moveCard(cid, fid, from) {
  const c = cards.find(x => x.id === cid), target = fid === 'inbox' ? null : fid;
  picked = null;
  if (fid === 'recent' || c.folder === target) { say(HINT); paint(); return settle(); }
  const src = from || tiles.get(cid), flying = fly(src, rowOf(fid));
  c.folder = target;
  mark_('card');
  paint();
  flying.then(() => bump(fid));
  say(fid === 'inbox' ? '「미분류」로 옮겼어요.' : `「${nameOf(fid)}」 폴더로 옮겼어요.`);
  settle(700);
}
/* 폴더 옮기기: 다른 폴더 안으로·바깥으로, 또는 같은 줄에서 순서 바꾸기 (beforeId 앞, 없으면 맨 뒤) */
function placeFolder(id, parent, beforeId = null) {
  const f = folders.find(x => x.id === id);
  if (parent === id || beforeId === id || (parent && inside(parent, id))) return false;
  const sibs = () => folders.filter(x => x.parent === parent).map(x => x.id).join();
  const was = f.parent, order = sibs(), keep = [...folders];
  folders.splice(folders.indexOf(f), 1);
  f.parent = parent;
  const at = beforeId ? folders.findIndex(x => x.id === beforeId) : -1;
  folders.splice(at < 0 ? folders.length : at, 0, f);
  if (was === parent && order === sibs()) { folders = keep; return false; }
  if (was === parent) { mark_('forder'); say(`「${f.name}」 폴더의 순서를 바꿨어요.`); }
  else if (parent) { mark_('nest'); say(`「${f.name}」 폴더를 「${nameOf(parent)}」 안에 넣었어요.`); }
  else say(`「${f.name}」 폴더를 바깥으로 꺼냈어요.`);
  paint();
  settle(520);
  return true;
}
function createFolder(name, parent = null) {
  const id = 'n' + (++made);
  folders.push({ id, name, parent });
  mark_('create');
  say(`「${name}」 폴더를 만들었어요.`);
  go(id);
  return id;
}
let input = null;
function askName() {
  if (input) return input.focus();
  if (folders.length >= 6) return say('체험에서는 6개까지 만들 수 있어요.');
  if (handy.matches) return createFolder(['영수증', '맛집', '사진', '기록'].find(n => !folders.some(f => f.name === n)) || '새 폴더');
  input = el('input', 'fd-input'); input.maxLength = 8; input.placeholder = '폴더 이름';
  input.setAttribute('aria-label', '새 폴더 이름 (저장되거나 전송되지 않아요)');
  rail.after(input);
  input.focus({ preventScroll: true });
  settle(250);
  const close = ok => {
    if (!input) return;
    const i = input, v = i.value.trim();
    input = null; i.remove();
    if (ok && v) createFolder(v); else settle();
  };
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); close(true); add.focus({ preventScroll: true }); }
    if (e.key === 'Escape') { close(false); add.focus({ preventScroll: true }); }
  });
  input.addEventListener('blur', () => close(true));
}

/* ── 안내 말풍선 ── */
const hide = () => { coach.classList.remove('show'); $$('.goal', win).forEach(n => n.classList.remove('goal')); };
function settle(ms = 460) {
  clearTimeout(guideT); clearTimeout(endT);
  hide();
  if (!demoing && !handy.matches) guideT = setTimeout(guide, calm.matches ? 0 : ms);
}
const rowOf = id => $(`.fd-row[data-f="${id}"]`, rail.parentElement);
const cardOf = c => tiles.get(c.id);
function step() {
  const shownCards = cards.filter(shown), tops = folders.filter(f => !f.parent);
  const toInbox = () => [rowOf('inbox'), '「미분류」를 눌러 보세요', 'right'];
  if (input) return [input, '이름을 쓰고 Enter를 눌러요', 'right'];
  if (!done.card) {
    const goal = tops.find(f => f.id === 'trip') || tops[0];
    if (picked) return [rowOf(goal.id), '여기를 눌러 옮겨요', 'right'];
    const c = shownCards.find(c => c.folder !== goal.id);
    if (!c) return toInbox();
    return [cardOf(c), `이 메모를 「${goal.name}」 폴더에 넣어 보세요`, 'bottom', rowOf(goal.id)];
  }
  if (!done.create && folders.length < 6) return [add, '「＋ 새 폴더」를 눌러 보세요', 'right'];
  if (!done.nest) {
    const goal = tops.find(f => f.id === 'trip') || tops[0];
    const f = [...folders].reverse().find(f => f.id !== goal.id && !f.parent);
    if (f) return [rowOf(f.id), `「${f.name}」 폴더를 「${goal.name}」 위에 겹쳐 놓아 보세요`, 'right', rowOf(goal.id)];
  }
  if (!done.corder) {
    if (view === 'recent' || shownCards.length < 2) {
      const many = ['inbox', ...folders.map(f => f.id)].find(id => cards.filter(c => (c.folder || 'inbox') === id).length > 1);
      if (many) return [rowOf(many), many === 'inbox' ? '「미분류」를 눌러 보세요' : `「${nameOf(many)}」 폴더를 눌러 보세요`, 'right'];
    } else {
      const last = shownCards[shownCards.length - 1];
      return [cardOf(last), '이 메모를 끌어 순서를 바꿔 보세요', 'bottom', cardOf(shownCards[0])];
    }
  }
  if (!done.forder) {
    if (tops.length > 1) {
      const f = tops[tops.length - 1], g = tops[0];
      return [rowOf(f.id), `「${f.name}」 폴더를 「${g.name}」 위쪽에 놓아 보세요`, 'right', rowOf(g.id)];
    }
    const child = folders.find(f => f.parent);
    if (child) return [rowOf(child.id), '「폴더」 글자에 놓아 바깥으로 꺼내 보세요', 'right', top];
  }
  return null;
}
function guide() {
  hide();
  if (demoing || press?.moved || EndCue.on(wrap)) return;
  const s = step();
  if (!s) {                                   /* 안내가 다 끝남: 마지막 결과를 잠깐 본 뒤 끝 안내 */
    if (done.card) { clearTimeout(endT); endT = setTimeout(() => { EndCue.show(wrap, restart); win.inert = true; showT = setTimeout(autoShow, 3000); }, 900); }
    return;
  }
  const [node, msg, where, goal] = s;
  target = node; side = where;
  if (rail.parentElement.contains(node)) {   /* 왼쪽 목록 안에서만 살짝 밀어 보인다 */
    const a = node.getBoundingClientRect(), b = rail.parentElement.getBoundingClientRect();
    if (a.bottom > b.bottom) rail.parentElement.scrollTop += a.bottom - b.bottom + 8;
    else if (a.top < b.top) rail.parentElement.scrollTop -= b.top - a.top + 8;
  }
  goal?.classList.add('goal');
  if (handy.matches) node.classList.add('goal');
  coach.dataset.side = where;
  coach.firstElementChild.textContent = msg;
  place();
  coach.classList.add('show');
}
function place() {
  if (!target?.isConnected) return;
  const w = wrap.getBoundingClientRect(), r = target.getBoundingClientRect();
  const cw = coach.offsetWidth, ch = coach.offsetHeight, x0 = r.left - w.left, y0 = r.top - w.top;
  let x, y;
  if (side === 'right') { x = x0 + r.width + 12; y = y0 + r.height / 2 - ch / 2; }
  else { x = x0 + r.width / 2 - cw / 2; y = y0 + r.height + 12; }
  x = Math.max(4, Math.min(x, wrap.offsetWidth - cw - 4));
  coach.style.setProperty('--ax', (x0 + r.width / 2 - x) + 'px');
  coach.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
}
win.addEventListener('scroll', () => { if (coach.classList.contains('show')) place(); }, { capture: true, passive: true });
addEventListener('resize', () => settle(200));

/* ── 끌기: 마우스는 바로, 터치는 잠깐 눌렀다가 ── */
let press = null, eatUntil = 0;
/* 움직이는 중인 모습이 아니라, 놓일 칸의 자리를 잰다 */
function rest(n, box) {
  const w = wrap.getBoundingClientRect(), left = w.left + n.offsetLeft, top_ = w.top + n.offsetTop - box.scrollTop;
  return { left, top: top_, right: left + n.offsetWidth, bottom: top_ + n.offsetHeight, height: n.offsetHeight };
}
const within = (x, y, b) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
function lift() {
  if (!press || press.lifted) return;
  press.lifted = true;
  press.node.classList.add('held');
}
/* 메모: 지나가는 칸으로 내 자리를 옮기면, 다른 메모가 미끄러져 비켜 준다 */
function restoreCards() {
  if (cards.map(c => c.id).join() === press.order.map(c => c.id).join()) return;
  cards = [...press.order];
  paint();
}
function cardOver(x, y) {
  const p = press;
  if (!within(x, y, grid.getBoundingClientRect())) return restoreCards();
  if (view === 'recent') return say('「최근」에서는 순서를 바꿀 수 없어요.');
  const nodes = $$('.fd-card', grid);
  let to = nodes.findIndex(n => { const r = rest(n, grid); return x >= r.left - 5 && x <= r.right + 5 && y >= r.top - 5 && y <= r.bottom + 5; });
  if (to < 0) {                                    /* 마지막 메모 뒤의 빈 곳 */
    const last = rest(nodes[nodes.length - 1], grid);
    if (y > last.bottom || (y > last.top && x > last.right)) to = nodes.length - 1;
  }
  if (to < 0 || nodes[to].dataset.c === p.card) return;
  const i = cards.findIndex(c => c.id === p.card), j = cards.findIndex(c => c.id === nodes[to].dataset.c);
  cards.splice(j, 0, cards.splice(i, 1)[0]);
  paint();
}
/* 폴더: 위·아래 가장자리는 순서 바꾸기(바로 비켜 줌), 가운데는 안에 넣기 */
const shape = () => ordered().map(f => f.id + ':' + f.parent).join();
function preview(parent, before) {
  const id = press.folder;
  if (parent === id || before === id || (parent && inside(parent, id))) return;
  const f = folders.find(x => x.id === id), was = shape(), keep = [...folders], old = f.parent;
  folders.splice(folders.indexOf(f), 1);
  f.parent = parent;
  const at = before ? folders.findIndex(x => x.id === before) : -1;
  folders.splice(at < 0 ? folders.length : at, 0, f);
  if (shape() === was) { folders = keep; f.parent = old; return; }
  paintRail();
}
function restoreFolders() {
  const was = shape();
  folders = press.snap.map(f => ({ ...f }));
  if (shape() !== was) paintRail();
}
function folderOver(x, y) {
  const p = press, box = rail.parentElement, b = box.getBoundingClientRect(), label = rest(top, box);
  if (!within(x, y, b) || y < label.top - 4) { restoreFolders(); return null; }
  if (y > b.bottom - 22) box.scrollTop += 6; else if (y < b.top + 22) box.scrollTop -= 6;
  if (y <= label.bottom + 3) {                     /* 「폴더」 글자: 맨 앞으로 (안에 있던 것은 바깥으로) */
    preview(null, folders.find(f => !f.parent && f.id !== p.folder)?.id || null);
    return p.snap.find(f => f.id === p.folder).parent ? { node: top, f: null, mode: 'over' } : null;
  }
  const list = ordered();
  for (const o of list) {
    if (inside(o.id, p.folder)) continue;
    const r = rest(row(o.id), box);
    if (y < r.top - 3 || y > r.bottom + 3) continue;
    const k = (y - r.top) / r.height;
    if (k < .28) preview(o.parent, o.id);
    else if (k > .72) {
      const kid = folders.find(f => f.parent === o.id && f.id !== p.folder);
      if (kid) preview(o.id, kid.id);
      else {
        const sibs = folders.filter(f => f.parent === o.parent && f.id !== p.folder);
        preview(o.parent, sibs[sibs.findIndex(f => f.id === o.id) + 1]?.id || null);
      }
    } else return { node: row(o.id), f: o.id, mode: 'over' };
    return null;
  }
  if (y > rest(row(list[list.length - 1].id), box).bottom) preview(null, null);
  return null;
}
/* 메모를 폴더 줄에 놓기 */
function folderRowAt(x, y) {
  const r = document.elementFromPoint(x, y)?.closest('.fd-row');
  return r && win.contains(r) && r.dataset.f !== 'recent' ? { node: r, f: r.dataset.f, mode: 'over' } : null;
}
const unmark = o => o?.node.classList.remove('over');
function move(e) {
  const p = press;
  if (!p || e.pointerId !== p.id) return;
  if (!p.moved) {
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) <= 8) return;
    if (p.touch && !p.lifted) return end(e);
    p.moved = true;
    lift();
    stopDemo();
    hide(); clearTimeout(guideT);
    const a = p.node.getBoundingClientRect(), g = p.node.cloneNode(true);
    g.classList.add('fd-ghost'); g.classList.remove('held', 'goal', 'on');
    Object.assign(g.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
    document.body.append(g);
    p.ghost = g;
    if (p.folder) folders.forEach(f => { if (inside(f.id, p.folder)) row(f.id).classList.add('held'); });
  }
  p.ghost.style.translate = `${e.clientX - p.x}px ${e.clientY - p.y}px`;
  unmark(p.over);
  p.over = p.card ? folderRowAt(e.clientX, e.clientY) : folderOver(e.clientX, e.clientY);
  p.over?.node.classList.add('over');
  if (p.card) cardOver(e.clientX, e.clientY);
}
function end(e) {
  const p = press;
  if (!p || e.pointerId !== p.id) return;
  press = null;
  clearTimeout(p.timer);
  removeEventListener('pointermove', move);
  removeEventListener('pointerup', end);
  removeEventListener('pointercancel', end);
  p.node.classList.remove('held');
  rows.forEach(r => r.classList.remove('held'));
  unmark(p.over);
  if (!p.moved) return;
  eatUntil = performance.now() + 80;
  const g = p.ghost, up = e.type === 'pointerup', t = up ? p.over : null;
  /* 놓은 자리에서 제 칸으로 부드럽게 안착한다 */
  const home = () => {
    if (calm.matches || !p.node.isConnected) return g.remove();
    settleNow(p.node);
    const now = p.node.getBoundingClientRect();
    p.node.style.visibility = 'hidden';
    g.animate([{ translate: g.style.translate, scale: getComputedStyle(g).scale }, { translate: `${now.left - parseFloat(g.style.left)}px ${now.top - parseFloat(g.style.top)}px`, scale: 1 }], { duration: 300, easing: EASE, fill: 'forwards' })
      .finished.finally(() => { p.node.style.visibility = ''; g.remove(); });
  };
  if (p.card) {
    const changed = cards.map(c => c.id).join() !== p.order.map(c => c.id).join();
    const inGrid = up && within(e.clientX, e.clientY, grid.getBoundingClientRect());
    const move_ = t && (cards.find(c => c.id === p.card).folder || 'inbox') !== t.f;
    if (move_ || !inGrid) { if (changed) { cards = p.order; paint(); } }
    if (move_) { moveCard(p.card, t.f, g); return g.remove(); }
    if (changed && inGrid) { mark_('corder'); say('메모 순서를 바꿨어요.'); }
    home();
    return settle();
  }
  dropFolder(p, t, g, up, home);
}
function dropFolder(p, t, g, up, home) {
  if (t && t.node !== top) {                       /* 다른 폴더 위에 겹쳐 놓기 */
    const at = g.getBoundingClientRect();
    folders = p.snap.map(f => ({ ...f }));
    if (placeFolder(p.folder, t.f)) {
      g.remove();
      settleNow(p.node);
      const now = p.node.getBoundingClientRect();
      if (!calm.matches) p.node.animate([{ translate: `${at.left - now.left}px ${at.top - now.top}px` }, { translate: '0 0' }], { duration: 420, easing: EASE });
      return;
    }
    paint();
    home();
    return settle();
  }
  if (!up) folders = p.snap.map(f => ({ ...f }));
  const f = folders.find(x => x.id === p.folder), was = p.snap.find(x => x.id === p.folder);
  const before = p.snap.map(o => o.id + ':' + o.parent).join(), now = folders.map(o => o.id + ':' + o.parent).join();
  paint();
  if (before !== now) {
    if (f.parent === was.parent) { mark_('forder'); say(`「${f.name}」 폴더의 순서를 바꿨어요.`); }
    else if (f.parent) { mark_('nest'); say(`「${f.name}」 폴더를 「${nameOf(f.parent)}」 안에 넣었어요.`); }
    else say(`「${f.name}」 폴더를 바깥으로 꺼냈어요.`);
  }
  home();
  settle();
}
win.addEventListener('pointerdown', e => {
  if (e.button || press || demoing) return;
  const card = e.target.closest('.fd-card'), r = e.target.closest('#fdList .fd-row');
  const node = card || r;
  if (!node) return;
  press = { node, card: card?.dataset.c, folder: r?.dataset.f, order: [...cards], snap: folders.map(f => ({ ...f })), id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' };
  if (press.touch) press.timer = setTimeout(lift, 220);
  else e.preventDefault();
  addEventListener('pointermove', move);
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
});
win.addEventListener('touchmove', e => { if (press?.lifted && e.cancelable) e.preventDefault(); }, { passive: false });
win.addEventListener('contextmenu', e => { if (e.target.closest('.fd-card,.fd-row')) e.preventDefault(); });
win.addEventListener('click', e => {
  if (performance.now() < eatUntil) return;
  const card = e.target.closest('.fd-card'), r = e.target.closest('.fd-row');
  if (card) return pickCard(card.dataset.c);
  if (r) return picked ? moveCard(picked, r.dataset.f) : go(r.dataset.f);
});
add.addEventListener('click', askName);
win.addEventListener('keydown', e => { if (e.key === 'Escape' && picked) pickCard(picked); });

/* ── 저절로 보여 주기: 끝나거나 손대면 처음 모습으로 돌아가 직접 해 보기 ── */
let run = 0;
const chips = $$('#fdChips button');
const mark = i => {
  chips.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  if (i >= 0) $('#fdNow').textContent = chips[i].textContent;   /* 폰: 지금 보여 주는 것 */
};
const wait = async (ms, id) => { await new Promise(r => setTimeout(r, calm.matches ? 0 : ms)); if (id !== run) throw 0; };
function stopDemo() { run++; demoing = false; mark(-1); }
/* 처음 보일 때: 손가락이 네 번째 메모를 「여행」 폴더에 넣어 보인 뒤, 말풍선이 시작된다 */
let handDemo = null;
function handShow() {
  let ghost = null;
  const clean = () => {
    ghost?.remove(); ghost = null;
    tiles.forEach(t => t.classList.remove('held'));
    rows.forEach(r => r.classList.remove('over'));
    demoing = false;
    say(HINT);
    settle();
  };
  run++;
  handDemo = Hand.play(wrap, async h => {
    demoing = true; hide(); clearTimeout(guideT);
    const card = tiles.get('g'), goal = row('trip');
    await h.enter(h.point(card, .5, .45));
    await h.wait(350);
    await h.glide(h.point(card, .5, .45), 180);   /* 카드가 떠오르며 자리를 잡는 동안 따라간다 */
    h.down();
    ghost = h.carry(card, .5, .45);
    ghost.classList.add('fd-ghost');
    card.classList.add('held');
    await h.wait(250);
    await h.glide(h.point(goal, .5, .5), 1200, (x, y, k) => goal.classList.toggle('over', k > .8));
    await h.wait(250);
    h.up(); goal.classList.remove('over'); card.classList.remove('held');
    const flying = ghost; ghost = null;
    moveCard('g', 'trip', flying); flying.remove();
    await h.wait(900);
  }, clean);
  if (handDemo) handDemo.done.then(ok => { if (ok) clean(); });
}
function unend() { clearTimeout(endT); clearTimeout(showT); EndCue.hide(wrap); win.inert = false; }
let showT = 0, auto = false, wrapSeen = false;
new IntersectionObserver(es => { wrapSeen = es[0].isIntersecting; }, { threshold: .4 }).observe(wrap);
const forget = () => Object.keys(done).forEach(k => delete done[k]);
async function autoShow() {
  if (calm.matches) return;
  auto = true;
  while (auto) {
    if (!wrapSeen || document.hidden) { await new Promise(r => setTimeout(r, 300)); continue; }
    forget();
    /* 앞 장면이 흐려진 뒤 처음 모습으로 바뀌고 다시 떠오른다 */
    const out = win.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360, easing: 'ease', fill: 'forwards' });
    await out.finished;
    if (!auto) return out.cancel();
    const round = play([0, 1, 2, 3]);   /* 처음 모습으로 되돌리는 것까지는 바로 일어난다 */
    out.cancel();
    win.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 440, easing: 'ease-out' });
    if (!(await round)) return;
  }
}
function reset() {
  folders = [{ id: 'trip', name: '여행', parent: null }, { id: 'work', name: '업무', parent: null }];
  cards = CARDS.map(([id, t, text, color, folder]) => ({ id, title: t, text, color, folder }));
  view = 'inbox'; picked = null; made = 0;
  if (input) { const i = input; input = null; i.remove(); }
  say(HINT);
  paint();
}
const acts = [
  async id => { pickCard('b'); await wait(800, id); moveCard('b', 'trip'); await wait(1400, id); go('trip'); },
  async id => { await wait(300, id); createFolder('영수증'); },
  async id => { await wait(500, id); if (!folders.some(f => f.id === 'gn')) { folders.push({ id: 'gn', name: '강릉', parent: null }); paint(); } await wait(800, id); placeFolder('gn', 'trip'); },
  async id => {
    await wait(500, id);
    const i = cards.findIndex(c => c.id === 'f'), j = cards.findIndex(c => c.id === 'b');
    cards.splice(j, 0, cards.splice(i, 1)[0]); paint(); say('메모 순서를 바꿨어요.');
    await wait(1400, id); placeFolder('work', null, 'trip');
  },
];
async function play(list) {
  handDemo?.cancel(); unend();
  const id = ++run;
  demoing = true;
  hide(); clearTimeout(guideT);
  reset();
  try {
    for (const i of list) { mark(i); await wait(700, id); await acts[i](id); await wait(1700, id); }
  } catch { return false; }
  if (auto) { demoing = false; mark(-1); return true; }   /* 되풀이 중에는 끝 장면을 둔 채 다음 바퀴에서 부드럽게 바꾼다 */
  demoing = false;
  mark(-1);
  reset();
  say('이제 직접 해 보세요.');
  settle();
  return true;
}
chips.forEach((b, i) => b.addEventListener('click', () => {
  auto = false;
  play([i]);
}));
function restart() {
  auto = false;
  handDemo?.cancel(); unend();
  stopDemo();
  Object.keys(done).forEach(k => delete done[k]);
  reset();
  settle();
  if (!calm.matches) handShow();
}
$('#fdReset').addEventListener('click', restart);
let used = false;
const takeOver = e => {
  used = true;
  if (auto) { auto = false; forget(); if (!demoing) { reset(); settle(); } }
  if (!demoing) return;
  stopDemo(); reset(); settle();
  /* 보여 주던 중에 누른 것은 멈추는 데만 쓴다 */
  if (e.type === 'pointerdown') { eatUntil = performance.now() + 600; e.stopPropagation(); e.preventDefault(); }
};
win.addEventListener('pointerdown', takeOver, true);
win.addEventListener('keydown', takeOver, true);
reset();
settle();
/* 휴대폰 폭: 네 가지를 손가락이 차례로 보여 주며 되풀이한다. 위의 이름표는 지금 무엇인지 알려 주는 표시 */
/* 손가락에 붙어 따라오는 조각. 페이지를 밀어도 같이 가도록 그림 안(wrap)에 둔다 */
let carried = null;
function pickUp(node) {
  const a = node.getBoundingClientRect(), w = wrap.getBoundingClientRect(), g = node.cloneNode(true);
  g.classList.add('fd-ghost', 'in-wrap'); g.classList.remove('held', 'picked', 'on', 'goal', 'over');
  Object.assign(g.style, { left: a.left - w.left + 'px', top: a.top - w.top + 'px', width: a.width + 'px', height: a.height + 'px' });
  wrap.append(g);
  node.classList.add('held');
  return carried = g;
}
function putDown() {
  if (carried) carried.remove();
  carried = null;
  $$('.held, .over', win).forEach(n => n.classList.remove('held', 'over'));
}
/* from 을 집어 to 위까지 끌고 간다. over(k)는 가는 동안 불린다 */
async function dragTo(h, from, to, over) {
  await h.move(from);
  h.down(); const g = pickUp(from); await h.wait(150);
  const a = h.point(from), b = h.point(to);
  const shrink = from.classList.contains('fd-card') && to.classList.contains('fd-row');
  await h.slide(b, 750, (p, k) => { g.style.translate = `${p[0] - a[0]}px ${p[1] - a[1]}px`; if (shrink) g.style.scale = 1 - .45 * Math.min(1, k * 1.6); if (over) over(k); });
  h.up();
  return g;
}
async function phoneFolder(h) {
  for (;;) {
    demoing = true; mark(-1); putDown(); reset(); hide(); mark(0);
    await h.wait(250);
    /* 메모를 끌어 「여행」에 넣기 */
    const card = tiles.get('b'), trip = rowOf('trip');
    const g1 = await dragTo(h, card, trip, k => trip.classList.toggle('over', k > .8));
    moveCard('b', 'trip', g1); putDown(); await h.wait(450);
    mark(1);
    await h.tap(add); createFolder('영수증'); await h.wait(450);
    await h.tap(rowOf('inbox')); go('inbox'); await h.wait(200);
    /* 폴더를 끌어 다른 폴더 안에 */
    mark(2);
    folders.push({ id: 'gn', name: '강릉', parent: null }); paint(); await h.wait(420);
    const g2 = await dragTo(h, rows.get('gn'), rows.get('trip'), k => rows.get('trip').classList.toggle('over', k > .8));
    const at = g2.getBoundingClientRect();
    putDown(); placeFolder('gn', 'trip');
    const node = rows.get('gn');
    settleNow(node);
    const now = node.getBoundingClientRect();
    node.animate([{ translate: `${at.left - now.left}px ${at.top - now.top}px` }, { translate: '0 0' }], { duration: 420, easing: EASE });
    await h.wait(500);
    /* 메모 순서: 지나가면 다른 메모가 비켜 준다 */
    mark(3);
    const moving = tiles.get('f');
    let swapped = false;
    const g3 = await dragTo(h, moving, tiles.get('d'), k => {
      if (swapped || k < .6) return;
      swapped = true;
      const i = cards.findIndex(c => c.id === 'f'), j = cards.findIndex(c => c.id === 'd');
      cards.splice(j, 0, cards.splice(i, 1)[0]); paint();
    });
    settleNow(moving);
    const slot = moving.getBoundingClientRect(), w = wrap.getBoundingClientRect();
    const to = `${slot.left - w.left - parseFloat(g3.style.left)}px ${slot.top - w.top - parseFloat(g3.style.top)}px`;
    await g3.animate([{ translate: g3.style.translate }, { translate: to }], { duration: 260, easing: EASE, fill: 'forwards' }).finished;
    putDown(); say('메모 순서를 바꿨어요.');
    await h.wait(150); h.hide(); await h.wait(1100);
  }
}
if (handy.matches) {
  wrap.inert = true; $('#fdChips').inert = true;
  if (!calm.matches) Tour.make(wrap, phoneFolder).play();
  else $('#fdNow').hidden = true;
} else if (!calm.matches) {
  const io = new IntersectionObserver(es => {
    if (!es[0].isIntersecting) return;
    io.disconnect();
    if (!used) handShow();
  }, { threshold: .6 });
  io.observe(win);
}
})();
