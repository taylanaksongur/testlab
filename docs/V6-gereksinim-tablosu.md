# V6 gereksinim takip tablosu

Şartnamenin 3–25. bölümleri, v6.1 çalışma sürümündeki gerçek duruma göre. Tarih: 30.12.2026.

**Durumlar:** `uygulanmadı` · `deneysel` (çalışıyor, bilinen cevapla sınanmadı) · `sentetik test geçti` (cevabı hesapla bilinen yapay veride doğru sonuç verdi) · `referans veriyle doğrulandı`.

- **Hiçbir satır "referans veriyle doğrulandı" değildir.** Elde gerçek motor kaydının Testlab, MATLAB veya SciPy sonucu yok.
- "Kısmi" satırda durum yalnız var olan bölüm içindir; eksikler aynı hücrede yazar.
- **v6.1'in tamamı yalnız yapay veriyle sınandı.** Gerçek motor kaydıyla denenmedi.
- Kanıt: `test/` altındaki dosyalar `node` ile çalışır. "Denetim v6.1": yazarların testlerinden ayrı olarak, birleşik dosyanın Chromium'da çalıştırılıp NumPy, SciPy, statsmodels veya elle hesapla karşılaştırılması; betikler depoda değildir, bulunan hatalar `test-v61-denetim.cjs` ile korunur.
- "Tarayıcı denetimi", 30.12.2026'da v6.0 için birleşik dosyanın Chromium'da yapay dosyalarla elle yazılmış betiklerle çalıştırılmasıdır; bu betikler depoda değildir.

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
| R4.2 | Test verisi birim dönüşümü | sentetik test geçti, kısmi (Karşılaştırma ve Performans). Performansta kuvvet, SFC, TSFC ve sonuç birimi seçimi var. Eksik: gerilme, her grafikte birim seçimi | Kesin katsayı; uyumsuz birim reddedilir, bağıl/mutlak basınç karışmaz | `test-v6-karsilastirma.cjs`, `test-v6-denetim.cjs`, `test-v6-performans.cjs`; denetim v6.1: psi g, bar a, °F, K, lb/h, lbf karışık girdide bağıl hata < 1e-13 |
| R4.3 | Alt kesim, DC, 0 Hz denetimi | sentetik test geçti | 0 Hz ve kesim altı değer üretmez; bütün hız ekranları aynı kesime uyar | `test-v6-velocity.cjs`, `test-v6-denetim.cjs` |
| R4.4 | dB, referans değeri | sentetik test geçti, kısmi: oktav (referans 1 kanal birimi), filtre cevabı, PSD oranı. Eksik: diğer spektrumlarda dB ve seçilebilir referans | 20log10 / 10log10, referans yazılı | `test-v6-sinyal.cjs`; denetim v6.1: PSD oranı SciPy Welch ile aynı (1,94997 dB) |
| R5.1 | FFT N, overlap, pencereler, güç ortalaması, peak hold | sentetik test geçti, kısmi. Yedi pencere yalnız Pencere / ASD sekmesinde; diğer sekmeler Hann. Eksik: üstel ortalama, detrend, spektrumdan önce filtre | Sinüs genliği; bloklar arasında en büyük | `test-v6-velocity.cjs`, `test-v6-sinyal.cjs`; denetim v6.1: yedi pencerede 2 g ve 1 g sinüs doğru okundu |
| R5.2 | Genlik ve ortalama tanımı her grafikte | deneysel, kısmi. v6.1 sekmelerinde tanım grafiğin üstünde veya altında yazılı. Eski FFT, PSD, Campbell, şelalede tam tanım yok | Tanım PNG'de de görünür | Tarayıcı denetimi |

## 6–9 · Zaman, frekans, zaman-frekans, order

