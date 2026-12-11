const therapyBenefits = document.querySelector('.therapy-v2-benefits');
const therapyBenefitsSwipeMedia = window.matchMedia('(max-width: 768px)');
const therapyBenefitsSnap = createSoftSnapScroller(therapyBenefits, 'article', () => therapyBenefitsSwipeMedia.matches);

therapyBenefits.setAttribute('role', 'region');
therapyBenefits.setAttribute('aria-label', 'Преимущества терапии — горизонтальная прокрутка');

function syncTherapyBenefitsKeyboardAccess() {
  if (therapyBenefitsSwipeMedia.matches) therapyBenefits.tabIndex = 0;
  else therapyBenefits.removeAttribute('tabindex');
}
syncTherapyBenefitsKeyboardAccess();
therapyBenefitsSwipeMedia.addEventListener('change', syncTherapyBenefitsKeyboardAccess);

let therapyBenefitsStartX = 0;
let therapyBenefitsStartScroll = 0;
let therapyBenefitsPointerId = null;

therapyBenefits.addEventListener('pointerdown', event => {
  if (!therapyBenefitsSwipeMedia.matches || event.pointerType !== 'mouse' || event.button !== 0) return;
  therapyBenefitsStartX = event.clientX;
  therapyBenefitsStartScroll = therapyBenefits.scrollLeft;
  therapyBenefitsPointerId = event.pointerId;
  therapyBenefits.setPointerCapture(therapyBenefitsPointerId);
});
therapyBenefits.addEventListener('pointermove', event => {
  if (event.pointerId !== therapyBenefitsPointerId) return;
  const distance = event.clientX - therapyBenefitsStartX;
  if (Math.abs(distance) <= 5 && !therapyBenefits.classList.contains('is-dragging')) return;
  therapyBenefits.classList.add('is-dragging');
  therapyBenefits.scrollLeft = therapyBenefitsStartScroll - distance;
});
function stopTherapyBenefitsDrag(event) {
  if (event.pointerId !== therapyBenefitsPointerId) return;
  therapyBenefitsPointerId = null;
  therapyBenefits.classList.remove('is-dragging');
}
therapyBenefits.addEventListener('pointerup', stopTherapyBenefitsDrag);
therapyBenefits.addEventListener('pointercancel', stopTherapyBenefitsDrag);
therapyBenefits.addEventListener('lostpointercapture', stopTherapyBenefitsDrag);
therapyBenefits.addEventListener('dragstart', event => event.preventDefault());
therapyBenefits.addEventListener('keydown', event => {
  if (!therapyBenefitsSwipeMedia.matches || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
  event.preventDefault();
  therapyBenefitsSnap.stop();
  therapyBenefits.scrollBy({ left: (event.key === 'ArrowRight' ? 1 : -1) * 280, behavior: 'smooth' });
});
