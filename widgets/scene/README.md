# Hareketli küçük pencere

Kullanıcılar bu pencerenin görselini eklentinin içinden değiştirir: pencerenin üzerindeki kalem butonu ya da **Düzenle > Genel > Küçük pencere > Görsel seç** ile bilgisayardan bir GIF, resim ya da video seçilir. Seçilen dosya tarayıcıda saklanır; bu klasöre bir şey koymak gerekmez.

## İsteğe bağlı: varsayılan video

Kullanıcı bir dosya seçmediyse pencere bu klasördeki `scene.mp4` dosyasını oynatır. Dosya yoksa pencerede "+ GIF veya video ekle" butonu görünür. Depoda telif nedeniyle bir video bulunmaz.

Kendi kopyana varsayılan bir video eklemek istersen:

1. Kısa, başı ve sonu birbirine bağlanan bir video hazırla. Önerilen en-boy oranı yaklaşık **2,35:1** (ör. 600×254 piksel), boyutu 2 MB'ın altında.
2. Bu klasöre `scene.mp4` adıyla, istersen ilk karesini `scene-poster.jpg` adıyla koy.
3. `chrome://extensions` sayfasında eklentiyi yenile.

GIF'i videoya çevirmek için (ffmpeg kuruluysa):

```
ffmpeg -i animasyon.gif -vf "scale=600:-2,fps=20" -c:v libx264 -crf 26 -pix_fmt yuv420p -an -movflags +faststart scene.mp4
```

> Başkasına ait bir animasyonu kullanıyorsan, sadece kendi bilgisayarında kullan; izin almadan bu depoya ekleme.