| ID | Modül | Durum | Test kriteri | Kanıt |
|---|---|---|---|---|
| R6.1 | Time History, mm/s dahil | sentetik test geçti, kısmi. Filtreli iz Filtreler sekmesinde. Eksik: limit çizgisi, titreşimde çoklu test üst üste | mm/s dalga biçimi analitik eğriye eşit | `test-v6-velocity.cjs` |
| R6.2 | Hareketli RMS/ortalama/medyan/std/varyans/tepe/tepe-tepe | sentetik test geçti, kısmi. Eksik: RPM ekseni | Bilinen genlik | `test-v6-sinyal.cjs`; denetim v6.1: RMS 1,5811 (beklenen 1,5811) |
| R6.3 | Kurtosis, skewness, crest/impulse/clearance; histogram, kutu, türev, korelasyon | sentetik test geçti, kısmi. Eksik: histogramda çoklu test | Sinüs ve normal dağılım değerleri; bilinen gecikme | `test-v6-sinyal.cjs`; denetim v6.1: gecikme 102 örnek doğru işaretle bulundu, yoğunluk integrali 1,000 |
| R7.1 | FFT spektrumu, PSD | sentetik test geçti, kısmi. Eksik: CPM/kHz ekseni, yan bant işaretleri | Sinüs genliği; PSD integrali = RMS² | `test-core.cjs`, `test-fixes.cjs`; tarayıcı: PSD tepesi 16,667 (beklenen 16,667) |
| R7.2 | Overall: bütün frekanslarda titreşim hızı (mm/s) | sentetik test geçti. Yalnız ivme kanalında; hız sensörü (mm/s) kanalı bu görünümde çizilmez, nedeni yazılır | Bilinen mm/s genliği, peak hold ve RMS | `test-v6-velocity.cjs`, `test-v6-denetim.cjs`; tarayıcı: 10 / 5 / 2 mm/s → 10,010 / 5,000 / 2,000 |
| R7.3 | Band RMS, frekans kesiti (Trend) | sentetik test geçti, kısmi. Eksik: çoklu bant, RPM ekseni | Sinüs RMS'i | `test-core.cjs`, `test-v6-denetim.cjs`; tarayıcı: 7,0725 (beklenen 7,0711) |
| R7.4 | Zarf FFT | sentetik test geçti | Bilinen modülasyon genliği | `test-advanced.cjs`, `test-fixes.cjs` |
| R7.5 | ASD, oktav, cepstrum, spectral kurtosis, kurtogram | sentetik test geçti. Oktav PSD integralidir, IEC 61260 filtre takımı değildir; kurtogram Antoni'nin hızlı algoritması değildir | Bilinen yapay sinyal | `test-v6-sinyal.cjs`; denetim v6.1: gürültü ASD 0,00782 (beklenen 0,00781), oktav toplam RMS, yankı 4,883 ms; kurtogram NumPy ile aynı |
| R8.1 | Campbell / spektrogram | sentetik test geçti, kısmi. Eksik: kritik devir adayı, fark Campbell, N3 | EO çizgisi ve genlik | `test-fixes.cjs`; v5.7 ile aynı CSV |
| R8.2 | Şelale | deneysel, kısmi. Eksik: 3B kamera, fark, üst üste | Aynı spektrum değerleri | v5.7 ile aynı CSV |
| R8.3 | CWT (Morlet), DWT (db1, db2, db4) | sentetik test geçti, kısmi. Eksik: başka CWT dalgacığı. CWT en çok 262.144 örnek | Sinüs genliği, yeniden kurma hatası | `test-v6-sinyal.cjs`; denetim v6.1: 2 g sinüste \|W\| 1,9981 (beklenen 1,9981) |
| R9.1 | Order tracking, EO kesiti, tach senkron | sentetik test geçti, kısmi. Eksik: order haritası, BPF/GMF izi, dönüş yönü | Bilinen EO genliği ve fazı | `test-core.cjs`, `test-advanced.cjs` (genlik 2 → 1,99994; faz 30°) |
| R9.2 | TSA ve artık sinyal | sentetik test geçti. Eksik: run-up/coast-down karşılaştırma | Senkron bileşen ayrışır | `test-v6-sinyal.cjs`; denetim v6.1: 1200→2100 rpm'de 3. order 1,4998 (beklenen 1,5), faz 22,8° (22,9°) |

## 10–15 · Rotor, mimari, modal, filtre, performans, matematik

