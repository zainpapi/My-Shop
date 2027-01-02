import { calculateBraSize } from './fit-calculator.js';

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

root.classList.add('js-atelier');

function initReveal() {
  const items = document.querySelectorAll('[data-reveal]');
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
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  );

  items.forEach((item) => observer.observe(item));
}

function initSizeGuideDrawer() {
  const dialog = document.getElementById('SizeGuideDrawer');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const openDrawer = () => {
    if (dialog.open) return;
    dialog.showModal();
    root.classList.add('atelier-dialog-open');
  };

  const closeDrawer = () => {
    if (dialog.open) dialog.close();
  };

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-size-guide-open]');
    if (!trigger) return;
    event.preventDefault();
    openDrawer();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDrawer();
  });

  dialog.querySelectorAll('[data-size-guide-close]').forEach((button) => {
    button.addEventListener('click', closeDrawer);
  });

  dialog.addEventListener('close', () => root.classList.remove('atelier-dialog-open'));
  dialog.addEventListener('cancel', () => root.classList.remove('atelier-dialog-open'));
}

function initFitCalculators() {
  document.querySelectorAll('[data-fit-calculator]').forEach((form) => {
    const result = form.querySelector('[data-fit-result]');
    const unitInputs = form.querySelectorAll('[data-fit-unit]');
    const suffixes = form.querySelectorAll('[data-unit-suffix]');
    const underbust = form.querySelector('[data-underbust]');
    const bust = form.querySelector('[data-bust]');

    if (!result || !underbust || !bust) return;

    const activeUnit = () => form.querySelector('[data-fit-unit]:checked')?.value || 'in';

    const syncUnit = () => {
      const unit = activeUnit();
      suffixes.forEach((suffix) => {
        suffix.textContent = unit;
      });
      underbust.placeholder = unit === 'cm' ? 'e.g. 81' : 'e.g. 32';
      bust.placeholder = unit === 'cm' ? 'e.g. 91' : 'e.g. 36';
    };

    const renderResult = (output) => {
      result.replaceChildren();
      result.hidden = false;
      result.classList.toggle('is-error', !output.ok);

      if (!output.ok) {
        const message = document.createElement('p');
        message.textContent = output.error;
        result.append(message);
        return;
      }

      const label = document.createElement('p');
      label.className = 'fit-calc__result-label';
      label.textContent = 'Your starting size';

      const size = document.createElement('p');
      size.className = 'fit-calc__result-size';
      size.textContent = output.size;

      result.append(label, size);

      const sisters = document.createElement('p');
      sisters.className = 'fit-calc__result-sisters';
      sisters.textContent = output.sisters.length
        ? `Sister sizes: ${output.sisters.join(', ')}`
        : 'No sister sizes in the standard range.';
      result.append(sisters);

      const note = document.createElement('p');
      note.className = 'fit-calc__result-note';
      note.textContent = 'This is a starting point, not a guaranteed fit.';
      result.append(note);
    };

    unitInputs.forEach((input) => {
      input.addEventListener('change', () => {
        syncUnit();
        result.hidden = true;
        result.replaceChildren();
        result.classList.remove('is-error');
      });
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      renderResult(
        calculateBraSize({
          underbust: underbust.value,
          bust: bust.value,
          unit: activeUnit(),
        })
      );
    });

    syncUnit();
  });
}

function initStickyBuy() {
  const bar = document.querySelector('[data-atelier-sticky-buy]');
  if (!bar) return;

  const addButton = bar.querySelector('[data-sticky-add]');
  const barPrice = bar.querySelector('[data-sticky-price]');
  const mainAddButton = document.querySelector('form[data-type="add-to-cart-form"] button[name="add"]');

  if (addButton) {
    addButton.addEventListener('click', () => {
      if (mainAddButton && !mainAddButton.disabled) {
        mainAddButton.click();
        return;
      }
      mainAddButton?.scrollIntoView({
        behavior: reduceMotion.matches ? 'auto' : 'smooth',
        block: 'center',
      });
    });
  }

  if (!barPrice) return;

  const priceSource = document.querySelector(
    '.product__info-wrapper .price-item--sale, .product__info-wrapper .price-item--regular, .product__info-wrapper .price-item'
  );
  if (!priceSource) return;

  const syncPrice = () => {
    const priceText = priceSource.textContent.replace(/\s+/g, ' ').trim();
    if (priceText) barPrice.textContent = priceText;
  };

  syncPrice();
  new MutationObserver(syncPrice).observe(priceSource.closest('.price') || priceSource, {
    childList: true,
    subtree: true,
    characterData: true,
  });
}

