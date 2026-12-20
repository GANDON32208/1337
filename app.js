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
  const navLinks = [...document.querySelectorAll('.nav-links a')]
    .map((a) => ({ a, sec: document.querySelector(a.getAttribute('href')) }))
    .filter((item) => item.sec);
  const heroInner = document.querySelector('.hero-inner');
  const heroBg = document.querySelector('.hero-bg img');
  let ticking = false;
  let activeNav = null;

  function updateActiveNav() {
    const line = innerHeight * 0.35;
    let active = null;
    for (const item of navLinks) {
      if (item.sec.getBoundingClientRect().top <= line) active = item;
    }
    if (active === activeNav) return;
    activeNav?.a.removeAttribute('aria-current');
    active?.a.setAttribute('aria-current', 'true');
    activeNav = active;
  }

  function onScroll() {
    ticking = false;
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 40);
    updateActiveNav();
    if (reduce.matches) return;
    const p = Math.min(y / innerHeight, 1);
    heroInner.style.transform = `translate3d(0,${(p * 70).toFixed(1)}px,0)`;
    heroInner.style.opacity = Math.max(0, 1 - p * 1.15).toFixed(3);
    heroBg.style.transform = `translate3d(0,${(p * 70).toFixed(1)}px,0) scale(${(1 + p * 0.07).toFixed(3)})`;
  }

  addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });

  reduce.addEventListener?.('change', () => {
    heroInner.style.cssText = '';
    heroBg.style.cssText = '';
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

  // UTC clocks (war header + terminal)
  const clocks = [document.getElementById('war-clock'), document.getElementById('term-clock')].filter(Boolean);
  if (clocks.length) {
    const tick = () => {
      const d = new Date();
      const t = [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
      clocks.forEach((el) => { el.textContent = t; });
    };
    tick();
    setInterval(tick, 1000);
  }

  // Galactic war map
  const mapStage = document.getElementById('map-stage');
  if (mapStage) {
    const PLANETS = {
      earth: { kicker: 'Сектор · Ядро', name: 'Супер-Земля', status: 'Под защитой флота', desc: 'Столица управляемой демократии и дом флота Суперразрушителей. Пока ядро в безопасности, каждому Хельдайверу есть куда вернуться.', pct: 100, front: 'Ядро', enemy: '—', threat: 'Минимальная', garrison: 'Флот обороны', color: '#6cc0ff', frontKey: 'core' },
      creek: { kicker: 'Сектор Автоматов · Северный фронт', name: 'Малевелон-Крик', status: 'Бои идут', desc: 'Легендарная «Крик» — джунгли, туман и железная дисциплина Автоматов. Каждый клочок земли здесь отбивают заново.', pct: 37, front: 'Северный', enemy: 'Автоматы', threat: 'Высокая', garrison: '2 дивизии', color: '#ff5b4d', frontKey: 'automatons' },
      cyber: { kicker: 'Сектор Автоматов · Северный фронт', name: 'Киберстан', status: 'Тотальная оборона', desc: 'Родной мир Автоматов и их главный заводской узел. Здесь каждый шаг стоит крови — но иначе эту войну не закончить.', pct: 8, front: 'Северный', enemy: 'Автоматы', threat: 'Критическая', garrison: 'Окружён', color: '#ff5b4d', frontKey: 'automatons' },
      clasa: { kicker: 'Сектор Терминидов · Южный фронт', name: 'Класа', status: 'Контрнаступление', desc: 'Пыльные равнины и бесконечные норы. Класа — классика южного фронта: чем глубже входишь, тем громче шуршит земля.', pct: 62, front: 'Южный', enemy: 'Терминиды', threat: 'Высокая', garrison: '3 дивизии', color: '#ffb340', frontKey: 'terminids' },
      meridia: { kicker: 'Сектор Терминидов · Южный фронт', name: 'Меридия', status: 'Угроза роя', desc: 'Планета-инкубатор, из которой рой лезет без конца. Один меткий залп здесь заменяет неделю пропаганды.', pct: 21, front: 'Южный', enemy: 'Терминиды', threat: 'Критическая', garrison: '1 дивизия', color: '#ffb340', frontKey: 'terminids' },
      calypso: { kicker: 'Сектор Просветлённых · Внешний предел', name: 'Калипсо', status: 'Щит над городом', desc: 'Первый контакт с гостями из-за края галактики. Светящиеся треножники и щиты — проверка дисциплины отряда.', pct: 48, front: 'Внешний', enemy: 'Просветлённые', threat: 'Средняя', garrison: '2 дивизии', color: '#b18cff', frontKey: 'illuminate' },
    };
    const planetBtns = [...mapStage.querySelectorAll('.planet')];
    const routes = [...mapStage.querySelectorAll('.route')];
    const frontChips = [...document.querySelectorAll('.front-chip')];
    const warPanel = document.getElementById('war-panel');
    const warMain = document.getElementById('war-main');
    const mapCallout = document.getElementById('map-callout');
    const w = {
      kicker: document.getElementById('war-kicker'), name: document.getElementById('war-name'),
      status: document.getElementById('war-status-text'), desc: document.getElementById('war-desc'),
      pct: document.getElementById('war-pct'), bar: document.getElementById('war-bar'), fill: document.getElementById('war-fill'),
      front: document.getElementById('war-front'), enemy: document.getElementById('war-enemy'),
      threat: document.getElementById('war-threat'), garrison: document.getElementById('war-garrison'),
    };
    let activePlanet = null;
    function selectPlanet(id) {
      const p = PLANETS[id];
      if (!p || id === activePlanet) return;
      activePlanet = id;
      mapStage.dataset.active = id;
      planetBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.planet === id)));
      routes.forEach((r) => r.classList.toggle('is-active', r.dataset.to === id));
      frontChips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.front === p.frontKey)));
      warPanel.style.setProperty('--c', p.color);
      w.kicker.textContent = p.kicker;
      w.name.textContent = p.name;
      w.status.textContent = p.status;
      w.desc.textContent = p.desc;
      w.pct.textContent = p.pct + '%';
      w.bar.setAttribute('aria-label', 'Контроль Супер-Земли: ' + p.pct + '%');
      w.fill.style.setProperty('--p', (p.pct / 100).toFixed(2));
      w.front.textContent = p.front;
      w.enemy.textContent = p.enemy;
      w.threat.textContent = p.threat;
      w.garrison.textContent = p.garrison;
      const btn = planetBtns.find((b) => b.dataset.planet === id);
      const bx = parseFloat(btn?.style.getPropertyValue('--x')) || 50;
      const by = parseFloat(btn?.style.getPropertyValue('--y')) || 50;
      const cx = Math.min(74, Math.max(26, bx));
      const cy = Math.min(84, Math.max(31, by - 7));
      mapCallout.style.setProperty('--c', p.color);
      mapCallout.style.setProperty('--ax', Math.min(84, Math.max(16, 50 + (bx - cx) * 2.5)).toFixed(1) + '%');
      mapCallout.style.left = cx.toFixed(1) + '%';
      mapCallout.style.top = cy.toFixed(1) + '%';
      document.getElementById('map-callout-name').textContent = p.name;
      document.getElementById('map-callout-status').textContent = p.status;
      if (!reduce.matches) {
        warMain.classList.remove('swapping');
        void warMain.offsetWidth;
        warMain.classList.add('swapping');
      }
    }
    planetBtns.forEach((b) => b.addEventListener('click', () => selectPlanet(b.dataset.planet)));
    frontChips.forEach((c) => c.addEventListener('click', () => selectPlanet(c.dataset.target)));
    selectPlanet('earth');
  }

  // Stratagem search + category filter
  const stratSearch = document.getElementById('strat-search');
  if (stratSearch) {
    const stratCards = [...document.querySelectorAll('.grid .card')];
    const chips = [...document.querySelectorAll('.chips .chip')];
    const stratCount = document.getElementById('strat-count');
    const stratEmpty = document.getElementById('strat-empty');
    const norm = (s) => s.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, '');
    let activeCat = 'all';
    function applyStratFilter() {
      const q = norm(stratSearch.value.trim());
      let shown = 0;
      stratCards.forEach((card) => {
        const wasHidden = card.hidden;
        const ok = (activeCat === 'all' || card.dataset.cat === activeCat) && (!q || norm(card.textContent).includes(q));
        card.hidden = !ok;
        if (ok) {
          shown++;
          if (wasHidden && !reduce.matches) {
            card.classList.remove('filter-in');
            void card.offsetWidth;
            card.classList.add('filter-in');
          }
        }
      });
      stratCount.textContent = shown + ' из ' + stratCards.length;
      stratEmpty.hidden = shown !== 0;
    }
    chips.forEach((chip) => chip.addEventListener('click', () => {
      activeCat = chip.dataset.cat;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      applyStratFilter();
    }));
    stratSearch.addEventListener('input', applyStratFilter);
    // Enter in search shouldn't reload anything; nothing to submit.
  }

  // Screenshot fullscreen viewer
  const shotbox = document.getElementById('shotbox');
  if (shotbox) {
    const sbImg = document.getElementById('shotbox-img');
    const sbTitle = document.getElementById('shotbox-title');
    const sbDesc = document.getElementById('shotbox-desc');
    const sbCount = document.getElementById('shotbox-count');
    const sbStage = document.getElementById('shotbox-stage');
    const sbPrev = document.getElementById('shotbox-prev');
    const sbNext = document.getElementById('shotbox-next');
    const sbClose = document.getElementById('shotbox-close');
    const SB_EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
    const shots = [...document.querySelectorAll('.shot')].map((fig) => {
      const img = fig.querySelector('img');
      return { src: img.getAttribute('src'), desc: img.alt, title: fig.dataset.title || '' };
    });
    let shotIdx = 0;

    function showShot(i, dir) {
      shotIdx = (i + shots.length) % shots.length;
      const s = shots[shotIdx];
      sbImg.src = s.src;
      sbImg.alt = s.desc;
      sbTitle.textContent = s.title;
      sbDesc.textContent = s.desc;
      sbCount.textContent = String(shotIdx + 1).padStart(2, '0') + ' / ' + String(shots.length).padStart(2, '0');
      if (dir && !reduce.matches) {
        sbImg.animate([
          { opacity: 0, transform: 'translateX(' + (dir * 56) + 'px) scale(.985)' },
          { opacity: 1, transform: 'translateX(0) scale(1)' }
        ], { duration: 420, easing: SB_EASE });
      }
    }

    function openShotBox(i, sourceImg) {
      if (shotbox.open) return;
      showShot(i, 0);
      shotbox.showModal();
      if (!reduce.matches && sourceImg) {
        const dst = sbImg.getBoundingClientRect();
        const src = sourceImg.getBoundingClientRect();
        if (dst.width > 10 && src.width > 10) {
          const scale = src.width / dst.width;
          const dx = src.left + src.width / 2 - (dst.left + dst.width / 2);
          const dy = src.top + src.height / 2 - (dst.top + dst.height / 2);
          sbImg.animate([
            { transform: 'translate(' + dx.toFixed(2) + 'px, ' + dy.toFixed(2) + 'px) scale(' + scale.toFixed(4) + ')', borderRadius: '10px' },
            { transform: 'translate(0px, 0px) scale(1)', borderRadius: getComputedStyle(sbImg).borderRadius }
          ], { duration: 560, easing: SB_EASE });
        }
      }
    }

    document.querySelectorAll('.shot').forEach((fig, i) => {
      const img = fig.querySelector('img');
      fig.querySelector('.shot-open').addEventListener('click', () => openShotBox(i, img));
    });
    const stepShot = (d) => showShot(shotIdx + d, d);
    sbPrev.addEventListener('click', () => stepShot(-1));
    sbNext.addEventListener('click', () => stepShot(1));
    sbClose.addEventListener('click', () => shotbox.close());
    shotbox.addEventListener('cancel', (e) => { e.preventDefault(); shotbox.close(); });
    shotbox.addEventListener('click', (e) => {
      if (e.target === shotbox || e.target === sbStage) shotbox.close();
    });
    shotbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); stepShot(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepShot(-1); }
    });
    let swipe = null;
    sbStage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    sbStage.addEventListener('pointerup', (e) => {
      if (!swipe || swipe.id !== e.pointerId) return;
      const dx = e.clientX - swipe.x;
      const dy = e.clientY - swipe.y;
      swipe = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) stepShot(dx < 0 ? 1 : -1);
    });
    sbStage.addEventListener('pointercancel', () => { swipe = null; });
  }
})();
