# Değişiklikler

Bu dosya [Keep a Changelog](https://keepachangelog.com/tr-TR/1.1.0/) biçimini, sürüm numaraları [Semantik Sürümleme](https://semver.org/lang/tr/) kurallarını izler.

## [0.2.0] - 2026-12-10

### Eklenenler

- Çeviri paneli: sağ kenardaki "Çeviri" çerçevesinden ya da `Alt+T` ile açılır. Dil algılama, 24 dil, dilleri yer değiştirme, kopyalama ve metni Google Çeviri'de açma. Seçilen diller hatırlanır.
- Gruplar 6 bağlantılık sayfalara bölünür. 6'dan fazla bağlantısı olan grupta altta sayfa noktaları ve sağ-sol okları çıkar; sayfalar arasında kaydırarak da geçilebilir.

### Değişenler

- Geniş ekranlarda gruplar sağdaki boş alana yeni sütunlar olarak yayılır.
- Grup kartları eşit yükseklikte kalır; uzun bağlantı adları en fazla iki satırda kısaltılır.

## [0.1.1] - 2026-12-08

### Eklenenler

- Grupların sırası Düzenle panelindeki Gruplar listesinde yukarı-aşağı sürüklenerek değiştirilebilir; ana ekran aynı sırayı izler.

## [0.1.0] - 2026-12-07

İlk yayın.

### Eklenenler

- Chrome yeni sekme sayfasını değiştiren eklenti (Manifest V3, derleme adımı yok).
- Google araması ve AI Modu butonu olan arama kutusu.
- Gruplar: bağlantıları gruplama, ana ekrana sürükle-bırak ile ekleme, ana ekrandan kaldırma, grup ve bağlantı notları.
- Bağlantı başlıkları: elle verilmeyen uzun başlıklar ana ekranda 15 karakterde kısaltılır; başlık hem eklerken hem sonradan panelden değiştirilebilir.
- Hızlı başlat butonları: birden fazla bağlantıyı tek tıkla, adlandırılmış ve renkli bir Chrome sekme grubunda açar.
- Takvim kartı: Google Takvim gizli iCal adresiyle ay görünümü ve "Yaklaşanlar" zaman çizelgesi; aylar arası geçiş; Bugün / 3 gün / Bu hafta aralıkları; günlük ve haftalık tekrar desteği; gün ve etkinliklere tıklayınca Google Takvim'in yeni sekmede açılması.
- Uygulama ızgarası: Gmail okunmamış sayısı ve bugün kalan etkinlikler için bildirim rozeti, uygulamalarda bildirim noktası, ızgaraya uygulama ekleme.
- Düzenleme paneli: Gruplar, Butonlar, Takvim, Bildirimler ve Genel sekmeleri; sağ kenarda dikey "Düzenle" çerçevesi.
- Klavye kısayolları: `Alt+S` sayfayı kaydet, `Alt+N` not ekle, `Alt+P` paneli aç.
- Hareketli küçük pencere: bilgisayardan GIF, resim ya da video seçerek değiştirme (en fazla 25 MB, tarayıcıda saklanır), varsayılana dönme, GIF'lerde de çalışan durdurma butonu, "hareketi azalt" ayarına uyum.
- Farklı ekran boyutlarına sığan düzen.
- Ayarları JSON olarak dışa ve içe aktarma.

[0.2.0]: ../../releases/tag/v0.2.0
[0.1.1]: ../../releases/tag/v0.1.1
[0.1.0]: ../../releases/tag/v0.1.0
