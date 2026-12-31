/* ============================================================================
 * reactions.js — Olayın karşılığı: hangi ses çalar, savaş ne kadar donar veya ağırlaşır, ekran ne kadar sarsılır.
 * Savaş, çizim ve Motor Odası aynı tablodan okur.
 * ==========================================================================*/
const START = { hamle: 'hamle', atla: 'hamle', halka: 'halka', kanca: 'hamle', havan: 'hamle' };
const MELD = { buhar: 'patla', kivilcim: 'catirti', erime: 'eri', koz: 'eri', kirilma: 'catirti', kiragi: 'don_buz', sis: 'don_buz', miknatis: 'cekim', cakim: 'cekim', curume: 'eri' }; // tepkimenin tınısı
const SURGE = { firtina: 'firtina', yargi: 'yargi', siginak: 'siginak' };
const GARB = { kizil: 'savurus_agir', gece: 'kritik', dag: 'yere_vur', simya: 'catirti', kaftan: 'savurus', sur: 'savustur' }; // kostümün tınısı
const FORGE = { infaz: 'agir', yanki: 'vurus', sicrama: 'catirti', akis: 'ulti_basla', deprem: 'yere_vur', sonkoz: 'kalkan', kulkabuk: 'patla' }; // kırılımın tınısı
const INBORN = { isindi: 'kalkan', kor: 'agir', yuk: '', kanama: 'kritik' }; // pasifin tınısı
const WAKEN = { kizil: 'vurus', kor: 'eri', ayaz: 'don_buz', simsek: 'catirti', pas: 'eri', kul: 'savustur', yemin: 'ulti_basla' }; // uyanışın tınısı
const QUIET = ['koz', 'firtina', 'kostum', 'kirilim', 'uyanis', 'pasif', 'tuzak', 'rakip', 'tehlike', 'yanki']; // savaşı dondurmayan darbeler: senin savuruşun değildir
const PERIL = { zincir: 'cakil', sirca: 'kalkan_kir', lav: 'ates', firtina: 'don', nabiz: 'ulti_basla', catlak: 'patla', girdap: 'eri', isin: 'catirti', cekim: 'don', kiliclar: 'yere_vur' }; // çağ tehlikesinin inişi
const SOUND = { isabet: e => (e.crit ? 'kritik' : e.heavy ? 'agir' : 'vurus'), blok: () => 'blok', kalkan_kir: () => 'kalkan_kir', savurus: e => (e.son ? 'savurus_agir' : 'savurus'), atil: () => 'atil', sicra: () => 'atil', iyiles: () => 'iyiles', tuzak_uyari: () => 'tetik', tuzak: e => e.trap, tepkime: e => MELD[e.id], kalkan: () => 'kalkan', ulti_hazir: () => 'ulti_hazir', ulti_basla: () => 'ulti_basla', ulti: e => SURGE[e.id], kostum: e => GARB[e.id], kirilim: e => FORGE[e.id], pasif: e => INBORN[e.id], uyanis: e => WAKEN[e.id], kacis: () => 'boss_olum', faz: () => 'ofke', muhur_uyari: () => 'tetik', muhur: () => 'patla', kusursuz: () => 'kusursuz', don: () => 'don',
  kilit: e => (e.kind === 'ok' || e.kind === 'yaylim' ? 'kilit_ok' : 'kilit'), saldiri: e => START[e.kind] || '', yere_vur: () => 'yere_vur', cakil: () => 'cakil', yarik: () => 'cakil', ok_at: () => 'ok_at', ok_kes: () => 'blok', yara: () => 'yara', sersem: () => 'sersem', duvar: () => 'yere_vur', carpti: () => 'yere_vur', siper: () => 'savustur',
  tehlike_uyari: () => 'tetik', tehlike: e => PERIL[e.hazard], tehlike_patla: () => 'patla', hazardDodged: e => (e.perfect ? '' : 'savustur'), sok: () => 'agir', kure: () => 'tetik', kure_al: () => 'ulti_hazir',
  olum: e => (e.boss ? 'boss_olum' : 'olum'), ofke: () => 'ofke', kizdi: () => 'ofke', davul: () => 'davul', siper_dustu: () => 'blok', cagri: () => 'cagri', temiz: e => (e.gold ? 'altin' : 'temiz'), yenilgi: () => 'yenilgi', kalkis: () => 'ulti_hazir' };
/* Vuruş ağırlığı: isabette savaş çok kısa donar (ms). */
const FREEZE = { olum: 48, kalkan_kir: 60, yara: 55, kusursuz: 40, duvar: 40, yere_vur: 24, cakil: 40, siper: 45, carpti: 24, tepkime: 30, ulti: 40, kacis: 120, faz: 80 }; // tuzak dondurmaz: sen vurmadın
const SHAKE = { carpti: 0.4, yara: 0.75, kalkan_kir: 0.6, duvar: 0.5, yere_vur: 0.45, olum: 0.38, yenilgi: 1, cakil: 0.7, halka: 0.5, yarik: 0.5, ofke: 0.8, tuzak: 0.22, tepkime: 0.2, ulti: 0.45, kostum: 0.12, kirilim: 0.1, pasif: 0.1, uyanis: 0.08, kacis: 0.6, faz: 0.9, muhur: 0.4, tehlike: 0.3, tehlike_patla: 0.45, sok: 0.12 };

export const soundOf = e => SOUND[e.type]?.(e) || '';
export const freezeOf = e => (e.type === 'isabet' && QUIET.includes(e.kind) ? 0 : e.type === 'isabet' ? (e.crit ? 50 : e.heavy ? 42 : 20) : e.boss && e.type === 'olum' ? 140 : FREEZE[e.type] || 0);
/* Oda bitişi ve yenilgi: savaş bu kadar saniye ağır çekimde sürer. */
export const slowOf = e => (e.type === 'yenilgi' ? 0.8 : e.type === 'temiz' ? (e.boss ? 1.1 : 0.4) : 0);
export const shakeOf = e => SHAKE[e.type] || 0;
