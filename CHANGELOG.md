# Değişiklik Günlüğü (Changelog)

## [1.3.0] - 2026-12-31

### Eklenenler
- **Saat Detay & Zaman Çizelgesi:** Koleksiyonda bir saate tıklandığında o saatin fotoğraf galerisi, toplam/son takılma istatistikleri, bakım/alım bilgileri ve notlu zaman çizelgesini gösteren detay penceresi eklendi (`WatchDetailModal`).
- **Yıllık Kronik:** *Bu Yıl* sekmesine yeni yıla girildiğinde geçmiş yılın 6 slaytlık kapsamlı hikâyesini gösteren **Yıllık Kronik** eklendi; *Özetimi Gör (Kronik)* yalnızca *Tüm Zamanlar* sekmesine alındı.
- **Bugün Sekmesi Özet & Bakım Şeritleri:** Ana ekrana tek satırlık *Günün Özeti* (seri, haftalık gün, saat sayısı) ve zamanı gelen saatler için *Bakım Hatırlatma* şeridi eklendi.
- **Geçmiş Gün Notları:** *Geçmiş Güne Ekle* penceresinde geçmiş günlere ait notları görüntüleme ve düzenleme desteği eklendi.
- **Genişletilmiş Casio Kataloğu:** Casio'nun resmi bölgesel dizinlerinden 4.372 yeni model (G-Shock, Edifice, Vintage, Pro Trek, Baby-G, Oceanus vb.) eklenerek toplam katalog **56.954 tekil saate** çıkarıldı.
- **Ayarlar'da GitHub Bağlantısı:** Ayarlar sekmesine Hesap kartından bağımsız **GitHub'da Bilek'i Görüntüle** bağlantısı eklendi.

### İyileştirmeler & Düzeltmeler
- **Tam Tema & Tasarım Cilası:** `BackdateLogModal` ve `HeatmapCalendar` bileşenleri 8 temaya uyumlu hale getirildi; `PRODUCT.md` ve `DESIGN.md` dokümantasyonu oluşturuldu.
- **Türkçe Metin Düzeltmesi:** Yedekleme açıklamasındaki *Bilek* yazımı düzeltildi.

## [1.2.0] - 2026-12-28

### Eklenenler
- **İstek Listesi (Wishlist):** Koleksiyonum ekranı içine *Koleksiyonum | İstek Listesi* geçişi ve tek dokunuşla *"Koleksiyona Taşı"* özelliği eklendi.
- **Koleksiyon Arama & Filtreleme:** 4 ve üzeri saat bulunan koleksiyonlarda marka, model, referans ve takma ad araması ile stil filtre çubuğu eklendi; saat kartlarında komplikasyon rozetleri gösterildi.
- **"Bugün Ne Taksam?" Rotasyon Önericisi:** Ana ekranda en uzun süredir kutuda bekleyen veya rastgele saat öneren rotasyon yardımcısı eklendi.
- **Koleksiyon Rozetleri (Milestones):** İstatistikler sekmesine 6 adet kazanılabilir saatçilik rozeti (*İlk Bilek Kaydı, 7/30 Günlük Seri, 30 Aktif Gün, 5+ Saat Koleksiyonu, Tam Rotasyon*) eklendi.
- **Bakım & Pil Takibi:** Saat düzenleme ekranına son bakım/pil değişim tarihi ve periyot seçimi eklendi; zamanı yaklaşan veya geciken saatler kart üzerinde rozetle gösterildi.
- **Satın Alma Bilgisi & Gizlenebilir Koleksiyon Değeri:** Opsiyonel alım tarihi/fiyatı/para birimi ve göz ikonuyla gizlenebilir toplam koleksiyon değeri kartı eklendi.
- **Günlük Bilek Notu:** Bugünkü saat kayıtlarına isteğe bağlı kısa günlük notlar eklenebilir hale getirildi.
- **Tek Tıkla Yedekleme (CSV / JSON):** Ayarlar sekmesine tüm koleksiyonu ve bilek geçmişini `.csv` veya `.json` olarak dışa aktarma özelliği eklendi.

### İyileştirmeler & Düzeltmeler
- **Tam Tema Uyumu (8 Tema):** Tüm modallar, kartlar ve **Kronik** hikâyeleri (paylaşılabilir özet kartı dahil) Ayarlar'da seçili aktif temaya tam uyumlu hale getirildi.
- **Sadeleştirilmiş Formlar & Performans:** Saat ekleme/düzenleme formlarındaki komplikasyon ve kadran rengi bölümleri açılır-kapanır yapıldı; 52.582 saatlik arama dizini tembel (*lazy*) yüklemeye geçirildi.
- **Tek Kayıtlı Günde Silme & Erişilebilirlik:** Ana ekranda tek saat kayıtlıyken de kaydı kaldırma desteği eklendi; butonlara erişilebilirlik etiketleri ve Android `RefreshControl` renk uyumu eklendi.
- **Paket Güncellemeleri:** Expo SDK 58 yama sürümleri güncellendi (`expo-doctor` 20/20).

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
