(() => {
  const section = document.querySelector('.emergency-process');
  if (!section) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollDriven = window.matchMedia('(max-width: 600px)');
  const slides = [...section.querySelectorAll('.emergency-process-slide')];
  const steps = [...section.querySelectorAll('.emergency-process-grid li')];
  const photo = section.querySelector('.emergency-process-photo');
  const track = section.querySelector('.emergency-process-scroll-track');
  const primaryLayout = section.querySelector('.emergency-process-layout');
  const stepGrid = section.querySelector('.emergency-process-grid');
  const secondaryLayout = section.querySelector('.emergency-process-alt-layout');
  const variantButtons = [...section.querySelectorAll('.emergency-process-switcher button')];
  const duration = 5000;
  let variant = 1;
  let active = 0;
  let visible = false;
  let frame = 0;
  let scrollFrame = 0;
  let startedAt = 0;
  let mobileCardHeight = 0;
  let mobileBaseGridHeight = 0;
  let mobileStageLengths = [];
  let mobileTravel = 0;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function load(slide) {
    if (!slide?.dataset.src) return;
    slide.src = slide.dataset.src;
    delete slide.dataset.src;
  }

  function showPhoto(index) {
    slides.forEach((slide, slideIndex) => {
      const selected = slideIndex === index;
      if (selected) load(slide);
      slide.classList.toggle('is-active', selected);
      slide.setAttribute('aria-hidden', String(!selected));
    });
  }

  function show(index) {
    active = index;
    showPhoto(index);
    steps.forEach((step, stepIndex) => {
      const selected = stepIndex === index;
      step.classList.toggle('is-active', selected);
      step.style.setProperty('--step-progress', '0%');
      step.querySelector('button').setAttribute('aria-pressed', String(selected));
    });
  }

  function tick(now) {
    if (scrollDriven.matches || variant !== 1 || !visible || document.hidden || reducedMotion.matches) return;
    const progress = Math.min((now - startedAt) / duration, 1);
    steps[active].style.setProperty('--step-progress', `${progress * 100}%`);
    if (progress === 1) {
      show((active + 1) % steps.length);
      startedAt = now;
      load(slides[(active + 1) % slides.length]);
    }
    frame = requestAnimationFrame(tick);
  }

  function start() {
    stop();
    if (scrollDriven.matches || variant !== 1 || !visible || document.hidden || reducedMotion.matches) return;
    load(slides[(active + 1) % slides.length]);
    startedAt = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function updateScroll() {
    scrollFrame = 0;
    if (!scrollDriven.matches || variant !== 1) return;
    const stickyTop = parseFloat(getComputedStyle(primaryLayout).top) || 0;
    const travel = Math.max(track.getBoundingClientRect().height - primaryLayout.getBoundingClientRect().height, 1);
    const passed = Math.min(Math.max(stickyTop - track.getBoundingClientRect().top, 0), travel);
    let remaining = passed >= travel - .5 ? mobileTravel : passed;
    let index = 0;
    while (index < steps.length - 1 && remaining >= mobileStageLengths[index]) {
      remaining -= mobileStageLengths[index];
      index++;
    }
    if (index !== active) show(index);
    const fraction = mobileStageLengths[index] ? Math.min(remaining / mobileStageLengths[index], 1) : 1;
    const shift = index < steps.length - 1 ? Math.max(0, (fraction - .78) / .22) : 0;
    const cardStride = mobileCardHeight + 12;
    // Keep room only for cards that still follow; shorten the track by the same amount.
    const gridHeightAt = stage => Math.min(mobileBaseGridHeight, 42 + (steps.length - stage) * mobileCardHeight + (steps.length - stage - 1) * 12);
    const gridHeight = gridHeightAt(index) + (gridHeightAt(Math.min(index + 1, steps.length - 1)) - gridHeightAt(index)) * shift;
    stepGrid.style.height = `${gridHeight}px`;
    track.style.height = `${primaryLayout.getBoundingClientRect().height + mobileTravel}px`;
    steps.forEach((step, stepIndex) => {
      const relative = stepIndex - index;
      const inStack = relative >= 0;
      const y = relative === 0 ? 0 : (relative - shift) * cardStride;
      step.classList.toggle('is-in-stack', inStack);
      step.style.setProperty('--card-y', `${Math.max(0, y)}px`);
      step.style.zIndex = String(Math.max(1, relative + 1));
      step.setAttribute('aria-hidden', String(!inStack));
      const progress = relative === 0 ? Math.min(fraction / .78 * 100, 100) : index === steps.length - 2 && relative === 1 ? shift * 100 : 0;
      step.style.setProperty('--step-progress', `${progress}%`);
    });
    showPhoto(index + (shift >= .5 ? 1 : 0));
    if (index + 1 < slides.length) load(slides[index + 1]);
  }

  function measureMobile() {
    if (!scrollDriven.matches || variant !== 1) return;
    stepGrid.style.removeProperty('--emergency-card-height');
    mobileCardHeight = Math.ceil(Math.max(...steps.map(step => step.getBoundingClientRect().height)));
    stepGrid.style.setProperty('--emergency-card-height', `${mobileCardHeight}px`);
    const viewportHeight = window.innerHeight;
    photo.style.width = `${Math.min(primaryLayout.clientWidth, Math.max(170, viewportHeight - mobileCardHeight - 90))}px`;
    const photoHeight = photo.getBoundingClientRect().height;
    mobileBaseGridHeight = Math.max(mobileCardHeight + 66, viewportHeight - photoHeight - 30);
    stepGrid.style.height = `${mobileBaseGridHeight}px`;
    const layoutHeight = primaryLayout.getBoundingClientRect().height;
    const stepDistance = Math.max(200, Math.min(360, viewportHeight * .38));
    mobileStageLengths = [stepDistance, stepDistance, stepDistance * .65, 0];
    mobileTravel = mobileStageLengths.reduce((total, length) => total + length, 0);
    track.style.height = `${Math.ceil(layoutHeight + mobileTravel)}px`;
    scheduleScroll();
  }

  function scheduleScroll() {
    if (!scrollDriven.matches || variant !== 1 || scrollFrame) return;
    scrollFrame = requestAnimationFrame(updateScroll);
  }

  function updateMode() {
    stop();
    section.classList.toggle('is-scroll-driven', scrollDriven.matches);
    show(0);
    if (scrollDriven.matches) measureMobile();
    else {
      track.style.removeProperty('height');
      stepGrid.style.removeProperty('height');
      stepGrid.style.removeProperty('--emergency-card-height');
      photo.style.removeProperty('width');
      steps.forEach(step => {
        step.classList.remove('is-in-stack');
        step.style.removeProperty('--card-y');
        step.style.removeProperty('z-index');
        step.removeAttribute('aria-hidden');
      });
      start();
    }
  }

  steps.forEach((step, index) => {
    step.querySelector('button').addEventListener('click', () => {
      show(index);
      start();
      if (!scrollDriven.matches && window.matchMedia('(max-width: 1024px)').matches) {
        photo.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
      }
    });
  });

  variantButtons.forEach(button => {
    button.addEventListener('click', () => {
      variant = Number(button.dataset.variant);
      track.classList.toggle('is-selected', variant === 1);
      primaryLayout.classList.toggle('is-selected', variant === 1);
      secondaryLayout.classList.toggle('is-selected', variant === 2);
      variantButtons.forEach(item => item.setAttribute('aria-pressed', String(Number(item.dataset.variant) === variant)));
      if (variant === 1) {
        show(0);
        if (scrollDriven.matches) measureMobile();
        else start();
      } else {
        stop();
      }
    });
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else stop();
  }, { threshold: 0.35 }).observe(photo);

  reducedMotion.addEventListener('change', start);
  scrollDriven.addEventListener('change', updateMode);
  document.addEventListener('visibilitychange', start);
  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('resize', () => {
    if (scrollDriven.matches) measureMobile();
    else scheduleScroll();
  });
  if (document.fonts?.ready) document.fonts.ready.then(measureMobile);
  updateMode();
})();
