// Cute Scroll Progress Bar + Hopping Mascot + Staggered IntersectionObserver Reveals

export function initScrollExperience(onScrollProgress) {
  const progressBar = document.getElementById('scrollProgressBar');
  const mascot = document.getElementById('scrollMascot');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let hopTimeout = 0;
  let lastProgress = -1;

  function updateScroll() {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));

    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress})`;
    }
    if (mascot) {
      const travel = Math.max(8, (window.innerWidth - 38) * progress);
      mascot.style.transform = `translate3d(${travel}px, 0, 0)`;
      if (!reducedMotion && Math.abs(progress - lastProgress) > 0.008) {
        mascot.classList.add('is-hopping');
        clearTimeout(hopTimeout);
        hopTimeout = window.setTimeout(() => mascot.classList.remove('is-hopping'), 260);
      }
    }

    lastProgress = progress;
    if (typeof onScrollProgress === 'function') {
      onScrollProgress(progress);
    }
  }

  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll, { passive: true });
  updateScroll();

  // Staggered 80ms IntersectionObserver reveals
  const revealTargets = Array.from(document.querySelectorAll('[data-reveal]'));
  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealTargets.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      let batchIndex = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        el.style.transitionDelay = `${batchIndex * 80}ms`;
        el.classList.add('is-revealed');
        observer.unobserve(el);
        batchIndex++;
      }
    },
    { threshold: 0.1 }
  );

  revealTargets.forEach((el) => observer.observe(el));
}
