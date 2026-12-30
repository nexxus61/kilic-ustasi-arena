import { freshSave } from "/home/user/kilic-ustasi-arena/v2/js/core/save.js";
const B = await import('/home/user/kilic-ustasi-arena/v2/js/atlas/buttons.js'), F = await import('/home/user/kilic-ustasi-arena/v2/js/core/forge.js');
const mk = (n, f) => { const s = freshSave(); s.enBolum = n; f?.(s); return s; };
const saves = { bos: mk(0), otuz: mk(33, s => { s.altin = 500; s.kosu = { bolum: 34, can: .6 }; }), dolu: mk(100, s => { s.altin = 9999; for (const k in s.demirci.seviye) s.demirci.seviye[k] = 20; s.tanidik = ['hamleci','okcu','kalkanli','bekci']; for (const k in s.ustalik.puan) s.ustalik.puan[k] = k === 'don' ? 0 : 5; }) };
let bad = 0; for (const [ad, s] of Object.entries(saves)) for (const sc of B.SCREENS) for (const b of sc.dugme) if (b.dene) { try { const k = b.dene(JSON.parse(JSON.stringify(s))); if (k.once === k.sonra || /undefined|NaN/.test(JSON.stringify(k))) { console.log(ad, sc.id, b.id, JSON.stringify(k)); bad++; } } catch (e) { console.log(ad, sc.id, b.id, e.message); bad++; } }
console.log('kötü', bad);
