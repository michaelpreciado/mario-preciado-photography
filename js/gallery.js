// Keep the original static gallery available if the catalog fails to load.
export async function loadGallery() {
  const grid = document.querySelector('.work__seq');
  if (!grid || !/^\/work\/(?:index\.html)?$/.test(location.pathname)) return;

  try {
    const response = await fetch('/assets/gallery.json', { cache: 'no-cache', signal: AbortSignal.timeout(3500) });
    if (!response.ok) return;
    const photos = await response.json();
    const originals = new Map([...grid.children].map(frame => [frame.dataset.name, frame]));
    const frames = photos.map(photo => {
      let frame = originals.get(photo.id)?.cloneNode(true);
      if (!frame) {
        if (!/^\/assets\/uploads\/[a-f0-9-]+\.jpg$/.test(photo.src)) {
          throw new Error('Invalid image path');
        }
        frame = document.createElement('figure');
        frame.className = 'frame frame--grid';
        frame.dataset.name = photo.id;
        const link = document.createElement('a');
        link.className = 'frame__link';
        link.href = photo.src;
        const picture = document.createElement('picture');
        const image = document.createElement('img');
        image.src = photo.src;
        image.width = photo.width;
        image.height = photo.height;
        image.loading = 'lazy';
        image.decoding = 'async';
        picture.append(image);
        link.append(picture);
        frame.append(link);
      }
      frame.dataset.title = photo.title;
      frame.dataset.caption = photo.caption;
      frame.querySelector('img').alt = photo.alt;
      frame.querySelector('.frame__link').setAttribute('aria-label', 'View ' + photo.title);
      return frame;
    });
    grid.replaceChildren(...frames);
  } catch (error) {
    console.warn('Could not load the updated gallery.', error);
  }
}