| ID | Modül | Durum | Test kriteri | Kanıt |
|---|---|---|---|---|
| R10.1 | Bode, Polar, XY/Orbit | sentetik test geçti, kısmi (Bode/Polar hesabı); XY deneysel. Eksik: faz açma, dönüş yönü, 1X/2X süzme | Bilinen genlik ve faz | `test-core.cjs`, `test-advanced.cjs` |
| R10.2 | Şaft merkez çizgisi, full spectrum, Nyquist, kritik devir | uygulanmadı | İleri/geri dönen yapay yörünge | — |
| R11.1 | Motor tipi, sensör haritası, N1/N2, BPF, EO çizgileri | deneysel, kısmi. Eksik: serbest şaft sayısı, kademe/palet tabloları, gearbox, GMF, JSON | f = RPM/60 × palet | Yalnız arayüz çalışması denendi |
| R11.2 | Rulman frekansları (BPFO/BPFI/BSF/FTF) | sentetik test geçti, kısmi. Eksik: dönen dış bilezik | Elle hesaplanan geometri | `test-advanced.cjs` |
| R12.1 | H1, koherans, çapraz PSD, modal tarama | sentetik test geçti, kısmi. Eksik: H2/Hv, receptance/mobility seçimi | Bilinen kazanç, faz, sönüm | `test-core.cjs` (kazanç 2, faz 45°), `test-advanced.cjs` (sönüm %5) |
| R12.2 | FDD/EFDD, SSI, MAC, ODS, log decrement | uygulanmadı | Bilinen modlu yapay sistem | — |
| R13.1 | Kullanıcı filtreleri ve cevap grafikleri | sentetik test geçti, kısmi: Butterworth, FIR, notch, hareketli ortalama, medyan, Savitzky-Golay. Eksik: Chebyshev/eliptik (ripple, zayıflama). Süzülen sinyal başka sekmeye aktarılmaz | Analitik kazanç/faz | `test-v6-sinyal.cjs`; denetim v6.1: nedensel Butterworth SciPy ile fark 5e-8 |
| R13.2 | SRS | sentetik test geçti | Analitik cevap | `test-advanced.cjs` (1,85864; analitik 1,85854) |
| R13.3 | Rainflow, S-N, Miner, FDS, eşdeğer yük | uygulanmadı | Yayımlanmış örnek çevrim sayımı | — |
| R14.1 | Motor performansı: güç, tork, düzeltilmiş devir/debi, PR, verimler, SFC, TSFC, AFR, EGT yayılımı/ortalaması, sıcaklık hızı, harita, belirsizlik | sentetik test geçti. γ ve cp sabit kabul edilir (kullanıcı girer). Eksik: değişken cp, EGT marjı, kararlı nokta seçimi | Elle hesaplanan termodinamik örnek; belirsizlik Monte Carlo ile | `test-v6-performans.cjs`; denetim v6.1: 10 büyüklükte bağıl hata < 1e-13; U(η) 0,9016 (Monte Carlo 0,9021), korelasyonlu U(PR) 0,03036 (0,03036) |
| R15.1 | Matematiksel kanal editörü | sentetik test geçti, kısmi (Performans bölümünde: boyut denetimli, `eval` yok, türev/integral/RMS/alçak geçiren/kaydırma). Eksik: titreşim kanallarında sanal kanal, yeniden örnekleme. Test verisi bölümündeki eski basit editör değişmedi | Bilinen ifade sonucu; uyumsuz boyut reddedilir | `test-v6-performans.cjs`; denetim v6.1: 15 ifade |

## 16–20 · Karşılaştırma, anomali, ilişki, kalite

