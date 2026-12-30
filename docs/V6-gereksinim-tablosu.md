# V6 gereksinim takip tablosu

Şartnamenin 3–25. bölümleri, v6.0 sürümündeki gerçek duruma göre. Tarih: 30.12.2026.

**Durumlar:** `uygulanmadı` · `deneysel` (çalışıyor, bilinen cevapla sınanmadı) · `sentetik test geçti` (cevabı hesapla bilinen yapay veride doğru sonuç verdi) · `referans veriyle doğrulandı`.

- **Hiçbir satır "referans veriyle doğrulandı" değildir.** Elde gerçek motor kaydının Testlab, MATLAB veya SciPy sonucu yok.
- "Kısmi" satırda durum yalnız var olan bölüm içindir; eksikler aynı hücrede yazar.
- Kanıt: `test/` altındaki dosyalar `node` ile çalışır. "Tarayıcı denetimi", 30.12.2026'da birleşik dosyanın Chromium'da yapay dosyalarla elle yazılmış betiklerle çalıştırılmasıdır; bu betikler depoda değildir.

## 3–5 · Veri, birim, ortak ayarlar

| ID | Modül | Durum | Test kriteri | Kanıt |
|---|---|---|---|---|
| R3.1 | LDSF, TDMS, TXT okuma | sentetik test geçti, kısmi (TXT ve basit TDMS). LDSF: deneysel. Eksik: format/sürüm/endian listesi, gerçek büyük LDSF ile doğrulama | Yazılan örnekler aynı değerle geri okunur | Tarayıcı denetimi: TXT (nokta ve virgül ondalık), float64 TDMS. LDSF yalnız küçük örnek dosyada v5.7 ile aynı sonuç |
| R3.2 | CSV, MAT, UFF/UNV, HDF5, WAV, JSON okuma | uygulanmadı. Yalnız metin tablosu olarak CSV/TSV, test verisi bölümünde açılır | Her biçim için bilinen dosya | — |
| R3.3 | Çoklu proje/test/dosya, LDSF+TDMS+TXT birleştirme | uygulanmadı. Var olan: test bölümünde çoklu dosya, LDSF'ye test verisinden devir alma, kanal arama | Aynı testin üç dosyası tek zaman ekseninde | — |
| R3.4 | Kanal ve test metadata'sı | uygulanmadı. Var olan: ad, birim, dosya raporu; karşılaştırmada referans/incelenen etiketi | Alanlar kaydedilip geri okunur | — |
| R3.5 | Seçim dışa aktarma, küçük dosya | deneysel. Biçim `.aksi`; küçük LDSF yazılmaz | Küçük dosyadaki örnek = kaynak örnek | Bu sürümde değişmedi, yeniden sınanmadı |
| R3.6 | Projeyi yerel JSON olarak kaydet/yükle | uygulanmadı. Var olan: limit profili ve grafik şablonu JSON'u | Kaydet, yükle, aynı ekran | — |
| R4.1 | İvme birimleri, ivmeden hız ve yer değiştirme | sentetik test geçti, kısmi. Eksik: gösterimde m/s, in/s, mm, mil seçimi | v = a/(2πf), hata < %0,2 | `test-v6-velocity.cjs`, `test-core.cjs`; tarayıcı: 10 mm/s sinüs → 10,010 (peak hold), 10,000 (ortalama) |
| R4.2 | Test verisi birim dönüşümü (sıcaklık, basınç, devir, hız, debi, tork, güç) | sentetik test geçti, kısmi (yalnız Karşılaştırma). Eksik: kuvvet, gerilme, elektrik, SFC/TSFC, hacimsel debi, kullanıcı birim seçimi | Kesin katsayı; uyumsuz birim ve bağıl/mutlak basınç reddedilir | `test-v6-karsilastirma.cjs`, `test-v6-denetim.cjs`; tarayıcı: kPa→bar, K→°C, °F→°C, bar→MPa |
| R4.3 | Alt kesim, DC, 0 Hz denetimi | sentetik test geçti | 0 Hz ve kesim altı değer üretmez; bütün hız ekranları aynı kesime uyar | `test-v6-velocity.cjs`, `test-v6-denetim.cjs` |
| R4.4 | dB, referans değeri | uygulanmadı (dB yalnız renk aralığında) | 20log10 / 10log10, referans yazılı | — |
| R5.1 | FFT N, overlap, Hann, güç ortalaması, peak hold, 0-tepe/RMS/tepe-tepe | sentetik test geçti, kısmi. Eksik: diğer 6 pencere, üstel ortalama, detrend, filtre, ASD | Sinüs genliği; bloklar arasında en büyük | `test-v6-velocity.cjs`; tarayıcı: 2 s süren 5 mm/s bileşen → 5,000 |
| R5.2 | Genlik ve ortalama tanımı her grafikte | deneysel, kısmi. Overall, Peak, Trend, Test comparison ve mm/s zaman grafiğinde yazılı; FFT, PSD, Campbell, şelalede grafik üstünde tam tanım yok | Tanım PNG'de de görünür | Tarayıcı denetimi: Overall PNG ve ayrı pencere |

