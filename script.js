{
const $ = s => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

// AgentZero test scores of 2026-12-24, from the Results table in its README: [how answers are marked, [model, correct of 60]...]
const scores = [['Strict score', ['Qwen 7B, local',44], ['Gemini Flash-Lite',47]], ['Column order ignored', ['Qwen 7B, local',47], ['Gemini Flash-Lite',51]]];
$('#bars').innerHTML = scores.map(([rule,...rows]) => `<p>${rule}</p>` + rows.map(([n,v]) => `<div><span>${n}</span><span><i style="width:${v/60*100}%"></i></span><span>${v}</span></div>`).join('')).join('');

// Hotel windows
const lit = [1,0,1,1, 1,1,0,1, 0,1,1,0];
$('#win').innerHTML = lit.map((on,i) => { const c=i%4, r=i/4|0; return `<path fill="${on?'#ffcf8a':'#4d1424'}" d="M${78+c*32} ${108+r*44}h20v28h-20z"/>`; }).join('')
  + [0,1,2].map(r => [0,1].map(c => { const x=230+c*34, y=124+c*13+r*46; return `<path fill="${(r+c)%2?'#4d1424':'#e8a964'}" d="M${x} ${y}l20 7v28l-20-5z"/>`; }).join('')).join('');

// Project rail
const rail = $('#rail'), cards = [...rail.children], prev = $('#prev'), next = $('#next');
let cur = 0;
const show = i => { const c = cards[Math.max(0, Math.min(cards.length-1, i))];
  rail.scrollTo({left: c.offsetLeft - rail.offsetLeft - (rail.clientWidth - c.offsetWidth)/2, behavior: still ? 'auto' : 'smooth'}); };
const mark = () => { const mid = rail.scrollLeft + rail.clientWidth/2 + rail.offsetLeft;
  cur = cards.reduce((b,c,i) => Math.abs(c.offsetLeft+c.offsetWidth/2-mid) < Math.abs(cards[b].offsetLeft+cards[b].offsetWidth/2-mid) ? i : b, 0);
  const t = `${cur+1} of ${cards.length}`; if ($('#count').textContent !== t) $('#count').textContent = t;
  prev.disabled = cur === 0; next.disabled = cur === cards.length-1; };
rail.addEventListener('scroll', mark, {passive:true}); mark();
prev.onclick = () => show(cur-1); next.onclick = () => show(cur+1);
rail.addEventListener('keydown', e => { if (e.target !== rail) return; const d = {ArrowLeft:-1, ArrowRight:1}[e.key]; if (d) { e.preventDefault(); show(cur+d); } });

// Copy email
$('#copy').onclick = async e => { const b = e.currentTarget;
  try { await navigator.clipboard.writeText('vinayakvarshney06@gmail.com'); b.textContent = 'Copied'; } catch { b.textContent = 'Copy blocked, select the address'; }
  setTimeout(() => b.textContent = 'Copy email', 2000); };

// The badge: one card on a strap that travels from section to section.
// Everything is in document coordinates so it scrolls natively with the page.
let look = 0;
const W = 280, H = 430, badge = $('#badge'), front = $('.front'), back = $('.back'), hello = $('.hello');
const strap = [...document.querySelectorAll('#strap path')];
const spots = {};
const measure = () => { for (const s of document.querySelectorAll('.slot')) { const r = s.getBoundingClientRect(), p = s.parentElement.closest('section').getBoundingClientRect();
  spots[s.dataset.slot] = {x: r.left + r.width/2, y: r.top + scrollY, top: p.top + scrollY, end: p.bottom + scrollY, k: r.width/W}; } };
const mix = (a,b,t) => a + (b-a)*t, clamp = (v,a,b) => Math.max(a, Math.min(b, v));
let mode = 'top', flips = 0, A = null, p = {x:0,y:0}, v = {x:0,y:0}, ang = 0, angV = 0, rot = 0, rotV = 0, drag = null, moved = 0;

const target = () => {
  const {hero:h, about:a, contact:c} = spots;
  const far = scrollY + innerHeight/2 > (a.end + c.top)/2;
  if (far) return {x:c.x, y:c.y, top:c.top, k:c.k, turn: scrollY + innerHeight*.62 > c.y ? 1 : 0, far, t:1};
  let t = clamp(scrollY/a.top, 0, 1); if (still) t = t > .5 ? 1 : 0;
  const e = t*t*(3-2*t);
  return {x:mix(h.x,a.x,e), y:mix(h.y,a.y,e), top:mix(h.top,a.top,e), k:mix(h.k,a.k,e), turn:0, far, t};
};

const step = (g, dt) => {
  const L = g.y - g.top;
  if (!drag) {
    v.y += 2600*dt; v.x += Math.sin(performance.now()/1400)*16*dt;
    p.x += v.x*dt; p.y += v.y*dt;
    const dx = p.x-g.x, dy = p.y-g.top, d = Math.hypot(dx,dy) || 1;
    if (d > L) { const nx = dx/d, ny = dy/d, out = v.x*nx + v.y*ny; p.x = g.x+nx*L; p.y = g.top+ny*L;
      if (out > 0) { const b = out > 260 ? 1.22 : 1; v.x -= nx*out*b; v.y -= ny*out*b; } }
    const f = Math.exp(-1.3*dt); v.x *= f; v.y *= f;
  }
  const dx = p.x-g.x, dy = p.y-g.top, taut = clamp((Math.hypot(dx,dy)/L-.8)*5, 0, 1);
  const want = -Math.atan2(dx, Math.max(dy, 40))*taut;
  angV += ((want-ang)*110 - angV*9)*dt; ang += angV*dt;
  const face = (g.turn + flips)*180 + clamp(v.x*.03, -28, 28) + (drag ? 0 : look);
  rotV += ((face-rot)*70 - rotV*11)*dt; rot += rotV*dt;
};

const draw = g => {
  badge.style.transform = `translate3d(${p.x-W/2}px,${p.y}px,0) perspective(1300px) scale(${g.k}) rotate(${ang}rad) rotateY(${rot}deg)`;
  const hx = p.x - Math.sin(ang)*16*g.k, hy = p.y + Math.cos(ang)*16*g.k;
  const slack = Math.max(0, (g.y-g.top) - Math.hypot(p.x-g.x, p.y-g.top));
  const d = `M${g.x} ${g.top}Q${(g.x+hx)/2 + slack*.35} ${(g.top+hy)/2 + slack*.6} ${hx} ${hy}`;
  for (const s of strap) s.setAttribute('d', d);
  const isBack = Math.cos(rot*Math.PI/180) < 0;
  if (back.inert === isBack) { back.inert = !isBack; front.inert = isBack; }
  badge.classList.toggle('found', !g.far && g.t > .85);
  hello.style.opacity = g.far ? 1 : clamp(1.25 - g.t*2.4, 0, 1);
};

const place = g => { A = {x:g.x, y:g.y, top:g.top}; p = {x:g.x, y:g.y}; v = {x:0,y:0}; };
const settle = () => { const g = target(); place(g); ang = 0; rot = (g.turn+flips)*180; draw(g); };
let last = 0;
const tick = now => {
  requestAnimationFrame(tick);
  const dt = Math.min(.04, (now-last)/1000); last = now;
  const g = target(), m = g.far ? 'far' : 'top';
  if (m !== mode) { mode = m; drag = null; flips = 0; place(g); rot = 0; rotV = 0; v.x = 420; }
  // skip work while the badge is well off screen
  if (!drag && (g.y > scrollY+innerHeight+500 || g.y+H*1.3 < scrollY-300)) { place(g); draw(g); return; }
  p.x += (g.x-A.x)*.97; if (!drag && Math.abs(g.x-A.x) > .5) v.x = clamp(v.x, -260, 260); p.y += g.y-A.y; A = {x:g.x, y:g.y, top:g.top};
  const n = Math.max(1, Math.ceil(dt/.008)); for (let i=0;i<n;i++) step(g, dt/n);
  draw(g);
};
measure(); back.inert = true;
const again = () => { measure(); if (still) settle(); };
new ResizeObserver(again).observe(document.body); addEventListener('resize', again); document.fonts?.ready.then(again);
if (still) { settle(); addEventListener('scroll', settle, {passive:true}); }
else { const g = target(); place(g); p.y -= 260; p.x += 90; draw(g); requestAnimationFrame(t => { last = t; tick(t); }); }

const flip = () => { flips = flips ? 0 : 1; if (still) settle(); };
$('#flip').onclick = flip;
// Links must click, not start a browser drag, when the mouse slips a little
addEventListener('dragstart', e => e.preventDefault());
badge.addEventListener('pointerdown', e => { if (e.target.closest('a') || e.button) return;
  drag = {id:e.pointerId, x:e.pageX-p.x, y:e.pageY-p.y, t:e.timeStamp, list:!!e.target.closest('.back ul')}; moved = 0; badge.setPointerCapture(e.pointerId); badge.classList.add('held'); });
badge.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id || still) return;
  const g = target(), L = (g.y-g.top)*1.12, nx = e.pageX-drag.x, ny = e.pageY-drag.y;
  const dx = nx-g.x, dy = ny-g.top, d = Math.hypot(dx,dy) || 1, k = d > L ? (L+(d-L)*.25)/d : 1;
  const x = g.x+dx*k, y = g.top+dy*k, dt = Math.max(.008, (e.timeStamp-drag.t)/1000);
  moved += Math.hypot(x-p.x, y-p.y);
  v = {x: clamp(mix(v.x,(x-p.x)/dt,.5),-2400,2400), y: clamp(mix(v.y,(y-p.y)/dt,.5),-2400,2400)}; p = {x,y}; drag.t = e.timeStamp; });
