/* ============================================================================
 * contract.js — 12 sistemin ortak kontratının TEK kaynağı: hangi sistem hangi statı ne kadar
 * değiştirebilir, ne kadar iyileştirebilir, hangi olayı dinler ve yayınlar.
 * İzin listesidir: burada yazmayan her şey yasaktır. core.js bu tabloyu uygular, ARCHITECTURE.md
 * tabloları buradan üretilir, tests/v2.contract.test.mjs ikisini de denetler.
 * ==========================================================================*/
import { ROOM_KINDS } from './progression.js';

const freeze = Object.freeze;
const table = rows => freeze(Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, freeze(v)])));

/* ==================== OYUNCU STATLARI ==================== */
/* kalici: bütün kalıcı sistemlerin TOPLAM tavanı • gecici: perde kartları ve ultinin toplam tavanı
 * carpan: taban × (1 + kalıcı) × (1 + geçici) • toplam: taban + kalıcı + geçici
 * Aynı katmandaki katkılar toplanır, asla birbiriyle çarpılmaz: çarpan patlamasını önleyen kural budur.
 * Sert tavan ayrıca yazılmaz; iki tavanın sonucudur (stats.js → hardCap). */
export const STATS = table({
  hasar:             { ad: 'Kılıç hasarı',            tur: 'carpan', taban: 1,    kalici: 0.30, gecici: 0.20 },
  saldiri_hizi:      { ad: 'Saldırı hızı',            tur: 'carpan', taban: 1,    kalici: 0.10, gecici: 0.10 },
  kritik_sans:       { ad: 'Kritik şansı',            tur: 'toplam', taban: 0.08, kalici: 0.12, gecici: 0.08 },
  kritik_hasar:      { ad: 'Kritik çarpanı (kilitli)', tur: 'carpan', taban: 2,   kalici: 0,    gecici: 0 },
  menzil:            { ad: 'Kılıç menzili',           tur: 'carpan', taban: 1,    kalici: 0.10, gecici: 0.15 },
  yan_hasar:         { ad: 'Yan hasar (kılıç hasarına oranı)', tur: 'toplam', taban: 0, kalici: 0.16, gecici: 0.10 },
  max_can:           { ad: 'Maksimum can',            tur: 'carpan', taban: 1,    kalici: 0.20, gecici: 0.15 },
  hasar_azaltma:     { ad: 'Hasar azaltma',           tur: 'toplam', taban: 0,    kalici: 0.06, gecici: 0.06 },
  kalkan:            { ad: 'Oda başına kalkan (maks. cana oranı)', tur: 'toplam', taban: 0, kalici: 0.08, gecici: 0.08 },
  hareket_hizi:      { ad: 'Hareket hızı (birim/sn)', tur: 'toplam', taban: 250,  kalici: 50,   gecici: 20 },
  atilma_beklemesi:  { ad: 'ATIL beklemesi azalması', tur: 'toplam', taban: 0,    kalici: 0.15, gecici: 0.15 },
  yetenek_beklemesi: { ad: 'DÖN ve ULTİ beklemesi azalması', tur: 'toplam', taban: 0, kalici: 0.15, gecici: 0.15 },
  altin:             { ad: 'Altın kazancı',           tur: 'carpan', taban: 1,    kalici: 0.40, gecici: 0.25 }
});

/* ==================== DÜNYA SINIRLARI ==================== */
/* Rakip, tuzak ve ayna tarafı. Yalnızca `sahip` belirler, değer her zaman aralığa kırpılır. */
export const WORLD = table({
  zorluk:          { ad: 'Bölüm zorluğu Z',              min: 1,    max: 4,    sahip: ['bolumler'] },
  rakip_sayisi:    { ad: 'Aynı anda canlı rakip',        min: 0,    max: 14,   sahip: ['rakipler'] },
  saldiran_sayisi: { ad: 'Aynı anda saldıran rakip',     min: 1,    max: 5,    sahip: ['rakipler'] },
  mermi_hizi:      { ad: 'Rakip mermisi (birim/sn)',     min: 420,  max: 520,  sahip: ['rakipler'] },
  yer_tehlikesi:   { ad: 'Aynı anda yer tehlikesi',      min: 0,    max: 3,    sahip: ['tuzaklar'] },
  uyari_suresi:    { ad: 'Saldırı uyarısı (sn)',         min: 0.45, max: 2,    sahip: ['rakipler', 'tuzaklar', 'ayna'] },
  ayna_algisi:     { ad: 'Aynanın tepki gecikmesi (sn)', min: 0.20, max: 0.45, sahip: ['ayna'] }
});

