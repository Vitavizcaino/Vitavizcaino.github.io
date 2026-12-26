// Public site behaviour. Every page still works with this file missing.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

document.documentElement.classList.toggle('js', !matchMedia('(prefers-reduced-motion:reduce)').matches);

/* ---- Home: the opening ---- */
{
  const box = $('[data-opening]'), slides = box ? $$('.slide', box) : [];
  if (box) {
    const ctl = $('.ctl', box), still = matchMedia('(prefers-reduced-motion:reduce)'), play = $('[data-play]', box), n = slides.length;
    let at = 0, timer, going = !still.matches && n > 1, seen = true;
    const film = i => $('video', slides[i]);
    const wait = s => { clearTimeout(timer); timer = setTimeout(() => show(at + 1), s * 1000); };
    // A picture holds for its set time. A film plays to its end, then moves on.
    const run = () => {
      clearTimeout(timer); const v = film(at);
      if (!going || !seen) return v?.pause();
      if (!v) return wait(+slides[at].dataset.hold);
      if (v.ended) v.currentTime = 0;
      v.play().catch(() => wait(+slides[at].dataset.hold));
    };
    const show = i => {
      const old = at; at = (i + n) % n; const next = (at + 1) % n;
      slides[old].classList.remove('lit', 'arrive');
      slides.forEach((s, k) => { s.classList.toggle('on', k === at); s.classList.toggle('out', k === old && k !== at); s.inert = k !== at; if (k === at || k === next || k === old) s.hidden = false; });
      trace(at);
      const v = film(at); if (v && old !== at) try { v.currentTime = 0; } catch {}
      if (film(next)) film(next).preload = 'auto';
      if (old !== at) setTimeout(() => { if (at !== old) { film(old)?.pause(); slides[old].classList.remove('out'); } }, 1500);
      document.body.classList.toggle('ink-dark', slides[at].dataset.ink === 'dark'); document.body.classList.toggle('ink-light', slides[at].dataset.ink !== 'dark');
      if (ctl) $('[data-at]', ctl).textContent = `${at + 1} / ${n}`;
      run();
    };
    // The drawing over a picture: points are kept in the picture's own coordinates, so a note always lands on the thing it names.
    const NS = 'http://www.w3.org/2000/svg', put = (svg, tag, o) => { const e = document.createElementNS(NS, tag); e.setAttribute('pathLength', 1); for (const k in o) e.setAttribute(k, o[k]); svg.append(e); return e; };
    let t1, t2; const trace = i => {
      clearTimeout(t1); clearTimeout(t2); const s = slides[i], o = JSON.parse(s.dataset.over), W = box.clientWidth, H = box.clientHeight, a = $('a', s); if (still.matches) return;
      $$('.over,.tagnote,.glass', s).forEach(e => e.remove()); const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'over'); a.append(svg);
      const pic = $('img,video', s), whole = s.classList.contains('whole'), r = pic.getBoundingClientRect(), b = box.getBoundingClientRect(), fw = whole ? r.width : W, fh = whole ? r.height : H, ox = whole ? r.left - b.left : 0, oy = whole ? r.top - b.top : 0;
      const ratio = $('source', s) && matchMedia('(max-aspect-ratio:4/5)').matches ? 0 : o.r, k = (whole ? Math.min : Math.max)(fw / ratio, fh), w = k * ratio, x0 = ox + (fw - w) * o.x / 100, y0 = oy + (fh - k) * o.y / 100, at2 = p => [x0 + w * p.x / 100, y0 + k * p.y / 100];
      for (let g = 1; g < 6; g++) put(svg, 'line', { class: 'g', x1: W * g / 6, x2: W * g / 6, y1: 0, y2: H, style: `--d:${g * .07}s` });
      if (W > 820 && ratio) {
        o.notes.forEach((p, n) => {
          const [x, y] = at2(p); if (x < 20 || x > W - 20 || y < 90 || y > H - 110) return; const dir = p.side === 'left' ? -1 : 1, x2 = x + dir * Math.min(W * .11, 170), d = .5 + n * .45;
          put(svg, 'circle', { cx: x, cy: y, r: 5, style: `--d:${d}s` }); put(svg, 'line', { x1: x + dir * 5, y1: y, x2, y2: y, style: `--d:${d + .15}s` });
          const t = document.createElement('span'); t.className = 'tagnote'; t.textContent = p.text; t.style.cssText = `top:${y}px;transform:translateY(-50%);--d:${d + 1}s;` + (dir > 0 ? `left:${x2 + 8}px` : `right:${W - x2 + 8}px`); a.append(t);
        });
        if (o.lens && pic.tagName === 'IMG') {
          const [x, y] = at2(o.lens), z = +o.lens.z || 3, D = Math.min(W * .19, H * .34), cx = W * (o.lens.cx ?? 82) / 100, cy = H * (o.lens.cy ?? 34) / 100, m = D / z / 2, L = Math.hypot(cx - x, cy - y) || 1, ux = (cx - x) / L, uy = (cy - y) / L;
          put(svg, 'circle', { cx: x, cy: y, r: m, style: '--d:1.6s' }); put(svg, 'line', { x1: x + ux * m, y1: y + uy * m, x2: cx - ux * D / 2, y2: cy - uy * D / 2, style: '--d:1.9s' });
          const g = document.createElement('span'), im = pic.cloneNode(); g.className = 'glass'; g.style.cssText = `width:${D}px;height:${D}px;left:${cx - D / 2}px;top:${cy - D / 2}px;--d:2.5s`; im.alt = ''; im.sizes = `${Math.round(w * z)}px`; im.loading = 'eager'; im.style.cssText = `width:${w * z}px;height:${k * z}px;left:${D / 2 - w * z * o.lens.x / 100}px;top:${D / 2 - k * z * o.lens.y / 100}px`; g.append(im); a.append(g);
        }
      }
      requestAnimationFrame(() => requestAnimationFrame(() => { s.classList.add('arrive', 'lit'); })); t1 = setTimeout(() => s.classList.remove('arrive'), 2200);
      if (o.lens || o.notes.length) t2 = setTimeout(() => s.classList.remove('lit'), Math.max(4, $('video', s) ? 7 : +s.dataset.hold - .9) * 1000);
    };
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => trace(at), 250); });
    const label = () => { if (play) play.textContent = going ? 'Pause' : 'Play'; };
    slides.forEach((s, i) => { const v = film(i); v?.addEventListener('ended', () => { if (i === at && going) n > 1 ? show(at + 1) : (v.currentTime = 0, run()); }); v?.addEventListener('error', () => i === at && going && wait(4)); });
    if (ctl) {
      ctl.hidden = false;
      $('[data-prev]', ctl).onclick = () => show(at - 1); $('[data-next]', ctl).onclick = () => show(at + 1);
      play.onclick = () => { going = !going; label(); run(); };
      box.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); show(at + d); } });
      let x0, y0, slid = false;
      box.addEventListener('touchstart', e => { [x0, y0, slid] = [e.touches[0].clientX, e.touches[0].clientY, false]; }, { passive: true });
      box.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) { slid = true; show(at + (dx < 0 ? 1 : -1)); } }, { passive: true });
      box.addEventListener('click', e => { if (slid) { e.preventDefault(); slid = false; } }, true);
    }
    // Nothing runs while the opening is off screen or the tab is in the background.
    const look = () => { const r = box.getBoundingClientRect(); const s = !document.hidden && r.bottom > innerHeight * .15; if (s !== seen) { seen = s; run(); } };
    addEventListener('scroll', look, { passive: true }); document.addEventListener('visibilitychange', look);
    still.addEventListener('change', () => { if (still.matches) { going = false; label(); run(); } });
    box.classList.add('live'); label(); show(0);
  }
}

