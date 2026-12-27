<p align="center">
  <img src="assets/icon.png" alt="Bilek Logo" width="120" />
</p>

<h1 align="center">Bilek</h1>

**Bilek**, saat koleksiyonunuzu yönetebileceğiniz ve günlük bilek geçmişinizi (*wrist check*) tek dokunuşla kaydedebileceğiniz bir **Expo / React Native** mobil uygulamasıdır.

> **Geliştirici:** Abra

---

## Özellikler

- **Tek Dokunuşla Bilek Kaydı & Rotasyon:** Bugün bileğinizde hangi saatin olduğunu anında kaydedin, ikinci bir saat ekleyin, günlük bilek notu yazın, *"Bugün Ne Taksam?"* önericisini kullanın veya geçmiş günlere geriye dönük kayıt girin.
- **Geniş Yerel Saat Kataloğu & Akıllı Arama:** 468 markadan **52.582** saat ve referans numarasını (753 resmi Casio MTP referansı dahil) çevrimdışı arayın. Tire, boşluk, nokta ve aksan farklarını otomatik tolere eden çoklu kelime destekli akıllı arama.
- **Detaylı Saat Yönetimi & İstek Listesi:**
  - *Koleksiyonum / İstek Listesi* ayrımı ve tek dokunuşla *"Koleksiyona Taşı"*
  - Koleksiyon içi arama, stil filtresi ve gizlenebilir toplam koleksiyon değeri
  - Bakım / pil değişim takibi ve yaklaşan/geciken bakım uyarı rozetleri
  - 12 saat türü / stili (*Günlük, Spor, Dalgıç, Klasik, Dijital, Pilot, Kronograf, GMT, Resmi / Dress, Arazi / Field, Lüks Spor, Akıllı*)
  - Çoklu seçilebilir 12 komplikasyon (*Tarih, Gün-Tarih, Kronograf, GMT, Ay Fazı, Güç Rezervi, Takimetre, Küçük Saniye, Dünya Saati, Alarm, Yıllık Takvim, Tourbillon*)
  - Opsiyonel kadran rengi (hazır palet, özel Hex kodu veya *"Renk Belirtmek İstemiyorum"* seçeneği)
  - Takma ad, referans numarası, kamera/galeriden sıkıştırılmış çoklu fotoğraf yükleme (saat başına en fazla 3 fotoğraf) ve varsayılan kapak fotoğrafı seçimi
- **İstatistikler & Kronik (Wrapped):**
  - Seri (*streak*) takibi, yılın bilek ısı haritası (*heatmap*), en çok ve en az takılan saatler, **Koleksiyon Rozetleri**
  - **Haftalık Kronik:** Pazar günleri o haftanın, hafta içi ise tamamlanan son haftanın tarih aralıklı paylaşılabilir özet kartı
  - Ay sonu ve yıl sonunda açılan 7 saniyelik otomatik hikâye geçişli, temaya uyumlu **Kronik** özeti ve paylaşılabilir özet kartı
- **8 Saat Kadranı Teması:** OLED Koyu, Zümrüt, Gece Mavisi, Espresso, Buz Mavisi, Taktik, Vintage Krem ve Açık tema seçenekleri.
- **Günlük Hatırlatıcılar & Yedekleme:** Hazır veya özel saat seçimi ile yerel bildirim desteği; tek tıkla **CSV / JSON** veri dışa aktarma.
- **Çoklu Dil, Gizlilik & Kimlik Doğrulama:** Türkçe / İngilizce dil desteği; Supabase üzerinden E-posta, Google ve Misafir girişi; kullanıcı onayına bağlı anonim saat kullanım istatistikleri.

---

## Teknolojiler

- **Çatı:** Expo SDK 58 (`~58.1.4`), React Native `0.88.2`, React `19.3.0`, TypeScript
- **Navigasyon:** React Navigation (Bottom Tabs & Native Stack)
- **Backend & Auth:** Supabase (`@supabase/supabase-js`)
- **Çoklu Dil:** `i18next` & `react-i18next`
- **Arayüz & İkonlar:** `lucide-react-native`, `expo-image`, `react-native-svg`, `react-native-view-shot`

---

## Kurulum

### 1. Bağımlılıkları Yükleyin

```bash
npm install
```

### 2. Ortam Değişkenlerini Ayarlayın

`.env.example` dosyasını kopyalayıp `.env.local` adıyla oluşturun ve kendi Supabase proje bilgilerinizi girin:

```bash
cp .env.example .env.local
```

```env
EXPO_PUBLIC_SUPABASE_URL=https://PROJE_ID.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

### 3. Supabase Veritabanı Şemasını Çalıştırın

Supabase projenizde **SQL Editor**'ü açıp [`supabase/schema.sql`](supabase/schema.sql) dosyasının içeriğini çalıştırın.

### 4. Uygulamayı Başlatın

```bash
npx expo start
```

---

## Android APK Derleme (EAS)

```bash
npx eas-cli@latest build -p android --profile preview
```

---

## Sürüm Geçmişi

Tüm yenilikler ve değişiklikler için [`CHANGELOG.md`](CHANGELOG.md) dosyasına göz atabilirsiniz.
