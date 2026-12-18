import { initLightbox, setLightboxSet } from './lightbox.js';
import { initForm } from './form.js';

initLightbox();
initForm();

const categories = document.querySelector('.categories');
if (categories) {
  const buttons = categories.querySelectorAll('button');
  const frames = [...document.querySelectorAll('.frame')];
  // Stage projections and lighting studies from the concert archive.
  const visuals = new Set(['portfolio_001', 'portfolio_007', 'portfolio_008']);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const option of buttons) option.setAttribute('aria-pressed', option === button);
      for (const frame of frames) {
        frame.hidden = button.hasAttribute('data-visuals') && !visuals.has(frame.dataset.name);
      }
      setLightboxSet(frames.filter(frame => !frame.hidden));
    });
  }
  categories.hidden = false;
}
