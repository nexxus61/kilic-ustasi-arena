/* ============================================================================
 * tests/v2.belge.test.mjs — ARCHITECTURE.md ve STORY.md'deki sayılar koddan okunur. Bir denge değişince burası kırılır: belge sayının gerisinde kalamaz.
 * Çalıştırma: node --test
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { RANK_AT } from '../v2/js/core/awaken.js';
import { CHARMS } from '../v2/js/core/charms.js';
import { COSTUMES, STEPS as GUISE_STEPS } from '../v2/js/core/costumes.js';
import { PRIZE } from '../v2/js/core/daily.js';
import { SHORTEST } from '../v2/js/core/day.js';
import { DUEL, TIERS, tierCount, tierOf, tierOpensAt } from '../v2/js/core/duel.js';
import { COST, shardsOf } from '../v2/js/core/embers.js';
import { FIGHTER_KITS } from '../v2/js/core/fighter-kits.js';
import { PARTS, PRICE, SHARD_STEPS, capOf } from '../v2/js/core/forge.js';
import { LOVER } from '../v2/js/core/lover.js';
import { MINDS, RHYTHM } from '../v2/js/core/mirror.js';
import { CURVES, OATHLESS, OPEN, growthAt } from '../v2/js/core/road.js';
import { ELEMENTS } from '../v2/js/core/runes.js';
import { SCHEMA, freshSave } from '../v2/js/core/save.js';
import { MARKS, TRAITS } from '../v2/js/core/traits.js';
import { ROLES, TRAPS } from '../v2/js/core/tuning.js';
import { CHARGE, RANK, ULTIS, WINDUP } from '../v2/js/core/ulti.js';
import { MACHINES } from '../v2/js/atlas/machines.js';
import { NODES } from '../v2/js/atlas/systems.js';

const read = f => readFileSync(new URL(`../v2/${f}`, import.meta.url), 'utf8'), arch = read('ARCHITECTURE.md'), story = read('STORY.md');
const tr = (n, d = 0) => n.toFixed(d).replace('.', ','), short = n => String(+n.toFixed(2)).replace('.', ','), pct = x => `%${short(x * 100)}`, gold = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const list = a => `${a.slice(0, -1).join(', ')} ve ${a.at(-1)}`;
const has = (text, part, why = '') => assert.ok(text.includes(part), `belgede yok${why && ` (${why})`}: ${part}`);

test('belge: yol, çağ ve rakip sayıları koddandır', () => {
  has(arch, `Yol ${OPEN} bölümdür`); const slope = k => (growthAt(100)[k] - growthAt(1)[k]) / (growthAt(200)[k] - growthAt(101)[k]);
  has(arch, `ikinci yüzden ${tr(slope('hp'), 1)} kat diktir`); has(arch, `en çok ${CURVES.trap.most}, ${CURVES.trap.late}'den sonra ${CURVES.trap.more}`); has(arch, `${CURVES.trap.from}. bölümde Diken ile başlar`);
  has(arch, `en çok ${tr(MARKS.most, 2)} kat hızlandırır`); has(arch, `${MARKS.pair}'den sonra bir odada iki nitelik karışır`);
  has(arch, `ilk çıktığında ${pct(OATHLESS.share[0])}, üç yüz bölüm sonra ${pct(OATHLESS.share[1])}`); assert.equal(OATHLESS.over, 300);
  for (const t of Object.values(TRAITS)) has(arch, `${t.ad} (${t.from})`, 'nitelik');
  for (const r of Object.values(ROLES)) { if (r.soy) has(arch, `${ROLES[r.soy].ad} (${r.from})`, r.ad); else if (r.from > 100) has(arch, `${r.ad} (${r.from})`, 'yeni rakip'); }
  for (const t of Object.values(TRAPS)) has(arch, `| ${t.ad} |`, 'tuzak');
});

test('belge: altın, Demirci ve Yasak Ocak bedelleri koddandır', () => {
  const G = CURVES.gold, P = PRICE; has(arch, `\`${G.base} + ${G.act} × perde\``); has(arch, `\`${P.base} + ${P.step} × seviye\``); has(arch, `\`${P.late.base} + ${P.late.step} × (seviye − 20)\``); has(arch, `\`${P.deep.base} + ${P.deep.step} × (seviye − 60)\``);
  has(arch, `Her parça ${capOf(OPEN)} seviyedir`); has(arch, `${list(Object.keys(SHARD_STEPS))}. seviyeye çıkmak Kırık da ister`);
  has(arch, `1000'e kadar ${shardsOf(OPEN)} öz eder`); const each = COST.oz.reduce((a, b) => a + b), all = each * Object.keys(PARTS).length; has(arch, `(${COST.oz.join(', ')}) ${all} özdür`); assert.ok(shardsOf(OPEN) >= all);
  has(arch, `altın (${COST.altin.map(gold).join(', ')})`); has(arch, `Kırık (${COST.kirik.slice(1).join(', ')}) da ister`);
});

test('belge: Ayna, Kırık ve kostüm sayıları koddandır', () => {
  TIERS.forEach((t, i) => has(arch, `| ${t.ad} | Perde ${tierOpensAt(i)} | ${tierOf(i).odul} | ${tr(MINDS[i].see, 2)} sn | ${MINDS[i].dodge} |`));
  const last = tierCount(OPEN / 10), odul = Array.from({ length: last }, (_, i) => tierOf(i).odul); assert.equal(last, 15); has(arch, `ilk kademe ${odul[0]}, on beşincisi ${odul.at(-1)}`); has(arch, `on beş ilk zafer ${DUEL.first * odul.reduce((a, b) => a + b)} Kırık`);
  has(arch, `günde en çok ${DUEL.daily}, İkinci Kitap'ta ${DUEL.dailyLate} öder`); assert.equal(RHYTHM.n, 6); has(arch, 'altı kesik atan okunur');
  const perde = Object.values(COSTUMES).map(c => c.perde).filter(Boolean); has(arch, `ötekileri ${list(perde)}. perdenin bossu`);
  const [open, ...more] = GUISE_STEPS.price; has(arch, `Açmak ${open}, sonraki dört basamak ${list(more)} Kırık'tır`); has(arch, `Dördüncü basamak ${GUISE_STEPS.perde[3]}., beşincisi ${GUISE_STEPS.perde[4]}. perdeyi bekler`);
});

test('belge: ulti, tılsım, rün, görev ve gün sayıları koddandır', () => {
  has(arch, `isabet ${pct(CHARGE.hit.vur)}, DÖN'ün isabeti ${pct(CHARGE.hit.don)}, düşen rakip ${pct(CHARGE.olum)}`); has(arch, `(${pct(CHARGE.kusursuz)})`); has(arch, `sonrakiler ${pct(CHARGE.ard)}`); has(arch, `\`WINDUP\` = ${tr(WINDUP, 2)} sn`);
  has(arch, `her biri ${pct(RANK.altin.per)}; ${RANK.altin.price.join(', ')} altın`); has(arch, `her biri ${pct(RANK.kirik.per)}; bedelleri ${list(RANK.kirik.price)} Kırık`);
  for (const [kind, x] of [...Object.values(ULTIS), ...Object.values(CHARMS)].entries()) { const row = arch.split('\n').find(l => l.startsWith(`| ${x.ad} |`)); assert.ok(row, `${kind}: ${x.ad}`); has(row, `Perde ${x.perde}, ${x.altin ? `${x.altin} altın` : 'bedava'} |`, x.ad); }
  const paid = Object.values(ELEMENTS).map(e => e.altin).filter(Boolean); has(arch, `${Math.min(...paid)}–${Math.max(...paid)} altındır`); has(arch, `görev başına ${pct(PRIZE.each)}, üçü bitince ${pct(PRIZE.all)} daha`); has(arch, `en az ${SHORTEST / 3600000} saat`);
});

test('belge: Sevgili, Uyanış ve kahraman sayıları koddandır', () => {
  has(arch, `750'de eşik ${pct(LOVER.kacis)}'dur`); has(arch, `1000'de ${pct(LOVER.faz)}'dir`); has(arch, `(\`pickMove\`, en çok ${pct(LOVER.uyum)})`); assert.equal(LOVER.ustuste, 2);
  has(story, `Can ${pct(LOVER.kacis)}: savaş anında kesilir`); has(story, `Can ${pct(LOVER.faz)}: can yenilenmez, ${tr(LOVER.gecis.iron, 1)} sn`); has(story, `En baskın 1 alışkanlık, hamle ağırlığı en çok ${pct(LOVER.uyum)}`); has(story, `En baskın 2 alışkanlık, en çok ${pct(LOVER.uyum)}`);
  for (const text of [arch, story]) has(text, `${list(RANK_AT)} geçilince`);
  const { alaz, sera } = FIGHTER_KITS; has(story, `menzilin dış ${pct(1 - alaz.pasif.olcu.uc)}'iyle`); assert.ok(sera.pasif.olcu && story.includes('en çok 3'));
});

test('belge: kayıt şeması, Motor Odası ve dosya listesi koddandır', () => {
  has(arch, `şema sürümü (${SCHEMA})`); for (const k of Object.keys(freshSave())) assert.match(arch, new RegExp(`^${k} +\\S`, 'm'), `kayıt alanı anlatılmamış: ${k}`);
  has(arch, `*Bağlar*: ${NODES.length} parçanın haritası`); assert.equal(MACHINES.length, 38); has(arch, 'Otuz sekiz hesap');
  /* Belgede adı geçen her dosya vardır. */
  for (const [, f] of arch.matchAll(/`((?:core|view|shell|atlas|css)\/[a-z-]+\.(?:js|css))`/g)) assert.ok(existsSync(new URL(`../v2/${f.startsWith('css') ? f : `js/${f}`}`, import.meta.url)), `olmayan dosya: ${f}`);
  assert.ok(!/\$[^$\n]*\\[a-z]+[^$\n]*\$/.test(arch + story), 'formüller düz metindir');
});
