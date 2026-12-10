# Yeni Sekme Widget

Chrome'un yeni sekme sayfasını kişisel bir çalışma alanına dönüştüren açık kaynaklı bir eklenti. Sık kullandığın siteleri gruplar halinde toplar, birden fazla sekmeyi tek tıkla açar, Google Takvim'deki etkinliklerini ve Gmail'deki okunmamış e-posta sayını aynı ekranda gösterir.

![Ana ekran](docs/screenshots/ana-ekran.png)

> **English:** A Chrome new tab extension with link groups, one-click tab-group launchers, a Google Calendar agenda (via your private iCal address) and a Gmail unread badge. All data stays in your browser. The interface is currently in Turkish.

---

## Özellikler

- **Gruplar.** Bağlantılarını "Öğrenme", "Kariyer" gibi gruplarda topla. Grupları ana ekrana sürükleyip bırak, panelde sürükleyerek sırala, istemediğini ana ekrandan kaldır. Her grup 6 bağlantılık sayfalara bölünür; fazlası oklar, sayfa noktaları ya da yana kaydırmayla görülür. Bağlantılara ve gruplara not ekle.
- **Hızlı başlat butonları.** Birden fazla bağlantıyı tek bir butona bağla. Butona basınca hepsi, butonun adını ve rengini taşıyan bir Chrome sekme grubunda açılır.
- **Takvim.** Google Takvim'deki etkinliklerin ay görünümünde ve "Yaklaşanlar" zaman çizelgesinde görünür. Aylar arasında gezilebilir; bir güne ya da etkinliğe tıklayınca Google Takvim o günde yeni sekmede açılır.
- **Bildirim rozeti.** Uygulama ızgarasında Gmail'deki okunmamış e-posta sayısı ve bugün kalan etkinlik sayısı görünür.
- **Klavye kısayolları.** Herhangi bir sitedeyken sayfayı kaydet, not ekle, düzenleme ya da çeviri panelini aç.
- **Düzenleme paneli.** Sağ kenardaki "Düzenle" çerçevesinden gruplar, butonlar, takvim, bildirimler ve genel ayarlar yönetilir.
- **Çeviri.** Sağ kenardaki "Çeviri" çerçevesinden açılan panelde Google Çeviri ile metin çevir; dil algılama, dilleri yer değiştirme ve kopyalama dahil.
- **Ekrana sığan düzen.** Sayfa farklı ekran boyutlarına göre kendini ayarlar; geniş ekranlarda gruplar boş alana yeni sütunlar olarak yayılır.
- **Yedekleme.** Tüm ayarlar tek bir JSON dosyasına dışa aktarılıp başka bir bilgisayara aktarılabilir.

| Düzenleme paneli | Çeviri paneli |
|---|---|
| ![Düzenleme paneli](docs/screenshots/panel.png) | ![Çeviri paneli](docs/screenshots/ceviri.png) |

| Sayfayı kaydetme penceresi |
|---|
| ![Sayfayı kaydet](docs/screenshots/kaydet.png) |

---

## Kurulum

Eklenti henüz Chrome Web Mağazası'nda değil. Geliştirici modu ile birkaç adımda kurulur.

1. Sağdaki **Releases** bölümünden en son sürümün `yeni-sekme-widget-vX.Y.Z.zip` dosyasını indir ve bir klasöre çıkar. (Ya da bu depoyu `git clone` ile indir.)
2. Chrome'da `chrome://extensions` adresini aç.
3. Sağ üstten **Geliştirici modu**'nu aç.
4. **Paketlenmemiş öğe yükle**'ye bas ve çıkardığın klasörü seç.
5. Yeni bir sekme aç. Chrome yeni sekme sayfasının değiştiğini söylerse **Değişiklikleri sakla**'yı seç.

### Güncelleme

Geliştirici modunda kurulan eklentiler kendiliğinden güncellenmez. Yeni sürümü indirip **aynı klasörün** üzerine kopyala, sonra `chrome://extensions` sayfasında eklentinin yenile (⟳) butonuna bas. Gruplar ve ayarlar korunur; yine de güncellemeden önce **Düzenle > Genel > Ayarları dışa aktar** ile yedek almanı öneririz.

---

## Kullanım

### Klavye kısayolları

| Kısayol | Ne yapar |
|---|---|
| `Alt+S` | Açık sayfayı kaydet (tek başına ya da bir gruba) |
| `Alt+N` | Açık sayfaya not ekle |
| `Alt+P` | Düzenleme panelini aç |
| `Alt+T` | Çeviri panelini aç |

Kısayollar `chrome://extensions/shortcuts` sayfasından değiştirilebilir.

### Google Takvim'i bağlama

Eklenti takvimini Google'ın verdiği **gizli iCal adresi** ile okur; Google hesabına giriş izni istemez.

