(() => {
  const queryInput = document.querySelector('#articles-query');
  const grid = document.querySelector('#articles-grid');
  const empty = document.querySelector('#articles-empty');
  if (!queryInput || !grid || !empty) return;

  const cards = [...grid.querySelectorAll('.articles-card')];
  const normalize = value => value.toLocaleLowerCase('ru').replace(/ё/g, 'е').trim();

  queryInput.addEventListener('input', () => {
    const query = normalize(queryInput.value);
    let visibleCount = 0;
    cards.forEach(card => {
      const searchableText = normalize(`${card.querySelector('h2')?.textContent || ''} ${card.querySelector('p')?.textContent || ''}`);
      const visible = searchableText.includes(query);
      card.hidden = !visible;
      if (visible) visibleCount += 1;
    });
    empty.hidden = visibleCount > 0;
  });
})();
