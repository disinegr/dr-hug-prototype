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


const faqs = [
  ['Можно ли смешивать натуральный рацион с промышленным?<br>Как часто можно давать лакомства?', 'Мы не рекомендуем смешивать рационы, так как в готовых кормах уже рассчитана суточная калорийность, количество всех необходимых веществ, минералов и витаминов. Добавляя натуральную еду суточная дозировка вышеперечисленного у вашего питомца меняется. При выборе натурального рациона рекомендуем прием диетолога для составления полноценного рациона с учетом индивидуальных особенностей вашего питомца.'],
  ['Можно ли давать анестезию пожилым животным?', 'Ответ зависит от состояния питомца. Перед процедурой врач проведёт осмотр и подберёт безопасный план.'],
  ['В каком возрасте можно кастрировать/стерилизовать питомца?', 'Подходящий возраст зависит от вида, породы и здоровья питомца. Обсудите это с врачом на приёме.'],
  ['Как часто необходимо обрабатывать питомца от эктопаразитов и эндопаразитов?', 'График обработок зависит от препарата и образа жизни животного.'],
  ['Необходимо ли вакцинировать животных, которые не выходят гулять на улицу?', 'Даже домашним питомцам может потребоваться вакцинация. Врач поможет составить график.'],
  ['Как часто необходимо проводить санацию параанальных желез, чистить уши и стричь когти питомцу?', 'Частоту процедур лучше подобрать индивидуально после осмотра.'],
  ['Как часто необходимо проводить диспансеризацию животному?', 'Профилактический осмотр обычно проводят регулярно с учётом возраста и состояния здоровья.'],
  ['Зачем нужны общий клинический и биохимический анализы крови?', 'Анализы помогают оценить состояние организма и подготовиться к лечению.'],
  ['При каких симптомах рекомендуется УЗИ брюшной полости?', 'Решение об УЗИ принимает врач после осмотра питомца.'],
  ['Можно ли проводить санацию ротовой полости без наркоза?', 'Врач оценит состояние ротовой полости и предложит подходящий способ лечения.']
];
const faqList = document.querySelector('#faq-list');
const mobileFaq = window.matchMedia('(max-width: 600px)');
const faqSheetMedia = window.matchMedia('(max-width: 480px)');
faqList.setAttribute('role', 'region');
faqList.setAttribute('aria-label', 'Частые вопросы');
const syncFaqKeyboardAccess = () => {
  if (mobileFaq.matches) faqList.tabIndex = 0;
  else faqList.removeAttribute('tabindex');
};
syncFaqKeyboardAccess();
mobileFaq.addEventListener('change', syncFaqKeyboardAccess);

faqList.innerHTML = faqs.map(([question, answer], index) => `
  <details class="faq-item" data-faq-index="${index}"><summary><span>${question}</span><span class="faq-symbol"><img src="assets/faq-plus.svg" alt=""></span></summary><div class="faq-answer"><p>${answer}</p></div></details>
`).join('');

const faqSheet = document.createElement('dialog');
faqSheet.id = 'faq-sheet';
faqSheet.className = 'faq-sheet';
faqSheet.setAttribute('aria-labelledby', 'faq-sheet-title');
faqSheet.setAttribute('aria-describedby', 'faq-sheet-answer');
faqSheet.innerHTML = `
  <button class="faq-sheet-handle" type="button" aria-label="Закрыть ответ на вопрос"><span></span></button>
  <div class="faq-sheet-content">
    <h2 id="faq-sheet-title"></h2>
    <p id="faq-sheet-answer"></p>
  </div>
  <div class="faq-sheet-help">
    <button class="button button-outline" type="button" data-chat-open>Связаться с нами</button>
  </div>`;
document.body.append(faqSheet);

const faqSheetHandle = faqSheet.querySelector('.faq-sheet-handle');
const faqSheetTitle = faqSheet.querySelector('#faq-sheet-title');
const faqSheetAnswer = faqSheet.querySelector('#faq-sheet-answer');
faqSheet.querySelector('.faq-sheet-help button').addEventListener('click', () => closeFaqSheet(true));
const faqSheetReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let faqSheetTrigger = null;
let faqSheetCloseTimer = 0;
let faqSheetDragStartY = null;
let faqSheetDragDistance = 0;
let faqSheetIgnoreHandleClick = false;

