/* ZFOR YOU interactions: header, mega menu, mobile and search menus,
   USP bar, carousels, tabs, reveal, shop-the-look, side pop-up, floating
   actions and social proof. No dependencies. */

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const desktopQuery = window.matchMedia('(min-width: 1024px)');

root.classList.add('js-zfy');

function initHeader() {
  const header = document.querySelector('[data-zfy-header]');
  if (!header) return;

  const isOver = header.classList.contains('zfy-header--over');

  const onScroll = () => {
    if (isOver) {
      header.classList.toggle('is-stuck', window.scrollY > 8);
    } else {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    }
  };

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const items = Array.from(header.querySelectorAll('.zfy-nav__item.has-mega'));
  if (!items.length) return;

  const syncBackdrop = () => {
    header.classList.toggle('is-mega-open', items.some((item) => item.classList.contains('is-open')));
  };

  const closeItem = (item) => {
    item.classList.remove('is-open');
    const toggle = item.querySelector('.zfy-nav__toggle');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  };

  const closeAll = (except) => {
    items.forEach((item) => {
      if (item !== except) closeItem(item);
    });
    syncBackdrop();
  };

  const openItem = (item) => {
    closeAll(item);
    item.classList.add('is-open');
    const toggle = item.querySelector('.zfy-nav__toggle');
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
    syncBackdrop();
  };

  items.forEach((item) => {
    const toggle = item.querySelector('.zfy-nav__toggle');

    if (toggle) {
      toggle.addEventListener('click', (event) => {
        event.preventDefault();
        if (item.classList.contains('is-open')) {
          closeItem(item);
          syncBackdrop();
        } else {
          openItem(item);
        }
      });

      toggle.addEventListener('focus', () => {
        if (desktopQuery.matches) openItem(item);
      });
    }

    item.addEventListener('mouseenter', () => {
      if (desktopQuery.matches) openItem(item);
    });

    item.addEventListener('mouseleave', () => {
      if (!desktopQuery.matches) return;
      if (item.contains(document.activeElement)) return;
      closeItem(item);
      syncBackdrop();
    });

    item.addEventListener('focusout', (event) => {
      if (item.contains(event.relatedTarget)) return;
      closeItem(item);
      syncBackdrop();
    });
  });

  const backdrop = header.querySelector('[data-zfy-mega-backdrop]');
  if (backdrop) {
    backdrop.addEventListener('click', () => closeAll());
  }

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const open = items.find((item) => item.classList.contains('is-open'));
    if (!open) return;
    closeAll();
    const toggle = open.querySelector('.zfy-nav__toggle');
    if (toggle) toggle.focus();
  });
}

function initMobileMenu() {
  const dialog = document.getElementById('ZfyMobileMenu');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const openers = document.querySelectorAll('[data-zfy-menu-open]');

  const open = () => {
    if (dialog.open) return;
    dialog.showModal();
    openers.forEach((opener) => opener.setAttribute('aria-expanded', 'true'));
  };

  const close = () => {
    if (dialog.open) dialog.close();
  };

  openers.forEach((opener) => opener.addEventListener('click', open));

  dialog.querySelectorAll('[data-zfy-menu-close]').forEach((button) => {
    button.addEventListener('click', close);
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });

  dialog.addEventListener('close', () => {
    openers.forEach((opener) => opener.setAttribute('aria-expanded', 'false'));
  });
}

function initUspBar() {
  document.querySelectorAll('[data-zfy-usp]').forEach((bar) => {
    const items = Array.from(bar.querySelectorAll('.zfy-usp__item'));
    if (items.length < 2 || reduceMotion.matches) return;

    let index = 0;

    const show = (next) => {
      index = next;
      items.forEach((item, position) => {
        item.classList.toggle('is-active', position === index);
      });
    };

    let timer;

    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = null;
    };

    const start = () => {
      stop();
      timer = window.setInterval(() => show((index + 1) % items.length), 4500);
    };

    bar.addEventListener('mouseenter', stop);
    bar.addEventListener('mouseleave', start);
    bar.addEventListener('focusin', stop);
    bar.addEventListener('focusout', start);

    start();
  });
}

