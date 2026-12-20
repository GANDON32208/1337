(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // Scroll reveal
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });

  document.querySelectorAll('[data-stagger]').forEach((group) => {
    [...group.children].forEach((child, i) => {
      child.style.setProperty('--d', Math.min(i, 5) * 70 + 'ms');
    });
  });
  document.querySelectorAll('.reveal, .statement').forEach((el) => io.observe(el));

  // Nav material + opening-screen parallax
  const nav = document.getElementById('nav');
  const heroInner = document.querySelector('.hero-inner');
  const planet = document.querySelector('.planet');
  const shipWrap = document.querySelector('.ship-wrap');
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 40);
    if (reduce.matches) return;
    const p = Math.min(y / innerHeight, 1);
    heroInner.style.transform = `translate3d(0,${(p * 70).toFixed(1)}px,0)`;
    heroInner.style.opacity = Math.max(0, 1 - p * 1.15).toFixed(3);
    shipWrap.style.transform = `translate3d(0,${(-p * 140).toFixed(1)}px,0)`;
    shipWrap.style.opacity = Math.max(0, 1 - Math.max(0, p - .55) * 2.4).toFixed(3);
    planet.style.transform = `translate3d(0,${(76 - p * 10).toFixed(2)}%,0) scale(${(1 + p * 0.08).toFixed(3)})`;
  }

  addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });

  reduce.addEventListener?.('change', () => {
    heroInner.style.cssText = '';
    planet.style.cssText = '';
    shipWrap.style.cssText = '';
    onScroll();
  });
  onScroll();

  // Faction tabs
  const seg = document.getElementById('seg');
  const enemies = document.getElementById('enemies');
  const tabs = [...seg.querySelectorAll('[role="tab"]')];
  const panels = [...enemies.querySelectorAll('[role="tabpanel"]')];

  function moveThumb(tab) {
    const r = tab.getBoundingClientRect();
    const sr = seg.getBoundingClientRect();
    seg.style.setProperty('--x', r.left - sr.left - seg.clientLeft + 'px');
    seg.style.setProperty('--w', r.width + 'px');
  }

  function selectTab(tab) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p) => {
      const on = p.id === tab.getAttribute('aria-controls');
      p.hidden = !on;
      p.classList.toggle('active', on);
    });
    const cs = getComputedStyle(tab);
    enemies.style.setProperty('--accent', cs.getPropertyValue('--c').trim());
    enemies.style.setProperty('--accent-soft', cs.getPropertyValue('--cs').trim());
    moveThumb(tab);
  }

  tabs.forEach((t) => t.addEventListener('click', () => selectTab(t)));

  seg.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    let n = null;
    if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = tabs.length - 1;
    if (n === null) return;
    e.preventDefault();
    tabs[n].focus();
    selectTab(tabs[n]);
  });

  const initialTab = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
  selectTab(initialTab);
  requestAnimationFrame(() => seg.classList.add('ready'));

  const reposition = () => moveThumb(seg.querySelector('[aria-selected="true"]'));
  addEventListener('resize', reposition);
  document.fonts?.ready.then(reposition);

  // Stratagem clips: play only while on screen, never under reduced motion
  const clips = [...document.querySelectorAll('.card-media video')];
  const visibleClips = new Set();
  let lightboxOpen = false;
  const clipIO = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) visibleClips.add(e.target);
      else visibleClips.delete(e.target);
      if (e.isIntersecting && !reduce.matches && !lightboxOpen) e.target.play().catch(() => {});
      else e.target.pause();
    }
  }, { threshold: 0.35 });
  clips.forEach((v) => clipIO.observe(v));
  reduce.addEventListener?.('change', () => {
    clips.forEach((v) => { clipIO.unobserve(v); clipIO.observe(v); });
  });

  // Lightbox: expand a stratagem clip from its card, almost full-screen
  const lightbox = document.getElementById('lightbox');
  const lbVideo = document.getElementById('lightbox-video');
  const lbTitle = document.getElementById('lightbox-title');
  const lbCode = document.getElementById('lightbox-code');
  const lbCredit = document.getElementById('lightbox-credit');
  const lbClose = document.getElementById('lightbox-close');
  const MORPH = 'cubic-bezier(0.32, 0.72, 0, 1)';
  let openAnim = null;
  let closeAnim = null;
  let openRect = null;

  document.querySelectorAll('.media-open').forEach((btn) => {
    const media = btn.closest('.card-media');
    const card = btn.closest('.card');
    const press = (on) => media.classList.toggle('pressing', on);
    btn.addEventListener('pointerdown', () => press(true));
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => btn.addEventListener(ev, () => press(false)));

    btn.addEventListener('click', () => {
      press(false);
      if (lightbox.open) return;
      const cardVideo = card.querySelector('video');
      lbVideo.src = card.querySelector('source').getAttribute('src').replace(/\.mp4$/, '-hd.mp4');
      lbVideo.poster = cardVideo.getAttribute('poster') || '';
      lbTitle.textContent = card.querySelector('h3').textContent;
      lbCode.textContent = card.querySelector('.code').textContent;
      lbCredit.textContent = '';
      const author = card.querySelector('.card-credit a');
      if (author) {
        const a = document.createElement('a');
        a.href = author.href;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = author.textContent;
        lbCredit.append('Видео: ', a);
      }
      lightboxOpen = true;
      clips.forEach((v) => v.pause());
      const srcRect = media.getBoundingClientRect();
      lightbox.classList.remove('closing');
      lightbox.showModal();
      const dstRect = lightbox.getBoundingClientRect();
      openRect = { src: srcRect, dst: dstRect };
      if (!reduce.matches) {
        const s = srcRect.width / dstRect.width;
        const dx = srcRect.left + srcRect.width / 2 - (dstRect.left + dstRect.width / 2);
        const dy = srcRect.top + srcRect.height / 2 - (dstRect.top + dstRect.height / 2);
        openAnim = lightbox.animate([
          { transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${s.toFixed(4)})`, borderRadius: '22px', opacity: 0.65 },
          { transform: 'translate(0px, 0px) scale(1)', borderRadius: getComputedStyle(lightbox).borderRadius, opacity: 1 }
        ], { duration: 560, easing: MORPH });
        openAnim.onfinish = () => { openAnim = null; };
        openAnim.oncancel = () => { openAnim = null; };
      }
      lbVideo.play().catch(() => {});
    });
  });

  function closeLightbox() {
    if (!lightbox.open || lightbox.classList.contains('closing')) return;
    if (reduce.matches || !openRect) {
      lightbox.close();
      return;
    }
    const cs = getComputedStyle(lightbox);
    const fromTransform = cs.transform === 'none' ? 'translate(0px, 0px) scale(1)' : cs.transform;
    const fromRadius = cs.borderRadius;
    if (openAnim) { openAnim.cancel(); openAnim = null; }
    const { src, dst } = openRect;
    const s = src.width / dst.width;
    const dx = src.left + src.width / 2 - (dst.left + dst.width / 2);
    const dy = src.top + src.height / 2 - (dst.top + dst.height / 2);
    lightbox.classList.add('closing');
    closeAnim = lightbox.animate([
      { transform: fromTransform, borderRadius: fromRadius, opacity: 1 },
      { transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${s.toFixed(4)})`, borderRadius: '22px', opacity: 0.2 }
    ], { duration: 360, easing: MORPH });
    closeAnim.onfinish = () => { closeAnim = null; lightbox.close(); };
    closeAnim.oncancel = () => { closeAnim = null; };
  }

  lbClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeLightbox();
  });
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  lbVideo.addEventListener('click', () => {
    if (lbVideo.paused) lbVideo.play().catch(() => {});
    else lbVideo.pause();
  });
  lightbox.addEventListener('close', () => {
    lightboxOpen = false;
    lightbox.classList.remove('closing');
    if (openAnim) { openAnim.cancel(); openAnim = null; }
    if (closeAnim) { closeAnim.cancel(); closeAnim = null; }
    openRect = null;
    lbVideo.pause();
    lbVideo.removeAttribute('src');
    lbVideo.load();
    if (!reduce.matches) visibleClips.forEach((v) => v.play().catch(() => {}));
  });

  // Enlist button
  const enlist = document.getElementById('enlist');
  const note = document.getElementById('enlist-note');
  enlist.addEventListener('click', () => {
    if (enlist.classList.contains('done')) return;
    enlist.classList.add('done');
    enlist.textContent = 'Вы в отряде ✓';
    note.textContent = 'Отряд укомплектован. За Демократию!';
  });
})();
