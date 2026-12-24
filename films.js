// Films load only when someone clicks. Without JavaScript the links open the film files directly.
// The silent loops are separate: see the end of this file.
const dialog = document.querySelector('dialog.film');

function makeVideo(src) {
  const video = document.createElement('video');
  video.src = src;
  video.controls = true;
  video.playsInline = true;
  return video;
}

function stop(video) {
  video.pause();
  video.removeAttribute('src');
  video.load(); // also stops the download
  video.remove();
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[data-film]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();

  const video = makeVideo(link.href);
  document.querySelectorAll('video').forEach((other) => other.pause());

  dialog.querySelectorAll('video').forEach(stop);
  dialog.append(video);
  dialog.showModal();
  document.documentElement.style.overflow = 'hidden';
  updateLoops();
  video.focus();
  video.play().catch(() => {}); // the controls are there if the browser refuses
});

dialog.querySelector('button').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  if (dialog.open) return; // this signal can arrive late, after the next film has opened
  dialog.querySelectorAll('video').forEach(stop);
  document.documentElement.style.overflow = '';
  updateLoops();
});

// The silent loops (Entangled, brand film and skiing): each loads when it gets close and plays only while on screen.
// Click one, or press Enter or Space on it, to pause. With reduced motion, only the still shows.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function setUpLoop(box) {
  const video = document.createElement('video');
  const button = document.createElement('button');
  let near = false;
  let onScreen = false;
  let paused = false;

  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('aria-hidden', 'true'); // the still underneath carries the description
  button.type = 'button';

  function update() {
    const still = reducedMotion.matches;
    video.hidden = still;
    button.hidden = still;
    button.setAttribute('aria-label', (paused ? 'Play the ' : 'Pause the ') + box.dataset.name);
    if (!still && near && !video.src) video.src = box.dataset.loop;
    if (!still && onScreen && !paused && !dialog.open) video.play().catch(() => {});
    else video.pause();
  }

  box.append(video, button);
  button.addEventListener('click', () => {
    paused = !paused;
    update();
  });
  new IntersectionObserver(([entry]) => {
    near = near || entry.isIntersecting;
    update();
  }, { rootMargin: '400px' }).observe(box);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    update();
  }, { threshold: 0.2 }).observe(box);
  return update;
}

const loops = [...document.querySelectorAll('[data-loop]')].map(setUpLoop);
function updateLoops() {
  loops.forEach((update) => update());
}
reducedMotion.addEventListener('change', updateLoops);
