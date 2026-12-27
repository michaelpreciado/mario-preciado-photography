import { loadGallery } from './gallery.js';
import { initLightbox } from './lightbox.js';
import { initForm } from './form.js';

initForm();
loadGallery().then(initLightbox);

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

for (const video of document.querySelectorAll('.visuals video, .visuals-preview video')) {
  if (!('IntersectionObserver' in window)) break;

  let inView = false;
  let pausedByVisitor = false;
  let automaticPause = false;

  function syncPlayback() {
    if (!inView || document.hidden || motionPreference.matches) {
      if (!video.paused) {
        automaticPause = true;
        video.pause();
      }
      return;
    }

    if (!pausedByVisitor && video.paused) {
      video.play().catch(() => {
        // Native controls remain available when autoplay is blocked.
      });
    }
  }

  const toggle = video.closest('.visuals-preview')?.querySelector('.visuals-toggle');
  if (toggle) {
    const updateLabel = () => {
      toggle.textContent = video.paused ? 'Play preview' : 'Pause preview';
    };
    video.addEventListener('play', updateLabel);
    video.addEventListener('pause', updateLabel);
    toggle.addEventListener('click', () => {
      if (video.paused) {
        video.play().catch(updateLabel);
      } else {
        video.pause();
      }
    });
    toggle.hidden = false;
  }

  video.addEventListener('pause', () => {
    if (!automaticPause) pausedByVisitor = true;
    automaticPause = false;
  });
  video.addEventListener('play', () => { pausedByVisitor = false; });

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= 0.35;
    syncPlayback();
  }, { threshold: 0.35 });
  observer.observe(video);
  document.addEventListener('visibilitychange', syncPlayback);
  motionPreference.addEventListener('change', syncPlayback);
}
