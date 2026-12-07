// The inventory strip: items the player carries, drawn as small inline SVG icons.
// Click a slot to select an item, then click a hotspot to use it on something.
const ICONS = {
  oil: `<svg viewBox="0 0 32 32"><rect x="9" y="12" width="13" height="14" rx="3" fill="#c9a35c"/><path d="M22 14 L28 8" stroke="#c9a35c" stroke-width="3" stroke-linecap="round"/><path d="M9 16 Q4 12 7 8" stroke="#c9a35c" stroke-width="2.5" fill="none"/><rect x="13" y="8" width="5" height="4" fill="#8a6a2a"/></svg>`,
  fish: `<svg viewBox="0 0 32 32"><ellipse cx="15" cy="16" rx="9" ry="5" fill="#c8ccd4"/><path d="M24 16 L30 11 L30 21 Z" fill="#a8b0c0"/><circle cx="10" cy="14" r="1.6" fill="#222"/></svg>`,
  key: `<svg viewBox="0 0 32 32"><circle cx="11" cy="11" r="6" fill="none" stroke="#e8c86a" stroke-width="3"/><path d="M15 15 L26 26 M22 22 L26 18 M19 19 L23 15" stroke="#e8c86a" stroke-width="3" stroke-linecap="round"/></svg>`,
  lens: `<svg viewBox="0 0 32 32"><polygon points="16,4 26,16 16,28 6,16" fill="#9fd4e8" stroke="#5a9ab0" stroke-width="2"/><line x1="16" y1="4" x2="16" y2="28" stroke="#e8f6ff" stroke-width="1.5"/></svg>`,
  watch: `<svg viewBox="0 0 32 32"><circle cx="16" cy="18" r="9" fill="#e8c86a" stroke="#8a6a2a" stroke-width="2"/><circle cx="16" cy="18" r="6.5" fill="#f7efdc"/><line x1="16" y1="18" x2="16" y2="12.5" stroke="#333" stroke-width="1.8"/><line x1="16" y1="18" x2="20" y2="19.5" stroke="#333" stroke-width="1.8"/><path d="M16 9 Q16 4 19 3" stroke="#8a6a2a" stroke-width="2" fill="none"/></svg>`,
  shell: `<svg viewBox="0 0 32 32"><path d="M6 22 Q6 8 16 8 Q26 8 26 16 Q26 24 16 24 Q10 24 10 19 Q10 14 16 14" fill="none" stroke="#e8cdb0" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="18" r="2" fill="#e8cdb0"/></svg>`,
};

export const ITEM_DEFS = {
  oil: { id: 'oil', name: '油壶', icon: ICONS.oil },
  fish: { id: 'fish', name: '银鱼', icon: ICONS.fish },
  key: { id: 'key', name: '黄铜钥匙', icon: ICONS.key },
  lens: { id: 'lens', name: '备用透镜', icon: ICONS.lens },
  watch: { id: 'watch', name: '怀表', icon: ICONS.watch },
  shell: { id: 'shell', name: '海螺', icon: ICONS.shell },
};

const SLOT_COUNT = 5;

export class Inventory {
  constructor(barElement, onSelect) {
    this.bar = barElement;
    this.onSelect = onSelect;
    this.items = [];
    this.selectedId = null;
    this.render();
  }

  has(id) {
    return this.items.some((item) => item.id === id);
  }

  add(id) {
    if (this.has(id)) return false;
    this.items.push(ITEM_DEFS[id]);
    this.render();
    return true;
  }

  remove(id) {
    this.items = this.items.filter((item) => item.id !== id);
    if (this.selectedId === id) this.selectedId = null;
    this.render();
  }

  select(id) {
    this.selectedId = this.selectedId === id ? null : id;
    this.render();
    this.onSelect(this.selectedId);
  }

  selectByIndex(index) {
    const item = this.items[index];
    if (item) this.select(item.id);
  }

  render() {
    this.bar.innerHTML = '';
    for (let i = 0; i < SLOT_COUNT; i++) {
      const item = this.items[i];
      const slot = document.createElement('div');
      slot.className = 'slot' + (item ? '' : ' empty') + (item && this.selectedId === item.id ? ' selected' : '');
      slot.dataset.slot = String(i + 1);
      if (item) {
        slot.innerHTML = `${item.icon}<div class="name">${item.name}</div>`;
        slot.title = `${item.name}（按 ${i + 1} 选中）`;
        slot.addEventListener('click', (event) => {
          event.stopPropagation();
          this.select(item.id);
        });
      } else {
        slot.innerHTML = '<div class="name">·</div>';
      }
      this.bar.appendChild(slot);
    }
  }
}