1. Bilgisayarda [Google Takvim](https://calendar.google.com)'i aç, sağ üstteki dişliden **Ayarlar**'a gir.
2. Sol menüde **Takvimlerimin ayarları** altından takvimini seç.
3. **Takvimi entegre et** bölümündeki **iCal biçiminde gizli adres**'i kopyala. Doğru adres `https://calendar.google.com/calendar/ical/` ile başlar ve içinde `private-` geçer.
4. Yeni sekmede **Düzenle > Takvim** sekmesine yapıştırıp **Kaydet**'e bas.

> Gizli adres takvimini görmeye yeter; kimseyle paylaşma. Okul veya iş (Google Workspace) hesaplarında bu alan yönetici tarafından kapatılmış olabilir.

### Bildirimler hakkında

Gmail'deki okunmamış sayısı, tarayıcıda Gmail oturumun açıksa Gmail'in Atom akışından okunur. Takvim için bugün kalan etkinlikler sayılır. Drive, YouTube gibi diğer Google uygulamalarının bildirimleri eklentilere açık olmadığından gösterilemez.

### Hareketli küçük pencere

Takvimin altındaki küçük pencerede kendi seçtiğin bir GIF, resim ya da kısa video döngü halinde oynar. Pencerenin üzerine gelince çıkan kalem butonuna (ya da boşken "+ GIF veya video ekle"ye) bas ve bilgisayarından bir dosya seç. GIF, PNG, JPG, WebP, MP4 ve WebM desteklenir; en fazla 25 MB.

Seçtiğin dosya sadece senin tarayıcında saklanır. **Düzenle > Genel > Küçük pencere** bölümünden değiştirebilir, "Varsayılana dön" ile kaldırabilir ya da pencereyi tamamen gizleyebilirsin. Durdurma butonu GIF'lerde de çalışır.

### Sayfanın altındaki çubuk

Chrome, yeni sekme sayfası bir eklentiden geliyorsa sayfanın altına eklentinin adını ve "Chrome'u özelleştir" butonunu gösteren bir çubuk ekler. Bu çubuk eklentinin değil Chrome'un parçasıdır; üzerine sağ tıklayıp **Yeni Sekme sayfasında alt bilgiyi gizle**'yi seçerek kapatabilirsin.

---

## Gizlilik

Tüm verilerin (gruplar, bağlantılar, notlar, ayarlar, takvim adresi, hareketli pencere için seçtiğin dosya) sadece senin tarayıcında tutulur. Eklentinin bir sunucusu yoktur ve hiçbir veri toplamaz. Çeviri panelinde yazdığın metin, çevrilmesi için doğrudan Google Çeviri'ye gönderilir. Ayrıntılar: [PRIVACY.md](PRIVACY.md).

### İstenen izinler

| İzin | Neden |
|---|---|
| `storage` | Gruplar, butonlar ve ayarları tarayıcında saklamak |
| `unlimitedStorage` | Seçtiğin GIF ya da videonun tarayıcı tarafından silinmeden saklanması |
| `tabGroups` | Hızlı başlat butonlarının sekmeleri bir grupta açması |
| `activeTab` | Kısayolla kaydederken açık sayfanın adresini ve başlığını okumak |
| `favicon` | Bağlantıların site ikonlarını göstermek |
| `mail.google.com` | Gmail okunmamış sayısını okumak |
| `calendar.google.com` | Takvim etkinliklerini iCal adresinden okumak |
| `translate.googleapis.com` | Çeviri panelinde metni Google Çeviri ile çevirmek |

---

## Proje yapısı

```
├── manifest.json        Eklenti tanımı (Manifest V3)
├── newtab.html          Yeni sekme sayfası
├── popup.html           Alt+S / Alt+N penceresi
├── background.js        Klavye kısayolları
├── css/main.css         Tüm stiller
├── js/
│   ├── storage.js       Veri modeli, varsayılanlar, yedekleme
│   ├── newtab.js        Ana ekran: takvim, ızgara, gruplar, butonlar
│   ├── panel.js         Düzenleme paneli (5 sekme)
│   ├── popup.js         Sayfa kaydetme penceresi
│   ├── scene-store.js   Hareketli pencere dosyasının saklanması
│   ├── translate.js     Çeviri paneli
│   └── ical.js          iCal okuyucu (günlük/haftalık tekrar destekli)
└── widgets/scene/       İsteğe bağlı varsayılan video (depoda yok)
```

Derleme adımı yoktur: düz HTML, CSS ve JavaScript (ES modülleri). Dosyayı kaydet, eklentiyi yenile, sonucu gör.

## Bilinen sınırlamalar

- Takvimde aylık ve yıllık tekrar eden etkinlikler henüz desteklenmiyor; günlük ve haftalık olanlar destekleniyor.
- Saat dilimi bilgisi olan etkinlikler bilgisayarın saatine göre gösterilir.
- Tek bir takvim adresi bağlanabilir.
- Arayüz şimdilik sadece Türkçe.
- Çeviri, Google Çeviri'nin anahtar gerektirmeyen ve resmî olarak belgelenmemiş adresini kullanır; Google bu adresi değiştirirse panel çalışmayabilir. Bu durumda "Google Çeviri'de aç" butonu kullanılabilir.

## Yol haritası

- Tema ve vurgu rengi seçimi
- Etkinlik hatırlatmaları
- Birden fazla takvim ve İngilizce arayüz
- Chrome Web Mağazası'nda yayın

## Katkıda bulunma

Hata bildirimleri ve öneriler için bir **Issue** aç. Kod katkısı için [CONTRIBUTING.md](CONTRIBUTING.md) dosyasına bak. Değişikliklerin listesi: [CHANGELOG.md](CHANGELOG.md).

## Lisans

[MIT](LICENSE)