## 6–9 · Zaman, frekans, zaman-frekans, order

| ID | Modül | Durum | Test kriteri | Kanıt |
|---|---|---|---|---|
| R6.1 | Time History, mm/s dahil | sentetik test geçti, kısmi. Eksik: filtreli iz, limit çizgisi, çoklu test üst üste | mm/s dalga biçimi analitik eğriye eşit | `test-v6-velocity.cjs`; tarayıcı: en büyük hata 0,0009 mm/s (12 mm/s sinyalde), baş ve son 10/fc s boş |
| R6.2 | Hareketli RMS/ortalama/medyan/std/tepe | uygulanmadı. Var olan: blok RMS (Toplam seviye, Trend) | Bilinen genlik basamağı | — |
| R6.3 | Kurtosis, skewness, impulse/clearance; histogram, kutu grafiği, türev, korelasyon | uygulanmadı. Var olan: seçim için RMS, tepe, tepe-tepe, crest | Sinüs ve normal dağılım değerleri | — |
| R7.1 | FFT spektrumu, PSD | sentetik test geçti, kısmi. Eksik: CPM/kHz ekseni, yan bant işaretleri | Sinüs genliği; PSD integrali = RMS² | `test-core.cjs`, `test-fixes.cjs`; tarayıcı: PSD tepesi 16,667 (beklenen 16,667) |
| R7.2 | Overall: bütün frekanslarda titreşim hızı (mm/s) | sentetik test geçti. Yalnız ivme kanalında; hız sensörü (mm/s) kanalı bu görünümde çizilmez, nedeni yazılır | Bilinen mm/s genliği, peak hold ve RMS | `test-v6-velocity.cjs`, `test-v6-denetim.cjs`; tarayıcı: 10 / 5 / 2 mm/s → 10,010 / 5,000 / 2,000 |
| R7.3 | Band RMS, frekans kesiti (Trend) | sentetik test geçti, kısmi. Eksik: çoklu bant, RPM ekseni | Sinüs RMS'i | `test-core.cjs`, `test-v6-denetim.cjs`; tarayıcı: 7,0725 (beklenen 7,0711) |
| R7.4 | Zarf FFT | sentetik test geçti | Bilinen modülasyon genliği | `test-advanced.cjs`, `test-fixes.cjs` |
| R7.5 | ASD, oktav, cepstrum, spectral kurtosis, kurtogram | uygulanmadı | Bilinen yapay sinyal | — |
| R8.1 | Campbell / spektrogram | sentetik test geçti, kısmi. Eksik: kritik devir adayı, fark Campbell, N3 | EO çizgisi ve genlik | `test-fixes.cjs`; v5.7 ile aynı CSV |
| R8.2 | Şelale | deneysel, kısmi. Eksik: 3B kamera, fark, üst üste | Aynı spektrum değerleri | v5.7 ile aynı CSV |
| R8.3 | CWT, DWT | uygulanmadı | Chirp, yeniden kurma hatası | — |
| R9.1 | Order tracking, EO kesiti, tach senkron | sentetik test geçti, kısmi. Eksik: order haritası, BPF/GMF izi, dönüş yönü | Bilinen EO genliği ve fazı | `test-core.cjs`, `test-advanced.cjs` (genlik 2 → 1,99994; faz 30°) |
| R9.2 | TSA ve artık sinyal, run-up/coast-down karşılaştırma | uygulanmadı | Senkron bileşen ayrışır | — |

## 10–15 · Rotor, mimari, modal, filtre, performans, matematik

