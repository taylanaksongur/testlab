# AKSI TURBINE VIBRATION · Engineering Workbench v3
Chrome/Edge 64 bit: ldsf-goruntuleyici.html dosyasını açın. Kurulum, sunucu, internet yok.
Bu sürüm v2'yi geliştirir ve yerel LDSF ayrıştırıcıyı korur. V2 temel kullanım ve sınırlamalar README-V2.md'de; kod inceleme KOD-INCELEME-V2.md'de.

## Arayüz
Sol menü 4 grup:
- Spectral: FFT, PSD, band RMS, Peak/EO, frekans trendi.
- Rotordynamics: Campbell, Waterfall, EO cut, Overall, RPM Order Tracking, Tach synchronous, Bode/Polar, XY/Orbit.
- Diagnostics: Envelope, Bearing, SRS, Cross/Phase, Modal screening.
- Review: Compare tests, Limit profile.
Kanal seçimi sol menüde. Üst zaman grafiği seçimi daraltmak için sürüklenebilir; gizleme seçeneği vardır.
Seçilen analizin kontrol paneli görünür; PNG/CSV dışa aktarımı ve grafik ayarları ayrıdır. Rapor/PDF düğmesi tarayıcının yazdırma penceresini açar; PDF olarak kaydetmek mümkündür.
Grafik ayarlarında lineer eksen sınırları, tema, renk, çizgi kalınlığı, grid ve yüksek çözünürlüklü PNG seçilir.

## Yeni analizler
### Envelope / Bearing
FFT analitik bant filtresi; seçimin ortasında en fazla 262144 örnek, iki kuvveti uzunluk. Seçili taşıyıcı bant için 5% kosinüs geçişi, analitik sinyal büyüklüğü ve Hann FFT. FTF, BPFO, BPFI, BSF sabit RPM ve kullanıcı rulman geometrisinden hesaplanır; iç halkanın döndüğü dış halkanın sabit olduğu model. Kenar etkileri ve devir değişimi nedeniyle referansları kontrol edin.
### SRS
SDOF taban ivmesi; Newmark ortalama ivme (β=1/4, γ=1/2), sıfır başlangıç; positive, negative absolute, max, primary, residual. Sönüm ve frekans aralığı ayarlanır. En fazla 250000 girdi örneği / 240 frekans / 35M örnek-frekans işlemi; üst frekans ≤ fs/20; sonuç standart sertifikasyon algoritması değil, doğrulama prototipi. Kayıt sonrası en fazla 10 periyot serbest titreşim dikkate alınır. DC otomatik çıkarılmaz.
### Tach synchronous ve Bode/Polar
**Düzenli örneklenen 1 pulse/rev keyphasor** kanalı gerekir. Yükselen kenarlar doğrusal interpolasyon ve histerezis ile belirlenir; seçilen devir/blok başına açı 128 örnek/devir olarak oluşturulur. Tach synchronous: integer order 1…maksimum EO, power-averaged ve coherent-averaged 0-peak, faz; Bode: tek EO için genlik ve cosine-referenced faz vs RPM; complex-plane polar. Pulse gecikmesi, yön, PPR ve sensör fazı motor ölçüm zincirine göre doğrulanır. Kullanıcı sahasında karşılaşılan ham/irregular LDSF tach formatı ayrıştırıcıda hâlâ desteklenmez. Anti-alias filtresi yoktur, doğrusal interpolasyon uygulanır; düşük örnekleme, kayıp veya çift darbe, yüksek orderda sapma olabilir. Maks. 2 milyon örnek. Polar görünüm x/y eşit sayısal sınırları kullanır, ekran en-boy oranı fiziksel eşitlik anlamına gelmez.
### Test comparison
Bağımsız referans LDSF veya sentetik demo yükle; kanal, başlangıç ve FFT/PSD seç. İki test için aynı birim zorunlu, eşit örnekleme hızı şart değil. CSV en yakın frekans referans binini içerir; karşılaştırma koşulları kullanıcı doğrulamasına tabidir.
### Limit profile
Her satır Kanal adı; alt Hz; üst Hz; RMS limit; birim biçiminde. Kanal adı tam eşleşmeli, seçilmiş ve birim tutarlı olmalı. Profil JSON aç/kaydet, sonuç band RMS/limit oranı. Motor/OEM limiti otomatik eklenmemiştir. 'ALTINDA' kabul veya uçuşa elverişlilik kararı değildir.
### Modal screening
Kuvvet referansı (N) ve senkron yanıt kanalında H1/Coherence; izole rezonans için yarı güç bant genişliğinden tahmini sönüm. Varsayımlar: lineer, hafif sönümlü tek mod yakınında. Full modal curve-fitting, stabilizasyon, MAC, mode shapes yapılmaz.

## Doğrulama
Node ile test-core.cjs ve test-advanced.cjs:
- V2: FFT/RMS/PSD band RMS, velocity dönüşümü, coherence=1, phase=45°, gain=2, EO.
- Envelope: AM 80 Hz modülasyon 0.4 peak beklenen ve hesaplanan ≈0.4.
- Bearing: 6000 rpm, 9 eleman, d/D=0.2, açı 0; FTF=40, BPFO=360, BPFI=540, BSF=240 Hz.
- SRS: sıfır giriş sıfır, 80 Hz / %5 sönümlü birim basamak yanıtı max ~1.85864, analitik 1.85854.
- Tach: 2 peak, 30° cosine testinde 1.99940 peak ve 30°; multi-order test de kontrol edildi.
- Modal: sentetik yarı-güç genişliği ile 100 Hz / %5 sönüm.
- 20 analiz sekmesinin sentetik demo DOM simülasyonu üzerinden çağrısı hata vermedi; gerçek tarayıcı kurulumunda görsel inceleme yapılamadı.
- Gerçek LDSF dosyası ve 20 GB çalışma testi henüz yapılmamıştır. Parser ve kalibrasyonlar Testlab referans sonuçlarıyla doğrulanmalı. Tarayıcı ana thread üzerinde CPU yükü oluşturabilir. 
- Bu uygulama mühendislik gözden geçirme prototipidir; OEM limitleri, emniyet, motor kabul veya uçuşa elverişlilik kararı için tek başına kullanılmamalıdır.

## Referanslar
- Siemens envelope/bearing: https://community.sw.siemens.com/articles/en_US/Knowledge/Early-Detection-of-Bearing-Faults-using-Simcenter-Testlab
- Siemens SRS/MRS: https://community.sw.siemens.com/articles/en_US/Knowledge/Simcenter-Testlab-Neo-Mission-Synthesis
- Siemens modal testing: https://community.sw.siemens.com/articles/en_US/Knowledge/Modal-Testing-A-Guide
- Kaynak LDSF MIT lisansı HTML içindedir.
