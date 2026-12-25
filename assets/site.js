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
    playWhenSeen($('#hills'), 'hills-wide', 'hills-tall');
    playWhenSeen($('#steam'), 'steam', 'steam');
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

  /* The glass: rendered frames drawn to one canvas, coarse frames first */
  const cv = $('#glass'), cx = cv.getContext('2d'), LAST = 159, step = phone ? 2 : 1;
  const dir = 'assets/glass/' + (phone ? 's' : 'l') + '/';
  const imgs = [], glass = { f: 0 };
  let shown = -1, want = 0;
  cv.width = phone ? 600 : 900; cv.height = phone ? 720 : 1080;
  const nearest = n => { for (let d = 0; d <= LAST; d++) { if (imgs[n - d]) return n - d; if (imgs[n + d]) return n + d; } return -1; };
  const draw = () => {
    const n = nearest(Math.round(want / step) * step);
    if (n < 0 || n === shown) return;
    shown = n; cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(imgs[n], 0, 0, cv.width, cv.height);
  };
  const order = [];
  for (const s of [16, 8, 4, 2, 1]) for (let i = 0; i <= LAST; i += s) if (i % step === 0 && !order.includes(i)) order.push(i);
  let next = 0;
  const load = () => {
    if (next >= order.length) return;
    const n = order[next++], im = new Image();
    im.src = dir + String(n).padStart(3, '0') + '.webp';
    im.decode().then(() => { imgs[n] = im; shown === -1 || Math.abs(n - want) < Math.abs(shown - want) ? draw() : 0; }).catch(() => {}).finally(load);
  };
  for (let i = 0; i < 6; i++) load();

  /* Scene 1: hills, black tea, milk, chai. One timeline, 100 units long. */
  const X = phone ? { a: '20vw', b: '20vw', c: '18vw', d: '0vw' } : { a: '20vw', b: '20vw', c: '-22vw', d: innerWidth < 1240 ? '-27vw' : '-22vw' };
  /* on phones the splash shrinks until it clears the button above it */
  const chaiScale = () => {
    if (!phone) return 1;
    const b = $('#milk-chai .buy'), floor = $('.stage').offsetHeight;
    return Math.max(.36, Math.min(.62, (floor * .935 - b.offsetTop - b.offsetHeight + 26) / (cv.offsetHeight * .82)));
  };
  const lift = phone ? 26 : 46;
  const beatIn = (tl, el, at) => {
    const kids = [...$(el).children].filter(k => !k.matches('.still'));
    tl.set(el, { autoAlpha: 1 }, at)
      .fromTo(kids[0], { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 3.4, ease: 'power3.out' }, at)
      .fromTo(kids.slice(1), { y: lift, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 2.6, ease: 'power2.out', stagger: .35 }, at + 1);
  };
  const beatOut = (tl, el, at) => tl.to(el, { y: -90, autoAlpha: 0, duration: 3, ease: 'power2.in' }, at);
  const frames = (tl, from, to, at, len, ease = 'none') =>
    tl.fromTo(glass, { f: from }, { f: to, duration: len, ease, immediateRender: false }, at);

  const brew = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '#brew', start: 'top top', end: 'bottom bottom', scrub: phone ? .35 : .6 },
    onUpdate: () => { want = glass.f; draw(); }
  });
  gsap.set(['.pour-tea', '.pour-chai'], { y: 0 });
  gsap.set(cv, { xPercent: -50, x: X.a, scale: phone ? .8 : 1 });
  beatOut(brew, '.hero', 5);
  brew.to('#hills', { scale: 1.14, duration: 32 }, 0);
  frames(brew, 0, 22, 2, 12);
  beatIn(brew, '.start', 9);
  frames(brew, 22, 82, 14, 24);
  brew.fromTo('.pour-tea', { yPercent: 125 }, { yPercent: 0, duration: 21, ease: 'power1.inOut' }, 14)
      .fromTo('.wave', { xPercent: 0 }, { xPercent: -50, duration: 21 }, 14);
  beatOut(brew, '.start', 26);
  beatIn(brew, '.black', 30);
  frames(brew, 82, 88, 38, 12);
  beatOut(brew, '.black', 48);
  brew.to(cv, { x: X.c, duration: 8, ease: 'power2.inOut' }, 48);
  frames(brew, 88, 122, 54, 18);
  beatIn(brew, '.milk', 55);
  brew.fromTo('.pour-chai', { yPercent: -145 }, { yPercent: 0, duration: 17, ease: 'power2.in' }, 55);
  beatOut(brew, '.milk', 68);
  brew.to(cv, { x: X.d, scale: chaiScale(), duration: 5, ease: 'power2.inOut' }, 69);
  frames(brew, 122, 159, 73, 15, 'power1.out');
  beatIn(brew, '.chai', 76);
  $$('.flyers img').forEach(im => {
    const z = +im.dataset.z, r = parseFloat(im.style.getPropertyValue('--r'));
    brew.fromTo(im, { y: 60 * z + 'vh', opacity: 0, rotation: r - 40 * z }, { y: 0, opacity: 1, rotation: r, duration: 13, ease: 'power2.out' }, 73)
        .to(im, { y: -9 * z + 'vh', rotation: r + 12 * z, duration: 14 }, 86);
  });
  brew.to({}, { duration: 1 }, 99);

  const jump = { black: 42, chai: 91 };
  const brewY = k => { const st = brew.scrollTrigger; return st.start + (st.end - st.start) * jump[k] / 100; };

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
      const size = () => { $('#trade').style.height = innerHeight + dist() + 'px'; };
      size();
      ScrollTrigger.addEventListener('refreshInit', size);
      const slide = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '#trade', start: 'top top', end: 'bottom bottom', scrub: .5, invalidateOnRefresh: true } });
      $$('.room img').forEach(im => gsap.fromTo(im, { xPercent: -13 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: im.closest('.room'), containerAnimation: slide, start: 'left right', end: 'right left', scrub: true } }));
      return () => { $('#trade').style.height = ''; ScrollTrigger.removeEventListener('refreshInit', size); };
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
      if (!fog) fog = VANTA.FOG({ el: '#fog', mouseControls: !phone, touchControls: false, gyroControls: false, highlightColor: 0xd9b95c, midtoneColor: 0x2f6b3f, lowlightColor: 0x14382a, baseColor: 0x0e2118, blurFactor: .62, speed: 1.1, zoom: .7, scale: phone ? 6 : 3, scaleMobile: 6 });
    } catch (e) { /* plain green background stays */ }
  }, { rootMargin: '30% 0px' }).observe($('#enquiry'));

  /* Navigation */
  const nav = $('#nav');
  ScrollTrigger.create({
    start: 0, end: 'max', onUpdate: s => {
      const past = s.scroll() > brew.scrollTrigger.end - 10;
      nav.classList.toggle('solid', past);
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