/* ---- Lists: filters and grid / index ---- */
for (const list of $$('[data-list]')) {
  const items = $$('.projects > li', list), count = $('[data-count]', list), ul = $('.projects', list);
  const apply = () => {
    let n = 0;
    for (const li of items) {
      const ok = $$('fieldset', list).every(f => { const on = $$('[aria-pressed=true]', f).map(b => b.dataset.v); return !on.length || on.some(v => JSON.parse(li.dataset[f.dataset.facet]).map(String).includes(v)); });
      li.hidden = !ok; n += ok;
    }
    if (count) count.textContent = n === items.length ? `${n} projects` : `${n} of ${items.length} projects`;
    $('.none', list).hidden = n > 0;
  };
  list.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.v !== undefined) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); apply(); }
    if (b.dataset.clear !== undefined) { $$('fieldset [aria-pressed]', list).forEach(x => x.setAttribute('aria-pressed', false)); apply(); }
    if (b.dataset.view) { ul.dataset.as = b.dataset.view; $$('[data-view]', list).forEach(x => x.setAttribute('aria-pressed', x === b)); }
  });
}
{ const open = () => { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d?.tagName === 'DETAILS') d.open = true; }; addEventListener('hashchange', open); open(); }
$$('.timeline a').forEach(a => a.addEventListener('click', () => { const d = document.getElementById(a.hash.slice(1)); if (d) d.open = true; }));

