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

  // Nav material + hero parallax
  const nav = document.getElementById('nav');
  const heroInner = document.querySelector('.hero-inner');
  const planet = document.querySelector('.planet');
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 40);
    if (reduce.matches) return;
    const p = Math.min(y / innerHeight, 1);
    heroInner.style.transform = `translate3d(0,${(p * 70).toFixed(1)}px,0)`;
    heroInner.style.opacity = Math.max(0, 1 - p * 1.15).toFixed(3);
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

  // Lightbox: expand a stratagem clip almost full-screen
  const lightbox = document.getElementById('lightbox');
  const lbVideo = document.getElementById('lightbox-video');
  const lbTitle = document.getElementById('lightbox-title');
  const lbCode = document.getElementById('lightbox-code');
  const lbCredit = document.getElementById('lightbox-credit');
  const lbClose = document.getElementById('lightbox-close');

  document.querySelectorAll('.media-open').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.card');
      const cardVideo = card.querySelector('video');
      lbVideo.src = card.querySelector('source').getAttribute('src');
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
      lightbox.showModal();
      if (!reduce.matches) lbVideo.play().catch(() => {});
    });
  });

  lbClose.addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) lightbox.close();
  });
  lbVideo.addEventListener('click', () => {
    if (lbVideo.paused) lbVideo.play().catch(() => {});
    else lbVideo.pause();
  });
  lightbox.addEventListener('close', () => {
    lightboxOpen = false;
    lbVideo.pause();
    lbVideo.removeAttribute('src');
    lbVideo.load();
    if (!reduce.matches) visibleClips.forEach((v) => v.play().catch(() => {}));
  });

  // Interface sound
  const soundBtn = document.getElementById('sound');
  let soundOn = true;
  try { soundOn = localStorage.getItem('hd2-sound') !== 'off'; } catch {}
  let ac;
  function syncSound() {
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    try { localStorage.setItem('hd2-sound', soundOn ? 'on' : 'off'); } catch {}
  }
  function blip(freq) {
    if (!soundOn) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      ac ||= new Ctx();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, t + 0.06);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.07, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(gain).connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    } catch {}
  }
  syncSound();
  document.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('.btn, .seg button, .media-open, .lightbox-close');
    if (btn && !btn.disabled) blip(btn.matches('.btn-primary') ? 620 : 480);
  });
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    syncSound();
    blip(660);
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
