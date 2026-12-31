/* ============================================================================
 * loops.js — Kayıp Döngüler: geri dönen anı kırıkları ve yeniden izlenebilen sahneler. Yalnızca okur; hiçbir şeyi açmaz, kayda yazmaz.
 * ==========================================================================*/
import { LOOPS, replaysOf, shardsOf } from './lines.js';
import { showLoops } from './shell/loops-screen.js';

/* replay(sahne): sahneyi yeniden oynatır (scenes.js) • probe.kirik: Admin'in geçici açtığı veya kilitlediği kırıklar { kimlik: açık mı } */
export function createLoops({ getSave, visit, onBack, probe = {}, replay }) {
  function open() {
    let tab = 'memories'; const screen = showLoops({ title: LOOPS.title, note: LOOPS.subtitle, onBack }); visit(show); show();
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
