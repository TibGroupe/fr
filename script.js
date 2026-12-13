(() => {
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  const toggle = document.querySelector('#deviceToggle');
  const mobileMenuToggle = document.querySelector('#mobileMenuToggle');
  const siteHeader = document.querySelector('.site-header');
  const primaryNav = document.querySelector('#primaryNavigation');
  const live = document.querySelector('#modeAnnouncement');
  const shell = document.querySelector('#site-shell');
  let desktopScrollY = window.scrollY;
  let revealObserver = null;

  const isEditing = (target) => {
    if (!target || !(target instanceof Element)) return false;
    return !!target.closest('input, textarea, select, [contenteditable="true"], [role="textbox"]');
  };

  const setupRevealObserver = () => {
    if (revealObserver) revealObserver.disconnect();
    const pending = document.querySelectorAll('.reveal:not(.is-visible)');
    if (!('IntersectionObserver' in window)) {
      pending.forEach((item) => item.classList.add('is-visible'));
      return;
    }
    const mobilePreview = document.body.classList.contains('preview-mobile');
    revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      root: mobilePreview ? shell : null,
      threshold: 0.06,
      rootMargin: '0px 0px -28px 0px'
    });
    pending.forEach((item) => revealObserver.observe(item));
  };

  const setPreviewMode = (mobile) => {
    const currentlyMobile = document.body.classList.contains('preview-mobile');
    if (mobile === currentlyMobile) return;

    if (mobile) desktopScrollY = window.scrollY;
    document.body.classList.toggle('preview-mobile', mobile);

    if (toggle) {
      toggle.setAttribute('aria-pressed', String(mobile));
      toggle.setAttribute('aria-label', mobile
        ? 'Quitter l’aperçu téléphone et revenir au mode ordinateur (raccourci E)'
        : 'Activer l’aperçu téléphone (raccourci E)');
      toggle.title = mobile
        ? 'Revenir au mode ordinateur — raccourci E'
        : 'Activer l’aperçu téléphone — raccourci E';
      const label = toggle.querySelector('.device-toggle-label');
      if (label) label.textContent = mobile ? 'Mode ordinateur' : 'Aperçu téléphone';
    }

    if (live) live.textContent = mobile
      ? 'Aperçu téléphone au format 9 sur 16 activé. Utilisez le bouton ou la touche E pour revenir au mode ordinateur.'
      : 'Mode ordinateur activé.';

    if (mobile) {
      window.scrollTo(0, 0);
      if (shell) shell.scrollTop = 0;
    } else {
      if (shell) shell.scrollTop = 0;
      window.scrollTo(0, desktopScrollY);
    }
    setupRevealObserver();
    // Recrée l'observateur avec le bon conteneur de défilement (page ou aperçu).
    if (typeof setupNavObserver === 'function') setupNavObserver();
  };

  if (toggle) toggle.addEventListener('click', () => {
    setPreviewMode(!document.body.classList.contains('preview-mobile'));
  });

  // Menu compact sur téléphone et dans l'aperçu mobile.
  const isMobileLayout = () => document.body.classList.contains('preview-mobile')
    || window.matchMedia('(max-width: 680px)').matches;
  const setMobileMenuOpen = (open) => {
    if (!siteHeader || !mobileMenuToggle) return;
    siteHeader.classList.toggle('nav-open', open);
    mobileMenuToggle.setAttribute('aria-expanded', String(open));
    mobileMenuToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  };
  if (mobileMenuToggle) {
    mobileMenuToggle.addEventListener('click', () => {
      setMobileMenuOpen(!siteHeader.classList.contains('nav-open'));
    });
  }
  if (primaryNav) {
    primaryNav.addEventListener('click', (event) => {
      if (event.target.closest('a[href^="#"]')) setMobileMenuOpen(false);
    });
  }
  document.addEventListener('click', (event) => {
    if (siteHeader && siteHeader.classList.contains('nav-open') && !siteHeader.contains(event.target)) {
      setMobileMenuOpen(false);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && siteHeader && siteHeader.classList.contains('nav-open')) {
      setMobileMenuOpen(false);
      mobileMenuToggle?.focus();
    }
  });
  window.addEventListener('resize', () => {
    if (!isMobileLayout()) setMobileMenuOpen(false);
  }, { passive: true });

  setupRevealObserver();

  // Navigation active : la rubrique visible est mise en évidence.
  const nav = document.querySelector('.primary-nav');
  const navLinks = nav ? Array.from(nav.querySelectorAll('a[href^="#"]')) : [];
  const setActiveLink = (hash) => {
    navLinks.forEach((link) => {
      const active = link.getAttribute('href') === hash;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  };
  navLinks.forEach((link) => link.addEventListener('click', () => setActiveLink(link.getAttribute('href'))));
  if (location.hash) setActiveLink(location.hash);

  const navTargets = [
    ['#top', document.querySelector('.hero')],
    ...navLinks
      .filter((link) => link.getAttribute('href') !== '#top')
      .map((link) => [link.getAttribute('href'), document.querySelector(link.getAttribute('href'))])
  ].filter((item) => item[1]);
  let navObserver = null;
  const setupNavObserver = () => {
    if (navObserver) navObserver.disconnect();
    if (!('IntersectionObserver' in window) || !navTargets.length) return;
    navObserver = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible && visible.target.id) setActiveLink(`#${visible.target.id}`);
      else if (visible && visible.target.classList.contains('hero')) setActiveLink('#top');
    }, { root: document.body.classList.contains('preview-mobile') ? shell : null, rootMargin: '-18% 0px -65% 0px', threshold: [0, .1, .3, .6] });
    navTargets.forEach(([, target]) => navObserver.observe(target));
  };
  setupNavObserver();

  document.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyE' || event.repeat || event.altKey || event.ctrlKey || event.metaKey || isEditing(event.target)) return;
    setPreviewMode(!document.body.classList.contains('preview-mobile'));
  });
})();