/* ==================== ORTAK İYİLEŞME BÜTÇESİ ==================== */
/* Bütün oranlar o anki maksimum canadır. `havuz` dolu başlar, saniyede `dolum` kadar geri gelir; `tavan` oda türüne göre
 * bütün kaynakların toplam sınırıdır. Kaynak payları: SYSTEMS → iyilesme. Uygulayan: healing-budget.js */
export const HEALING = freeze({
  havuz: 0.08,
  dolum: 0.012,
  tavan: freeze({ oda: 0.25, ara_boss: 0.30, buyuk_boss: 0.35, ayna: 0.15 })
});

/* ==================== OLAY KATALOĞU ==================== */
/* Olay, olmuş bir şeyin haberidir; emir değildir. `alanlar` yükte zorunludur. `cekirdek`: savaş motoru ve cüzdan. */
export const CORE = 'cekirdek';
export const SHELL = 'kabuk';
const equips = ['demirci', 'tilsimlar', 'runler', 'kostumler', 'ustalik', 'ulti', 'vitrin'];
export const EVENTS = table({
  oda_basladi:       { yayan: ['bolumler', 'ayna'], alanlar: ['bolum', 'perde', 'oda', 'tur'], aciklama: 'Oda veya düello başladı; iyileşme bütçesi yenilenir' },
  oda_bitti:         { yayan: ['bolumler', 'ayna'], alanlar: ['bolum', 'sure', 'hasarsiz'],        aciklama: 'Oda veya düello kazanıldı' },
  kart_secildi:      { yayan: ['bolumler'],         alanlar: ['kart'],                         aciklama: 'Perde kartı alındı' },
  perde_tamamlandi:  { yayan: ['bolumler'],         alanlar: ['perde', 'sure'],                aciklama: 'Perdenin 10. odası geçildi; kartlar sıfırlanır' },
  vurus_isabet:      { yayan: [CORE], alanlar: ['hamle', 'hasar', 'kritik', 'x', 'y'],         aciklama: 'KILIÇ rakibe değdi. Yan hasar bu olayı yayınlamaz' },
  atilma_yapildi:    { yayan: [CORE], alanlar: ['x', 'y', 'dx', 'dy'],                         aciklama: 'ATIL kullanıldı' },
  kusursuz_kacinma:  { yayan: [CORE], alanlar: ['kaynak'],                                     aciklama: 'Uyarılı saldırıdan son anda kaçıldı' },
  clash:             { yayan: [CORE], alanlar: ['kaynak'],                                     aciklama: 'Kılıç Çarpışması' },
  hasar_alindi:      { yayan: [CORE], alanlar: ['miktar', 'kaynak', 'kalan'],                  aciklama: 'Oyuncunun canı veya kalkanı azaldı' },
  rakip_kesildi:     { yayan: [CORE], alanlar: ['rakip', 'x', 'y'],                            aciklama: 'Rakip düştü' },
  boss_gecildi:      { yayan: [CORE], alanlar: ['bolum', 'tur', 'ilk'],                        aciklama: 'Ara veya büyük boss düştü' },
  yenilgi:           { yayan: [CORE], alanlar: ['bolum', 'perde', 'neden'],                    aciklama: 'Oyuncu düştü; perde başına dönülür' },
  altin_kazanildi:   { yayan: [CORE], alanlar: ['miktar', 'kaynak'],                           aciklama: 'Altın cüzdana İŞLENDİ' },
  ulti_kullanildi:   { yayan: ['ulti'],     alanlar: ['ulti'],                                 aciklama: 'Ulti başladı' },
  ayna_yenildi:      { yayan: ['ayna'],     alanlar: ['perde', 'kademe', 'ilk'],               aciklama: 'Ayna kademesi geçildi' },
  gorev_tamamlandi:  { yayan: ['gunluk'],   alanlar: ['gorev'],                                aciklama: 'Günlük görev hedefe ulaştı' },
  kusanma_degisti:   { yayan: equips,       alanlar: ['sistem'],                               aciklama: 'Satın alma, yükseltme veya kuşanma; statlar yeniden hesaplandı' }
});
/* Kaydın yazıldığı güvenli anlar. Savaşın ortasında kayıt yazılmaz. */
export const SAFE_POINTS = freeze(['oda_bitti', 'perde_tamamlandi', 'yenilgi', 'ayna_yenildi', 'gorev_tamamlandi', 'kusanma_degisti']);