/* ---- Viewer: full screen, zoom and pan ---- */
{
  let d, stage, img, set = [], at = 0, k = 1, x = 0, y = 0, fit = 1, W = 1, H = 1, moved = false; const pts = new Map();
  const limit = () => Math.max(fit * 3, 2);
  const draw = () => {
    const sw = stage.clientWidth, sh = stage.clientHeight - 56, w = W * k, h = H * k;
    x = w <= sw ? (sw - w) / 2 : Math.min(0, Math.max(sw - w, x)); y = h <= sh ? (sh - h) / 2 : Math.min(0, Math.max(sh - h, y));
    img.style.transform = `translate(${x}px,${y}px) scale(${k})`;
    $('[data-out]', d).disabled = k <= fit * 1.001; $('[data-in]', d).disabled = k >= limit() * .999;
  };
  const zoom = (f, cx = stage.clientWidth / 2, cy = stage.clientHeight / 2) => { const n = Math.min(limit(), Math.max(fit, k * f)); x = cx - (cx - x) * n / k; y = cy - (cy - y) * n / k; k = n; if (k > fit * 1.05) sharp(); draw(); };
  const sharp = () => { const a = set[at]; if (img.dataset.for === a.href) return; img.dataset.for = a.href; const i = new Image; i.src = a.href; i.decode().then(() => { if (set[at] === a) img.src = a.href; }).catch(() => {}); };
  const measure = () => { fit = Math.min(stage.clientWidth / W, (stage.clientHeight - 56) / H, 4); k = fit; x = y = 0; draw(); };
  const show = i => {
    at = i; const a = set[i]; W = +a.dataset.w; H = +a.dataset.h; img.dataset.for = ''; img.src = a.dataset.low; img.style.width = W + 'px'; img.style.height = H + 'px'; img.alt = $('img', a).alt;
    $('p', d).textContent = [a.dataset.cap, set.length > 1 ? `${i + 1} of ${set.length}` : ''].filter(Boolean).join('  ');
    $('[data-prev]', d).disabled = i === 0; $('[data-next]', d).disabled = i === set.length - 1; measure();
  };
  const build = () => {
    d = document.createElement('dialog'); d.className = 'viewer'; d.setAttribute('aria-label', 'Image viewer');
    d.innerHTML = '<div class="stage"><img alt=""></div><div class="ctl"><p role="status"></p><button data-prev>Previous</button><button data-next>Next</button><button data-out>Zoom out</button><button data-in>Zoom in</button><button data-close>Close</button></div>';
    document.body.append(d); stage = $('.stage', d); img = $('img', d);
    $('[data-prev]', d).onclick = () => show(at - 1); $('[data-next]', d).onclick = () => show(at + 1);
    $('[data-in]', d).onclick = () => zoom(1.6); $('[data-out]', d).onclick = () => zoom(1 / 1.6); $('[data-close]', d).onclick = () => d.close();
    d.addEventListener('close', () => { document.documentElement.style.overflow = ''; set[at]?.focus({ preventScroll: true }); });
    d.addEventListener('keydown', e => {
      const z = k > fit * 1.01, s = 80;
      if (e.key === '+' || e.key === '=') zoom(1.4); else if (e.key === '-') zoom(1 / 1.4); else if (e.key === '0') measure();
      else if (e.key === 'ArrowRight') z ? (x -= s, draw()) : at < set.length - 1 && show(at + 1);
      else if (e.key === 'ArrowLeft') z ? (x += s, draw()) : at > 0 && show(at - 1);
      else if (e.key === 'ArrowDown') { y -= s; draw(); } else if (e.key === 'ArrowUp') { y += s; draw(); } else return;
      e.preventDefault();
    });
    stage.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .002)), e.clientX, e.clientY); }, { passive: false });
    stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = false; });
    stage.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return; const n = [e.clientX, e.clientY];
      if (Math.hypot(n[0] - p[0], n[1] - p[1]) > 2) moved = true;
      if (pts.size === 2) { const o = [...pts].find(q => q[0] !== e.pointerId)[1], f = Math.hypot(n[0] - o[0], n[1] - o[1]) / (Math.hypot(p[0] - o[0], p[1] - o[1]) || 1); zoom(f, (n[0] + o[0]) / 2, (n[1] + o[1]) / 2); }
      else { x += n[0] - p[0]; y += n[1] - p[1]; draw(); }
      pts.set(e.pointerId, n);
    });
    const up = e => pts.delete(e.pointerId); stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('dblclick', e => k > fit * 1.05 ? measure() : zoom(3, e.clientX, e.clientY));
    addEventListener('resize', () => d.open && measure());
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-zoom]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || !window.HTMLDialogElement) return;
    e.preventDefault(); if (!d) build(); const seen = new Set();
    set = $$('a[data-zoom]').filter(b => b === a || !seen.has(b.href) && b.href !== a.href && seen.add(b.href));
    document.documentElement.style.overflow = 'hidden'; d.showModal(); show(set.indexOf(a));
  });
}

