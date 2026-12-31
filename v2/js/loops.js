/* ============================================================================
 * loops.js — Kayıp Döngüler: geri dönen anı kırıkları ve yeniden izlenebilen sahneler. Yalnızca okur; hiçbir şeyi açmaz, kayda yazmaz.
 * ==========================================================================*/
import { LOOPS, replaysOf, shardsOf } from './lines.js';
import { runTab } from './refuge.js';
import { showLoops } from './shell/loops-screen.js';

/* replay(sahne): sahneyi yeniden oynatır (scenes.js) • probe.kirik: Admin'in geçici açtığı veya kilitlediği kırıklar { kimlik: açık mı } */
export function createLoops({ getSave, quality, visit, onBack, probe = {}, replay }) {
  function open() {
    let tab = 'memories'; const screen = showLoops({ title: LOOPS.title, note: LOOPS.subtitle, onBack }), room = runTab(screen.canvas, quality, { getSave, more: s => { const all = shardsOf(s, probe.kirik); return { yer: 'donguler', anilar: Math.round(12 * all.filter(x => x.open).length / (all.length || 1)) }; } }); visit(show, room.stop); show();
    function show() {
      const s = getSave(), { memories, replays } = LOOPS.tabs, shards = shardsOf(s, probe.kirik), list = replaysOf(s);
      screen.show({
        tabs: Object.entries(LOOPS.tabs).map(([id, t]) => ({ id, ad: t.label, on: id === tab, run() { tab = id; show(); } })),
        ...(tab === 'memories' ? { empty: shards.some(x => x.open) ? '' : memories.emptyText, shards } : { empty: list.length ? '' : replays.emptyText, hint: list.length ? replays.skipHint : '', scenes: list.map(x => ({ ...x, text: replays.watchButton, run: () => replay(x.id) })) })
      });
    }
  }
  return { open };
}