/* ==================== 12 SİSTEM ==================== */
/* katman: 'kalici' payı bölümle açılır ve 550'de tam olur • 'gecici' perde veya ulti süresince geçerlidir • null: stata dokunmaz
 * stat: { stat: en çok katkı } • dunya: belirleyebildiği WORLD anahtarları • iyilesme: ortak bütçeden oda başına en çok alabileceği pay
 * cuzdan: 'kazanir' | 'harcar' | 'ikisi' | null. Sıra, olayların teslim ve hesaplama sırasıdır: değiştirme. */
const system = (id, ad, katman, rol, yasak, { stat = {}, dunya = [], iyilesme = 0, cuzdan = null, dinler = [] } = {}) =>
  freeze({ id, ad, katman, rol, yasak, stat: freeze(stat), dunya: freeze(dunya), iyilesme, cuzdan, dinler: freeze(dinler) });

export const SYSTEMS = freeze([
  system('bolumler', 'Bölümler', 'gecici',
    'Perde ve oda akışı, zorluk eğrisi, perde kartları, oda ödülü',
    'Kalıcı güç vermez. Kart perde sonunda silinir.',
    {
      stat: { hasar: 0.20, saldiri_hizi: 0.05, kritik_sans: 0.08, menzil: 0.15, yan_hasar: 0.10, max_can: 0.15, hasar_azaltma: 0.03, kalkan: 0.08, hareket_hizi: 20, atilma_beklemesi: 0.15, yetenek_beklemesi: 0.15, altin: 0.25 },
      dunya: ['zorluk'], iyilesme: 0.12, cuzdan: 'kazanir', dinler: ['rakip_kesildi', 'boss_gecildi', 'yenilgi']
    }),
  system('rakipler', 'Rakipler', null,
    'Rakip rolleri, nitelikler, saldırı sırası ve kuşatma',
    'Bölüme göre ikinci bir can veya hasar çarpanı yazamaz; tek kaynak zorluk eğrisidir.',
    { dunya: ['rakip_sayisi', 'saldiran_sayisi', 'mermi_hizi', 'uyari_suresi'], dinler: ['oda_basladi', 'oda_bitti', 'yenilgi'] }),
  system('tuzaklar', 'Tuzaklar', null,
    'Yer tehlikeleri ve zamanlaması',
    'Uyarısız hasar veremez, oyuncuyu tam kilitleyemez, VUR düğmelerinin altına kurulamaz.',
    { dunya: ['yer_tehlikesi', 'uyari_suresi'], dinler: ['oda_basladi', 'oda_bitti', 'yenilgi'] }),
  system('ayna', 'Ayna Düellosu', null,
    'Ayna rakibinin aklı, kademeler ve düello ödülü',
    'Oyuncunun statını artıramaz veya azaltamaz. Tuşu doğrudan okuyamaz, yalnızca gecikmeli algılar.',
    { dunya: ['ayna_algisi', 'uyari_suresi'], cuzdan: 'kazanir', dinler: ['vurus_isabet', 'atilma_yapildi', 'kusursuz_kacinma', 'clash', 'ulti_kullanildi', 'yenilgi'] }),
  system('demirci', 'Demirci', 'kalici',
    'Ham sayılar: hasar, can, kritik, altın',
    'Yeni davranış, alan etkisi veya element ekleyemez.',
    { stat: { hasar: 0.30, kritik_sans: 0.06, max_can: 0.12, hareket_hizi: 30, yetenek_beklemesi: 0.05, altin: 0.25 }, iyilesme: 0.06, cuzdan: 'harcar' }),
  system('tilsimlar', 'Tılsımlar', 'kalici',
    'Savunma ve fayda',
    'Hasar, kritik, saldırı hızı ve menzil veremez.',
    { stat: { max_can: 0.08, hasar_azaltma: 0.06, kalkan: 0.05, hareket_hizi: 20, altin: 0.15 }, iyilesme: 0.06, cuzdan: 'harcar', dinler: ['oda_basladi', 'hasar_alindi', 'kusursuz_kacinma'] }),
  system('runler', 'Rünler', 'kalici',
    'Kılıcın vuruşuna element: yanma, yavaşlatma, zincir',
    'Kılıç hasarını artıramaz. Verdiği yan hasar kritik, kombo veya başka bir rün tetiklemez.',
    { stat: { yan_hasar: 0.08, kritik_sans: 0.06 }, iyilesme: 0.06, cuzdan: 'harcar', dinler: ['vurus_isabet', 'rakip_kesildi'] }),
  system('kostumler', 'Kostümler', 'kalici',
    'Görünüm ve tek bir imza yetenek',
    'Kılıç hasarını, canı ve altını artıramaz. Aynı anda tek kostüm işler.',
    { stat: { yan_hasar: 0.08, kalkan: 0.03, atilma_beklemesi: 0.05 }, iyilesme: 0.06, cuzdan: 'harcar', dinler: ['vurus_isabet', 'atilma_yapildi', 'kusursuz_kacinma', 'rakip_kesildi'] }),
  system('ustalik', 'Ustalık', 'kalici',
    'VUR, ATIL ve DÖN hamlelerinin davranışı',
    'Kılıç hasarı, can veya altın veremez. Altınla alınmaz; bölüm ilerledikçe hak açılır.',
    { stat: { saldiri_hizi: 0.10, menzil: 0.10, atilma_beklemesi: 0.10, yetenek_beklemesi: 0.10 }, iyilesme: 0.06, dinler: ['vurus_isabet', 'atilma_yapildi', 'clash', 'rakip_kesildi'] }),
  system('ulti', 'Ulti', 'gecici',
    'Tek bir büyük yetenek ve dolumu',
    'Kalıcı güç vermez, iyileştirmez. Etkisi süresi bitince tamamen kalkar.',
    { stat: { saldiri_hizi: 0.05, hasar_azaltma: 0.03 }, cuzdan: 'harcar', dinler: ['oda_basladi', 'vurus_isabet', 'kusursuz_kacinma'] }),
  system('gunluk', 'Günlük Görevler', null,
    'Günlük hedefler ve altın ödülü',
    'Stat, iyileşme veya savaş etkisi veremez. Savaşı yalnızca olaylardan izler.',
    { cuzdan: 'kazanir', dinler: ['oda_bitti', 'perde_tamamlandi', 'rakip_kesildi', 'boss_gecildi', 'kusursuz_kacinma', 'clash', 'ulti_kullanildi', 'ayna_yenildi'] }),
  system('vitrin', 'Vitrin', null,
    'Kozmetikler, rozetler ve paketler',
    'Stat, iyileşme veya savaş etkisi satamaz. Savaş sırasında hiçbir olay dinlemez.',
    { cuzdan: 'ikisi' })
]);
export const SYSTEM_IDS = freeze(SYSTEMS.map(s => s.id));
const BY_ID = new Map(SYSTEMS.map(s => [s.id, s]));
export const systemOf = id => BY_ID.get(id) || null;

