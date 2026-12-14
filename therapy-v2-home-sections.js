// Home page section behavior reused on the therapy detail page.
function createSoftSnapScroller(container, itemSelector, isEnabled) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let settleTimer = 0;
  let settleFrame = 0;
  let direction = 0;
  let lastScrollLeft = container.scrollLeft;
  let activePointer = null;
  let activeTouch = false;

  function stop() {
    clearTimeout(settleTimer);
    cancelAnimationFrame(settleFrame);
    settleFrame = 0;
  }

  function settle() {
    if (!isEnabled() || activePointer !== null || activeTouch || !direction) return;
    const current = container.scrollLeft;
    const maxScroll = container.scrollWidth - container.clientWidth;
    if (maxScroll <= 1) return;
    const containerLeft = container.getBoundingClientRect().left;
    const positions = [...new Set([0, ...[...container.querySelectorAll(itemSelector)]
      .map(item => Math.min(item.getBoundingClientRect().left - containerLeft + current, maxScroll))])]
      .sort((a, b) => a - b);
    if (positions.some(position => Math.abs(position - current) <= 1)) return;
    const upperIndex = positions.findIndex(position => position > current);
    if (upperIndex < 1) return;
    const lower = positions[upperIndex - 1];
    const upper = positions[upperIndex];
    const threshold = Math.min(48, (upper - lower) * .2);
    const target = direction > 0
      ? (current - lower >= threshold ? upper : lower)
      : (upper - current >= threshold ? lower : upper);
    const distance = target - current;
    if (Math.abs(distance) <= 1) return;
    if (reducedMotion.matches) {
      container.scrollLeft = target;
      return;
    }
    const duration = Math.min(520, Math.max(280, Math.abs(distance) * 1.7));
    const started = performance.now();
    const animate = now => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = progress * progress * (3 - 2 * progress);
      container.scrollLeft = current + distance * eased;
      if (progress < 1) settleFrame = requestAnimationFrame(animate);
      else settleFrame = 0;
    };
    settleFrame = requestAnimationFrame(animate);
  }

  function schedule() {
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settle, 140);
  }

  container.addEventListener('scroll', () => {
    const position = container.scrollLeft;
    if (!settleFrame && Math.abs(position - lastScrollLeft) > .5) direction = Math.sign(position - lastScrollLeft);
    lastScrollLeft = position;
    if (!settleFrame) schedule();
  }, { passive: true });
  container.addEventListener('wheel', event => {
    if (!isEnabled()) return;
    if (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    const movement = event.shiftKey ? event.deltaY : event.deltaX;
    if (!movement) return;
    stop();
    if ((movement < 0 && container.scrollLeft <= 0) ||
        (movement > 0 && container.scrollLeft >= container.scrollWidth - container.clientWidth - 1)) return;
    event.preventDefault();
    direction = Math.sign(movement);
    container.scrollLeft += movement;
    schedule();
  }, { passive: false });
  container.addEventListener('pointerdown', event => {
    if (!isEnabled()) return;
    stop();
    activePointer = event.pointerId;
    direction = 0;
    lastScrollLeft = container.scrollLeft;
  });
  container.addEventListener('touchstart', () => {
    if (!isEnabled()) return;
    stop();
    activeTouch = true;
  }, { passive: true });
  const releaseTouch = () => {
    activeTouch = false;
    schedule();
  };
  container.addEventListener('touchend', releaseTouch, { passive: true });
  container.addEventListener('touchcancel', releaseTouch, { passive: true });
  const releasePointer = event => {
    if (event.pointerId !== activePointer) return;
    activePointer = null;
    schedule();
  };
  window.addEventListener('pointerup', releasePointer);
  window.addEventListener('pointercancel', releasePointer);
  window.addEventListener('resize', () => {
    if (!isEnabled()) { stop(); direction = 0; }
  });
  return { stop };
}