/* ---- The index panel ---- */
{
  const d = $('dialog.index');
  if (d?.showModal) {
    $$('[data-index]').forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); d.showModal(); document.documentElement.style.overflow = 'hidden'; }));
    $('[data-close]', d).onclick = () => d.close(); d.addEventListener('close', () => document.documentElement.style.overflow = '');
  }
}

/* ---- Entrances: the picture you click becomes the opening of the project ---- */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href*="/work/"],a[href^="work/"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
  const pic = $('.pic img', a) || (a.closest('.slide') && $('img,video', a)); if (!pic) return;
  $$('.cover img').forEach(x => x.style.viewTransitionName = 'none'); pic.style.viewTransitionName = 'cover'; $$('.over,.tagnote,.glass').forEach(x => x.remove());
});
addEventListener('pageshow', e => { if (e.persisted) $$('[style*=view-transition-name]').forEach(x => x.style.viewTransitionName = ''); });

/* ---- Rooms: everything that moves with the scroll. One listener, one frame. ---- */
{
  const body = document.body, still = !document.documentElement.classList.contains('js'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const head = $('.top'); if (head) document.documentElement.style.setProperty('--toph', head.offsetHeight + 'px');
  // The colour of the room follows the section you are in.
  const tones = $$('[data-tone]'), base = body.getAttribute('style') || '', bg0 = base.match(/--bg:(#\w{6})/)?.[1], ink0 = getComputedStyle(body).getPropertyValue('--ink').trim(); let tone = null;
  const colour = () => {
    let t = ''; let ink = ''; for (const s of tones) if (s.getBoundingClientRect().top < innerHeight * .55) { t = s.dataset.tone; ink = s.dataset.toneInk || ''; }
    if (t === tone) return; tone = t; body.style.setProperty('--bg', t || bg0 || '#f3f0e8'); body.style.setProperty('--ink', t ? ink : ink0); setTimeout(() => dispatchEvent(new Event('tone')), 950);
  };
  const seqs = still ? [] : $$('[data-seq]').map(s => ({ s, li: $$('li', s), at: $('.at', s), flip: s.classList.contains('mv-flip') })), grow = still ? [] : $$('[data-expand]'), walks = still ? [] : $$('[data-walk]').map(s => ({ s, run: $('.run', s) })), drift = still ? [] : $$('.drift .plate');
  const frame = () => {
    due = 0; if (tones.length) colour(); const H = innerHeight;
    for (const { s, li, at, flip } of seqs) {
      const r = s.getBoundingClientRect(); if (r.bottom < -H || r.top > 2 * H) continue; const p = clamp(-r.top / (r.height - H)) * (li.length - 1) * 1.14 - .07 * (li.length - 1); let on = 0;
      li.forEach((l, i) => { const k = i ? clamp((p - (i - 1)) * 1.35 - .175) : 1; if (k > .5) on = i; l.style.setProperty('--k', k); if (flip) { const next = i < li.length - 1 ? clamp((p - i) * 1.35 - .175) : 0; l.style.setProperty('--turn', i ? (next ? -180 * next : 180 - 180 * k) : -180 * next); } });
      li.forEach((l, i) => l.classList.toggle('on', i === on)); if (at) at.textContent = `${on + 1} / ${li.length}`; if (s.dataset.on !== String(on)) { s.dataset.on = on; const c = $('.capline', s); if (c) c.innerHTML = $('figcaption', li[on]).innerHTML; }
    }
    for (const s of grow) { const r = s.getBoundingClientRect(); if (r.bottom < -H || r.top > 2 * H) continue; const k = clamp((H * .35 - r.top) / (r.height - H + H * .1)); s.style.setProperty('--k', 1 - (1 - k) ** 2); }
    for (const { s, run } of walks) { const r = s.getBoundingClientRect(); if (r.bottom < -H || r.top > 2 * H) continue; s.style.setProperty('--tx', -clamp(-r.top / (r.height - H)) * Math.max(0, run.scrollWidth - innerWidth) + 'px'); }
    drift.forEach((d, i) => { const r = d.getBoundingClientRect(); if (r.bottom > -H && r.top < 2 * H) d.style.setProperty('--dy', ((r.top + r.height / 2 - H / 2) / H * [-26, 34, -12][i % 3]).toFixed(1) + 'px'); });
  };
  let due = 0; const ask = () => { due ||= requestAnimationFrame(frame); }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); frame();
  // Lines, lenses and maps appear once, when reached.
  const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0, rootMargin: '0px 0px -18% 0px' }); $$('[data-in],[data-lines-in]').forEach(e => io.observe(e));
  const wall = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.style.setProperty('--seen', 1); wall.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); if (!still) $$('.salon li').forEach(e => { e.style.setProperty('--seen', 0); wall.observe(e); });
  const films = new IntersectionObserver(l => l.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause())); $$('.expand video,video[data-loop]').forEach(v => still ? v.controls = true : films.observe(v));
  // Short silent loops have no control bar: a click, Space or Enter stops and starts them.
  $$('video[data-loop]').forEach(v => { const flip = () => { if (v.paused) { films.observe(v); v.play().catch(() => {}); } else { films.unobserve(v); v.pause(); } }; if (still) return; v.onclick = flip; v.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } }; });

  // Maps: layers on and off, notes one at a time.
  for (const m of $$('[data-map]')) {
    const one = m.classList.contains('one'), set = (b, on) => { b.setAttribute('aria-pressed', on); $$(`[data-layer="${b.dataset.l}"]`, m).forEach(g => on ? g.removeAttribute('hidden') : g.setAttribute('hidden', '')); };
    $$('[data-l]', m).forEach(b => b.onclick = () => { if (one) $$('[data-l]', m).forEach(x => set(x, x === b)); else set(b, b.getAttribute('aria-pressed') !== 'true'); });
    $$('.pts details', m).forEach(d => d.addEventListener('toggle', () => { if (!d.open) return; $$('.pts details', m).forEach(x => x !== d && (x.open = false)); const li = d.parentNode, r = li.getBoundingClientRect(), q = $('.sheet-map', m).getBoundingClientRect(); li.classList.toggle('r', r.left - q.left > q.width * .55); li.classList.toggle('u', r.top - q.top > q.height * .6); li.style.zIndex = 5; }));
    m.addEventListener('keydown', e => { if (e.key === 'Escape') $$('.pts details', m).forEach(x => x.open = false); });
  }

  // Models load when they are near, and draw only when something changes.
  const near = new IntersectionObserver(l => l.forEach(async e => {
    if (!e.isIntersecting) return; near.unobserve(e.target); const box = e.target, sec = box.closest('.object'), ctl = $('.ctl', sec);
    try {
      const v = await (await import('./model.js')).view(box); ctl.hidden = false; $('.still', box)?.remove(); const mode = $('[data-mode]', ctl), slide = $('input', ctl); let spin = 'spin' in box.dataset && !still, seen = true, last = 0, x, y;
      slide.oninput = () => { v.open = slide.value / 100; }; mode.onclick = () => { v.lines = !v.lines; mode.setAttribute('aria-pressed', v.lines); };
      addEventListener('tone', () => v.repaint());
      const turn = t => { if (!spin) return; if (seen && !document.hidden) v.turn(Math.min(50, t - last) * .00016); last = t; requestAnimationFrame(turn); };
      new IntersectionObserver(q => { seen = q[0].isIntersecting; }).observe(box); if (spin) requestAnimationFrame(t => { last = t; turn(t); });
      box.addEventListener('pointerdown', p => { spin = false; [x, y] = [p.clientX, p.clientY]; box.setPointerCapture(p.pointerId); });
      box.addEventListener('pointermove', p => { if (x == null) return; v.turn((x - p.clientX) * .008, p.pointerType === 'touch' ? 0 : (p.clientY - y) * .006); [x, y] = [p.clientX, p.clientY]; });
      const up = () => { x = null; }; box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
      box.tabIndex = 0; box.addEventListener('keydown', k => { const d = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[k.key]; if (d) { k.preventDefault(); spin = false; v.turn(...d); } }); box.model = v;
    } catch (err) { console.warn(err); if ($('.still', box)) { box.style.cursor = 'auto'; return; } const p = $('.words', sec); if (p) box.style.display = 'none'; else sec.classList.contains('s-screen') || (sec.style.display = 'none'); }
  }), { rootMargin: '600px' }); $$('.obj[data-model]').forEach(b => near.observe(b));
}