function finishFaqSheetClose() {
  clearTimeout(faqSheetCloseTimer);
  faqSheetCloseTimer = 0;
  if (faqSheet.open) faqSheet.close();
  faqSheet.style.removeProperty('transform');
  document.documentElement.classList.remove('faq-sheet-open');
  document.body.classList.remove('faq-sheet-open');
  document.body.style.removeProperty('--faq-scrollbar-gap');
  if (faqSheetTrigger?.isConnected) faqSheetTrigger.focus({ preventScroll: true });
  faqSheetTrigger = null;
}

function closeFaqSheet(immediate = false) {
  if (!faqSheet.open) return;
  if (faqSheetCloseTimer) {
    if (immediate) finishFaqSheetClose();
    return;
  }
  faqSheet.classList.remove('is-open');
  faqSheet.style.removeProperty('transform');
  if (immediate || faqSheetReducedMotion.matches) finishFaqSheetClose();
  else faqSheetCloseTimer = window.setTimeout(finishFaqSheetClose, 320);
}

function openFaqSheet(item, trigger) {
  if (!faqSheetMedia.matches) return;
  const [question, answer] = faqs[Number(item.dataset.faqIndex)];
  faqSheetTitle.textContent = question.replace(/<br\s*\/?>/gi, ' ');
  faqSheetAnswer.textContent = answer;
  faqSheetTrigger = trigger;
  if (!faqSheet.open) {
    const scrollbarGap = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    document.body.style.setProperty('--faq-scrollbar-gap', `${scrollbarGap}px`);
    document.documentElement.classList.add('faq-sheet-open');
    document.body.classList.add('faq-sheet-open');
    faqSheet.showModal();
    void faqSheet.offsetWidth;
    requestAnimationFrame(() => {
      if (faqSheet.open && faqSheetMedia.matches) faqSheet.classList.add('is-open');
    });
  }
  faqSheetHandle.focus({ preventScroll: true });
}

faqSheet.addEventListener('cancel', event => {
  event.preventDefault();
  closeFaqSheet();
});
faqSheet.addEventListener('click', event => {
  if (event.target === faqSheet) closeFaqSheet();
});
faqSheetHandle.addEventListener('click', () => {
  if (faqSheetIgnoreHandleClick) return;
  closeFaqSheet();
});
faqSheetHandle.addEventListener('pointerdown', event => {
  faqSheetDragStartY = event.clientY;
  faqSheetDragDistance = 0;
  faqSheetIgnoreHandleClick = false;
  faqSheetHandle.setPointerCapture(event.pointerId);
});
faqSheetHandle.addEventListener('pointermove', event => {
  if (faqSheetDragStartY === null) return;
  faqSheetDragDistance = Math.max(0, event.clientY - faqSheetDragStartY);
  if (faqSheetDragDistance <= 8) return;
  faqSheetIgnoreHandleClick = true;
  faqSheet.style.transform = `translateY(${faqSheetDragDistance}px)`;
});
faqSheetHandle.addEventListener('pointerup', () => {
  if (faqSheetDragStartY === null) return;
  faqSheetDragStartY = null;
  if (faqSheetDragDistance > 72) closeFaqSheet();
  else faqSheet.style.removeProperty('transform');
  window.setTimeout(() => { faqSheetIgnoreHandleClick = false; }, 0);
});
faqSheetHandle.addEventListener('pointercancel', () => {
  faqSheetDragStartY = null;
  faqSheet.style.removeProperty('transform');
});
faqSheetMedia.addEventListener('change', () => {
  if (!faqSheetMedia.matches) closeFaqSheet(true);
});

// Keep closed mobile cards equal in height without letting an open answer stretch its neighbours.
const sizeClosedFaqCards = () => {
  if (!mobileFaq.matches) {
    faqList.style.removeProperty('--faq-closed-height');
    return;
  }

  let tallest = 0;
  faqList.querySelectorAll('.faq-item').forEach(item => {
    const measure = document.createElement('details');
    measure.className = 'faq-item';
    measure.append(item.querySelector('summary').cloneNode(true));
    measure.style.cssText = `position:absolute;top:0;left:0;visibility:hidden;pointer-events:none;width:${item.getBoundingClientRect().width}px;height:auto!important`;
    faqList.append(measure);
    tallest = Math.max(tallest, measure.getBoundingClientRect().height);
    measure.remove();
  });
  faqList.style.setProperty('--faq-closed-height', `${Math.ceil(tallest)}px`);
};
let faqSizeFrame;
const scheduleClosedFaqSize = () => {
  cancelAnimationFrame(faqSizeFrame);
  faqSizeFrame = requestAnimationFrame(sizeClosedFaqCards);
};
scheduleClosedFaqSize();
window.addEventListener('resize', scheduleClosedFaqSize);
mobileFaq.addEventListener('change', scheduleClosedFaqSize);
document.fonts?.ready.then(scheduleClosedFaqSize);