const GALLERY_SLIDE_START = 2;

function galleryArrowSvg(direction) {
  const path = direction === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
}

function buildGalleryNav() {
  const nav = document.createElement('div');
  nav.className = 'zfy-gallery-nav';
  nav.innerHTML =
    `<button type="button" class="zfy-gallery-btn zfy-gallery-btn--prev" aria-label="Previous photo">${galleryArrowSvg('prev')}</button>` +
    '<span class="zfy-gallery-count" aria-hidden="true"></span>' +
    `<button type="button" class="zfy-gallery-btn zfy-gallery-btn--next" aria-label="Next photo">${galleryArrowSvg('next')}</button>`;
  return nav;
}

function showGallerySlide(list, slide, focusSelector) {
  const slides = Array.from(list.querySelectorAll(':scope > .product__media-item.zfy-slide'));
  slides.forEach((item) => item.classList.toggle('is-zfy-active', item === slide));
  if (slide.dataset.mediaId) {
    list.dataset.zfyGalleryActive = slide.dataset.mediaId;
  } else {
    delete list.dataset.zfyGalleryActive;
  }
  if (focusSelector) slide.querySelector(focusSelector)?.focus({ preventScroll: true });
}

function stepGallerySlide(list, current, direction, focusButton) {
  const slides = Array.from(list.querySelectorAll(':scope > .product__media-item.zfy-slide'));
  if (slides.length < 2) return;
  const index = slides.indexOf(current);
  const next = slides[(index + direction + slides.length) % slides.length];
  if (!next) return;
  showGallerySlide(
    list,
    next,
    focusButton ? `.zfy-gallery-btn--${direction < 0 ? 'prev' : 'next'}` : null
  );
}

function setupGalleryList(list) {
  const items = Array.from(list.children).filter((el) => el.matches('.product__media-item'));
  const total = items.length;

  // Items that are no longer photo 3 or later go back to a normal stacked row.
  items.forEach((item, index) => {
    if (index >= GALLERY_SLIDE_START) return;
    item.classList.remove('zfy-slide', 'is-zfy-active');
    item.querySelectorAll('.zfy-gallery-nav').forEach((nav) => nav.remove());
  });

  const slides = items.slice(GALLERY_SLIDE_START);

  if (slides.length < 2) {
    slides.forEach((slide) => {
      slide.classList.remove('zfy-slide', 'is-zfy-active');
      slide.querySelectorAll('.zfy-gallery-nav').forEach((nav) => nav.remove());
    });
    delete list.dataset.zfyGalleryActive;
    return;
  }

  slides.forEach((slide, index) => {
    slide.classList.add('zfy-slide');
    const container = slide.querySelector('.product-media-container') || slide;
    let nav = container.querySelector(':scope > .zfy-gallery-nav');
    if (!nav) {
      nav = buildGalleryNav();
      container.append(nav);
    }
    nav.querySelector('.zfy-gallery-count').textContent = `${GALLERY_SLIDE_START + index + 1} / ${total}`;
  });

  // Slides without a media id (description photos) must never match an empty active id.
  const activeId = list.dataset.zfyGalleryActive;
  const active = activeId ? slides.find((slide) => slide.dataset.mediaId === activeId) : null;
  showGallerySlide(list, active || slides[0]);
}

function initGalleryCarousel() {
  const lists = document.querySelectorAll('.product--stacked .product__media-list');
  lists.forEach((list) => {
    setupGalleryList(list);
    if (list.dataset.zfyGalleryBound === 'true') return;
    list.dataset.zfyGalleryBound = 'true';

    list.addEventListener('click', (event) => {
      const button = event.target.closest('.zfy-gallery-btn');
      if (!button || !list.contains(button)) return;
      event.preventDefault();
      const slide = button.closest('.product__media-item');
      const direction = button.classList.contains('zfy-gallery-btn--next') ? 1 : -1;
      // Move focus to the arrow on the new slide only for keyboard users.
      stepGallerySlide(list, slide, direction, event.detail === 0);
    });

    // Variant changes can add, remove or reorder the photos.
    const observer = new MutationObserver(() => setupGalleryList(list));
    observer.observe(list, { childList: true });
  });
}

function init() {
  initReveal();
  initSizeGuideDrawer();
  initFitCalculators();
  initStickyBuy();
  initGalleryCarousel();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}

document.addEventListener('shopify:section:load', initGalleryCarousel);
