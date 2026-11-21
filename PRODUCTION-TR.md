# Yayına çıkış rehberi

Bu sürüm kapalı beta hazırlığıdır; aşağıdaki dış kontroller tamamlanmadan production hazır sayılmaz.

## Bu çalışma ile tamamlananlar

- Online karakter konumları ve kamera 50 ms tamponla yumuşatılıyor. Teleport hareketleri kaydırılmıyor; bağlantı kesilince konum tahminiyle karakterler sürüklenmiyor. Hasar ve hareket doğrulaması sunucuda. Bu, client prediction/rollback değildir; yüksek gecikmeli ağlarda giriş gecikmesi hâlâ test edilmeli.
- Kısa kopmalarda oturum anahtarıyla aynı oyuncu, takım, HP ve maç geri yükleniyor. Maç ve saat bekliyor. Her oyuncunun maç başına toplam 15 saniye bekleme hakkı var; tekrar bağlanmak bu bütçeyi sıfırlamıyor. Bilerek çıkmak maçı bitiriyor; süre aşımı da maçı iptal ediyor. Yeni uygulama süreci başlatılırsa bellek içindeki anahtar kaybolur; uygulamanın öldürülmesinden dönüş desteklenmiyor.
- Arka plana geçişte kısa dönüş deneniyor. iOS/Android işletim sistemi uygulamayı durdurabilir; gerçek cihaz doğrulaması gerekli.
- Sunucu origin listesi production için zorunlu. Mesaj sınırı, boyut sınırı, bağlantı üst sınırı, heartbeat, boş bağlantı temizliği mevcut. Origin kontrolü kullanıcı hesabı doğrulaması veya DDoS koruması değildir.
- `/health` bağlantı/maç/kuyruk sayısı ve son tick süresini veriyor. Sunucu başlangıç/maç/kopma olaylarını JSON logluyor; reconnect anahtarları loglanmıyor. Bunlar dış hata izleme veya bildirim servisi değildir.
- `deploy/` klasöründe tek sunuculu Docker Compose + Caddy HTTPS yapılandırması; log boyutu ve kaynak sınırları hazır. Bu bilgisayarda Docker yok; container kurulumu henüz çalıştırılarak doğrulanmadı.
- Android release imzalama bilgileri ortam değişkenlerinden alınabiliyor; anahtar oluşturulmadı veya hesaba yükleme yapılmadı.

## 1. Oyun adı ve mağaza hesapları

Son yayın adını ve uygulama kimliğini belirle. Şu an ad `Little Fighter`, kimlik `com.enver.littlefighter`. Kamuya sunulacak marka/ad ve görsel-ses kaynakları için kullanım haklarını ayrıca doğrula; mevcut kaynak listesi `CREDITS.md` içindedir. Apple Developer ve Google Play Console hesaplarını kendi adına aç. Kimlik doğrulama, sözleşme ve ödemeler hesap sahibine aittir.

## 2. Sabit aylık sunucu ve alan adı

Sabit aylık ücretli bir VPS ve alan adı seç. Sağlayıcının trafik kotasını, aşım ücretini ve otomatik ölçeklendirme davranışını kontrol et; VPS sabit ücretli olsa da her ek hizmet otomatik olarak sabit ücretli değildir. Bu aşamada belirli bir kapasite veya fiyat garanti edilmiyor. Tek oyun sunucusu örneği çalıştır; kuyruklar farklı sunucular arasında paylaşılmıyor.

Sunucuda Docker Engine ve Compose eklentisini sağlayıcının/resmî Docker yönergeleriyle kur. Projeyi sunucuya aktarırken `.env`, kişisel anahtarlar, APK'lar ve geliştirme dosyalarını taşıma. Deploy için Dockerfile, package dosyaları, tsconfig.json, src/, server/, tools/server.mjs ve deploy/ yeterlidir.

