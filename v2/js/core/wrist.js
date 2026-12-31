/* ============================================================================
 * wrist.js — Bilek Karnesi: Savaş DNA'sının (dna.js) oyuncuya okunan hâli. En baskın alışkanlıklar bir oyun tarzına denk düşer; ilk cümle
 * tarzı, ikincisi en belirgin alışkanlığı söyler. Yalnızca okur: güç vermez, kayda yazmaz.
 * ==========================================================================*/
import { HABITS, HABIT_KEYS, percentOf } from './dna.js';

export const CALIBRATE = 5; // bu kadar oda okunmadan tarz söylenmez
/* Sıradan bir oyuncunun değeri ve ondan ne kadar sapmanın belirgin sayıldığı: her alışkanlığın ortası aynı yerde değildir. */
const USUAL = Object.freeze({ atilSikligi: [0.5, 0.25], donOrani: [0.4, 0.3], mesafeTercihi: [0.38, 0.2], ultiZamanlamasi: [0.5, 0.3], komboDisiplini: [0.55, 0.28], agresiflikBaskisi: [0.5, 0.28], pasifUstaligi: [0.45, 0.28], tehlikeRefleksi: [0.55, 0.28] });
const MOST = 2, CLEAR = 0.8; // tek alışkanlığın en çok ağırlığı • bundan zayıf eğilim "dengeli"dir

/* yon: tarzı kuran alışkanlıklar, 1 çok, −1 az */
const style = (ad, soz, yon = {}) => Object.freeze({ ad, soz, yon: Object.freeze(yon) });
export const STYLES = Object.freeze({
  hayalet: style('Hayalet Kaçınmacı', 'Kılıçlar senin bir an önce durduğun yeri kesiyor.', { atilSikligi: 1, tehlikeRefleksi: 1 }),
  kasirga: style('Ağır Kasırga', 'Kalabalık seni sarmıyor, sen kalabalığı kendi çevrende topluyorsun.', { donOrani: 1, agresiflikBaskisi: 1 }),
  ucMenzil: style('Uç Menzil Ustası', 'Çeliğin yalnızca son karışıyla konuşuyorsun; gerisine kimse yaklaşamıyor.', { mesafeTercihi: 1 }),
  bitirici: style('Keskin Bitirici', 'Başladığın hiçbir zinciri yarım bırakmıyor, son sözü ağır söylüyorsun.', { komboDisiplini: 1, agresiflikBaskisi: 1 }),
  yargic: style('Soğukkanlı Yargıç', 'Hükmünü en karanlık ana saklıyor, o ana kadar nabzını kimseye duyurmuyorsun.', { ultiZamanlamasi: 1, tehlikeRefleksi: 1 }),
  firtina: style('Kör Fırtına', 'Önünde ne varsa biçiyor, arkanda ne kaldığına bakmıyorsun.', { agresiflikBaskisi: 1, tehlikeRefleksi: -1 }),
  ritim: style('Ritim Ustası', 'Vuruşlarının arasında bir ezgi var ve onu hiç kaçırmıyorsun.', { pasifUstaligi: 1, komboDisiplini: 1 }),
  golge: style('Gölge Avcısı', 'Nefesini duyacak kadar yaklaşıyor, duyduğunda çoktan arkasında oluyorsun.', { mesafeTercihi: -1, atilSikligi: 1 }),
  stratejist: style('Sakin Stratejist', 'İlk hamleyi hep karşındakine bırakıyor, son hamleyi kendine saklıyorsun.', { agresiflikBaskisi: -1, ultiZamanlamasi: 1 }),
  kaya: style('Yerinden Oynamayan', 'Dalga geliyor, kırılıyor ve sen hâlâ aynı taşın üstündesin.', { atilSikligi: -1, mesafeTercihi: -1 }),
  vurkac: style('Rüzgâr Kesiği', 'Bir kez dokunuyor ve yok oluyorsun; yara sen gittikten sonra açılıyor.', { komboDisiplini: -1, atilSikligi: 1 }),
  fitil: style('Kısa Fitil', 'İçindeki ateşi bekletmiyor, dolduğu anda ortalığa salıyorsun.', { ultiZamanlamasi: -1, agresiflikBaskisi: 1 }),
  dengeli: style('Dengeli Düellocu', 'Hiçbir alışkanlığın ötekini ezmiyor; seni okumak isteyen boş bir sayfa buluyor.')
});
/* Alışkanlığın Sırça'daki karşılığı: [az, çok] */
const READ = Object.freeze({
  atilSikligi: ['Ayakların yere kök salmış, kaçmayı ancak son çare biliyorsun.', 'Ayakların çeliğinden önce karar veriyor.'],
  donOrani: ['Dönüşünü saklıyorsun, camda bıraktığın halka hep yarım.', 'Çevrende çizdiğin halka daha kapanmadan yenisi başlıyor.'],
  mesafeTercihi: ['Karşındakinin gözündeki yansımanı görecek kadar yakın duruyorsun.', 'Aranızdaki boşluğu bir kalkan gibi taşıyorsun.'],
  ultiZamanlamasi: ['Yeminin dolar dolmaz dudağından dökülüyor.', 'Yeminini son ana kadar dişlerinin arasında tutuyorsun.'],
  komboDisiplini: ['Zincirini erken bırakıyor, eksik halkaları camda çınlıyor.', 'Zincirinin son halkası her seferinde yerine oturuyor.'],
  agresiflikBaskisi: ['Kılıcın konuşmaktan çok dinliyor.', 'Kılıcın susmayı bilmiyor.'],
  pasifUstaligi: ['Bileğindeki sıcaklığı çoğu zaman fark etmeden soğutuyorsun.', 'Bileğindeki sıcaklığı tam tavında harcıyorsun.'],
  tehlikeRefleksi: ['Tehlike seni hep bir adım geç buluşturuyor kendinle.', 'Tehlike yaklaştıkça ellerin daha az titriyor.']
});

