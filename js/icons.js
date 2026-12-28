/* ============================================================================
 * icons.js — Satır içi SVG simgeler ve metindeki riskli emojileri onlara çeviren yardımcılar.
 * 🪙 ve 🪞 birçok telefonda (Android 11 ve öncesi, iOS 14.1 ve öncesi, Windows 10) boş kutu görünür; veri ve metinlerde
 * yine bu işaretler yazılır, ekrana basılırken simgeye döner. Hiçbir modülü import etmez.
 * ==========================================================================*/
const svg = body => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const line = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';

export const ICON = {
  altin: svg('<circle cx="12" cy="12.6" r="10.4" fill="#a8620f"/><circle cx="12" cy="11.4" r="10.4" fill="#f5c451"/>'
    + '<circle cx="12" cy="11.4" r="7.6" fill="#e3a02a" stroke="#ffe89e" stroke-width="1.3"/>'
    + '<path fill="#fff3bd" d="M12 5.8l1.55 3.9 4.15.3-3.2 2.65 1 4.05L12 14.5l-3.5 2.2 1-4.05L6.3 10l4.15-.3z"/>'),
  ayna: svg('<path d="M10.4 16h3.2l.7 6.4h-4.6z" fill="#8a5a1c" stroke="#3a240c" stroke-width="1"/>'
    + '<ellipse cx="12" cy="9.2" rx="8" ry="8.6" fill="#e3a02a" stroke="#3a240c" stroke-width="1"/>'
    + '<ellipse cx="12" cy="9.2" rx="5.7" ry="6.3" fill="#a9d8f5"/><path d="M8.6 11.4l5.2-6.2M11.2 13.4l4.2-5" stroke="#f4fcff" stroke-width="1.5" stroke-linecap="round" fill="none"/>'),
  damla: svg('<path d="M12 1.8c3.6 5 7 8.6 7 12.9a7 7 0 0 1-14 0c0-4.3 3.4-7.9 7-12.9z" fill="#e5384f" stroke="#7a1020" stroke-width="1"/>'
    + '<path d="M8.4 14.6a3.8 3.8 0 0 0 2.8 3.6" stroke="#ffd0d6" stroke-width="1.7" stroke-linecap="round" fill="none"/>'),
  tam: svg(`<path ${line} d="M3.5 8.5v-5h5M15.5 3.5h5v5M20.5 15.5v5h-5M8.5 20.5h-5v-5"/>`),
  titresim: svg(`<rect x="7.6" y="3.2" width="8.8" height="17.6" rx="2" ${line}/><path ${line} d="M10.8 17.4h2.4M4.4 8.2L2.6 10l1.8 2-1.8 2 1.8 1.8M19.6 8.2l1.8 1.8-1.8 2 1.8 2-1.8 1.8"/>`)
};

const GLYPHS = { '\u{1FA99}': ICON.altin, '\u{1FA9E}': ICON.ayna, '\u{1FA78}': ICON.damla };
const GLYPH = /([\u{1FA99}\u{1FA9E}\u{1FA78}])/u;

/* Yalnızca oyunun kendi HTML kalıpları içindir; oyuncunun yazdığı metin buraya verilmez. */
export function withIcons(html) { return html.replace(new RegExp(GLYPH, 'gu'), g => GLYPHS[g]); }

/* textContent gibi çalışır (metin asla HTML olarak yorumlanmaz), tek farkı işaretlerin SVG düğümüne dönmesidir. */
export function rich(el, text) {
  const parts = String(text).split(GLYPH);
  if (parts.length === 1) { el.textContent = text; return el; }
  el.replaceChildren(...parts.filter(Boolean).map(part => {
    if (!GLYPHS[part]) return part;
    const holder = document.createElement('template');
    holder.innerHTML = GLYPHS[part];
    return holder.content.firstChild;
  }));
  return el;
}
