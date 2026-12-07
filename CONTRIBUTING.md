# Katkıda bulunma

Katkın için teşekkürler! Hata bildirimi, öneri, çeviri ya da kod; hepsi değerli.

## Hata bildirimi ve öneriler

**Issues** sekmesinden yeni bir kayıt aç ve hazır şablonlardan birini seç. Hata bildiriyorsan Chrome sürümünü, ne yaptığını ve ne beklediğini yaz; mümkünse ekran görüntüsü ekle.

## Geliştirme ortamı

Derleme adımı yok; Node.js ya da başka bir araç kurmana gerek yok.

1. Depoyu fork'la ve bilgisayarına klonla.
2. `chrome://extensions` sayfasında **Geliştirici modu**'nu aç, **Paketlenmemiş öğe yükle** ile proje klasörünü seç.
3. Bir dosyayı değiştirip kaydet, eklenti kartındaki yenile (⟳) butonuna bas, yeni bir sekme aç.
4. Hataları görmek için yeni sekmede sağ tıkla > **İncele** > **Console**.

## Kod düzeni

- **Dosyalar:** Her dosyanın görevi README'deki "Proje yapısı" bölümünde.
- **Veri:** Tüm durum `js/storage.js` içindeki tek bir `state` nesnesinde. Değiştirmek için `update((s) => { ... })` kullan; ana ekran ve panel değişikliği kendiliğinden yeniden çizer.
- **Yeni ayar:** `DEFAULT.settings` içine varsayılan değeriyle ekle; eski kullanıcıların ayarları açılışta bu varsayılanlarla otomatik tamamlanır.
- **Güvenlik:** Kullanıcıdan gelen her metni HTML'e yazarken `esc()`, her adresi kaydederken `safeUrl()` kullan. Manifest V3 HTML içine yazılmış script'e izin vermez; kod her zaman `.js` dosyalarında olmalı.
- **Erişilebilirlik:** İkon butonlarına `aria-label`, açma-kapama anahtarlarına `role="switch"` ekle; tıklanabilir alanlar en az 44 piksel olsun.

## Pull request

1. Yeni bir dal aç: `git checkout -b ozellik/kisa-aciklama`
2. Değişikliğini küçük ve tek konulu tut.
3. `CHANGELOG.md` dosyasındaki "Yayınlanmamış" bölümüne bir satır ekle (bölüm yoksa en üste oluştur).
4. Pull request açıklamasında neyi neden değiştirdiğini ve nasıl denediğini yaz.

## Sürüm yayınlama (bakımcılar için)

1. `manifest.json` içindeki `version` alanını artır ve `CHANGELOG.md` dosyasını güncelle.
2. Değişiklikleri gönder, sonra sürüm etiketi oluştur: `git tag v0.2.0` ve `git push origin v0.2.0`
3. GitHub Actions eklentiyi zip'leyip etiketle aynı adlı bir Release oluşturur.