const lean = (dna, id) => { const [mid, width] = USUAL[id]; return Math.max(-MOST, Math.min(MOST, (dna[id] - mid) / width)); };
/* En belirgin n alışkanlık: [{ id, yon, guc }], tablo sırası eşitliği bozar */
export const leading = (dna, n = 3) => HABIT_KEYS.map(id => ({ id, guc: lean(dna, id) })).map(({ id, guc }) => ({ id, yon: guc >= 0 ? 1 : -1, guc: Math.abs(guc) })).sort((a, b) => b.guc - a.guc).slice(0, n);
/* Tarzın puanı, onu kuran alışkanlıkların o yöne ne kadar yattığıdır; hepsi aynı yönü göstermiyorsa tarz sayılmaz. */
export function styleOfWrist(dna) {
  let best = 'dengeli', top = CLEAR;
  for (const [id, { yon }] of Object.entries(STYLES)) { const parts = Object.entries(yon).map(([h, d]) => lean(dna, h) * d); if (!parts.length || Math.min(...parts) < 0.2) continue; const score = parts.reduce((a, b) => a + b, 0) / Math.sqrt(parts.length); if (score > top) { top = score; best = id; } }
  return best;
}
/* Ekranın ve profilin okuduğu karne. hazir: yeterince oda okundu mu */
export function readWrist(save) {
  const { dna } = save.hikaye, hazir = dna.ornek >= CALIBRATE, tarz = hazir ? styleOfWrist(dna) : '', [first] = leading(dna, 1), yuzde = percentOf(dna);
  return {
    hazir, oda: Math.min(CALIBRATE, dna.ornek), of: CALIBRATE, ornek: dna.ornek, tarz, ad: tarz ? STYLES[tarz].ad : '',
    soz: hazir ? `${STYLES[tarz].soz} ${READ[first.id][first.yon > 0 ? 1 : 0]}` : `Sırça henüz bileğini okuyor (${Math.min(CALIBRATE, dna.ornek)}/${CALIBRATE} oda)`,
    satirlar: HABIT_KEYS.map(id => ({ id, ad: HABITS[id].ad, az: HABITS[id].az, cok: HABITS[id].cok, yuzde: yuzde[id] })), baskin: hazir ? leading(dna, 3).map(x => x.id) : []
  };
}
