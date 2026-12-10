# Gizlilik

**Kısaca:** Yeni Sekme Widget hiçbir veri toplamaz ve kendine ait bir sunucusu yoktur. Verilerin senin tarayıcında kalır. Google'a yalnızca aşağıda yazan istekler, senin tarayıcından gider.

## Saklanan veriler

Aşağıdaki veriler sadece senin bilgisayarında, Chrome'un eklenti deposunda (`chrome.storage.local`) tutulur:

- Gruplar, bağlantılar (adres ve başlık), notlar
- Hızlı başlat butonları
- Ayarlar ve Google Takvim gizli iCal adresi
- Takvim verisinin geçici bir kopyası (sayfanın hızlı açılması için)
- Hareketli pencere için seçtiğin GIF, resim ya da video (tarayıcının IndexedDB deposunda)
- Çeviri panelinde seçtiğin kaynak ve hedef dil (çevirdiğin metin saklanmaz)

Eklentiyi kaldırdığında bu veriler Chrome tarafından silinir.

## Bağlanılan adresler

Eklenti sadece şu adreslere, sadece senin tarayıcından ve senin oturumunla istek gönderir:

- `https://mail.google.com/mail/u/<hesap>/feed/atom`: Gmail okunmamış e-posta sayısını okumak için. Bu özellik panelden kapatılabilir.
- Senin girdiğin Google Takvim gizli iCal adresi: etkinliklerini okumak için.
- `https://translate.googleapis.com/`: Çeviri panelinde yazdığın metni çevirmek için. Metin yalnızca sen çeviri panelinde yazdığında gönderilir.

Bu istekler doğrudan Google'a gider; arada eklentiye ait bir sunucu yoktur.

## Dışa aktarma

"Ayarları dışa aktar" ile oluşturulan JSON dosyası gruplarını, butonlarını ve notlarını içerir. Güvenlik için takvim adresi bu dosyaya eklenmez; hareketli pencere için seçtiğin dosya da boyutu nedeniyle eklenmez.

## İletişim

Gizlilikle ilgili bir sorunu bu depoda bir Issue açarak bildirebilirsin.
