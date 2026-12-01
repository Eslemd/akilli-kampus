# Akıllı Kampüs

Mobil Programlama laboratuvarı için hazırlanmış fotoğraflı ve konum tabanlı sorun bildirim uygulaması. Proje Expo’nun JavaScript `blank` şablonuyla oluşturuldu. Ekran geçişleri Expo Router ile çalışır.

## Çalıştırma

```sh
npm ci
npx expo start --go --clear
```

Telefon ve bilgisayar aynı ağdayken terminaldeki QR kodunu Expo Go ile açın. Proje Expo SDK 58 kullanır.

## Uygulama akışı

1. Ana sayfada toplam bildirim ve durum sayılarını görün. **Yeni Bildirim Oluştur** ile formu açın.
2. Kameradan veya galeriden fotoğraf ekleyin. Başlık, açıklama ve kategori seçimiyle birlikte **Mevcut Konumumu Al** düğmesini kullanın.
3. **Bildirimi Kaydet** sonrasında kayıt **Bildirimlerim** ekranında görünür. Listede metin araması ve kategori filtresi kullanılabilir.
4. Bir bildirimin fotoğrafını, adresini, koordinatlarını ve harita işaretçisini görmek için karta dokunun. **Haritada Aç** harici harita uygulamasını açar. **Bildirimi Sil** onay ister.

Bildirimler JSON olarak AsyncStorage’da saklanır. Fotoğraflar Expo FileSystem ile kalıcı uygulama klasörüne kopyalanır. GPS ve adres bilgisi Expo Location’dan gelir. Bir adres bulunamadığında koordinatlar kaydedilebilir. Başarılı kayıtta Expo Haptics geri bildirim verir.

## Föydeki iki geliştirme görevi

- **Bildirim durumunu güncelleme** — Detay ekranından Beklemede, İşlemde veya Çözüldü seçilebilir. Seçim yerel olarak kaydedilir ve ana sayfa sayaçlarına yansır.
- **Kampüs Haritası** — Ana sayfadaki düğme tüm kayıtlı konumları tek haritada açar. İşaretçiler kategoriye göre renklidir ve bildirim başlığını gösterir.

## Telefonda teslim kontrolü

Üç farklı kategoride örnek bildirim oluşturun. Ana sayfayı, fotoğraf ve konum bilgisi olan formu, üç bildirimin listelendiği ekranı, işaretçili detayı, durum güncellemeyi ve Kampüs Haritası’nı görüntüleyin. Fotoğraf ve bildirimlerin uygulamayı yeniden açtığınızda korunduğunu kontrol edin. Föydeki T01–T16 kontrol listesinde cihazda doğruladığınız adımları işaretleyin.