Alan adında `match.SENIN-ALANADIN` A kaydını VPS IPv4 adresine yönlendir. IPv6 doğru kurulmadıysa AAAA kaydı ekleme. Güvenlik duvarında HTTPS için TCP 443 ve sertifika kurulumu için TCP 80 aç. SSH erişimini koru; oyun portu 8787'yi internete açma.

Proje kökünde:

```sh
cp deploy/.env.example deploy/.env
```

`deploy/.env` içinde `GAME_DOMAIN` gerçek matchmaking alan adı olsun. `ALLOWED_ORIGINS` iOS için `capacitor://localhost`, Android için `https://localhost` ve varsa tarayıcı oyununun gerçek origin'ini içersin; yol veya sondaki slash ekleme. Android origin'ini gerçek cihazda doğrula.

```sh
docker compose --env-file deploy/.env -f deploy/compose.yaml config --quiet
docker compose --env-file deploy/.env -f deploy/compose.yaml up -d --build
docker compose --env-file deploy/.env -f deploy/compose.yaml ps
```

`https://match.SENIN-ALANADIN/health` adresi HTTP 200 ve `ok: true` vermeli. Caddy DNS ve 80/443 erişimi doğruysa HTTPS sertifikasını yönetir ve WebSocket trafiğini aktarır. Resmî kaynak: https://caddyserver.com/docs/caddyfile/directives/reverse_proxy

## 3. Oyunu canlı sunucuya bağla

Yerel proje kökünde `.env.production.local` oluştur; mevcut `.env` içeriğini kopyalama:

```dotenv
VITE_MATCHMAKING_URL=wss://match.SENIN-ALANADIN
```

Bu adres uygulamanın içine derlenir; sonradan sunucu adresini değiştirmek yeni uygulama derlemesi gerektirir. Bütün oyuncular aynı endpoint'i kullanmalı.

```sh
npm run release:check
npm run test:online
npm run native:sync
```

`release:check` endpoint biçimini, gerekli dosyaları, tip kontrolünü, testleri ve derlemeyi kontrol eder. Gerçek sunucuya erişimi, imzalamayı ve mağaza onayını doğrulamaz. `npm run release:check -- --offline` yalnızca offline teknik kontrol içindir; online yayın onayı olarak kullanma.

## 4. Gerçek cihazlarla kapalı beta

En az bir düşük güçlü Android, bir güncel Android ve bir fiziksel iPhone kullan. Altı kişi farklı internet bağlantılarından 3v3'e girsin; ayrıca 1v1 oynansın.

- Bütün karakterler, üç özel hareket ve ultimate; aynı noktada vuruş, takım arkadaşına vurmama, KO ve sonuç ekranı.
- Wi-Fi/mobil veri geçişi, 3–5 saniyelik kesinti, 15 saniyeyi aşan kesinti, tekrarlı kopma, kısa arka plan dönüşü, uygulamayı tamamen kapatma.
- Çoklu dokunma, ekran kenarı hareketleri, sağ/sol kontrol düzeni, telefon görüşmesi/ses kesintisi.
- En az 20 dakika maç: FPS düşmesi, ısınma, pil, ses patlaması veya kontrol takılması var mı?
- 80/150/250 ms gecikme ve paket kaybında hareket, isabet ve ultimate okunabilirliği. Yerel test sonuçları bunun yerine geçmez.

`npm run test:load` kendi bilgisayarında 30 yapay oyuncuyla 10 saniyelik kısa sunucu testi yapar. Daha uzun yerel test: `LOAD_PLAYERS=60 LOAD_SECONDS=60 npm run test:load`. Bu komut canlı VPS'yi test etmez. Canlı kapasite ölçümü ayrıca, yalnızca sana ait staging sunucusunda yapılmalı. 300 bağlantı sınırı desteklenen oyuncu kapasitesi garantisi değildir.

## 5. Android yayın paketi

Android Studio'da projeyi aç: `npm run android:open`. Build → Generate Signed App Bundle / APK → Android App Bundle yoluyla bir upload key oluştur veya mevcut anahtarını kullan. Anahtarı ve parolayı proje dışında güvenli yedekle. Play App Signing'i Play Console'da yapılandır.

