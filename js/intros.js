/* ============================================================================
 * intros.js — Yeni rakip, boss ve tuzak tanıtımları. Her unsurun ilk çıktığı bölüm
 * (`stage`) data.js'teki gerçek üretim kurallarından okunur: normal rakip havuza, boss ve
 * tuzak arenaya kendi `stage` değerinde girer. Yalnızca data.js'i import eder.
 * ==========================================================================*/
import { ENEMIES, TRAPS } from './data.js';

/* Kimlik → oyuncuya ne yaptığını ve nasıl kaçınacağını söyleyen 1–2 kısa cümle. */
const ENEMY_TIPS = [
  'Doğrudan üstüne yürür, değince hasar verir. Yaklaşmasını bekle, 3’lü komboyla karşıla.',
  'Uzakta durup ok atar; atmadan önce yayını gerip nişan çizgisi gösterir. Yana kay, sonra atılıp yanına gir.',
  'Kalkanı hasarın %30’unu emer, çarparsa seni geri iter. Sıkışma; vur, geri çekil, tekrar vur.',
  'Kırmızı çizgiyle nişan alır ve o yöne hızla atılır. Çizgiden çık, hamle bitince sersemken vur.',
  'Üç alev topunu yelpaze gibi atar. Asası parlayınca topların arasından ya da yanından geç.',
  'Çevresine 8 yönlü mermi saçar, turuncu alan dolunca yeri sarsar. Alan belirince hemen dışına çık.',
  'Uzun mızrağıyla nişan alıp ileri fırlar. Çizginin yanına kay, hamleden sonra karşılık ver.',
  'Zehir şişesi fırlatır ve mesafesini korur. Düz çizgide kaçma, yana hareket edip yaklaş.',
  'Üçlü buz parçası atar ve senden uzak durur. Asası parlayınca yana kay, sonra dibine gir.',
  'Yavaş ama çok sert çarpar ve seni savurur. Çekicini kaldırınca geri çekil, inince vur.',
  'Çok hızlı atılır ve peşini bırakmaz. Atılmanı kırmızı çizgi belirince kullan.',
  'Asasında şimşek toplayıp üçlü yıldırım atar. Uzakta bekleme, atışlar arasında üstüne git.',
  'Taş gövdesi hasarın %30’unu emer ve yavaşlatmaya direnir. Kalabalığı temizle, onu sona bırak.',
  'Mermi halkası ve geniş yer sarsıntısı kullanır. Halkanın boşluğundan geç, sarsıntıda atılarak uzaklaş.',
  'Alev izi bırakarak üstüne atılır, çok can yakar. Hamlesini boşa çıkar; sersemlediği an senindir.',
  'Tahtından inen imparator hem mermi yağdırır hem yeri sarsar. Dibinde durma: vur, alan belirince çık.',
  'Tırpanını savurup bir hayalet gibi üstüne süzülür. Kırmızı çizginin dışında kal, geçince arkasından vur.',
  'Kristal okları serttir ve uzaktan gelir. Yay gerilince yana kay, atıştan hemen sonra dibine gir.',
  'Dev zırhı hasarı azaltır, çarpması seni uzağa fırlatır. Köşeye sıkışma, etrafında dönerek vur.',
  'Öngörülmez kürelerini üçlü yelpazeyle atar. Yana atıl ve mesafeyi hemen kapat.',
  'Ejder zırhlı boss yeri sarsar ve 8 yöne ateş saçar. Canı azalınca öfkelenir; acele etme, uyarıları izle.',
  'Boyutlar arasından ışık hızında atılır. Nişan çizgisi belirir belirmez yana kay.',
  'Güneş kalkanı hasarı azaltır, çarpması savurur. Yavaşlığından yararlan, vur ve uzaklaş.',
  'Son rakibin! Işık halkaları ve dev sarsıntılarla arenayı doldurur. Atılmanı sarsıntıya sakla, boşlukta vur.',
  'Taş kapının bekçisi! Beşli kaya yelpazesi atar, yeri sarsar ve çarpınca iter. Alan belirince çık, sonra yanına gir.',
  'Yedi buz mızrağını yelpaze gibi savurur; buz sarsıntısı seni yavaşlatır. Yelpazenin yanına geç, alandan erken çık.',
  'Uzun kırmızı çizgiyle nişan alıp üstüne fırlar, arada 8 yöne ateş saçar. Çizginin yanına kay; hamleden sonra sersemken vur.',
  'Art arda iki kez atılır; ikinci çizgi hemen ardından gelir. İkisini de atlat, sersemlediği an yüklen.',
  'Işık halkası, yer sarsıntısı ve uzun hamle kullanır. Uyarıya göre davran: çizgide yana, alanda dışarı, halkada boşluğa geç.'
];
const TRAP_TIPS = [
  'Yakınında kırmızı bir halka belirir, sonra dikenler fışkırır. Halka dolmadan dışına çık.',
  'Bulunduğun hizada yatay bir alev hattı püskürür. Yukarı veya aşağı kayarak şeritten çık.',
  'Yerde kısa süre kalan buzlu bir alan açılır; hasar verir ve yavaşlatır. Üstünden geçme, çevresinden dolan.',
  'Gökten geniş alana meteor düşer. Gölge büyürken alanın dışına koş ya da atıl.',
  'Duvarlardan seken bir testere birkaç saniye arenada dolaşır. Dönerken bekler; harekete geçmeden uzaklaş.',
  'Art arda üç noktaya yıldırım iner. Halkaların arasındaki boşluğa geç ve sıranın bitmesini bekle.',
  'Zehirli gaz bulutu yerde uzun süre kalır. İçinden geçme, rakipleri bulutun dışına çek.',
  'Yerçekimi kuyusu seni merkezine çeker ve orada hasar verir. Kenarına yaklaşma; kapılırsan atılarak kurtul.',
  'Arenayı boydan boya kesen kızıl bir ışın yanar. Uyarı şeridi görününce yukarı veya aşağı kaç.',
  'Merkezden büyüyen bir şok halkası yayılır, yalnızca halkanın kendisi can yakar. Uzaklaş ya da halkanın içinden atıl.',
  'Hayalet halka seni içine alıp daralır. Kapanmadan önce atılarak dışına çık.',
  'Aynı anda üç güneş patlar. Halkalar belirince aralarındaki boşluğa kay.'
];

