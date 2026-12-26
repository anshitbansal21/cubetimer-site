// Scroll animations for the home page. Everything is a function of how far each scene has been scrolled,
// so it plays forwards and backwards. Nothing here runs with Reduce Motion on, or in a very short window.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || innerHeight < 520) return;
  const root = document.documentElement;
  root.classList.add('motion');

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const span = (p, a, b) => clamp((p - a) / (b - a));      // 0…1 while p goes from a to b
  const move = (p, a, b) => ease(span(p, a, b));
  const rgb = (a, b, t) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join()})`;
  const ORANGE = [255, 107, 53], TEAL = [46, 196, 182], GREY = [96, 98, 112];

  let vw, vh;

  // A caption fades in from below and out upwards.
  const caption = (el, p, [a, b, c, d]) => {
    const t = span(p, a, b) * (1 - span(p, c, d));
    el.style.opacity = t;
    el.style.visibility = t > 0 ? 'visible' : 'hidden';
    el.style.transform = `translateY(${mix(26, 0, span(p, a, b)) - 26 * span(p, c, d)}px)`;
  };
  const glow = (el, color, opacity) => {
    el.style.background = `radial-gradient(closest-side, ${color}, transparent)`;
    el.style.opacity = opacity;
  };

  // 1. The cube shrinks into a phone, the phone turns, the timer runs, and picking it up pauses it.
  const turn = $('.turn'), T = {
    hero: $('.hero', turn), caps: $$('.caps .head', turn), glow: $('.glow', turn), actor: $('.actor', turn),
    cube: $('.cube', turn), fade: $('.fade', turn), faces: $$('.f-top, .f-front', turn), phone: $('.phone', turn), home: $('.home', turn),
    run: $('.run', turn), fill: $('.fill', turn), time: $('.time', turn), clock: $('.time span', turn), note: $('.time small', turn),
  };
  let intro = 0;
  const drawTurn = (p) => {
    const small = vw < 760;
    const into = move(p, .02, .2), lean = move(p, .35, .47) - move(p, .75, .86), on = span(p, .46, .5);
    const focused = span(p, .5, .75), paused = span(p, .77, .84), angle = -90 * lean;
    const H = T.phone.offsetHeight, W = T.phone.offsetWidth, C = T.faces[0].offsetWidth;

    caption(T.hero, p, [-1, 0, .04, .12]);
    caption(T.caps[0], p, [.18, .22, .3, .34]);
    caption(T.caps[1], p, [.35, .39, .46, .5]);
    caption(T.caps[2], p, [.52, .56, .7, .74]);
    caption(T.caps[3], p, [.79, .84, 2, 3]);

    // On its side the phone has to fit the width of the window.
    const scale = mix(1, Math.min(1.12, vw * .9 / H), lean);
    T.actor.style.transform = `rotate(${angle}deg) scale(${scale})`;
    T.phone.style.opacity = span(p, .08, .19);
    T.phone.style.transform = `scale(${mix(1.5, 1, into)})`;

    const size = mix(small ? .92 : 1, W * .34 / C, into);
    T.cube.style.transform = `translateY(${mix(0, -H * .02, into)}px) scale3d(${size},${size},${size}) rotateX(-35.26deg) rotateY(${45 + 360 * into - 200 * (1 - intro)}deg)`;
    T.fade.style.opacity = intro * (1 - on);
    T.fade.style.visibility = on < 1 ? 'visible' : 'hidden';
    T.faces.forEach((f) => { f.style.filter = `brightness(${1 - .6 * lean * (p < .6 ? 1 : 0)})`; });
    T.home.style.opacity = span(p, .15, .2) * (1 - on);

    // The colour behaves like liquid: it stays level with the ground while the phone turns around it.
    const r = Math.abs(angle) * Math.PI / 180, tall = Math.cos(r) * H + Math.sin(r) * W, level = mix(.02, .66, focused);
    const box = H * 1.3;
    T.run.style.opacity = on;
    T.run.style.transform = `rotate(${-angle}deg)`;
    T.fill.style.transform = `translateY(${box / 2 + tall / 2 - level * tall}px)`;
    T.fill.style.filter = `saturate(${1 - .75 * paused}) brightness(${1 - .45 * paused})`;
    const left = Math.round(mix(45 * 60, 15 * 60 + 18, focused));
    const text = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    if (T.clock.textContent !== text) T.clock.textContent = text;
    T.time.style.transform = `scale(${mix(.62, 1, lean)})`;
    T.clock.style.opacity = 1 - .35 * paused;
    T.note.style.opacity = paused;

    const teal = span(p, .4, .52);
    glow(T.glow, paused ? rgb(TEAL, GREY, paused) : rgb(ORANGE, TEAL, teal), mix(.3, .42, teal) - .2 * paused);
  };

  // 2. The lid slides off, the apps drop in, the lid closes and locks.
  const locked = $('.locked'), L = {
    caps: $$('.caps .head', locked), glow: $('.glow', locked), box: $('.box', locked), lid: $('.lid', locked), top: $('.lid .i-top', locked),
    apps: $$('.app', locked), shackle: $('.shackle', locked), pad: $('.pad', locked),
  };
  const SPOTS = [[-1.05, .1], [-.62, -.62], [-.06, -.92], [.8, -.84], [1.08, .2]];
  const drawLocked = (p) => {
    const e = L.box.offsetHeight / 2, wide = Math.min(e * 1.9, vw * .39);
    const open = move(p, .06, .22), shut = move(p, .66, .78), off = open - shut;
    caption(L.caps[0], p, [-1, 0, .24, .3]);
    caption(L.caps[1], p, [.32, .38, .62, .67]);
    caption(L.caps[2], p, [.74, .8, 2, 3]);
    // Straight up until it clears the walls, then aside. Its edge only shows above them, as in the app.
    const lift = ease(span(off, 0, .4)) * .22, slide = ease(span(off, .25, 1));
    L.lid.style.transform = `translate(${slide * e * .62}px, ${-(lift + slide * .28) * e}px) rotate(${slide * 13}deg)`;
    L.top.style.setProperty('--t', `${Math.min(.1, lift) * e / 5}px`);
    L.apps.forEach((app, i) => {
      const drop = span(p, .34 + i * .05, .46 + i * .05), [x, y] = SPOTS[i];
      const across = ease(clamp(drop * 1.7)), down = drop * drop;
      app.style.opacity = span(p, .05 + i * .02, .12 + i * .02) * (drop < 1 ? 1 : 0);
      app.style.transform = `translate(${x * wide * (1 - across)}px, ${mix(y * e, e * .75, down) - Math.sin(across * Math.PI) * e * .25 * Math.abs(x) + Math.sin(p * 26 + i * 1.7) * 7 * (1 - drop)}px) rotate(${x * 14 * (1 - across)}deg) scale(${mix(1, .8, drop)})`;
    });
    const click = move(p, .77, .82), pop = Math.sin(span(p, .77, .86) * Math.PI);
    L.shackle.style.transform = `translateY(${mix(-3.4, 0, click)}px)`;
    L.pad.style.transform = `scale(${1 + pop * .22})`;
    L.box.style.transform = `translateY(${pop * 5}px)`;
    glow(L.glow, rgb([155, 93, 229], ORANGE, shut), .24 + .1 * shut + .1 * pop);
  };

  // 3. Smaller moments that play as their part of the page scrolls into view.
  const card = $('.insight'), today = $('.today', card), usual = $('.usual', card), dot = $('.dot', card), mins = $('.big', card), less = $('.less', card);
  const length = today.getTotalLength();
  usual.style.strokeDasharray = today.style.strokeDasharray = 1;
  const drawCard = (p) => {
    const t = ease(p), at = today.getPointAtLength(length * t), m = Math.round(117 * t);
    today.style.strokeDashoffset = usual.style.strokeDashoffset = 1 - t;
    dot.setAttribute('cx', at.x); dot.setAttribute('cy', at.y);
    mins.innerHTML = `${Math.floor(m / 60)}<small>h</small>${m % 60}<small>m</small>`;
    less.style.opacity = span(p, .8, 1);
  };
  const days = $$('.days i');
  const drawDays = (p) => days.forEach((d, i) => {
    const t = ease(span(p, i * .11, i * .11 + .3));
    d.style.transform = `scale(${mix(.55, 1, t)})`; d.style.filter = `saturate(${t})`; d.style.opacity = mix(.25, 1, t);
  });
  const line = $('.promise p');
  line.innerHTML = line.textContent.trim().split(/\s+/).map((w) => `<span>${w}</span>`).join(' ');
  const words = [...line.children];
  const drawLine = (p) => words.forEach((w, i) => { w.style.opacity = mix(.16, 1, span(p * (words.length + 3), i, i + 3)); });

  // Progress of a pinned scene, and of something passing up through the window.
  const pinned = (el) => () => { const r = el.getBoundingClientRect(); return clamp(-r.top / (r.height - vh)); };
  const passing = (el, from, to) => () => clamp((vh * from - el.getBoundingClientRect().top) / (vh * (from - to)));
  const parts = [
    { read: pinned(turn), draw: drawTurn }, { read: pinned(locked), draw: drawLocked },
    { read: passing(card, .85, .25), draw: drawCard }, { read: passing($('.streak'), .85, .3), draw: drawDays },
    { read: passing(line, .85, .3), draw: drawLine },
  ];

  // Follow the scroll position softly, and stop when there's nothing left to move.
  let running = false, last = 0;
  const frame = (now) => {
    const since = now - last, dt = Math.min(100, since); last = now;
    let busy = false;
    if (intro < 1) { introTime += since; intro = 1 - Math.pow(1 - clamp(introTime / 1300), 3); parts[0].stale = busy = true; }
    for (const part of parts) {
      const goal = part.read(), before = part.now ?? goal;
      part.now = Math.abs(goal - before) < .0002 ? goal : mix(before, goal, 1 - Math.exp(-dt / 90));
      if (part.now !== before || part.stale) { part.draw(part.now); part.stale = false; }
      if (part.now !== goal) busy = true;
    }
    if (busy) requestAnimationFrame(frame); else running = false;
  };
  let introTime = 0;
  const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  const measure = () => {
    vw = root.clientWidth; vh = $('.stage').offsetHeight;
    parts.forEach((part) => { part.stale = true; }); wake();
  };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', measure);
  measure();
})();