| ID | Modül | Durum | Test kriteri | Kanıt |
|---|---|---|---|---|
| R16.1 | Sağlıklı referans(lar) ve incelenen test, rol karışmasını engelleme | sentetik test geçti. TXT/TDMS; LDSF bu sekmede açılmaz | Aynı dosya iki role verilemez | Tarayıcı: aynı dosya ikinci rolde reddedildi; 1, 3 ve 4 referansla çalıştı |
| R16.2 | Kanal eşleştirme | sentetik test geçti, kısmi. Ad ve birim, elle düzeltme, eşleşmeyenler listesi. Eksik: sensör, konum, yön, takma ad, Fs | Yanlış birim eşleşmez | `test-v6-karsilastirma.cjs` |
| R16.3 | Hizalama: zaman, elle ve çapraz korelasyonla kaydırma, devir çalışma noktası, evreler | sentetik test geçti, kısmi. Belirsiz veya zayıf korelasyonda kaydırma uygulanmaz. Eksik: DTW, saat kayması, güç/tork/yakıt/ortam eşleştirme, Start…Shutdown aşamaları. Zaman ekseninde devir yönü denetlenmez | Bilinen kaydırma bulunur | `test-v6-karsilastirma-ileri.cjs`; denetim v6.1: −12,3 / +7,6 / −3 s tam bulundu |
| R16.4 | Üst üste, mutlak fark, %, oran, min–maks ve persentil zarfı | sentetik test geçti, kısmi. Eksik: güç/tork ekseni | Bilinen fark; sıfıra yakın paydada boşluk | `test-v6-karsilastirma.cjs`, `test-v6-karsilastirma-ileri.cjs` |
| R16.5 | Fark FFT/PSD ve tepe tablosu | sentetik test geçti, kısmi. Eksik: fark Campbell, fark şelale, order ekseni. Devir eşleştirmesi yapılmaz, aralık elle girilir | Bilinen spektral fark | `test-v6-karsilastirma-ileri.cjs`; denetim v6.1: SciPy ile aynı |
| R16.6 | Ortak kanal istatistikleri | sentetik test geçti: crest, çarpıklık, basıklık, eğim, enerji, entropi, persentil, IQR dışı, aşım süresi dahil | Bilinen dizi | `test-v6-karsilastirma.cjs`, `test-v6-karsilastirma-ileri.cjs` |
| R17.1 | z-skoru, robust z, tolerans bantları, en kısa süre | sentetik test geçti. **Az referansta yanlış alarm yüksektir:** sağlıklı bir test, tek noktada \|z\| > 3'ü 3 referansla %12, 4 ile %7,5, 5 ile %5 olasılıkla verir; robust z'de 3 referansla %30. v6.1 bunu sonuçların üstünde yazar. Tek noktalık taşma kesintisiz süreyi böler | Basamak doğru anda; olasılık Student t ile aynı | `test-v6-karsilastirma.cjs`, `test-v61-denetim.cjs`; denetim v6.1: 150 s basamağı 150,0 s'de; 5 referanslı bir sağlıklı testte 2 yanlış olay görüldü |
| R17.2 | IQR, SPC, EWMA, CUSUM, değişim noktası, Mahalanobis, PCA (T², Q), 0–100 skor | sentetik test geçti. Sınırlar bağımsız örnek varsayar; Mahalanobis/T²/Q sınırı tabanın kendi persentilidir. CUSUM aşımdan sonra sıfırlanmaz. Skor ağırlıkları bir standarda dayanmaz | Bilinen kayma ve dağılım | `test-v6-karsilastirma-ileri.cjs`; denetim v6.1: PCA, T², Q, Mahalanobis NumPy ile aynı; değişim noktası gürültüde %2–5 yanlış |
| R18.1 | Pearson, Spearman, kısmi korelasyon, karşılıklı bilgi, fark matrisi, saçılım, gecikme, regresyon, Granger | sentetik test geçti. Uzun kayıtta gecikme/Granger otomatik adımı blok ortalamasıdır ve yazılır | Bilinen katsayı ve gecikme | `test-v6-karsilastirma-ileri.cjs`; denetim v6.1: Granger F ve p statsmodels ile aynı, ilişkisiz veride %5,2 yanlış pozitif; +2 s gecikme bulundu |
| R19.1 | Sapma haritası, zaman çizgisi, olay sırası, ilk kalıcı sapma, güç ve skor sütunu, ham sinyale geçiş | sentetik test geçti, kısmi. Eksik: başlangıç belirsizliğinin sayısal değeri | İlk sapma ±1 örnek | `test-v6-karsilastirma.cjs`; denetim v6.1: 150,0 s |
| R19.2 | Alt sistem eşlemesi, kullanıcı kuralları, mühendis notu, JSON kaydı | sentetik test geçti, kısmi. Eksik: ilişki ağı, destekleyen/çelişen ölçüm özeti, haritadan Campbell açma | Kullanıcı kuralı doğru aralığı listeler | `test-v6-karsilastirma-ileri.cjs`; denetim v6.1: 150–199,9 s; JSON kaydet/yükle çalıştı |
| R20.1 | NaN, sabit sinyal, düzensiz örnekleme, uçta takılma, sensör aralığı, sivri uç, gürültü eğilimi, kullanılabilirlik haritası, dt histogramı | sentetik test geçti, kısmi. Eksik: kalibrasyon değişimi (dosyadan saptanamaz), otomatik temizlik | Bilinen kusurlar | `test-v6-karsilastirma.cjs`, `test-v6-karsilastirma-ileri.cjs` |