/* ==================== KONTRATIN KENDİ TUTARLILIĞI ==================== */
/* Boş dizi: tablo kendi içinde tutarlı. Durum ekranı ve birim testi aynı denetimi çalıştırır. */
export function contractProblems() {
  const out = [], near = (a, b) => Math.abs(a - b) < 1e-9;
  if (SYSTEMS.length !== 12 || BY_ID.size !== 12) out.push('Sistem sayısı 12 değil');
  for (const [key, st] of Object.entries(STATS)) {
    for (const layer of ['kalici', 'gecici']) {
      const sum = SYSTEMS.filter(s => s.katman === layer).reduce((n, s) => n + (s.stat[key] || 0), 0);
      if (!near(sum, st[layer])) out.push(`${key}: ${layer} paylar toplamı ${sum}, tavan ${st[layer]}`);
    }
  }
  for (const s of SYSTEMS) {
    if (!s.katman && Object.keys(s.stat).length) out.push(`${s.id}: katmanı yok ama stat yazıyor`);
    for (const key of Object.keys(s.stat)) if (!STATS[key]) out.push(`${s.id}: tanınmayan stat ${key}`);
    for (const name of s.dinler) if (!EVENTS[name]) out.push(`${s.id}: tanınmayan olay ${name}`);
    for (const key of s.dunya) if (!WORLD[key]?.sahip.includes(s.id)) out.push(`${s.id}: ${key} sahibi değil`);
    if (s.iyilesme > Math.min(...Object.values(HEALING.tavan))) out.push(`${s.id}: iyileşme payı en düşük tavanı aşıyor`);
  }
  for (const [name, ev] of Object.entries(EVENTS)) {
    for (const id of ev.yayan) if (id !== CORE && !BY_ID.has(id)) out.push(`${name}: tanınmayan yayıncı ${id}`);
  }
  for (const [key, w] of Object.entries(WORLD)) {
    for (const id of w.sahip) if (!BY_ID.get(id)?.dunya.includes(key)) out.push(`${key}: ${id} izin listesinde yok`);
  }
  for (const kind of ROOM_KINDS) if (!(HEALING.tavan[kind] > 0)) out.push(`İyileşme tavanı eksik: ${kind}`);
  for (const name of SAFE_POINTS) if (!EVENTS[name]) out.push(`Tanınmayan güvenli an ${name}`);
  return out;
}