const introOf = (kind, badge) => (src, tip) => ({
  id: `${kind === 'trap' ? 'trap' : 'enemy'}:${src.id}`, kind, badge, refId: src.id, stage: src.stage, name: src.name, col: src.col, tip
});
const asEnemy = introOf('enemy', '⚔️ YENİ RAKİP'), asBoss = introOf('boss', '👑 YENİ BOSS'), asTrap = introOf('trap', '⚠️ YENİ ZORLUK');

export const INTROS = [
  ...ENEMIES.map((e, i) => (e.ai === 'boss' ? asBoss : asEnemy)(e, ENEMY_TIPS[i])),
  ...TRAPS.map((t, i) => asTrap(t, TRAP_TIPS[i]))
];
const IDS = new Set(INTROS.map(x => x.id));
export const isIntroId = id => IDS.has(id);

/* Bu bölümde oyuna ilk kez giren ve henüz görülmemiş unsurlar. */
export function introsFor(stage, seen) { return INTROS.filter(x => x.stage === stage && !seen.includes(x.id)); }
/* Tanıtımlardan önceki sürümün kaydı: geride bırakılan bölümlerin unsurları görülmüş sayılır. */
export function introsBehind(maxStage) { return INTROS.filter(x => x.stage < maxStage).map(x => x.id); }
/* v1.1.0 kaydı ara bossları bilmez: geçilmiş bölümdeki ara boss da görülmüş sayılır.
 * Boş liste tanıtımların bilerek sıfırlandığını gösterir; ona dokunulmaz. */
const MID_BOSSES = ENEMIES.filter(e => e.mid);
export function withPassedMidBosses(seen, maxStage) {
  if (seen.length > 0) for (const e of MID_BOSSES) if (e.stage < maxStage && !seen.includes(`enemy:${e.id}`)) seen.push(`enemy:${e.id}`);
  return seen;
}
