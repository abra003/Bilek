# Değişiklik Günlüğü (Changelog)

## [1.1.0] - 2026-12-25

### Eklenenler
- **8 Saat Kadranı Teması:** OLED Koyu ve Açık temalara ek olarak *Zümrüt*, *Gece Mavisi*, *Espresso*, *Buz Mavisi*, *Taktik* ve *Vintage Krem* temaları ve önizlemeli tema seçici eklendi.
- **Genişletilmiş Saat Türleri & Çoklu Komplikasyonlar:** 12 saat türü/stili ve birden fazla seçilebilen 12 komplikasyon etiketi eklendi.
- **Opsiyonel Kadran Rengi:** Saat ekleme/düzenleme ekranlarına *"Renk Belirtmek İstemiyorum"* seçeneği eklendi; renk seçme zorunluluğu kaldırıldı.
- **Casio MTP Kataloğu:** `MTP-VD03` ve `MTP-1302DS-7AVDF` başta olmak üzere 753 adet resmi Casio MTP referansı eklendi (toplam katalog **52.582 saat** / **468 marka**).
- **Akıllı Arama:** Tire, boşluk, nokta ve aksanlı karakterlerden bağımsız, çoklu kelime ve alaka sıralamalı arama altyapısı eklendi (`mtp 1302d` = `mtp-1302d`).
- **Haftalık Kronik & 7 Saniyelik Hikâye Geçişi:** Pazar günleri o haftayı (hafta içi ise tamamlanan son haftayı) tarih aralığıyla gösteren paylaşılabilir **Haftalık Kronik** kartı ve normal Kronik'te 7 saniyelik otomatik sayfa geçişi eklendi.
- **Anonim İstatistik Onayı:** İlk açılışta giriş ekranında çıkan ve Ayarlar'dan değiştirilebilen kullanıcı onayına bağlı anonim saat kullanım sayacı eklendi.

### İyileştirmeler & Düzeltmeler
- **Kutu Bekçisi (Box Keeper):** Tek saatlik koleksiyonlarda veya tüm saatlerin eşit takıldığı durumlarda aynı saatin "en az takılan" olarak görünmesi düzeltildi.
- **Depolama Optimizasyonu:** Fotoğraf sıkıştırma kalitesi `0.55` seviyesine optimize edildi ve saat başına maksimum **3 fotoğraf** sınırı getirildi.
- **Uygulama İkonu:** Android uyarlanabilir ikonundaki (adaptive icon) beyaz çerçeve kaldırılarak kadran ikonu tam boyuta ölçeklendi.
- **Yapılandırma:** `app.json` içindeki kullanılmayan `@react-native-google-signin/google-signin` eklenti referansı temizlendi.

---

## [1.0.0] - 2026-12-21

### İlk Sürüm
- Tek dokunuşla günlük bilek kaydı (*wrist check*), ikinci saat ekleme ve geçmiş güne geriye dönük kayıt.
- Çevrimdışı saat kataloğu, kamera/galeriden fotoğraf yükleme (Supabase Storage), takma ad ve referans numarası yönetimi.
- Seri (*streak*) takibi, yılın bilek ısı haritası (*heatmap*), ay/yıl sonu **Kronik** (Wrapped) özeti ve paylaşılabilir özet kartı.
- Türkçe / İngilizce dil desteği, günlük özel hatırlatıcı bildirimleri, Google & Misafir girişi ve sorun bildirme ekranı.
