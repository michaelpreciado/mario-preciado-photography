const repo = 'michaelpreciado/mario-preciado-photography';
const catalogPath = 'assets/gallery.json';
const connect = document.querySelector('#connect');
const editor = document.querySelector('#editor');
const fields = document.querySelector('#fields');
const uploads = document.querySelector('#uploads');
const list = document.querySelector('#photos');
const status = document.querySelector('#status');

let token;
let branch;
let catalogSha;
let photos = [];
const pending = new Map();
let dirty = false;

async function github(path = '', method = 'GET', body) {
  const response = await fetch('https://api.github.com/repos/' + repo + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('GitHub returned ' + response.status + ': ' + (await response.json()).message);
  return response.json();
}

function report(message) {
  status.textContent = message;
}

function render() {
  list.replaceChildren();
  photos.forEach((photo, index) => {
    const row = document.createElement('li');
    const image = document.createElement('img');
    image.src = pending.get(photo.id)?.preview || photo.preview || photo.src;
    image.alt = '';
    const form = document.createElement('div');

    for (const [key, text, limit] of [['title', 'Title', 100], ['caption', 'Caption', 300], ['alt', 'Alt text', 250]]) {
      const label = document.createElement('label');
      label.textContent = text;
      const input = document.createElement(key === 'title' ? 'input' : 'textarea');
      input.maxLength = limit;
      input.value = photo[key];
      input.required = key !== 'caption';
      input.addEventListener('input', () => {
        photo[key] = input.value;
        dirty = true;
      });
      label.append(input);
      form.append(label);
    }

    const actions = document.createElement('div');
    actions.className = 'actions';
    for (const [offset, text] of [[-1, 'Move up'], [1, 'Move down']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.disabled = !photos[index + offset];
      button.addEventListener('click', () => {
        photos.splice(index, 1);
        photos.splice(index + offset, 0, photo);
        dirty = true;
        render();
        list.children[index + offset].querySelector('input').focus();
      });
      actions.append(button);
    }
    if (pending.has(photo.id)) {
      const discard = document.createElement('button');
      discard.type = 'button';
      discard.textContent = 'Discard upload';
      discard.addEventListener('click', () => {
        URL.revokeObjectURL(pending.get(photo.id).preview);
        pending.delete(photo.id);
        photos.splice(index, 1);
        render();
        uploads.focus();
      });
      actions.append(discard);
    }
    form.append(actions);
    row.append(image, form);
    list.append(row);
  });
}

connect.addEventListener('submit', async event => {
  event.preventDefault();
  const input = document.querySelector('#token');
  const button = connect.querySelector('button');
  button.disabled = true;
  token = input.value.trim();
  try {
    ({ default_branch: branch } = await github());
    const head = await github('/commits/' + encodeURIComponent(branch));
    const file = await github('/contents/' + catalogPath + '?ref=' + head.sha);
    catalogSha = file.sha;
    photos = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content), c => c.charCodeAt(0))));
    for (const photo of photos) {
      if (photo.src.startsWith('/assets/uploads/')) {
        photo.preview = 'https://raw.githubusercontent.com/' + repo + '/' + encodeURIComponent(branch) + photo.src;
      }
    }
    input.value = '';
    connect.hidden = true;
    editor.hidden = false;
    render();
    report('Connected. Changes are saved only when you publish.');
    uploads.focus();
  } catch (error) {
    token = undefined;
    report(error.message + ' The admin update must be merged before connecting.');
  } finally {
    button.disabled = false;
  }
});

async function prepareImage(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Choose a JPEG, PNG, or WebP image.');
  if (file.size > 35 * 1024 * 1024) throw new Error('Choose an image under 35 MB.');
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  try {
    const context = canvas.getContext('2d', { alpha: false });
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  } finally {
    bitmap.close();
  }
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  if (!blob) throw new Error('Could not prepare the image.');
  return { blob, width: canvas.width, height: canvas.height };
}

uploads.addEventListener('change', async () => {
  const files = [...uploads.files];
  uploads.value = '';
  fields.disabled = true;
  const failures = [];
  for (const file of files) {
    try {
      const { blob, width, height } = await prepareImage(file);
      const id = crypto.randomUUID();
      pending.set(id, { blob, preview: URL.createObjectURL(blob) });
      photos.push({ id, title: file.name.replace(/\.[^.]+$/, '').slice(0, 100), caption: '', alt: '', src: '/assets/uploads/' + id + '.jpg', width, height });
      dirty = true;
    } catch (error) {
      failures.push(file.name + ': ' + error.message);
    }
  }
  render();
  fields.disabled = false;
  report(failures.join(' ') || 'Photos added. Enter alt text before publishing.');
});

function dataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

editor.addEventListener('submit', async event => {
  event.preventDefault();
  if (!dirty) return report('There are no changes to publish.');
  if (photos.some(photo => !photo.title.trim() || !photo.alt.trim())) {
    return report('Each photo needs a title and alt text.');
  }

  fields.disabled = true;
  report('Publishing gallery…');
  try {
    const head = await github('/commits/' + encodeURIComponent(branch));
    const current = await github('/contents/' + catalogPath + '?ref=' + head.sha);
    if (catalogSha !== current.sha) {
      throw new Error('The gallery changed on GitHub after you opened it. Copy your edits before reloading.');
    }
    const tree = [];
    for (const photo of photos) {
      const upload = pending.get(photo.id);
      if (!upload) continue;
      const blob = await github('/git/blobs', 'POST', { content: await dataUrl(upload.blob), encoding: 'base64' });
      tree.push({ path: photo.src.slice(1), mode: '100644', type: 'blob', sha: blob.sha });
    }
    const catalog = photos.map(({ preview, ...photo }) => photo);
    const catalogBlob = await github('/git/blobs', 'POST', {
      content: JSON.stringify(catalog, null, 2) + '\n', encoding: 'utf-8',
    });
    tree.push({ path: catalogPath, mode: '100644', type: 'blob', sha: catalogBlob.sha });
    const result = await github('/git/trees', 'POST', { base_tree: head.commit.tree.sha, tree });
    const commit = await github('/git/commits', 'POST', { message: 'Update photography gallery', tree: result.sha, parents: [head.sha] });
    await github('/git/refs/heads/' + encodeURIComponent(branch), 'PATCH', { sha: commit.sha, force: false });
    catalogSha = catalogBlob.sha;
    for (const photo of photos) {
      const upload = pending.get(photo.id);
      if (upload) photo.preview = upload.preview;
    }
    pending.clear();
    dirty = false;
    render();
    report('Published to GitHub. The public gallery will update after the site deploys.');
  } catch (error) {
    report(error.message + ' Your edits are still here.');
  } finally {
    fields.disabled = false;
  }
});

window.addEventListener('beforeunload', event => {
  if (dirty) {
    event.preventDefault();
    event.returnValue = '';
  }
});