## 21–25 · Grafik, arayüz, rapor, büyük veri, doğrulama

| ID | Modül | Durum | Test kriteri | Kanıt |
|---|---|---|---|---|
| R21.1 | Ortak grafik düzenleyici | uygulanmadı. Var olan: titreşimde eksen sınırı, tema, renk, çizgi, zoom, kaydırma, ayrı pencere; test verisinde şablon | Ayar dışa aktarılan grafikte korunur | Tarayıcı: ayrı pencere ve PNG |
| R21.2 | Anotasyon, çift imleç, colormap listesi, 3B düzenleyici, geri al | uygulanmadı | — | — |
| R22.1 | TR/EN, tema, dört bölüm | deneysel, kısmi. Eksik: yanaşan grafik alanı, düzen kaydetme, kısayollar | Dil değişince çevrilmemiş metin kalmaz | `birlestir.py` eksik çeviride hata verir; denetim v6.1: 12 yeni titreşim sekmesi, Karşılaştırma ve Performansta EN'de Türkçe metin bulunmadı |
| R23.1 | PNG, CSV, yazdırma | deneysel, kısmi. Eksik: SVG, sabit rapor şablonu, bütün CSV'lerde ayar satırları. Karşılaştırma ve Performans CSV'si her zaman virgül ondalıktır | Dosya içeriği ekranla aynı | Denetim v6.1: Karşılaştırma sekmelerinin ve Performansın görünen bütün PNG/CSV düğmeleri dosya üretti |
| R24.1 | Büyük veri | deneysel, kısmi. Parçalı okuma ve min/maks özet var. Eksik: Web Worker, WASM, iptal, RAM ölçümü, 20 GB denemesi. Yeni titreşim sekmeleri en çok 4.194.304 örnek (bazıları daha az; aşınca yazar). Karşılaştırmada TDMS kanalı en çok 4 milyon örnek | Süre ve RAM ölçülür | Denetim v6.1: Performans 1 milyon satır 7 s; Karşılaştırma 5 test × 400.000 satır × 7 kanal 7 s, Çok değişkenli sekmesi ~9 s, İstatistik ~6 s (gösterge var, ekran bu sürede yanıt vermez) |
| R25.1 | Analitik sınamalar | sentetik test geçti, kısmi. Eksik: chirp, dişli yan bandı, kaçırma oranı ölçümü, RAM | Bütün `test/*.cjs` geçer | 11 dosya geçti |
| R25.2 | Önceki sürüme göre gerileme | sentetik test geçti | Aynı dosyada aynı CSV | Denetim v6.1: v6.0 ile demo ve yapay dosyada eski 20 titreşim sekmesi × 2 birim; CSV, not ve tablo aynı. Test verisi bölümü değişmedi, yeniden sınanmadı |
| R25.3 | Çevrimdışı çalışma | sentetik test geçti | Ağ isteği 0 | Denetim v6.1: dört bölümde 0 istek; `test-v61-denetim.cjs` |
| R25.4 | Gerçek veri ve Testlab/MATLAB/SciPy karşılaştırması | uygulanmadı | Kullanıcının vereceği referans sonuç | — |
