// Share the Tiny CEO atlases, loading them only when the Meadow is visible.
(() => {
  const page = document.getElementById('smolpet');
  const data = JSON.parse(document.getElementById('smolpet-frames').textContent);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const birds = [...page.querySelectorAll('.bird')];
  const flock = [...page.querySelectorAll('[data-move]')];
  const poster = page.querySelector('.star');
  const rest = () => Math.random() < 0.25 ? 'sleep' : 'idle';

  function stop(el) {
    clearTimeout(el.reset);
    el.animation?.cancel();
  }

  function play(el, action, once = false) {
    stop(el);
    const bird = data[el.dataset.id];
    const sequence = bird.motions[action];
    const duration = sequence.reduce((total, [, ms]) => total + ms, 0);
    let elapsed = 0;
    const frames = sequence.map(([slot, ms]) => {
      const offset = elapsed / duration;
      elapsed += ms;
      const x = (slot % 8) * 100 / 7;
      const y = Math.floor(slot / 8) * 100 / 7;
      return {backgroundPosition: x + '% ' + y + '%', offset, easing: 'steps(1, end)'};
    });
    el.style.backgroundImage = 'url("assets/tiny-ceo/motion-studio/sprites/v12/' + bird.atlas + '")';
    el.style.backgroundPosition = frames[reduced.matches && once && frames.length > 1 ? 1 : 0].backgroundPosition;
    if (!reduced.matches && frames.length > 1) {
      frames.push({...frames.at(-1), offset: 1});
      el.animation = el.animate(frames, {duration, iterations: once ? 1 : Infinity});
    }
    if (once) el.reset = setTimeout(() => play(el, el === poster ? 'idle' : rest()), duration);
  }

  function select(button) {
    flock.forEach(item => item.setAttribute('aria-pressed', item === button));
    page.querySelector('.bio').textContent = button.dataset.bio;
  }

  for (const button of flock) {
    button.onclick = () => {
      select(button);
      play(button.querySelector('.bird'), button.dataset.move, true);
    };
  }
  for (const button of page.querySelectorAll('[data-m]')) {
    button.onclick = () => play(poster, button.dataset.m, true);
  }

  function refresh() {
    if (!page.classList.contains('active')) return birds.forEach(stop);
    select(flock[0]);
    for (const el of birds) play(el, el.closest('.list') ? rest() : el.dataset.act);
  }
  window.addEventListener('hashchange', refresh);
  reduced.addEventListener('change', refresh);
  refresh();
})();