document.querySelectorAll('.faq-item').forEach(item => {
  const summary = item.querySelector('summary');
  const answer = item.querySelector('.faq-answer');
  const icon = item.querySelector('.faq-symbol img');
  let expanded = item.open;
  let animation;
  icon.src = expanded ? 'assets/faq-minus.svg' : 'assets/faq-plus.svg';
  summary.setAttribute('aria-expanded', String(expanded));
  const syncFaqSheetTrigger = () => {
    if (faqSheetMedia.matches) {
      summary.setAttribute('aria-haspopup', 'dialog');
      summary.setAttribute('aria-controls', 'faq-sheet');
      animation?.cancel();
      item.open = false;
      expanded = false;
      icon.src = 'assets/faq-plus.svg';
      summary.setAttribute('aria-expanded', 'false');
      answer.style.removeProperty('height');
      answer.style.removeProperty('overflow');
      animation = null;
    } else {
      summary.removeAttribute('aria-haspopup');
      summary.removeAttribute('aria-controls');
    }
  };
  syncFaqSheetTrigger();
  faqSheetMedia.addEventListener('change', syncFaqSheetTrigger);
  summary.addEventListener('click', event => {
    event.preventDefault();
    if (faqSheetMedia.matches) {
      openFaqSheet(item, summary);
      return;
    }
    const opening = !expanded;
    const start = item.open ? answer.getBoundingClientRect().height : 0;
    animation?.cancel();
    if (opening) item.open = true;
    expanded = opening;
    summary.setAttribute('aria-expanded', String(expanded));
    icon.src = expanded ? 'assets/faq-minus.svg' : 'assets/faq-plus.svg';
    const end = opening ? answer.scrollHeight : 0;
    answer.style.height = `${start}px`;
    answer.style.overflow = 'hidden';
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 360;
    animation = answer.animate([
      { height: `${start}px`, opacity: opening ? 0 : 1 },
      { height: `${end}px`, opacity: opening ? 1 : 0 }
    ], { duration, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    animation.onfinish = () => {
      if (!expanded) item.open = false;
      answer.style.removeProperty('height');
      answer.style.removeProperty('overflow');
      animation = null;
    };
  });
  item.addEventListener('click', event => {
    if (!faqSheetMedia.matches || event.target.closest('summary')) return;
    openFaqSheet(item, summary);
  });
});

let faqDragStartX = 0;
let faqDragStartScroll = 0;
let faqPointerId = null;
let faqSuppressClick = false;
const faqSnap = createSoftSnapScroller(faqList, '.faq-item', () => mobileFaq.matches);
faqList.addEventListener('pointerdown', event => {
  if (!mobileFaq.matches || event.pointerType !== 'mouse' || event.button !== 0) return;
  faqPointerId = event.pointerId;
  faqDragStartX = event.clientX;
  faqDragStartScroll = faqList.scrollLeft;
  faqSuppressClick = false;
});
faqList.addEventListener('pointermove', event => {
  if (event.pointerId !== faqPointerId) return;
  const distance = event.clientX - faqDragStartX;
  if (Math.abs(distance) <= 5 && !faqSuppressClick) return;
  if (!faqSuppressClick) {
    faqSuppressClick = true;
    faqList.classList.add('is-dragging');
    faqList.setPointerCapture(event.pointerId);
  }
  faqList.scrollLeft = faqDragStartScroll - distance;
});
const stopFaqDrag = event => {
  if (event.pointerId !== faqPointerId) return;
  faqPointerId = null;
  faqList.classList.remove('is-dragging');
  window.setTimeout(() => { faqSuppressClick = false; }, 0);
};
window.addEventListener('pointerup', stopFaqDrag);
window.addEventListener('pointercancel', stopFaqDrag);
faqList.addEventListener('lostpointercapture', stopFaqDrag);
faqList.addEventListener('dragstart', event => event.preventDefault());
faqList.addEventListener('click', event => {
  if (!faqSuppressClick) return;
  event.preventDefault();
  event.stopPropagation();
  faqSuppressClick = false;
}, true);
faqList.addEventListener('keydown', event => {
  if (!mobileFaq.matches || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
  event.preventDefault();
  faqSnap.stop();
  faqList.scrollBy({ left: (event.key === 'ArrowRight' ? 1 : -1) * (faqList.clientWidth - 56), behavior: 'smooth' });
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
