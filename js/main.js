/* ─────────────────────────────────────────────
   Willow — main.js
───────────────────────────────────────────── */

(function () {
  'use strict';

  /* ── Lenis Smooth Scroll ──────────────────── */
  const lenis = new Lenis({
    duration: 1.2,
    easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });

  /* ── Ticker + Nav state ───────────────────── */
  const ticker = document.getElementById('ticker');
  const nav = document.getElementById('nav');
  const hero = document.getElementById('hero');
  let tickerHidden = false;

  lenis.on('scroll', ({ scroll }) => {
    /* ticker hide */
    if (scroll > 40 && !tickerHidden) {
      tickerHidden = true;
      ticker.classList.add('ticker-hidden');
      nav.classList.add('ticker-gone');
    } else if (scroll <= 40 && tickerHidden) {
      tickerHidden = false;
      ticker.classList.remove('ticker-hidden');
      nav.classList.remove('ticker-gone');
    }
    /* nav scrolled */
    const heroBottom = hero ? hero.offsetHeight - scroll : 0;
    nav.classList.toggle('scrolled', heroBottom <= 80);
  });

  /* ── Parallax — batch reads → batch writes ── */
  const parallaxCache = Array.from(document.querySelectorAll('[data-parallax]')).map(img => ({
    img,
    wrap: img.closest('.parallax-wrap'),
    speed: parseFloat(img.dataset.speed) || 0.15,
  })).filter(e => e.wrap);

  function updateParallax() {
    const winH = window.innerHeight;

    /* BATCH READ — no writes between these */
    const updates = parallaxCache.map(({ img, wrap, speed }) => {
      const rect = wrap.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > winH + 200) return null;
      const progress = (winH - rect.top) / (winH + rect.height);
      return { img, offset: (progress - 0.5) * speed * rect.height };
    });

    /* BATCH WRITE */
    for (const u of updates) {
      if (u) u.img.style.transform = `translateY(${u.offset}px)`;
    }
  }

  /* ── RAF loop — single loop drives Lenis + parallax ── */
  function rafLoop(time) {
    lenis.raf(time);
    updateParallax();
    requestAnimationFrame(rafLoop);
  }
  requestAnimationFrame(rafLoop);

  /* ── Hero Carousel ───────────────────────── */
  const heroSlides = Array.from(document.querySelectorAll('.hero-slide'));
  const heroInners = heroSlides.map(s => s.querySelector('.hero-bg'));
  const heroPrevBtn = document.getElementById('heroPrevBtn');
  const heroNextBtn = document.getElementById('heroNextBtn');
  let heroIndex = 0;
  let heroTimer = null;
  let heroAnimating = false;

  function goToSlide(nextIndex, direction) {
    if (heroAnimating || nextIndex === heroIndex) return;
    heroAnimating = true;

    const prevIndex = heroIndex;
    heroIndex = nextIndex;

    const currentSlide  = heroSlides[prevIndex];
    const currentInner  = heroInners[prevIndex];
    const upcomingSlide = heroSlides[heroIndex];
    const upcomingInner = heroInners[heroIndex];


    /* stage upcoming off-screen before timeline starts */
    gsap.set(upcomingSlide, { yPercent: direction * 100 });
    gsap.set(upcomingInner, {
      yPercent: -direction * 30,
      scaleY: 1.8,
      rotation: -direction * 4,
      transformOrigin: direction === 1 ? '50% 0%' : '50% 100%',
    });

    upcomingSlide.classList.add('active');

    gsap.timeline({
      defaults: { duration: 1.5, ease: 'power4.inOut' },
      onComplete: () => {
        currentSlide.classList.remove('active');
        gsap.set(currentSlide, { yPercent: 0 });
        gsap.set(currentInner, { yPercent: 0, scaleY: 1, rotation: 0 });
        heroAnimating = false;
      },
    })
    .addLabel('start', 0)
    .to(currentSlide, { yPercent: -direction * 100 }, 'start')
    .to(currentInner, {
      yPercent: direction * 30,
      scaleY: 1.8,
      rotation: -direction * 4,
      transformOrigin: direction === 1 ? '50% 100%' : '50% 0%',
    }, 'start')
    .to(upcomingSlide, { yPercent: 0 }, 'start')
    .to(upcomingInner, { yPercent: 0, scaleY: 1, rotation: 0 }, 'start');
  }

  function startHeroAuto() {
    clearInterval(heroTimer);
    heroTimer = setInterval(() => {
      goToSlide((heroIndex + 1) % heroSlides.length, 1);
    }, 5000);
  }

  if (heroPrevBtn) heroPrevBtn.addEventListener('click', () => {
    goToSlide((heroIndex - 1 + heroSlides.length) % heroSlides.length, -1);
    startHeroAuto();
  });

  if (heroNextBtn) heroNextBtn.addEventListener('click', () => {
    goToSlide((heroIndex + 1) % heroSlides.length, 1);
    startHeroAuto();
  });

  startHeroAuto();

  /* ── Mobile Nav ───────────────────────────── */
  const menuBtn = document.getElementById('menuBtn');
  const mobileNav = document.getElementById('mobileNav');
  const mobileNavClose = document.getElementById('mobileNavClose');
  const mobileNavBackdrop = document.getElementById('mobileNavBackdrop');

  function openMobileNav() {
    mobileNav.classList.add('open');
    mobileNavBackdrop.classList.add('open');
    menuBtn.setAttribute('aria-expanded', 'true');
    mobileNav.setAttribute('aria-hidden', 'false');
    lenis.stop();
  }

  function closeMobileNav() {
    mobileNav.classList.remove('open');
    mobileNavBackdrop.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    mobileNav.setAttribute('aria-hidden', 'true');
    lenis.start();
  }

  if (menuBtn) menuBtn.addEventListener('click', openMobileNav);
  if (mobileNavClose) mobileNavClose.addEventListener('click', closeMobileNav);
  if (mobileNavBackdrop) mobileNavBackdrop.addEventListener('click', closeMobileNav);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMobileNav();
  });

  /* ── Product Carousel ─────────────────────── */
  const carousel = document.getElementById('productCarousel');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  if (carousel) {
    const cardWidth = () => {
      const card = carousel.querySelector('.product-card');
      return card ? card.offsetWidth + 24 : 380;
    };

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        carousel.scrollBy({ left: -cardWidth(), behavior: 'smooth' });
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        carousel.scrollBy({ left: cardWidth(), behavior: 'smooth' });
      });
    }

    let isDragging = false;
    let startX = 0;
    let scrollStart = 0;

    carousel.addEventListener('mousedown', (e) => {
      isDragging = true;
      startX = e.clientX;
      scrollStart = carousel.scrollLeft;
      carousel.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const delta = e.clientX - startX;
      carousel.scrollLeft = scrollStart - delta;
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
      carousel.style.cursor = '';
    });
  }

  /* ── Fullscreen Banner Thumbnails ─────────── */
  const fsBannerImg = document.getElementById('fsBannerImg');
  const thumbs = document.querySelectorAll('.thumb');

  thumbs.forEach((thumb) => {
    thumb.addEventListener('click', () => {
      const src = thumb.dataset.src;
      if (!src || !fsBannerImg) return;

      document.querySelector('.thumb-active')?.classList.remove('thumb-active');
      thumb.classList.add('thumb-active');

      fsBannerImg.style.opacity = '0';
      setTimeout(() => {
        fsBannerImg.src = src;
        fsBannerImg.style.opacity = '1';
      }, 220);
    });
  });

  /* ── Scroll Reveal ────────────────────────── */
  const revealEls = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('revealed'));
  }

  /* ── Article Hover Float Image ────────────── */
  const articleFloat = document.getElementById('articleFloat');
  const articleFloatImgA = document.getElementById('articleFloatImgA');
  const articleFloatImgB = document.getElementById('articleFloatImgB');
  const articleRows = document.querySelectorAll('.article-row');

  let floatX = 0, floatY = 0;
  let targetX = 0, targetY = 0;

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function animateFloat() {
    floatX = lerp(floatX, targetX, 0.12);
    floatY = lerp(floatY, targetY, 0.12);
    if (articleFloat) {
      articleFloat.style.left = floatX + 'px';
      articleFloat.style.top = floatY + 'px';
    }
    requestAnimationFrame(animateFloat);
  }

  requestAnimationFrame(animateFloat);

  let hideTimer = null;
  let activeImg = articleFloatImgA;
  let currentRowIndex = -1;
  const SLIDE_DUR = '0.32s';
  const SLIDE_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';

  function freeze(img) {
    /* cancel any running transition by locking current computed transform */
    const m = window.getComputedStyle(img).transform;
    img.style.transition = 'none';
    img.style.transform = m;
    void img.offsetHeight;
  }

  articleRows.forEach((row, rowIndex) => {
    const imgSrc = row.dataset.img;

    row.addEventListener('mouseenter', (e) => {
      if (!imgSrc || !articleFloat) return;
      clearTimeout(hideTimer);

      const alreadyVisible = articleFloat.classList.contains('visible');

      if (!alreadyVisible) {
        floatX = targetX = e.clientX + 24;
        floatY = targetY = e.clientY - 100;
        activeImg = articleFloatImgA;
        articleFloatImgA.style.transition = 'none';
        articleFloatImgA.style.transform = 'translateY(0)';
        articleFloatImgB.style.transition = 'none';
        articleFloatImgB.style.transform = 'translateY(100%)';
        articleFloatImgA.src = imgSrc;
        articleFloatImgA.style.zIndex = '2';
        articleFloatImgB.style.zIndex = '1';
        articleFloat.classList.add('visible');
        currentRowIndex = rowIndex;
        return;
      }

      if (rowIndex === currentRowIndex) return;

      const goingDown = rowIndex > currentRowIndex;
      const inY  = goingDown ? '100%' : '-100%';
      const outY = goingDown ? '-100%' : '100%';

      const nextImg = activeImg === articleFloatImgA ? articleFloatImgB : articleFloatImgA;

      /* freeze active at its current painted position, then stage next off-screen */
      freeze(activeImg);
      nextImg.style.transition = 'none';
      nextImg.style.transform = `translateY(${inY})`;
      nextImg.src = imgSrc;
      nextImg.style.zIndex = '2';
      activeImg.style.zIndex = '1';

      /* single reflow commits both snaps */
      void articleFloat.offsetHeight;

      /* animate both simultaneously */
      const t = `transform ${SLIDE_DUR} ${SLIDE_EASE}`;
      nextImg.style.transition = t;
      activeImg.style.transition = t;
      nextImg.style.transform = 'translateY(0)';
      activeImg.style.transform = `translateY(${outY})`;

      activeImg = nextImg;
      currentRowIndex = rowIndex;
    });

    row.addEventListener('mousemove', (e) => {
      targetX = e.clientX + 24;
      targetY = e.clientY - 100;
    });

    row.addEventListener('mouseleave', () => {
      hideTimer = setTimeout(() => {
        if (articleFloat) articleFloat.classList.remove('visible');
      }, 80);
    });
  });

  /* ── Newsletter Form ──────────────────────── */
  const newsletterForm = document.getElementById('newsletterForm');
  const newsletterSuccess = document.getElementById('newsletterSuccess');

  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = newsletterForm.querySelector('input[type="email"]');
      if (input && input.value) {
        input.value = '';
        if (newsletterSuccess) {
          newsletterSuccess.classList.add('visible');
          setTimeout(() => newsletterSuccess.classList.remove('visible'), 4000);
        }
      }
    });
  }

  /* ── Footer wordmark yellow SVG ───────────── */
  const footerWordmark = document.getElementById('footerWordmark');

  if (footerWordmark) {
    fetch('Asset/logo/full-logo.svg')
      .then(r => r.text())
      .then(svgText => {
        const parser = new DOMParser();
        const doc = parser.parseFromString(svgText, 'image/svg+xml');
        const svg = doc.querySelector('svg');
        if (!svg) return;

        svg.querySelectorAll('[fill]').forEach(el => {
          const fill = el.getAttribute('fill');
          if (fill && fill !== 'none' && fill !== 'transparent') {
            el.setAttribute('fill', '#ffff69');
          }
        });

        svg.querySelectorAll('path, rect, circle, polygon, ellipse').forEach(el => {
          if (!el.getAttribute('fill')) {
            el.setAttribute('fill', '#ffff69');
          }
        });

        svg.removeAttribute('width');
        svg.removeAttribute('height');
        svg.style.width = '100%';
        svg.style.height = 'auto';
        svg.style.display = 'block';

        const fallback = footerWordmark.querySelector('.footer-wordmark-fallback');
        if (fallback) fallback.remove();
        footerWordmark.appendChild(svg);
      })
      .catch(() => {
        /* fallback img stays */
      });
  }

})();
