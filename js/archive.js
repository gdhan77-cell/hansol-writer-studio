import { $, setupTheme, registerServiceWorker } from './dom.js';
import { SLOTS } from './data/archive.js';

setupTheme();

// 정적 본문을 같은 내용으로 갈아 끼우므로 중복되지 않는다.
for (const [id, build] of Object.entries(SLOTS)) $(id).innerHTML = build();

const filters = [...document.querySelectorAll('.tl-filter')];
$('timelineFilters').hidden = false;
for (const button of filters) {
  button.addEventListener('click', () => {
    const group = button.dataset.filter;
    for (const f of filters) f.setAttribute('aria-pressed', String(f === button));
    let shown = 0;
    for (const item of document.querySelectorAll('.tl-item')) {
      item.hidden = group !== 'all' && item.dataset.group !== group;
      if (!item.hidden) shown += 1;
    }
    $('timelineState').textContent = `연표 ${shown}개를 보여 줍니다.`;
  });
}

registerServiceWorker();
