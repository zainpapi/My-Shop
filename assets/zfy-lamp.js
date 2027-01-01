/* ZFOR YOU pull-cord lamp.
   A small pendulum simulation: the lamp hangs from the ceiling point, the
   cord can be pulled down with a stretchy spring, and on release the lamp
   keeps swinging while the cord snaps back. A long pull (or a click or
   Enter on the cord) switches the site between light and dark mode. */

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const STORE_KEY = 'zfy-theme';

function initLamp() {
  const lamp = document.querySelector('[data-zfy-lamp]');
  if (!lamp) return;

  const rig = lamp.querySelector('[data-lamp-rig]');
  const pull = lamp.querySelector('[data-lamp-pull]');
  const bead = lamp.querySelector('[data-lamp-bead]');
  if (!rig || !pull || !bead) return;

  const isDark = () => root.classList.contains('zfy-dark');

  const sync = () => {
    const dark = isDark();
    root.style.colorScheme = dark ? 'dark' : 'light';
    pull.setAttribute('aria-pressed', dark ? 'true' : 'false');
  };

  const toggleTheme = () => {
    const dark = !isDark();
    root.classList.toggle('zfy-dark', dark);
    sync();
    try {
      window.localStorage.setItem(STORE_KEY, dark ? 'dark' : 'light');
    } catch (error) {
      /* storage can be blocked; the lamp still works for this page */
    }
    lamp.classList.remove('is-switching');
    void lamp.offsetWidth;
    lamp.classList.add('is-switching');
    window.setTimeout(() => lamp.classList.remove('is-switching'), 700);
  };

  sync();

  // Geometry and physics state.
  const MAX_STRETCH = 88;
  const TOGGLE_STRETCH = 24;
  let restLen = 250;
  let angle = 0;
  let angVel = 0;
  let stretch = 0;
  let stretchVel = 0;
  let dragging = false;
  let pointerId = null;
  let pivotX = 0;
  let pivotY = 0;
  let targetAngle = 0;
  let targetStretch = 0;
  let moved = false;
  let downX = 0;
  let downY = 0;

  const measure = () => {
    const rigRect = rig.getBoundingClientRect();
    const beadRect = bead.getBoundingClientRect();
    restLen = Math.max(140, beadRect.top + beadRect.height / 2 - rigRect.top);
  };

  measure();
  window.addEventListener('resize', () => {
    if (!dragging) measure();
  });

  pull.addEventListener('pointerdown', (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    const rigRect = rig.getBoundingClientRect();
    dragging = true;
    pointerId = event.pointerId;
    moved = false;
    downX = event.clientX;
    downY = event.clientY;
    pivotX = rigRect.left + rigRect.width / 2;
    pivotY = rigRect.top;
    targetAngle = angle;
    targetStretch = stretch;
    try {
      pull.setPointerCapture(pointerId);
    } catch (error) {
      /* pointer capture is optional */
    }
    event.preventDefault();
  });

  pull.addEventListener('pointermove', (event) => {
    if (!dragging || event.pointerId !== pointerId) return;
    const dx = event.clientX - pivotX;
    const dy = Math.max(event.clientY - pivotY, 30);
    if (Math.hypot(event.clientX - downX, event.clientY - downY) > 6) moved = true;
    targetAngle = Math.max(-1, Math.min(1, Math.atan2(dx, dy)));
    targetStretch = Math.max(0, Math.min(MAX_STRETCH, Math.hypot(dx, dy) - restLen));
  });

  const endDrag = (event) => {
    if (!dragging) return;
    if (event && event.pointerId !== undefined && event.pointerId !== pointerId) return;
    const wasMoved = moved;
    dragging = false;
    pointerId = null;
    if (!wasMoved) return;
    if (stretch > TOGGLE_STRETCH) {
      toggleTheme();
      angVel += angle * -1.2;
    }
  };

  pull.addEventListener('pointerup', endDrag);
  pull.addEventListener('pointercancel', () => {
    dragging = false;
    pointerId = null;
  });
  pull.addEventListener('lostpointercapture', () => {
    if (dragging) {
      dragging = false;
      pointerId = null;
    }
  });

  // Keyboard: Enter or Space on the cord.
  pull.addEventListener('click', (event) => {
    if (event.detail === 0) toggleTheme();
  });

  let last = performance.now();
  let time = 0;

  const frame = (now) => {
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
    last = now;
    time += dt;

    if (dragging) {
      // Follow the pointer with a heavy, springy feel.
      angVel += (120 * (targetAngle - angle) - 16 * angVel) * dt;
      angle += angVel * dt;
      stretchVel += (90 * (targetStretch - stretch) - 14 * stretchVel) * dt;
      stretch += stretchVel * dt;
    } else {
      // Free pendulum: gravity pulls the lamp back to centre, air slows it.
      angVel += (-(2200 / restLen) * Math.sin(angle) - 0.7 * angVel) * dt;
      angle += angVel * dt;
      // The cord snaps back to its rest length.
      stretchVel += (-60 * stretch - 9 * stretchVel) * dt;
      stretch += stretchVel * dt;
      if (stretch < 0.05) {
        stretch = 0;
        stretchVel = 0;
      }
      // A very soft room draught keeps the lamp alive when it rests.
      if (!reduceMotion.matches) {
        angVel += Math.sin(time * 0.8) * 0.0006;
      }
    }

    rig.style.transform = 'rotate(' + angle.toFixed(4) + 'rad)';
    pull.style.setProperty('--zfy-pull', Math.max(0, stretch).toFixed(1) + 'px');

    window.requestAnimationFrame(frame);
  };

  window.requestAnimationFrame(frame);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLamp, { once: true });
} else {
  initLamp();
}
