(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const motion = document.documentElement.classList.contains('motion') && window.gsap && window.ScrollTrigger;
  if (!motion) document.documentElement.classList.remove('motion');
  const phone = matchMedia('(max-width: 860px)').matches;
  const saveData = navigator.connection && navigator.connection.saveData;

  /* Enquiry form: opens WhatsApp with the details filled in */
  const form = $('#form'), val = id => $('#' + id).value.trim();
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = ['Trade enquiry - Leafistry', 'Name: ' + val('nm'), 'Business: ' + val('bz') + ' (' + val('ty') + ')',
      'Blend: ' + val('pr'), 'Monthly qty: ' + (val('qt') || '-') + ' kg', 'City: ' + (val('ct') || '-'), 'Message: ' + (val('ms') || '-')].join('\n');
    const url = 'https://wa.me/917676271009?text=' + encodeURIComponent(text);
    $('#sentlink').href = url; $('#sent').hidden = false;
    window.open(url, '_blank', 'noopener');
  });
  $$('[data-prod]').forEach(a => a.addEventListener('click', () => { $('#pr').value = a.dataset.prod; }));
  $$('[data-type]').forEach(a => a.addEventListener('click', () => { $('#ty').value = a.dataset.type; }));

  /* Background videos: load near the viewport, play only while visible */
  const src = (v, wide, tall) => { if (!v.src) v.src = 'assets/video/' + (phone ? tall : wide) + '.mp4'; };
  const playWhenSeen = (v, wide, tall) => new IntersectionObserver(([en]) => {
    if (en.isIntersecting) { src(v, wide, tall); v.play().catch(() => {}); } else if (v.src) v.pause();
  }, { rootMargin: '15% 0px' }).observe(v);
  if (motion && !saveData) {
    playWhenSeen($('#pourvid'), 'pour', 'pour');
  }

  /* WhatsApp button steps aside for the form and the ingredient column */
  const covered = new Set();
  const aside = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? covered.add(e.target) : covered.delete(e.target));
    $('#wa').classList.toggle('away', covered.size > 0);
  }, { rootMargin: '0px 0px -12% 0px' });
  aside.observe($('#enquiry')); aside.observe($('.mix'));

  if (!motion) { $('#nav').classList.add('solid'); return; }

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* Lenis: smooth wheel on desktop, native touch on phones */
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: .11, wheelMultiplier: .95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const go = y => lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo(0, y);

  /* Rendered frames drawn to a canvas. Coarse frames load first, the rest fill in. */
  const sequence = (cv, dir, last, step, w, h, first) => {
    const cx = cv.getContext('2d'), imgs = [], order = [first];
    let shown = -1, want = first, next = 0;
    cv.width = w; cv.height = h;
    const nearest = n => { for (let d = 0; d <= last; d++) { if (imgs[n - d]) return n - d; if (imgs[n + d]) return n + d; } return -1; };
    const draw = () => {
      const n = nearest(Math.min(last, Math.round(want / step) * step));
      if (n < 0 || n === shown) return;
      shown = n; cx.clearRect(0, 0, w, h); cx.drawImage(imgs[n], 0, 0, w, h);
    };
    for (const s of [16, 8, 4, 2, 1]) for (let i = 0; i <= last; i += s) if (i % step === 0 && !order.includes(i)) order.push(i);
    const load = () => {
      if (next >= order.length) return;
      const n = order[next++], im = new Image();
      im.src = dir + String(n).padStart(3, '0') + '.webp';
      im.decode().then(() => { imgs[n] = im; if (shown < 0 || Math.abs(n - want) < Math.abs(shown - want)) draw(); }).catch(() => {}).finally(load);
    };
    for (let i = 0; i < 4; i++) load();
    return n => { want = n; draw(); };
  };
  const size = phone ? 's/' : 'l/', FULL = 122, SPLASH = 46;
  const cup = $('.cup'), glass = { f: FULL }, milk = { f: SPLASH };
  const showGlass = phone ? sequence($('#glass'), 'assets/glass/s/', FULL, 2, 600, 720, FULL) : sequence($('#glass'), 'assets/glass/l/', FULL, 1, 900, 1080, FULL);
  const showMilk = phone ? sequence($('#splash'), 'assets/splash/s/', SPLASH, 2, 900, 744, SPLASH) : sequence($('#splash'), 'assets/splash/l/', SPLASH, 1, 1500, 1240, SPLASH);

  /* Scene 1: one timeline from the first splash to the last. */
  const X = phone ? { hero: '0vw', brew: '20vw', chai: '0vw' } : innerWidth < 1240 ? { hero: '23vw', brew: '21vw', chai: '-24vw' } : { hero: '25.5vw', brew: '20vw', chai: '-23.5vw' };
  /* on phones the glass shrinks until the milk clears the button above it */
  const fit = el => {
    if (!phone) return innerWidth < 1240 ? .8 : 1;
    const b = $(el), H = $('.stage').offsetHeight;
    return Math.max(.4, Math.min(.74, (H * .86 - b.offsetTop - b.offsetHeight) / (cup.offsetHeight * .56)));
  };
  const lift = phone ? 26 : 46;
  const beatIn = (tl, el, at) => {
    const kids = [...$(el).children].filter(k => !k.matches('.still'));
    tl.set(el, { autoAlpha: 1 }, at)
      .fromTo(kids[0], { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 3.4, ease: 'power3.out' }, at)
      .fromTo(kids.slice(1), { y: lift, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 2.6, ease: 'power2.out', stagger: .35 }, at + 1);
  };
  const beatOut = (tl, el, at) => tl.to(el, { y: -90, autoAlpha: 0, duration: 3, ease: 'power2.in' }, at);
  const play = (tl, seq, from, to, at, len, ease = 'none') =>
    tl.fromTo(seq, { f: from }, { f: to, duration: len, ease, immediateRender: false }, at);

  let intro = null;
  const brew = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '#brew', start: 'top top', end: 'bottom bottom', scrub: phone ? .35 : .6 },
    onUpdate: () => { if (intro) { intro.kill(); intro = null; } showGlass(glass.f); showMilk(milk.f); $('#nav').classList.toggle('on-tea', brew.time() > 45); }
  });
  gsap.set(cup, { xPercent: -50, x: X.hero, scale: fit('.hero .acts') });
  gsap.set(['.pour-tea', '.pour-chai'], { y: 0 });

  beatOut(brew, '.hero', 3);
  play(brew, milk, SPLASH, 0, 2, 9, 'power1.in');
  brew.to('.flyers.first img', { y: '-180vh', rotation: 50, duration: 10, ease: 'power1.in' }, 1)
    .to(cup, { y: '112vh', duration: 6, ease: 'power2.in' }, 7)
    .set('#splash', { autoAlpha: 0 }, 13)
    .set(cup, { x: X.brew, scale: phone ? .8 : 1 }, 13);
  play(brew, glass, 0, 0, 13, .1);
  brew.to(cup, { y: '0vh', duration: 6, ease: 'power2.out' }, 13.4);
  beatIn(brew, '.start', 13.5);
  play(brew, glass, 0, 22, 16, 11);
  play(brew, glass, 22, 82, 27, 23);
  /* outer edge moves, inner silk moves back by the same amount, so only the colour changes */
  const uncover = (el, from, at, len, ease) => brew
    .fromTo(el, { yPercent: from }, { yPercent: 0, duration: len, ease }, at)
    .fromTo(el + ' .silk', { y: () => -from / 100 * $(el).offsetHeight }, { y: 0, duration: len, ease }, at);
  uncover('.pour-tea', 112, 27, 20, 'power1.inOut');
  beatOut(brew, '.start', 36);
  beatIn(brew, '.black', 42);
  play(brew, glass, 82, 88, 50, 12);
  beatOut(brew, '.black', 60);
  brew.to(cup, { x: phone ? X.brew : X.chai, duration: 8, ease: 'power2.inOut' }, 60);
  play(brew, glass, 88, FULL, 66, 19);
  beatIn(brew, '.milk', 67);
  uncover('.pour-chai', -112, 67, 18, 'power1.in');
  beatOut(brew, '.milk', 80);
  brew.to(cup, { x: X.chai, scale: fit('.chai .buy'), duration: 5, ease: 'power2.inOut' }, 81)
    .set('#splash', { autoAlpha: 1 }, 85);
  play(brew, milk, 0, SPLASH, 85, 17, 'power1.out');
  beatIn(brew, '.chai', 88);
  brew.to('.steam', { opacity: .85, duration: 8 }, 90).fromTo('.steam', { yPercent: 14, scaleX: .8 }, { yPercent: -5, scaleX: 1.1, duration: 24 }, 90);
  $$('.flyers.last img').forEach((im, i) => {
    const z = +im.dataset.z;
    brew.fromTo(im, { y: 60 * z + 'vh', opacity: 0, rotation: i ? -70 : 60 }, { y: 0, opacity: 1, rotation: i ? 0 : -10, duration: 13, ease: 'power2.out' }, 86)
      .to(im, { y: -8 * z + 'vh', rotation: i ? 22 : -34, duration: 15 }, 99);
  });
  brew.to({}, { duration: 1 }, 114);

  /* the first splash plays once by itself when the page opens at the top */
  if (scrollY < 10) {
    const m = { f: 6 };
    intro = gsap.to(m, { f: SPLASH, duration: 2, delay: .25, ease: 'power2.out', onUpdate: () => showMilk(m.f) });
  }

  const jump = { black: 54, chai: 106 };
  const brewY = k => { const st = brew.scrollTrigger; return st.start + (st.end - st.start) * jump[k] / 115; };

  /* Scene 2: the pouch turns to show its back while the mix stacks up */
  const pouch = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.pouch', start: 'top 60%', end: 'bottom bottom', scrub: .6 } });
  pouch.fromTo('#pack', { rotationY: -28, rotationZ: -7, yPercent: 26 }, { rotationY: 0, rotationZ: 0, yPercent: 0, duration: 24, ease: 'power2.out' }, 0)
    .fromTo('.m-card', { scaleY: 0 }, { scaleY: 1, duration: 7 }, 10)
    .fromTo('.m-leaf', { yPercent: 0, scaleY: 0 }, { scaleY: 1, duration: 7 }, 15)
    .fromTo('.m-gran', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 30, ease: 'power1.inOut' }, 20)
    .to('#pack', { rotationY: 180, duration: 34, ease: 'power2.inOut' }, 48)
    .to({}, { duration: 14 }, 86);

  /* Scene 3: the garden film is scrubbed by scroll inside a widening window */
  const gv = $('#garden'), seek = { p: 0 };
  let armed = false, target = 0;
  new IntersectionObserver(([en], ob) => {
    if (!en.isIntersecting || saveData) return;
    ob.disconnect();
    fetch('assets/video/garden-' + (phone ? 'tall' : 'wide') + '.mp4').then(r => r.blob()).then(b => {
      gv.src = URL.createObjectURL(b);
      gv.addEventListener('loadeddata', () => { armed = true; toFrame(); }, { once: true });
      gv.load();
      gv.play().then(() => gv.pause()).catch(() => {});
    }).catch(() => {});
  }, { rootMargin: '150% 0px' }).observe($('#story'));
  const toFrame = () => {
    if (!armed || gv.seeking) return;
    const t = target * (gv.duration - .06);
    if (Math.abs(gv.currentTime - t) > .02) gv.currentTime = t;
  };
  gv.addEventListener('seeked', toFrame);
  const hills = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.hills', start: 'top 85%', end: 'bottom bottom', scrub: .5 },
    onUpdate: () => { target = seek.p; toFrame(); }
  });
  hills.fromTo('.window', { clipPath: phone ? 'inset(16% 8% 16% 8% round 50vw)' : 'inset(14% 30% 14% 30% round 50vw)' }, { clipPath: 'inset(0% 0% 0% 0% round 0vw)', duration: 24, ease: 'power2.inOut' }, 0)
    .to(seek, { p: 1, duration: 92 }, 8);
  $$('[data-line]').forEach((l, i) => {
    const at = 18 + i * 20;
    hills.fromTo(l, { yPercent: -50, y: 90, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 6, ease: 'power2.out' }, at);
    if (i < 3) hills.to(l, { y: -90, autoAlpha: 0, duration: 5, ease: 'power2.in' }, at + 15);
  });

  /* Scene 4: rooms slide sideways on wide screens */
  ScrollTrigger.matchMedia({
    '(min-width: 861px)': () => {
      const track = $('#track'), dist = () => track.scrollWidth - innerWidth;
      const tall = () => { $('#trade').style.height = innerHeight + dist() + 'px'; };
      tall();
      ScrollTrigger.addEventListener('refreshInit', tall);
      const slide = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '#trade', start: 'top top', end: 'bottom bottom', scrub: .5, invalidateOnRefresh: true } });
      $$('.room img').forEach(im => gsap.fromTo(im, { xPercent: -13 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: im.closest('.room'), containerAnimation: slide, start: 'left right', end: 'right left', scrub: true } }));
      return () => { $('#trade').style.height = ''; ScrollTrigger.removeEventListener('refreshInit', tall); };
    }
  });
  /* keyboard focus inside the sideways track scrolls it into view */
  $$('.room').forEach(r => r.addEventListener('focus', () => {
    if (phone || !r.matches(':focus-visible')) return;
    $('.trade-stage').scrollLeft = 0;
    const st = $('#trade').getBoundingClientRect().top + scrollY;
    go(st + Math.max(0, r.offsetLeft - innerWidth * .2));
  }));

  /* Scene 5: the line is read word by word */
  const line = $('#sameline');
  line.setAttribute('aria-label', line.textContent);
  line.innerHTML = line.textContent.split(' ').map(w => '<span aria-hidden="true">' + w + '</span>').join(' ');
  gsap.fromTo(line.children, { opacity: .16 }, { opacity: 1, stagger: .5, ease: 'none', scrollTrigger: { trigger: line, start: 'top 82%', end: 'top 26%', scrub: .4 } });

  /* Scene 6: chai pours down through the four steps */
  const sp = $('#streampath');
  sp.setAttribute('pathLength', '1');
  gsap.fromTo(sp, { strokeDasharray: '0 2' }, { strokeDasharray: '1 2', ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 55%', end: 'bottom 75%', scrub: .5 } });
  $$('.flow li').forEach((li, i) => gsap.from(li, { x: phone ? 40 : (i % 2 ? 90 : -90), opacity: 0, ease: 'power2.out', scrollTrigger: { trigger: li, start: 'top 88%', end: 'top 58%', scrub: .4 } }));

  /* Vanta fog behind the enquiry form, only while it is near the screen */
  let fog = null;
  const add = s => new Promise((ok, no) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = no; document.head.append(e); });
  let libs = null;
  new IntersectionObserver(async ([en]) => {
    if (saveData) return;
    if (!en.isIntersecting) { if (fog) { fog.destroy(); fog = null; } return; }
    try {
      libs = libs || add('assets/vendor/three.min.js').then(() => add('assets/vendor/vanta.fog.min.js'));
      await libs;
      if (!fog) fog = VANTA.FOG({ el: '#fog', mouseControls: !phone, touchControls: false, gyroControls: false, highlightColor: 0xffffff, midtoneColor: 0xf0cf86, lowlightColor: 0xd9a34a, baseColor: 0xfbf0d8, blurFactor: .62, speed: 1.1, zoom: .7, scale: phone ? 6 : 3, scaleMobile: 6 });
    } catch (e) { /* plain cream background stays */ }
  }, { rootMargin: '30% 0px' }).observe($('#enquiry'));

  /* Navigation */
  const nav = $('#nav');
  ScrollTrigger.create({
    start: 0, end: 'max', onUpdate: s => {
      const past = s.scroll() > brew.scrollTrigger.end - 10;
      nav.classList.toggle('solid', past);
      if (past) nav.classList.remove('on-tea'); else nav.classList.toggle('on-tea', brew.time() > 45);
      nav.classList.toggle('away', past && s.direction === 1);
    }
  });
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href').slice(1), t = document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    const y = a.dataset.label ? brewY(a.dataset.label) : id === 'top' ? 0 : t.getBoundingClientRect().top + scrollY + (id === 'pouch' ? innerHeight * .35 : id === 'story' ? innerHeight * .8 : 0);
    go(y);
    if (!a.dataset.label) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
    history.replaceState(null, '', '#' + (id === 'top' ? '' : id));
  }));
  addEventListener('load', () => {
    ScrollTrigger.refresh();
    const k = { '#black-tea': 'black', '#milk-chai': 'chai' }[location.hash];
    if (k) scrollTo(0, brewY(k));
  });
})();