function initReveal() {
  const items = Array.from(document.querySelectorAll('[data-zfy-reveal]'));
  if (!items.length) return;

  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.08 }
  );

  items.forEach((item) => observer.observe(item));

  // Failsafe: hero copy is always visible after 4 seconds.
  window.setTimeout(() => {
    document.querySelectorAll('[data-zfy-reveal="hero"]').forEach((item) => item.classList.add('is-visible'));
  }, 4000);
}

function initCarousels() {
  document.querySelectorAll('[data-zfy-carousel]').forEach((carousel) => {
    const track = carousel.querySelector('[data-zfy-track]');
    const prev = carousel.querySelector('[data-zfy-prev]');
    const next = carousel.querySelector('[data-zfy-next]');
    if (!track || !prev || !next) return;

    const behavior = () => (reduceMotion.matches ? 'auto' : 'smooth');

    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const canScroll = max > 1;
      prev.disabled = !canScroll || track.scrollLeft <= 1;
      next.disabled = !canScroll || track.scrollLeft >= max - 1;
    };

    const step = () => Math.max(240, Math.round(track.clientWidth * 0.85));

    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: behavior() }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: behavior() }));

    track.addEventListener('scroll', () => window.requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);

    update();
  });
}

function initTabs() {
  document.querySelectorAll('[data-zfy-tabs]').forEach((widget) => {
    const tabs = Array.from(widget.querySelectorAll('[data-zfy-tab]'));
    const panels = Array.from(widget.querySelectorAll('[data-zfy-panel]'));
    if (tabs.length < 2 || tabs.length !== panels.length) return;

    const select = (index, moveFocus) => {
      tabs.forEach((tab, position) => {
        const active = position === index;
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.tabIndex = active ? 0 : -1;
        panels[position].hidden = !active;
      });
      if (moveFocus) tabs[index].focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(index, false));

      tab.addEventListener('keydown', (event) => {
        let next = null;
        if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        select(next, true);
      });
    });

    select(0, false);
  });
}

function initSearch() {
  const dialog = document.getElementById('ZfySearch');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const openers = document.querySelectorAll('[data-zfy-search-open]');

  const open = () => {
    if (dialog.open) return;
    dialog.showModal();
    const input = dialog.querySelector('input[type="search"]');
    if (input) input.focus();
  };

  const close = () => {
    if (dialog.open) dialog.close();
  };

  openers.forEach((opener) => {
    opener.addEventListener('click', (event) => {
      event.preventDefault();
      open();
    });
  });

  dialog.querySelectorAll('[data-zfy-search-close]').forEach((button) => {
    button.addEventListener('click', close);
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });
}

function initShopLook() {
  document.querySelectorAll('[data-zfy-look]').forEach((look) => {
    const pins = Array.from(look.querySelectorAll('[data-zfy-pin]'));
    if (!pins.length) return;

    const closeAll = (togglePin) => {
      pins.forEach((pin) => {
        const pop = document.getElementById(pin.getAttribute('aria-controls'));
        const willOpen =
          pin === togglePin && pin.getAttribute('aria-expanded') !== 'true';
        pin.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        if (pop) pop.hidden = !willOpen;
      });
    };

    pins.forEach((pin) => {
      pin.addEventListener('click', () => closeAll(pin));
    });

    look.querySelectorAll('[data-zfy-pop-close]').forEach((button) => {
      button.addEventListener('click', () => closeAll());
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (!pins.some((pin) => pin.getAttribute('aria-expanded') === 'true')) return;
      closeAll();
    });
  });
}

