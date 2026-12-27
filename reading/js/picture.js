import { ITEMS } from './content.js';
import { sceneSVG } from './scenes/index.js';

// Renders a task option (a list of picture ids) as one picture. An id is either a
// picture file (items.json) or a drawn scene (scenes.json, our own library).
export function picture(scene) {
  const wrap = document.createElement('span');
  wrap.className = 'picture';
  wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', scene.map(id => ITEMS[id].label).join(' and '));
  if (scene.length === 1 && ITEMS[scene[0]].scene) {
    wrap.classList.add('picture-scene');
    wrap.innerHTML = sceneSVG(ITEMS[scene[0]].scene);
    wrap.firstElementChild?.setAttribute('aria-hidden', 'true');
    return wrap;
  }
  for (const id of scene) {
    const img = document.createElement('img');
    img.className = 'picture-item';
    img.src = ITEMS[id].file;
    img.alt = '';
    img.draggable = false;
    wrap.append(img);
  }
  return wrap;
}