| ID | Modül | Durum | Test kriteri | Kanıt |
|---|---|---|---|---|
| R10.1 | Bode, Polar, XY/Orbit | sentetik test geçti, kısmi (Bode/Polar hesabı); XY deneysel. Eksik: faz açma, dönüş yönü, 1X/2X süzme | Bilinen genlik ve faz | `test-core.cjs`, `test-advanced.cjs` |
| R10.2 | Şaft merkez çizgisi, full spectrum, Nyquist, kritik devir | uygulanmadı | İleri/geri dönen yapay yörünge | — |
| R11.1 | Motor tipi, sensör haritası, N1/N2, BPF, EO çizgileri | deneysel, kısmi. Eksik: serbest şaft sayısı, kademe/palet tabloları, gearbox, GMF, JSON | f = RPM/60 × palet | Yalnız arayüz çalışması denendi |
| R11.2 | Rulman frekansları (BPFO/BPFI/BSF/FTF) | sentetik test geçti, kısmi. Eksik: dönen dış bilezik | Elle hesaplanan geometri | `test-advanced.cjs` |
| R12.1 | H1, koherans, çapraz PSD, modal tarama | sentetik test geçti, kısmi. Eksik: H2/Hv, receptance/mobility seçimi | Bilinen kazanç, faz, sönüm | `test-core.cjs` (kazanç 2, faz 45°), `test-advanced.cjs` (sönüm %5) |
| R12.2 | FDD/EFDD, SSI, MAC, ODS, log decrement | uygulanmadı | Bilinen modlu yapay sistem | — |
| R13.1 | Kullanıcı filtreleri ve filtre cevap grafikleri | uygulanmadı | Analitik kazanç/faz | — |
| R13.2 | SRS | sentetik test geçti | Analitik cevap | `test-advanced.cjs` (1,85864; analitik 1,85854) |
| R13.3 | Rainflow, S-N, Miner, FDS, eşdeğer yük | uygulanmadı | Yayımlanmış örnek çevrim sayımı | — |
| R14.1 | Motor performansı, düzeltilmiş değerler, verim, SFC, harita, belirsizlik | uygulanmadı | Elle hesaplanan termodinamik örnek | — |
| R15.1 | Matematiksel kanal editörü | deneysel, kısmi. Test verisi bölümünde basit hesaplanan kanal var. Eksik: titreşimde sanal kanal, türev/integral/filtre, birim ve örnekleme uyumu denetimi | Bilinen ifade sonucu | Bu sürümde değişmedi, yeniden sınanmadı |

## 16–20 · Karşılaştırma, anomali, ilişki, kalite

| ID | Modül | Durum | Test kriteri | Kanıt |
|---|---|---|---|---|
| R16.1 | Sağlıklı referans(lar) ve incelenen test, rol karışmasını engelleme | sentetik test geçti. TXT/TDMS; LDSF bu sekmede açılmaz | Aynı dosya iki role verilemez | Tarayıcı: aynı dosya ikinci rolde reddedildi; 1, 3 ve 4 referansla çalıştı |
| R16.2 | Kanal eşleştirme | sentetik test geçti, kısmi. Ad ve birim, elle düzeltme, eşleşmeyenler listesi. Eksik: sensör, konum, yön, takma ad, Fs | Yanlış birim eşleşmez | `test-v6-karsilastirma.cjs` |
| R16.3 | Hizalama: zaman, elle kaydırma, devir çalışma noktası, hızlanma/yavaşlama/kararlı | sentetik test geçti, kısmi. Eksik: otomatik gecikme bulma, DTW, saat kayması, güç/tork/yakıt/ortam eşleştirme, Start…Shutdown aşamaları, hizalama kalite puanı. Zaman ekseninde devir yönü denetlenmez | Farklı bekleme süreli iki test aynı sonucu verir | `test-v6-karsilastirma.cjs`; tarayıcı: 65–75 s'deki sapma 65,0–74,9 s bulundu |
| R16.4 | Üst üste, mutlak fark, %, oran, min–maks zarf | sentetik test geçti, kısmi. Eksik: persentil zarfı, güç/tork ekseni | Bilinen fark; sıfıra yakın paydada boşluk | `test-v6-karsilastirma.cjs`; tarayıcı: −0,3 MPa ve +7 °C basamak |
| R16.5 | Fark FFT/PSD/Campbell/şelale, tepe değişim tablosu | uygulanmadı. Var olan: titreşimde iki testin spektrumu üst üste ve oran CSV'si | Bilinen spektral fark | Üst üste çizim: tarayıcıda 10 / 5 mm/s, oran 2 |
| R16.6 | Ortak kanal istatistikleri | sentetik test geçti, kısmi. Ortalama, medyan, min, maks, RMS, std, tepe-tepe. Eksik: crest, skewness, kurtosis, drift, enerji, entropi, persentil | Bilinen dizi | `test-v6-karsilastirma.cjs` |
| R17.1 | z-skoru, robust z, tolerans bantları, en kısa süre | sentetik test geçti. z için en az 3 referans; tek noktalık taşma kesintisiz süreyi böler | Sağlıklı veride 0 olay; basamak doğru anda | `test-v6-karsilastirma.cjs`; tarayıcı: 0 yanlış olay, 60 s ve 70 s basamakları bulundu |
| R17.2 | IQR, SPC, EWMA, CUSUM, değişim noktası, Mahalanobis, PCA, 0–100 skor | uygulanmadı | Bilinen kayma ve dağılım | — |
| R18.1 | Korelasyon matrisleri, saçılım, gecikmeli korelasyon, regresyon, Granger | uygulanmadı | Bilinen katsayı ve gecikme | — |
| R19.1 | Sapma haritası, olay sırası, ilk kalıcı sapma (özgün zaman) | sentetik test geçti, kısmi. Eksik: güç sütunu, skor sıralaması, haritadan ham sinyale geçiş | İlk sapma ±1 örnek | `test-v6-karsilastirma.cjs`; tarayıcı: 40,0 s ve 55,0 s |
| R19.2 | Root Cause Explorer, alt sistem haritası, kural grupları, mühendis notu | uygulanmadı | Kullanıcı kuralı doğru gözlemi gruplar | — |
| R20.1 | NaN, sabit sinyal, düzensiz örnekleme, geri giden zaman | sentetik test geçti, kısmi. Eksik: doyma, kırpılma, spike, gürültü tabanı, kullanılabilirlik haritası, dt histogramı | Bilinen eksik ve sabit bölüm | `test-v6-karsilastirma.cjs`; tarayıcı: 10 NaN sayıldı |

