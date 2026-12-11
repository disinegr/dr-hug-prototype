const therapyHero = document.querySelector('.therapy-v2-hero-art');

if (therapyHero) {
  const photos = [...therapyHero.querySelectorAll('.therapy-v2-hero-photo')];
  const buttons = [...therapyHero.querySelectorAll('.therapy-v2-hero-switcher button')];

  buttons.forEach(button => {
    button.addEventListener('click', () => {
      const selectedPhoto = button.dataset.photo;
      photos.forEach(photo => { photo.hidden = photo.dataset.photo !== selectedPhoto; });
      buttons.forEach(item => { item.setAttribute('aria-pressed', String(item === button)); });
    });
  });
}