const doctorGrid = document.querySelector('#doctor-grid');
doctorGrid.innerHTML = Array.from({ length: 6 }, () => `
  <article class="doctor-card"><div class="doctor-photo"><a class="doctor-profile-link" href="doctor.html" aria-label="Подробнее о враче Кулешове Алексее"></a><img src="assets/doctor.png" alt="Кулешов Алексей"></div><div class="doctor-details"><div class="doctor-person"><h3><a href="doctor.html">Кулешов Алексей</a></h3><p>Вед. гастроэнтеролог,<br>научный руководитель</p></div><div class="doctor-booking"><strong>Прием 2 200 ₽</strong><a class="button button-outline" href="tel:+74994600294">Записаться</a></div></div></article>
`).join('');


const mobileDoctors = window.matchMedia('(max-width: 600px)');
const doctorSnap = createSoftSnapScroller(doctorGrid, '.doctor-card', () => mobileDoctors.matches);
doctorGrid.setAttribute('role', 'region');
doctorGrid.setAttribute('aria-label', 'Команда терапевтического отделения — прокрутка по горизонтали');
function syncDoctorKeyboardAccess() {
  if (mobileDoctors.matches) doctorGrid.tabIndex = 0;
  else doctorGrid.removeAttribute('tabindex');
}
syncDoctorKeyboardAccess();
mobileDoctors.addEventListener('change', syncDoctorKeyboardAccess);

let doctorDragStartX = 0;
let doctorDragStartScroll = 0;
let doctorDragging = false;
let suppressDoctorClick = false;
doctorGrid.addEventListener('pointerdown', event => {
  if (!mobileDoctors.matches || event.pointerType !== 'mouse' || event.button !== 0) return;
  doctorDragStartX = event.clientX;
  doctorDragStartScroll = doctorGrid.scrollLeft;
  doctorDragging = true;
  suppressDoctorClick = false;
});
doctorGrid.addEventListener('pointermove', event => {
  if (!doctorDragging) return;
  const distance = event.clientX - doctorDragStartX;
  if (Math.abs(distance) <= 5 && !suppressDoctorClick) return;
  if (!suppressDoctorClick) {
    suppressDoctorClick = true;
    doctorGrid.classList.add('is-dragging');
    doctorGrid.setPointerCapture(event.pointerId);
  }
  doctorGrid.scrollLeft = doctorDragStartScroll - distance;
});
function stopDoctorDrag() {
  doctorDragging = false;
  doctorGrid.classList.remove('is-dragging');
}
doctorGrid.addEventListener('pointerup', stopDoctorDrag);
doctorGrid.addEventListener('pointercancel', stopDoctorDrag);
doctorGrid.addEventListener('lostpointercapture', stopDoctorDrag);
doctorGrid.addEventListener('click', event => {
  if (!suppressDoctorClick) return;
  event.preventDefault();
  event.stopPropagation();
  suppressDoctorClick = false;
}, true);
doctorGrid.addEventListener('keydown', event => {
  if (!mobileDoctors.matches || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
  event.preventDefault();
  doctorSnap.stop();
  doctorGrid.scrollBy({ left: (event.key === 'ArrowRight' ? 1 : -1) * 232, behavior: 'smooth' });
});


document.querySelectorAll('.accordion-heading').forEach(button => {
  let animation;
  button.addEventListener('click', () => {
    const card = button.closest('.price-card');
    const content = card.querySelector('.accordion-content');
    if (!content) return;
    const open = button.getAttribute('aria-expanded') === 'true';
    const start = content.hidden ? 0 : content.getBoundingClientRect().height;
    animation?.cancel();
    content.hidden = false;
    content.style.height = `${start}px`;
    const end = open ? 0 : content.scrollHeight;
    button.setAttribute('aria-expanded', String(!open));
    card.classList.toggle('collapsed', open);
    button.querySelector('.chevron').src = open ? 'assets/price-chevron-down.svg' : 'assets/price-chevron-up.svg';
    content.style.overflow = 'hidden';
    content.style.height = `${start}px`;
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 360;
    animation = content.animate([{ height: `${start}px`, opacity: open ? 1 : 0 }, { height: `${end}px`, opacity: open ? 0 : 1 }], { duration, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    animation.onfinish = () => {
      content.hidden = open;
      content.style.removeProperty('height');
      content.style.removeProperty('overflow');
      animation = null;
    };
  });
});
