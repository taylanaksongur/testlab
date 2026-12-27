# Aksi Turbine Vibration — Engineering Workbench v2
Geliştirme tabanı: kullanıcı tarafından sağlanan Claude LDSF görüntüleyici (testlab-main.zip).
Ana dosya: ldsf-goruntuleyici.html. Chrome / Edge 64-bit üzerinde dosyayı açın; bağlantı veya kurulum gerekmez.
Demo test düğmesi gerçek motor verisi olmayan sentetik iki şaftlı run-up sinyalini açar. LDSF aç düğmesi yerel dosyayı okur.

## Kullanım
1. DATA EXPLORER bölümünde titreşim kanallarını ve gerekiyorsa devir kanalını seçin.
2. Zaman grafiğinde sürükleyerek veya Başlangıç/Bitiş alanından analiz aralığını seçin.
3. Analiz sekmesini açın. Blok, üst frekans, genlik formatı ve mevcut analiz kontrollerini ayarlayın.
4. Peak / EO sekmesinde gerçek N1/N2 RPM ve blade sayısını girin; değerler motor konfigürasyonuna göre değişir.
5. Band RMS sekmesinde alt/üst frekansı ve ivme, hesaplanan hız veya yer değiştirme seçin. Limit tamamen kullanıcıya aittir; sonuç motor kabulü anlamına gelmez.
6. Cross / Phase ve XY / Orbit için iki farklı, ortak örnekleme hızında ve zaman ekseninde kanal seçin.
7. Order tracking sekmesinde ölçülen RPM kanalı (veya sabit N1), örnek/devir ve devir/blok seçin. Mutlak faz için gerçek tach darbe bilgisi gerekir.
8. Grafik ayarları: açık/koyu görünüm, çizgi genişliği, ilk kanal rengi, grid, FFT/PSD ve çizgi analizlerinde manuel X/Y aralığı, 1×–3× PNG çizim çözünürlüğü. İlgili grafiklerin CSV/PNG düğmelerini kullanın. Zaman CSV en fazla 3 milyon hücre.
9. Analiz özeti CSV: kanal istatistikleri, seçim zamanı, örnekleme frekansı, FFT boyutu.

## Analizler
- Time history, RMS AC, Peak AC, Peak-to-peak, Crest, ortalama, dominant frekans
- FFT Hann, güç ortalaması veya peak hold; PSD, Campbell, frekans/order ekseni, EO kesiti, overall RMS, waterfall
- Band RMS (PSD integrali, DC hariç); ivmeden frekans alanında hız / yer değiştirme RMS
- Peak listesi, N1/N2 harmonikleri (0.5X, 1X–3X), blade passing frequency işaretleri
- Eşzamanlı iki kanal için magnitude-squared coherence, cross PSD, faz Y/X, H1 transfer oranı
- RPM-entegre açı ile açısal yeniden örnekleme ve ortalama order spektrumu
- XY Lissajous; proximity sinyalleri ile gerçek şaft orbiti için kalibrasyon gereklidir
- Sabit frekans bandının zamana karşı RMS kesiti
- Grafiklerin PNG (başlık ve test bilgisiyle), sayısal verilerin CSV, özet tablo CSV
- PSD band ölçümlerinde nokta genişliğini gözeten bin ağırlığı; frekans kesiti FFT bin merkezlerini kullanır.

## Teknik sınırlar / doğrulama gerekli
- Kaynak arşivde gerçek LDSF dosyası yoktu. LDSF ayrıştırıcı mevcut tersine mühendislik tabanlı koddan korunup denetimleri güçlendirildi. Farklı Testlab sürümleri, kanal kalibrasyonları, ham tach darbeleri, sıkıştırılmış/karmaşık tipler ve tüm kodlamalar doğrulanmadı.
- 20 GB yerel dosya gerçekte çalıştırılmadı. Dosyanın tamamı belleğe alınmaz; seçilen kanalın ilk yüklemesi tüm kanal boyunca okuma ve min/max özet çıkarımı yapar. Büyük kanallar ve tüm kayıt analizi zaman alabilir. Paralel okuma sınırı 4. Ana hesaplar JS iş parçacığında; worker'a taşıma sonraki aşamadır.
- FFT penceresi Hann; standart spektrum %50 overlap. Campbell/EO/overall için uzun aralık seyrek blok kullanabilir (ekranda uyarılır). Cross analizi 2000 civarı bloğa sınırlandığında seyrekleştirir; grafikte belirtilir. 1 milyon satırı aşan harita CSV'si için seçimi daraltın.
- Açısal örnekleme 2 milyon örnek ile sınırlıdır; RPM'den açı tahmini, doğrusal interpolasyon. Tach keyphasor yok, mutlak faz/gerçek synchronous tracking değildir; anti-alias filtre yok. Yüksek order/rapid run-up sonuçları Testlab ile doğrulanmalı.
- H1 yalnızca referans/yanıt oranıdır; kalibre kuvvet olmadan modal FRF değildir. Coherence yüksekliği tek başına nedensellik kanıtlamaz. XY, ivme sinyali ile şaft orbiti değildir.
- Spektral integrasyon yer değiştirme/hız band RMS verir; zaman alanı integral değildir. Alt frekans >0 ve ivme kalibrasyonu gerekir. Ölçüm birimleri ve sensör hassasiyetleri kullanıcı tarafından kontrol edilmelidir.
- Tam Testlab karşılığı değildir. SRS, envelope / demodulation, tacho pulse decoding, gerçek keyphasor senkron faz, Bode/polar, ISO/OEM motor limitleri, çoklu dosya karşılaştırma ve modal analiz sonraki aşama.
- Uçuşa elverişlilik, motor kabulü veya otomatik arıza teşhisinde tek başına kullanılamaz. Motor tipine ve ölçüm lokasyonuna ait onaylı OEM prosedürleri ile doğrulayın.

## Testler
Node ile yürütülen sentetik sinyal testi: RMS 1.45773797; 128 Hz tone AMP 2.0, band RMS 1.41421356; hız RMS 17.24483685 mm/s; coherence 1.0, phase 45°, H1 2.0; angular order 1 1.99398308 (beklenen 2; interpolasyon yaklaşık %0.30); sabit blok EO 2.0.
12 sekmede sentetik veriyle DOM taklidi üzerinden işlev çağrıları yürütüldü. Gerçek Chrome/Edge görüntü ve etkileşim testi çalışma ortamında tarayıcı binary bulunmadığı için yapılamadı.

## Referans (işlev kapsamı)
- Siemens Simcenter Testlab Signature: https://community.sw.siemens.com/articles/en_US/Knowledge/simcenter-testlab-signature
- Colormap Displays: https://community.sw.siemens.com/articles/en_US/Knowledge/Simcenter-Testlab-Colormap-Displays
- RMS and Overall Level: https://community.sw.siemens.com/s/article/root-mean-square-rms-and-overall-level
- MIMO FRF Testing: https://community.sw.siemens.com/articles/en_US/Knowledge/Simcenter-Testlab-MIMO-FRF-Testing

LDSF yapı kaynağı: testlab-ldsf-reader, MIT Copyright (c) 2026 Masonacez Liu; kaynak lisans metni HTML'de korunmuştur.
