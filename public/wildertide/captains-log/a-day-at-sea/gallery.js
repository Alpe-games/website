const viewer = document.querySelector('#still-view');

if (typeof viewer.showModal === 'function') {
  const title = viewer.querySelector('h2');
  const enlarged = viewer.querySelector('img');

  document.querySelector('.stills').addEventListener('click', event => {
    const link = event.target.closest('.still');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }

    title.textContent = link.textContent.trim();
    viewer.showModal();
    event.preventDefault();
    enlarged.src = link.href;
  });

  viewer.addEventListener('close', () => enlarged.removeAttribute('src'));
}

const film = document.querySelector('.film video');
for (const cue of document.querySelectorAll('.cue a')) {
  cue.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    event.preventDefault();
    film.currentTime = Number(cue.hash.slice(3));
    film.focus({ preventScroll: true });
    film.scrollIntoView({ block: 'center' });
    film.play().catch(() => {
      // The native controls remain available if playback requires another tap.
    });
  });
}