Komut satırı için ortamda `ANDROID_KEYSTORE_PATH` (mutlak dosya yolu), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` tanımlanabilir. Parolaları sohbete veya repoya yazma. Sonra android klasöründe `./gradlew bundleRelease` çalıştır. İmza bilgileri verilmediyse üretilen release paketini imzalı kabul etme. Yeni mağaza sürümlerinde `versionCode` artırılmalı.

Önce Play Console internal/closed testing kanalına yükle. Yeni kişisel hesaplar için geçerli kapalı test şartlarını konsolda kontrol et. 13 Kasım 2023 sonrası açılan kişisel hesaplar için resmî belgede en az 12 kişinin kesintisiz 14 gün teste katılımı şartı var; üretim erişimi başvurusu ayrıca değerlendirilir.
Kaynak: https://support.google.com/googleplay/android-developer/answer/14151465?hl=en

## 6. iOS yayın paketi

`npm run ios:open`. Xcode'da Signing & Capabilities → kendi Apple Developer takımını seç. Bundle Identifier'ın hesabındaki App ID ile eşleştiğini doğrula. Genel iOS cihaz hedefini seç → Product → Archive → Distribute App → App Store Connect. İlk olarak TestFlight'a dağıt. Simülatör derlemesi mağazaya yüklenemez. Her yüklemede build numarasını artır.
Kaynak: https://developer.apple.com/documentation/xcode/distributing-your-app-for-beta-testing-and-releases

## 7. Mağaza bilgileri ve operasyon

Gerçek veri akışına uygun gizlilik sayfası ve destek iletişim adresi yayınla. Play Data safety ve Apple App Privacy cevaplarını sunucu sağlayıcısı ve ekleyeceğin SDK'lar dahil değerlendir; otomatik olarak “hiç veri toplanmıyor” seçme. Yaş derecelendirmesi, açıklamalar, gerçek cihaz görüntüleri, ikon ve inceleme için online moda erişim açıklamasını tamamla. Boş kuyruğa gelen inceleme ekibinin modu nasıl test edeceğini açıkla.
Kaynak: https://developer.apple.com/app-store/submitting/

Haricî uptime kontrolüyle `/health` izle ve kesinti bildirimini kendi hesabına bağla. Native crash raporları için Android vitals / Xcode Organizer takibini aç; JavaScript hataları için ayrıca seçilecek hata izleme entegrasyonu gerekir. Bu çalışmada dışarıya telemetri gönderilmedi.

Sunucu güncellemesi aktif maçları kaybettirir; bakım duyurusu ve düşük trafik saati kullan. Başlangıçta tek bölge, tek servis, casual maçlar. Kalıcı hesap/rank, sunucular arası kuyruk ve yeniden başlatmadan maç kurtarma henüz yok. Mağaza hedef SDK/SDK yükleme kurallarını gönderim gününde tekrar kontrol et.

## Doğrulama kaydı

Kod testleri ve yerel WebSocket testleri geliştirme bilgisayarında çalıştırılmıştır. Docker deployment, public TLS/DNS, gerçek telefonlar, mağaza imzaları, internet gecikmesi ve production kapasitesi ayrıca doğrulanmalıdır.

25 Eylül 2026 yerel sonuçları: 35 otomatik test geçti; gerçek WebSocket 1v1/3v3 kopma/dönüş ve token testleri geçti. 30 yapay oyuncu / 5 maç / 10 saniye: 5.970 snapshot, 0 hata, yerel ping p95 30 ms; örneklenen en uzun sunucu tick'i 3,35 ms. Bunlar bu bilgisayara ait kısa test sonuçlarıdır. Tarayıcıda online maça giriş/çıkış doğrulandı. Android debug APK ve imzasız iOS simülatör derlemesi başarılı. `release:check` kod/test/build kontrollerini geçti, gerçek public endpoint eksik olduğu için beklenen şekilde başarısız çıkış verdi. Docker kurulumu çalıştırılmadı; public deployment yapılmadı.