## 21–25 · Grafik, arayüz, rapor, büyük veri, doğrulama

| ID | Modül | Durum | Test kriteri | Kanıt |
|---|---|---|---|---|
| R21.1 | Ortak grafik düzenleyici | uygulanmadı. Var olan: titreşimde eksen sınırı, tema, renk, çizgi, zoom, kaydırma, ayrı pencere; test verisinde şablon | Ayar dışa aktarılan grafikte korunur | Tarayıcı: ayrı pencere ve PNG |
| R21.2 | Anotasyon, çift imleç, colormap listesi, 3B düzenleyici, geri al | uygulanmadı | — | — |
| R22.1 | TR/EN, tema, sekmeler | deneysel, kısmi. Eksik: yanaşan grafik alanı, düzen kaydetme, kısayollar | Dil değişince çevrilmemiş metin kalmaz | `birlestir.py` eksik çeviride hata verir; tarayıcı: üç bölümde EN'de Türkçe metin kalmadı |
| R23.1 | PNG, CSV, yazdırma | deneysel, kısmi. Eksik: SVG, sabit rapor şablonu, bütün CSV'lerde ayar satırları. Karşılaştırma CSV'si her zaman virgül ondalıktır | Dosya içeriği ekranla aynı | Tarayıcı: bütün karşılaştırma CSV/PNG düğmeleri dosya üretti |
| R24.1 | Büyük veri | deneysel, kısmi. Parçalı okuma ve min/maks özet var. Eksik: Web Worker, WASM, iptal, RAM ölçümü, 20 GB denemesi. mm/s zaman grafiği en çok 8.388.608 örnek; karşılaştırmada TDMS kanalı en çok 4 milyon örnek (aşınca hata yazar) | Süre ve RAM ölçülür | Tarayıcı: 10,24 milyon örnek Overall 1,7 s; 4 test × 300.000 satır × 9 kanal 4,5 s |
| R25.1 | Analitik sınamalar | sentetik test geçti, kısmi. Eksik: chirp, dişli yan bandı, yanlış alarm/kaçırma oranı ölçümü, RAM | Bütün `test/*.cjs` geçer | 7 dosya geçti |
| R25.2 | v5.7 gerilemesi | sentetik test geçti | Aynı dosyada aynı CSV | Tarayıcı: 3 veri × 26 analiz/birim birleşimi; sayılar aynı, tek fark Peak tablosuna eklenen "Birim" sütunu |
| R25.3 | Çevrimdışı çalışma | deneysel | Ağ isteği 0 | Tarayıcı denetimlerinde 0 istek; kodda ağ çağrısı yok |
| R25.4 | Gerçek veri ve Testlab/MATLAB/SciPy karşılaştırması | uygulanmadı | Kullanıcının vereceği referans sonuç | — |
