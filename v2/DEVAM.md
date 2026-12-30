# Paket 2 devam notu (geçici)

> GÜNCEL: Adım 2 bitti (Kostümler sayfası, Kırık ile ulti, testler, Motor Odası). Sırada Adım 3: Günlük Görevler. Aşağıdaki "Adım 2: kalanlar" bölümü artık geçersizdir.

Bu dosya yalnızca `feat/v2-paket-2-lobi` dalında durur, **PR açılmadan önce silinir**. Son güncelleme: 30.12.2026.

## Durum

| Adım | Durum |
|---|---|
| 1. Ayna Düellosu + Kırık | **Bitti**, commit `3e75d65`, 235/235 test geçti, 4 ekran boyutunda tarayıcıda denendi |
| 2. Kostümler + Kırık ile ulti | **Yarım**, `3f68f25`. Kurallar ve çizim yazıldı; sayfa, ulti bedeli, testler ve Motor Odası yok |
| 3. Günlük Görevler | Başlanmadı |
| 4. Vitrin | Başlanmadı |
| 5. Motor Odası 12/12, ölçüm, belge, PR | Başlanmadı (Ayna ve Kırık parçaları Adım 1'de eklendi) |

`3f68f25` üzerinde testler: 235'in 232'si geçiyor. Kalan 3'ü Motor Odası eşitliğidir, beklenen durumdur: `calls.js` eski, yeni işlevlerin cümlesi yok, `kostum` olayı `EVENTS`'te yok.
v1 dosyalarında (`js/`, `css/`, `index.html`, `sw.js`) `origin/main`'e göre fark yok. Yerel `main` eskidir: karşılaştırma `git diff origin/main --stat` ile yapılır. PR henüz açılmadı.

## Adım 2: yapılanlar

- `core/costumes.js` (yeni): `GUISE` sayılar, `COSTUMES` ad/tarz/ne/guc(k), `STEPS` (max 3, per 0.3, bedel 4-5-8 Kırık; ilki `kizil` bedava ve hep açık), `freshCostumes, isCostume, costumePower, costumeBlocked, raiseCostume, wearCostume, activeCostume, crushOf, dressed, joinCostume`. Hepsi `listen` ile bağlanır.
  - kizil: 3. savuruş değince yarım ay • gece: kusursuz aralığı +0,06 sn, sonra 2,6 sn "av" (ikinci bıçak) • dag: denge ×1,1, sersemletince sarsıntı • simya: her 5. isabette element şişesi, tepkimeye ek hasar, rün yokken tuzakları da uyandırır • kaftan: her VUR isabeti DÖN'den 0,35 sn düşer, DÖN'den sonra ilk savuruş üçüncüdür • sur: isabet başına %0,5 kalkan (en çok %8), kalkanlı yenen darbe geri patlar.
- Bağlantılar: `battle.js` → `joinCostume`; `hero.js` → `guise` saati; `combat.js` → `yara` olayında `held`, darbe türü `kostum`; `forge.js` → `costume: null`; `gear.js` → `dressed(...)`; `duel.js` → `mightOf` kostüm payı × power ve `crushOf`; `save.js` → `kostum: { secili, seviye }`, onarımı `raw.v >= 6` bloğunda (şema 6 kaldı).
- Çizim: `figures.js` → `COATS`, `BACK`, `HEAD` (6 siluet, Ayna aynı silueti gölge renginde giyer); `effects.js` → `GUISED`; `reactions.js` → `GARB` sesleri; `scene.js` → av halkası. **Çizim henüz tarayıcıda görülmedi.**
- Denge ölçümü ("+10" = hasarı ve canı %10 artmış takım; perde 2, 4, 6, 9 yol ve düello ortalaması): basamak 1'de altı kostüm 7,8–10,0; basamak 3'te 11,3–14,4. Sonra gece dmg 0,55 ve simya dmg 0,4 yapıldı, **bu ikisi yeniden ölçülmedi**.

## Adım 2: kalanlar (sırayla)

1. `ulti.js`: `RANK.kirik.price = [2, 3, 4, 5, 6]`; `rankBlocked(save, id, para = 'altin')` ve `raiseUlti(save, id, para = 'altin')` `save[para]` ile `RANK[para]` okur.
2. `arsenal.js` ultiPage: tek `rank` yerine altın ve Kırık için `ranks` listesi; `boon-screen.js` ikisini aynı kartta çizer (anahtarlar `guc`, `guc-kirik`), ulti sekmesinde kesede Kırık da görünür. `rune-screen.js` → `deal`: `p.shard` ise `coin` yerine `shard`.
3. `practice.js`: altı kostümün gösterim betikleri (`perform` + `dressed`; sur için başlangıç kalkanı `demo.kalkan`), `runGuise`, kahraman portresi (`likeness(id, boy)`).
4. `js/wardrobe.js` (yapıştırıcı) + `shell/wardrobe-screen.js`: canlı sahne, 6 kart (portre, ad, tarz, durum), Giy / Aç, üç basamak ve Güçlendir, "altısı eşit güçtedir" notu. `shell/icons.js`'e `kostum` ikonu.
5. `lobby.js`: `kostumler` kapısı, kesede Kırık; `playTrial` takımı güçsüz kalır, yalnızca görünüş geçer: `look: { ...kitOf().look, costume: s.kostum.secili }`.
6. Testler: `tests/v2.kostum.test.mjs` (her kostümün tetiği, tavanlar: iyileşme 0,25, kalkan 0,2, hız 240; bedel; kayıt onarımı; şema 2–5'ten taşıma), cephanelik testine Kırık basamağı; izolasyon dosya listesi ve `v2.source.mjs` → `HANDLES`.
7. Motor Odası: `functions.js` cümleleri, `calls.js`, `EVENTS.kostum`, düğme `t-guc-kirik` ve kostüm ekranı, `NODES` `kostum [2,6]`, bağlar kirik→kostum, kirik→ulti, kostüm hesabı; `machines.js` ulti etiketi "Kırık basamağı (Paket 2)" ve `t-guc` metni düzeltilir; `v2.motor.test.mjs` hesap sayısı (şu an 33) artar.
8. Tarayıcı denetimi, commit + push: `v2 Paket 2 / Adım 2: Kostümler ve Kırık'la ulti`.

## Adım 3: Günlük Görevler planı

`core/daily.js` + `js/quests.js` + `shell/quest-screen.js`. Günde 3 görev, günün sayısından belirlenir (`day.js` → `turnDay`, yalnızca ileri gider). Sayaçlar `listen` ile savaş olaylarından beslenir. Ödül altındır: `actGold(en yüksek perde)` payı, üçü bitince ek altın; **Kırık vermez** (Kırık yalnızca Ayna'dan). Lobide `.where` altında ince şerit, tek dokunuşla "Topla"; bitince bildirim. Kayıt `gunluk`, ömür boyu `toplam` sayacı Vitrin eşiğinde kullanılır.

## Adım 4: Vitrin planı

`core/showcase.js`. Bölümler: savuruş izi rengi, kritik/kusursuz parıltısı, arena amblemi, unvan. Altınla veya eşikle açılır (perde, ayna kademesi, görev sayısı, `kurucu`). Veri `kit.style` ile yalnızca çizime gider. Test: aynı tohumlu savaş vitrinli ve vitrinsiz birebir aynı, `core/` hiçbir yerde `.style` okumaz. `kurucu` → "Kurucu" rozeti ve unvanı, ana menüde ve Vitrin'de.

Son ana menü: 9 kapı 3×3 (Bölümler, Demirci, Ustalık, Rünler, Tılsım ve Ulti, Kostümler, Ayna Düellosu, Vitrin, Antrenman); yatayda 5 sütun 2 satır. 320×568, 844×390 ve 1366×768'de ana menü şu an kayıyor, o zaman sığdırılır.

## Adım 5: kapanış

- Motor Odası'na `gorev [3,6]`, `vitrin [0,7]` ve bağları; `ARCHITECTURE.md` (paket tablosu 7. satır, dosya tabloları, dört sistemin bölümü, kayıt şeması, parça ve hesap sayıları, ulti Kırık paragrafı); `shell/config.js` → `V2_VERSION` 2.6.0'dan 2.7.0'a.
- Ayna ölçümü repo dışında, 6 kademe × 2 bot, en az 120 tohum; kostüm eklendiği için Adım 1'deki tablo **yeniden ölçülür**. Adım 1 değerleri (60 tohum, kademe sırasıyla): VUR basılı bot kaçınma 8,9–18,5, hareketsiz 1,3–4,6, kazanma 100 / 96,7 / 95 / 23,3 / 8,3 / 3,3; normal bot kaçınma 26,2 / 25,8 / 23,6 / 28,3 / 29,9 / 34,8, hareketsiz 3,3–4,4, kazanma 100 / 100 / 100 / 100 / 100 / 88,3 (hepsi %).
- `node --test`, `git diff origin/main --stat`, bu dosyanın silinmesi, son commit + push, `main`'e **taslak** PR (birleştirilmez), dört başlıklı özet.

## Geçici araçlar (repoya girmez, kap silinirse yeniden yazılır)

- Eşitleyici: `functions.js`'te eksik ve fazla işlevleri listeler, cümleleri yazar, `calls.js`'i `node tests/v2.source.mjs` çıktısıyla yeniler (önce geçici dosyaya, sonra kopya).
- Ayna botları: üstüne yürüyüp VUR basılı tutan ve uyarıyı 0,27 sn geç gören, %28 ihtimalle kaçırmayan normal bot. "Kaçınma": menzilindeyken başlayan savuruş/DÖN/ulti'nin boşa gitme payı. "Hareketsiz": hızı saniyede 20 birimin altındaki anlar.
- Kostüm dengesi: kalabalık odada oynayan bot, `actPlan` odaları ve düello, sonuç "+10" takıma göre.
- Tarayıcı: Playwright, `/home/user`'dan `python3 -m http.server 8000`, oyun repo klasörünün altındaki `v2/` adresinden açılır; Supabase istekleri taklit edilir; kayıt `kua2_save` içinde `{ damga, veri }` zarfındadır.

## Dikkat

- İki dosya aynı ada sahip olamaz (işlev ağı `dosya.işlev` ile tanır); `core/` ve `atlas/` kuralları `tests/v2.isolation.test.mjs`'te.
- Yeni sistem `battle.js` ve `combat.js`'e `if` eklemez, `listen` ile bağlanır. Kahramanın canını ve kalkanını yalnızca `combat.js` yazar.
- Canlı Supabase'e istek yok, LaTeX yok, onaysız birleştirme yok; her adım sonunda commit + push.
