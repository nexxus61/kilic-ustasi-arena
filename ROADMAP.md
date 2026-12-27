# Yol haritası

| Faz | Konu | Durum |
|---|---|---|
| 0 | Modüler PWA | ✅ Tamamlandı |
| 0.5 | Denetim ve hata düzeltmeleri | ✅ Tamamlandı |
| 1 | Yasal sayfalar | ✅ Tamamlandı |
| 2 | Hesap, bulut kayıt, admin modu | 🔎 İncelemede |
| 3 | Online PvP | 📝 Taslak |
| 4 | Mağaza ve gelir | 📝 Taslak |
| 5 | Yayın sonrası işletim | 📝 Taslak |

> Faz 3–5'in kapsamı henüz kararlaştırılmadı. Aşağıdakiler oyunda görünen "Yakında / Önizleme" işaretlerinden
> çıkarılmış taslaktır; başlamadan önce geliştiricilerce onaylanmalı.

## Faz 0 — Modüler PWA ✅
- Tek dosyalık oyun ES modüllerine ayrıldı; GitHub Pages, ana ekrana ekleme, çevrimdışı oynama.

## Faz 0.5 — Denetim ✅
- Kayıt, kontrol, ses, HUD ve metin hataları; kart sınırları, Ayna etkileri ve donma kuralları.

## Faz 1 — Yasal sayfalar ✅
- Gizlilik Politikası, Kullanım Koşulları ve veri silme adresi (`privacy.html#veri-silme`).

## Faz 2 — Hesap, bulut kayıt, admin modu 🔎
- Misafir, e-posta ve Google hesabı; misafirden kalıcı hesaba geçiş; hesap silme.
- Offline-first bulut kayıt ve çakışma penceresi.
- Rol tabanlı admin paneli: Sandbox ve Hesap Düzenleyici.
- Faz 1 devri: donmuş mermi düzeltmesi, güncel yasal sayfalar, şema dokümanı.

Açık kalanlar:
- [ ] `supabase/001_initial_schema.sql` dosyasını canlı şemayla karşılaştır (sorgular dosyanın sonunda).
- [ ] "Şifremi unuttum" akışı. E-posta doğrulaması kapalı olduğu için yanlış yazılan adres şu an fark edilmez.
- [ ] Uzun süredir kullanılmayan misafir hesaplarının sunucuda temizlenmesi.
- [ ] Gerçek iOS ve Android cihazda, Safari ve Firefox'ta, gerçek Google hesabıyla deneme.

## Faz 3 — Online PvP 📝
- Gerçek Ayna zaferiyle açılan `Online PvP` düğmesinin arkasındaki mod.
- Ön koşul: kayıt istemcide değiştirilebilir. Eşleşme, sonuç ve ödül sunucuda doğrulanmalı.

## Faz 4 — Mağaza ve gelir 📝
- Google Play sürümü, gerçek ödeme (`Paket Vitrini`) ve gerçek ödüllü reklam.
- Ön koşul: satın alınanlar sunucuda tutulmalı; yasal sayfalar özellikten önce güncellenmeli.

## Faz 5 — Yayın sonrası işletim 📝
- Hata izleme, yedekleme, denge güncellemeleri ve yeni içerik.