const drop = e => { if (!drag) return; if (e.timeStamp-drag.t > 90) v = {x:0,y:0}; const {list} = drag; drag = null; badge.classList.remove('held');
  if (e.type === 'pointerup' && moved < 6 && !list) flip(); };
badge.addEventListener('pointerup', drop);

// Cursor: a detection box trails the pointer, then snaps around whatever it lands on.
// The normal pointer stays visible. Mouse only, and off when reduced motion is set.
if (!still && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const cur = $('#cur'), tag = cur.firstElementChild, S = 34, PAD = 7;
  let m = null, b = null, el = null, seen = 0, moving = 0;
  // While anything scrolls, let go: otherwise the box grabs every item that flies past
  addEventListener('scroll', () => moving = performance.now(), {passive:true, capture:true});
  const found = 'a,button,#badge,.sign,.how li,.card figure';
  const name = e => e.id === 'badge' ? 'drag me' : e.matches('.sign') ? 'Vinayak' : e.matches('.how li') ? 'step' : e.matches('figure') ? e.closest('.card').querySelector('h3').textContent
    : e.matches('button') ? 'button' : e.href.startsWith('mailto:') ? 'email' : 'link';
  const aim = () => { const e = document.elementFromPoint(m.x, m.y), t = performance.now()-moving < 140 ? null : e?.closest(found) || null;
    if (t !== el) { el = t; if (t) tag.textContent = name(t); cur.classList.toggle('lock', !!t); }
    cur.classList.toggle('light', !!(t && t.id !== 'badge' && !badge.contains(t) ? t.parentElement : e)?.closest('.stack,.cobalt,.wine')); };
  const follow = now => {
    if (!m) return;
    const dt = Math.min(.05, (now-seen)/1000); seen = now; aim();
    let g = {x:m.x-S/2, y:m.y-S/2, w:S, h:S};
    if (el) { const r = el.getBoundingClientRect(), x = Math.max(4, r.left-PAD), y = Math.max(4, r.top-PAD);
      g = {x, y, w:Math.min(innerWidth-4, r.right+PAD)-x, h:Math.min(innerHeight-4, r.bottom+PAD)-y}; }
    b ??= g; const k = 1-Math.exp(-13*dt); for (const i in g) b[i] = mix(b[i], g[i], k);
    cur.style.transform = `translate3d(${b.x}px,${b.y}px,0)`; cur.style.width = b.w+'px'; cur.style.height = b.h+'px';
    tag.style.transform = b.y < 26 ? 'translateY(100%)' : '';
    requestAnimationFrame(follow);
  };
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const start = !m; m = {x:e.clientX, y:e.clientY};
    if (!badge.contains(e.target)) look = clamp((e.clientX + scrollX - p.x)/innerWidth, -1, 1)*16;
    if (start) { cur.classList.add('on'); seen = performance.now(); requestAnimationFrame(follow); } }, {passive:true});
  document.documentElement.addEventListener('mouseleave', () => { m = b = null; look = 0; cur.classList.remove('on'); });
}
 badge.addEventListener('pointercancel', drop);
}
