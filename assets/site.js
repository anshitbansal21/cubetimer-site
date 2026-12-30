// Scroll animations for the home page. Everything is a function of how far each scene has been scrolled, so it plays
// forwards and backwards. Nothing here runs with Reduce Motion on, or in a very short window.
// The cube, the timer and the lid move by the app's own rules; the Swift file each one comes from is named beside it.
//
// To stay smooth on phones: positions are measured once, not while scrolling; only transform and opacity change; a value
// is written only when it's new; and nothing runs once a scene is off the screen or has come to rest.
(() => {
  // Nothing at the top says there's more below, so a hint appears when the page has rested there for a moment. It goes at
  // the first scroll, and comes back if they return to the top and stop. Reduce Motion gets it too, without the bobbing.
  const hint = document.querySelector('.hint');
  let idle = 0;
  const rest = () => {
    hint.classList.remove('in'); clearTimeout(idle);
    if (scrollY < 8) idle = setTimeout(() => hint.classList.add('in'), 1500);
  };
  addEventListener('scroll', rest, { passive: true }); rest();

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
  const span = (p, a, b) => clamp((p - a) / (b - a));      // 0…1 while p goes from a to b
  const move = (p, a, b) => ease(span(p, a, b));
  const px = (n) => `${n.toFixed(2)}px`;

  // Writes a style (or a data- attribute, or a drawing's attribute) only if it changed, and can take them all back.
  const written = new Map();
  const put = (el, key, value) => {
    let old = written.get(el); if (!old) written.set(el, old = {});
    if (old[key] === value) return;
    old[key] = value;
    if (key[0] === '@') el.setAttribute(key.slice(1), value);
    else if (key[0] !== '#') el.style[key] = value;
    else if (value === '') delete el.dataset[key.slice(1)]; else el.dataset[key.slice(1)] = value;
  };
  // Faded out but never removed: a part that has to be drawn afresh as it appears makes a phone skip frames.
  const show = (el, t) => put(el, 'opacity', +t.toFixed(3));
  const at = (el, transform) => put(el, 'transform', transform);

  let vw = 0, small = false, moving = false;

  // A caption fades in from below and out upwards.
  const caption = (el, p, [a, b, c, d]) => {
    const into = span(p, a, b), out = span(p, c, d);
    show(el, into * (1 - out));
    at(el, `translate3d(0,${px(26 * (1 - into) - 26 * out)},0)`);
  };

  // 1. The Cube tab's cube settles into a phone and lights up its sides; the phone turns, locks in and counts down;
  //    picking it up pauses it. HomeCube.swift, SessionView.swift.
  const turn = $('.turn'), T = {
    hero: $('.hero', turn), caps: $$('.caps .head', turn), actor: $('.actor', turn), phone: $('.phone', turn), home: $('.home', turn),
    cube: $('.show', turn), lean: $('.lean', turn), ring: $('.ring', turn), circle: $('.ring circle', turn),
    run: $('.run', turn), level: $('.level', turn), liquid: $('.liquid', turn), digits: $('.digits', turn), uses: $$('.digits use', turn),
    say: $('.say', turn),
  };
  const GLOW = { left: 'teal', right: 'purple' };
  let tilt = 0, tiltGoal = 0;                                // the pointer stands in for tilting the phone
  const drawTurn = (p) => {
    const into = move(p, .015, .15), lean = move(p, .33, .42) - move(p, .84, .93), angle = -90 * lean;
    const ring = span(p, .43, .54), on = span(p, .55, .58), focused = span(p, .58, .82), paused = p > .84 && lean < .6;
    const { U, E, V } = T;

    caption(T.hero, p, [-1, 0, .02, .08]);
    caption(T.caps[0], p, [.1, .13, .315, .335]);
    caption(T.caps[1], p, [.335, .355, .545, .565]);
    caption(T.caps[2], p, [.565, .585, .82, .84]);
    caption(T.caps[3], p, [.84, .86, 2, 3]);

    // The side the phone rests on lights up. Before that, each one in turn.
    const side = on === 1 || lean > .85 ? 'left' : p < .14 || p > .305 ? '' : p < .195 ? 'left' : p < .25 ? 'right' : 'top';
    put(turn, '#side', side);
    put(turn, '#glow', GLOW[side] || 'orange');
    put(turn, '#lock', ring > 0 && on < 1 ? '1' : '');
    put(turn, '#paused', paused ? '1' : '');

    // On its side the phone has to fit the width of the window.
    const scale = mix(1, Math.min(1.12, vw * .92 / (902 * U)), lean);
    at(T.actor, `translate3d(0,${px(small ? -7 * V * lean : 0)},0) rotate(${angle.toFixed(2)}deg) scale(${scale.toFixed(4)})`);
    show(T.phone, span(p, .05, .14));
    at(T.phone, `scale(${mix(1.45, 1, into).toFixed(4)})`);
    show(T.home, span(p, .1, .15) * (on < 1 ? 1 : 0));

    at(T.cube, `scale(${mix(1, 128 * U / E, into).toFixed(4)})`);
    show(T.cube, 1 - on);
    // The pointer's tilt is gone before the cube starts to shrink, so on its way into the phone it only gets smaller.
    if (on < 1) at(T.lean, `perspective(${px(2 * E)}) rotateX(6deg) rotateY(${(14 * tilt * (1 - span(p, 0, .03))).toFixed(2)}deg)`);
    put(T.ring, 'opacity', ring > 0 ? 1 : 0);
    put(T.circle, 'strokeDashoffset', (1 - ring).toFixed(4));
    put(T.circle, 'strokeWidth', (3 + 7 * ring).toFixed(2));

    show(T.run, on);
    at(T.run, `scale(${mix(1.04, 1, on).toFixed(4)})`);
    if (!on) return;
    // The color behaves like liquid: it stays level with the ground while the phone turns around it.
    const r = Math.abs(angle) * Math.PI / 180, tall = (Math.cos(r) * 874 + Math.sin(r) * 402) * U;
    at(T.level, `rotate(${(-angle).toFixed(2)}deg)`);
    at(T.liquid, `translate3d(0,${px(tall / 2 - mix(.01, .66, focused) * tall)},0)`);
    at(T.digits, `scale(${mix(.64, 1, lean).toFixed(4)})`);
    at(T.say, `translate3d(0,${px(mix(66, 104, lean) * U)},0)`);
    const left = Math.round(mix(45 * 60, 15 * 60 + 18, focused)), m = Math.floor(left / 60), s = left % 60;
    [m / 10 | 0, m % 10, 'c', s / 10 | 0, s % 10].forEach((d, i) => put(T.uses[i], '@href', `#d${d}`));
  };

  // 2. Apps circle the open cube, drop in, and the lid shuts on them. HookPage in IntroPages.swift, LockBox.swift.
  const locked = $('.locked'), L = {
    caps: $$('.caps .head', locked), box: $('.box', locked), give: $('.give', locked), hollow: $('.hollow', locked),
    lid: $('.lid', locked), slab: $('.slab', locked), shade: $('.shade', locked), apps: $$('.app', locked),
  };
  // The lid is played, not scrubbed: it opens and shuts at the app's speed when the scroll reaches its moment. A fast
  // scroll hurries it along, so it's never still open or shut when the next thing happens.
  const curve = (x1, y1, x2, y2) => (x) => {
    let a = 0, b = 1, t = x;
    const f = (u, p, q) => 3 * (1 - u) * (1 - u) * u * p + 3 * (1 - u) * u * u * q + u * u * u;
    for (let i = 0; i < 14; i++) { t = (a + b) / 2; if (f(t, x1, x2) < x) a = t; else b = t; }
    return f(t, y1, y2);
  };
  const OPENING = curve(.42, 0, .3, 1.14), CLOSING = curve(.45, 0, .7, 1);
  const lid = { open: 0, from: 0, to: 0, time: 0, length: 0, give: 0 };
  const drawLid = () => {
    const { E } = L, open = lid.open, THICK = .11, peak = .24;
    const lift = peak * smooth(open / .35) - (peak - THICK) * smooth((open - .55) / .45);
    const slide = .55 * (smooth((open - .12) / .88) + Math.max(0, open - 1));
    at(L.lid, `translate3d(${px(slide * E * .866)},${px(-(slide / 2 + lift) * E)},0) rotate(${(-4 * Math.sin(Math.PI * smooth(open))).toFixed(2)}deg)`);
    at(L.slab, `translateY(${px(-(THICK - Math.min(THICK, lift)) * E)})`);
    put(L.shade, 'opacity', Math.min(1, Math.max(0, lift / THICK)).toFixed(2));
    put(L.hollow, 'opacity', clamp(open * 12).toFixed(2));
    put(locked, '#open', open > .02 ? '1' : '');
    // The cube gives a little as the lid comes loose, and again as it lands.
    const loose = open > .03;
    if (loose !== lid.loose && lid.loose !== undefined) lid.give = 430;
    lid.loose = loose;
  };
  const stepLid = (p, dt) => {
    const to = p > .05 && p < .68 ? 1 : 0;
    if (to !== lid.to) { lid.from = lid.open; lid.to = to; lid.time = 0; lid.length = to ? 950 : 650; }
    if (lid.give > 0) {
      lid.give = Math.max(0, lid.give - dt);
      const t = 430 - lid.give, squash = lid.give && .035 * (t < 80 ? t / 80 : Math.exp((80 - t) / 90) * Math.cos((t - 80) / 48));
      at(L.give, `scale(${(1 + squash).toFixed(4)},${(1 - squash).toFixed(4)})`);
    }
    if (!lid.length) return;
    lid.time += dt;
    const x = Math.max(clamp(lid.time / lid.length), to ? span(p, .05, .33) : p > .5 ? span(p, .68, .8) : span(-p, -.05, 0));
    lid.open = mix(lid.from, lid.to, (lid.to ? OPENING : CLOSING)(x));
    if (x === 1) { lid.open = lid.to; lid.length = 0; }
    drawLid();
  };
  let clock = 0;
  const drawApps = (p) => {
    const { E } = L, t = clock / 1000;
    L.apps.forEach((app, i) => {
      const drop = smooth(span(p, .34 + i * .065, .45 + i * .065)), angle = i / 4 * 2 * Math.PI + t * .45 + p * 2;
      const x = 1.56 * Math.cos(angle), y = -1.44 + .41 * Math.sin(angle) + .077 * Math.sin(t * 2 + i);
      show(app, 1 - smooth((drop - .8) / .2));
      at(app, `translate3d(${px(mix(x, -.2, drop) * E)},${px(mix(y, -.33, drop) * E)},0) rotate(${(8 * Math.sin(t * 1.6 + i) * (1 - drop)).toFixed(2)}deg) scale(${(1 - .62 * drop).toFixed(3)})`);
    });
  };
  const drawLocked = (p) => {
    caption(L.caps[0], p, [-1, 0, .29, .315]);
    caption(L.caps[1], p, [.315, .34, .665, .69]);
    caption(L.caps[2], p, [.69, .715, 2, 3]);
    put(locked, '#glow', p > .05 && p < .68 ? 'purple' : 'orange');
    drawApps(p);
  };

  // 3. Smaller moments that play as their part of the page scrolls into view.
  const card = $('.insight'), today = $('.line', card), dot = $('.dot', card), mins = $('.big', card), less = $('.less', card);
  const steps = 60, length = today.getTotalLength(), points = Array.from({ length: steps + 1 }, (_, i) => today.getPointAtLength(length * i / steps));
  let shown = 117;
  const drawCard = (p) => {
    const t = ease(p), k = Math.min(steps - 1, Math.floor(t * steps)), f = t * steps - k, m = Math.round(117 * t);
    put(today, 'strokeDasharray', '1 1');
    put(today, 'strokeDashoffset', (1 - t).toFixed(4));
    put(dot, '@transform', `translate(${mix(points[k].x, points[k + 1].x, f).toFixed(1)} ${mix(points[k].y, points[k + 1].y, f).toFixed(1)})`);
    if (m !== shown) { shown = m; mins.innerHTML = `${Math.floor(m / 60)}<small>h</small>${m % 60}<small>m</small>`; }
    put(less, 'opacity', span(p, .8, 1).toFixed(2));
  };
  const days = $$('.days b');
  const drawDays = (p) => days.forEach((d, i) => {
    const t = ease(span(p, i * .11, i * .11 + .3));
    at(d, `scale(${mix(.4, 1, t).toFixed(3)})`); put(d, 'opacity', t.toFixed(3));
  });
  const line = $('.promise p');
  line.innerHTML = line.textContent.trim().split(/\s+/).map((w) => `<span>${w}</span>`).join(' ');
  const words = [...line.children];
  const drawLine = (p) => words.forEach((w, i) => put(w, 'opacity', mix(.16, 1, span(p * (words.length + 3), i, i + 3)).toFixed(2)));

  // `pin`: a pinned scene. Otherwise something passing up through the window, from one height to another.
  const parts = [
    { el: turn, pin: true, draw: drawTurn }, { el: locked, pin: true, draw: drawLocked },
    { el: card, from: .85, to: .25, draw: drawCard }, { el: $('.streak'), from: .85, to: .3, draw: drawDays },
    { el: line, from: .85, to: .3, draw: drawLine },
  ];
  const [turning, locking] = parts;
  let tall = 0, stage = 0;
  const goal = (part, y) => part.pin ? clamp((y - part.top) / (part.height - stage)) : clamp((tall * part.from - (part.top - y)) / (tall * (part.from - part.to)));

  // Follow the scroll position softly, and stop when there's nothing left to move.
  const follow = matchMedia('(pointer: coarse)').matches ? 45 : 90;
  let running = false, last = 0;
  const frame = (now) => {
    if (!moving) { running = false; return; }
    const dt = Math.min(100, Math.max(0, now - last)), y = scrollY; last = now;
    let busy = false;
    for (const part of parts) {
      const near = y + tall > part.top - 100 && y < part.top + part.height + 100;
      if (part.pin && near !== part.on) { part.on = near; part.el.classList.toggle('on', near); }
      const end = goal(part, y), before = part.now ?? end;
      part.now = !near || Math.abs(end - before) < .0002 ? end : mix(before, end, 1 - Math.exp(-dt / follow));
      if (part.now !== before || part.stale) { part.draw(part.now); part.stale = false; }
      if (part.now !== end) busy = true;
    }
    if (turning.on && turning.now < .15 && Math.abs(tiltGoal - tilt) > .002) {
      tilt = mix(tilt, tiltGoal, 1 - Math.exp(-dt / 160)); drawTurn(turning.now); busy = true;
    }
    if (locking.on) {
      stepLid(locking.now, dt);
      if (lid.length || lid.give) busy = true;
      if (locking.now < .66) { clock += dt; drawApps(locking.now); busy = true; }  // the apps keep circling
    }
    if (busy) requestAnimationFrame(frame); else running = false;
  };
  const wake = () => { if (!running && moving) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

  const measure = () => {
    const still = innerHeight < 520;
    if (still === moving) {
      moving = !still;
      root.classList.toggle('motion', moving);
      if (still) for (const [el, old] of written) {          // back to the still page
        for (const key in old) if (key[0] === '#') delete el.dataset[key.slice(1)]; else if (key[0] !== '@') el.style[key] = '';
        written.delete(el);
      }
    }
    if (still) return;
    vw = root.clientWidth; small = vw <= 760; tall = innerHeight; stage = $('.stage').offsetHeight;
    T.U = T.phone.offsetHeight / 902; T.E = $('.cube', turn).offsetHeight / 2; L.E = L.box.offsetHeight / 2;
    T.V = T.actor.offsetTop / (small ? 62 : 61);
    for (const part of parts) {
      const r = part.el.getBoundingClientRect();
      part.top = r.top + scrollY; part.height = r.height; part.stale = true;
    }
    drawLid(); wake();
  };
  addEventListener('scroll', wake, { passive: true });
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { tiltGoal = e.clientX / innerWidth * 2 - 1; if (turning.on && turning.now < .15) wake(); }, { passive: true });
  // Only a change that moves things counts; a phone browser's bars sliding away doesn't.
  let size = '';
  const resized = () => { const now = `${innerWidth} ${innerHeight < 520} ${document.body.offsetHeight} ${$('.stage').offsetHeight}`; if (now !== size) { size = now; measure(); } else tall = innerHeight; };
  addEventListener('resize', resized);
  if (window.ResizeObserver) new ResizeObserver(resized).observe(document.body); else resized();
})();
