(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('.articles-grid--rail').forEach(rail => {
    const cards = [...rail.querySelectorAll('.articles-card')];
    if (cards.length < 2) return;

    rail.setAttribute('role', 'region');
    rail.tabIndex = 0;

    let pointerId = null;
    let startX = 0;
    let startScroll = 0;
    let dragging = false;
    let suppressClick = false;
    let wheelTarget = rail.scrollLeft;
    let wheelFrame = 0;
    let wheelIdle = false;
    let snapTimer = 0;
    let snapFrame = 0;
    let scrollDirection = 0;
    let touchActive = false;
    let touchSettling = false;
    let touchStartScroll = 0;
    let lastTouchScroll = 0;

    const maxScroll = () => Math.max(0, rail.scrollWidth - rail.clientWidth);
    const positions = () => {
      const left = rail.getBoundingClientRect().left;
      const current = rail.scrollLeft;
      const end = maxScroll();
      return [...new Set([0, ...cards.map(card =>
        Math.max(0, Math.min(end, card.getBoundingClientRect().left - left + current)))])]
        .sort((a, b) => a - b);
    };

    function stopSnap() {
      window.clearTimeout(snapTimer);
      snapTimer = 0;
      cancelAnimationFrame(snapFrame);
      snapFrame = 0;
    }

    function stopWheel() {
      cancelAnimationFrame(wheelFrame);
      wheelFrame = 0;
      wheelTarget = rail.scrollLeft;
      wheelIdle = false;
      stopSnap();
    }

    function animateTo(target) {
      stopSnap();
      const start = rail.scrollLeft;
      const distance = target - start;
      if (Math.abs(distance) < 1 || reducedMotion.matches) {
        rail.scrollLeft = target;
        return;
      }
      const duration = Math.min(420, Math.max(260, Math.abs(distance) * .65));
      let startTime;
      function step(time) {
        if (startTime === undefined) startTime = time;
        const progress = Math.min(1, (time - startTime) / duration);
        rail.scrollLeft = start + distance * (1 - (1 - progress) ** 3);
        if (progress < 1) snapFrame = requestAnimationFrame(step);
        else snapFrame = 0;
      }
      snapFrame = requestAnimationFrame(step);
    }

    function snapToCard(direction) {
      if (dragging || touchActive || wheelFrame) return;
      touchSettling = false;
      const current = rail.scrollLeft;
      const points = positions();
      const lower = [...points].reverse().find(point => point <= current) ?? 0;
      const upper = points.find(point => point > current) ?? lower;
      const threshold = Math.min(32, (upper - lower) * .15);
      const target = direction > 0
        ? current - lower > threshold ? upper : lower
        : direction < 0
          ? upper - current > threshold ? lower : upper
          : current - lower < upper - current ? lower : upper;
      animateTo(target);
    }

    function scheduleSnap(direction, delay = 140) {
      stopSnap();
      scrollDirection = direction || scrollDirection;
      snapTimer = window.setTimeout(() => {
        snapTimer = 0;
        if (!wheelFrame) snapToCard(scrollDirection);
        else wheelIdle = true;
      }, delay);
    }

    function animateWheel() {
      const distance = wheelTarget - rail.scrollLeft;
      if (Math.abs(distance) < .8) {
        rail.scrollLeft = wheelTarget;
        wheelFrame = 0;
        if (wheelIdle) {
          wheelIdle = false;
          snapToCard(scrollDirection);
        }
        return;
      }
      rail.scrollLeft += distance * .5;
      wheelFrame = requestAnimationFrame(animateWheel);
    }

    rail.addEventListener('dragstart', event => event.preventDefault());
    rail.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch' || event.button !== 0) return;
      stopWheel();
      pointerId = event.pointerId;
      startX = event.clientX;
      startScroll = rail.scrollLeft;
      dragging = false;
    });
    rail.addEventListener('pointermove', event => {
      if (event.pointerId !== pointerId) return;
      const distance = event.clientX - startX;
      if (!dragging && Math.abs(distance) > 6) {
        dragging = true;
        rail.setPointerCapture(pointerId);
        rail.classList.add('is-dragging');
      }
      if (dragging) {
        event.preventDefault();
        rail.scrollLeft = startScroll - distance;
      }
    });
    function endDrag(event) {
      if (event.pointerId !== pointerId) return;
      if (dragging) {
        suppressClick = true;
        window.setTimeout(() => { suppressClick = false; }, 0);
        scheduleSnap(Math.sign(rail.scrollLeft - startScroll), 80);
      }
      rail.classList.remove('is-dragging');
      if (rail.hasPointerCapture(pointerId)) rail.releasePointerCapture(pointerId);
      pointerId = null;
      dragging = false;
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    rail.addEventListener('click', event => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
    }, true);

    rail.addEventListener('touchstart', () => {
      stopWheel();
      touchActive = true;
      touchSettling = false;
      touchStartScroll = rail.scrollLeft;
      lastTouchScroll = rail.scrollLeft;
    }, { passive: true });
    rail.addEventListener('scroll', () => {
      if (!touchActive && !touchSettling) return;
      const movement = rail.scrollLeft - lastTouchScroll;
      if (Math.abs(movement) > .5) scrollDirection = Math.sign(movement);
      lastTouchScroll = rail.scrollLeft;
      if (touchSettling) scheduleSnap(scrollDirection, 180);
    }, { passive: true });
    function endTouch() {
      if (!touchActive) return;
      touchActive = false;
      touchSettling = true;
      scheduleSnap(Math.sign(rail.scrollLeft - touchStartScroll), 180);
    }
    rail.addEventListener('touchend', endTouch, { passive: true });
    rail.addEventListener('touchcancel', endTouch, { passive: true });

    rail.addEventListener('wheel', event => {
      const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rail.clientWidth : 1;
      const movement = (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * multiplier;
      stopSnap();
      touchSettling = false;
      if (!wheelFrame) wheelTarget = rail.scrollLeft;
      const next = Math.max(0, Math.min(maxScroll(), wheelTarget + movement));
      if (Math.abs(next - wheelTarget) < 1) return;
      event.preventDefault();
      wheelTarget = next;
      wheelIdle = false;
      scheduleSnap(Math.sign(movement));
      if (reducedMotion.matches) rail.scrollLeft = next;
      else if (!wheelFrame) wheelFrame = requestAnimationFrame(animateWheel);
    }, { passive: false });

    rail.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      stopWheel();
      const points = positions();
      const current = rail.scrollLeft;
      const target = event.key === 'Home' ? 0
        : event.key === 'End' ? maxScroll()
        : event.key === 'ArrowRight' ? points.find(point => point > current + 1) ?? maxScroll()
        : [...points].reverse().find(point => point < current - 1) ?? 0;
      animateTo(target);
    });
  });
})();