function initSidePopup() {
  const popup = document.querySelector('[data-zfy-sidepop]');
  if (!popup) return;

  const open = () => {
    popup.classList.add('is-open');
    popup.setAttribute('aria-hidden', 'false');
  };

  const close = () => {
    popup.classList.remove('is-open');
    popup.setAttribute('aria-hidden', 'true');
  };

  const storageKey = 'zfy-sidepop-' + (popup.dataset.popupId || 'default');

  popup.querySelectorAll('[data-zfy-sidepop-close]').forEach((button) => {
    button.addEventListener('click', () => {
      close();
      const days = parseFloat(popup.dataset.days) || 7;
      try {
        window.localStorage.setItem(storageKey, String(Date.now() + days * 86400000));
      } catch (error) {
        /* storage can be blocked; the pop-up still closes */
      }
    });
  });

  if (window.Shopify && window.Shopify.designMode) {
    open();
    return;
  }

  let until = 0;
  try {
    until = Number(window.localStorage.getItem(storageKey)) || 0;
  } catch (error) {
    until = 0;
  }
  if (until > Date.now()) return;

  const delay = (parseFloat(popup.dataset.delay) || 5) * 1000;
  window.setTimeout(open, delay);

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !popup.classList.contains('is-open')) return;
    close();
  });
}

function initFloating() {
  const wrap = document.querySelector('[data-zfy-float]');
  if (!wrap) return;

  const top = wrap.querySelector('[data-zfy-top]');
  if (top) {
    const onScroll = () => top.classList.toggle('is-visible', window.scrollY > 700);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    top.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
  }

  const helpBtn = wrap.querySelector('[data-zfy-help-toggle]');
  const panel = wrap.querySelector('[data-zfy-help-panel]');
  if (!helpBtn || !panel) return;

  const setHelp = (open) => {
    panel.hidden = !open;
    panel.classList.toggle('is-open', open);
    helpBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  };

  helpBtn.addEventListener('click', () => setHelp(panel.hidden));

  wrap.querySelectorAll('[data-zfy-help-close]').forEach((button) => {
    button.addEventListener('click', () => {
      setHelp(false);
      helpBtn.focus();
    });
  });

  document.addEventListener('click', (event) => {
    if (!panel.hidden && !wrap.contains(event.target)) setHelp(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || panel.hidden) return;
    setHelp(false);
    helpBtn.focus();
  });
}

function initSocialProof() {
  const box = document.querySelector('[data-zfy-proof]');
  if (!box) return;

  const items = Array.from(box.querySelectorAll('[data-zfy-proof-item]'));
  if (!items.length) return;

  const show = (index) => {
    items.forEach((item, position) => {
      item.hidden = position !== index;
    });
    box.classList.add('is-visible');
  };

  const hide = () => box.classList.remove('is-visible');

  let closed = false;
  try {
    closed = window.sessionStorage.getItem('zfy-proof-closed') === '1';
  } catch (error) {
    closed = false;
  }
  if (closed) return;

  if (window.Shopify && window.Shopify.designMode) {
    show(0);
    return;
  }

  box.querySelectorAll('[data-zfy-proof-close]').forEach((button) => {
    button.addEventListener('click', () => {
      hide();
      closed = true;
      try {
        window.sessionStorage.setItem('zfy-proof-closed', '1');
      } catch (error) {
        /* ignore blocked storage */
      }
    });
  });

  const interval = (parseFloat(box.dataset.interval) || 10) * 1000;
  const showSeconds = (parseFloat(box.dataset.showSeconds) || 6) * 1000;
  let index = 0;

  window.setInterval(() => {
    if (closed) return;
    show(index % items.length);
    index += 1;
    window.setTimeout(() => {
      if (!closed) hide();
    }, showSeconds);
  }, interval);
}

function init() {
  initHeader();
  initMobileMenu();
  initSearch();
  initUspBar();
  initReveal();
  initCarousels();
  initTabs();
  initShopLook();
  initSidePopup();
  initFloating();
  initSocialProof();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
