// Cute Desktop Orb Cursor with lagging trail, hover ring, and click sparkles.
// Automatically disabled on touch devices and when prefers-reduced-motion is active.

export function initCuteCursor() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  if (reducedMotion) return;

  // Touch devices: tap ripples instead of custom cursor
  if (!finePointer) {
    window.addEventListener(
      'pointerdown',
      (e) => {
        const ripple = document.createElement('span');
        ripple.className = 'tap-ripple';
        ripple.style.left = `${e.clientX}px`;
        ripple.style.top = `${e.clientY}px`;
        document.body.appendChild(ripple);
        window.setTimeout(() => ripple.remove(), 480);
      },
      { passive: true }
    );
    return;
  }

  document.body.classList.add('custom-cursor-active');

  const orb = document.createElement('div');
  orb.className = 'cursor-orb';
  orb.setAttribute('aria-hidden', 'true');

  const trail = document.createElement('div');
  trail.className = 'cursor-trail';
  trail.setAttribute('aria-hidden', 'true');

  document.body.append(trail, orb);

  let mouseX = -100;
  let mouseY = -100;
  let trailX = -100;
  let trailY = -100;
  let visible = false;
  let rafId = 0;

  const interactiveSelector = 'a, button, input, select, textarea, label, .match-card, .chip-btn';

  function updateLoop() {
    trailX += (mouseX - trailX) * 0.18;
    trailY += (mouseY - trailY) * 0.18;
    orb.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
    trail.style.transform = `translate3d(${trailX}px, ${trailY}px, 0)`;

    if (Math.abs(mouseX - trailX) > 0.3 || Math.abs(mouseY - trailY) > 0.3) {
      rafId = requestAnimationFrame(updateLoop);
    } else {
      rafId = 0;
    }
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        visible = true;
        trailX = mouseX;
        trailY = mouseY;
        orb.style.opacity = '1';
        trail.style.opacity = '1';
      }
      const hovering = Boolean(e.target?.closest?.(interactiveSelector));
      orb.classList.toggle('is-hovering', hovering);

      if (!rafId) {
        rafId = requestAnimationFrame(updateLoop);
      }
    },
    { passive: true }
  );

  document.addEventListener('pointerleave', () => {
    visible = false;
    orb.style.opacity = '0';
    trail.style.opacity = '0';
  });

  window.addEventListener(
    'pointerdown',
    (e) => {
      const colors = ['#6C4BFF', '#B9A8FF', '#FF8FD8', '#8FFFE0'];
      for (let i = 0; i < 6; i++) {
        const spark = document.createElement('span');
        spark.className = 'sparkle-particle';
        const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.4;
        const dist = 18 + Math.random() * 18;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist;

        spark.style.left = `${e.clientX}px`;
        spark.style.top = `${e.clientY}px`;
        spark.style.backgroundColor = colors[i % colors.length];
        spark.style.boxShadow = `0 0 8px ${colors[i % colors.length]}`;
        document.body.appendChild(spark);

        spark.animate(
          [
            { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
            { transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.1)`, opacity: 0 },
          ],
          { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
        );
        window.setTimeout(() => spark.remove(), 440);
      }
    },
    { passive: true }
  );
}
