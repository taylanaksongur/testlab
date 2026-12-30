# Titreşim Analizi v6.7

[English](README.en.md)

Simcenter Testlab `.ldsf` titreşim kayıtlarını tarayıcıda açan analiz programı. Kurulum ve internet gerekmez, veri bilgisayardan çıkmaz.

## Kullanım

1. `ldsf-goruntuleyici.html` dosyasını indir (**Download raw file**) ve Chrome ya da Edge ile aç.
2. **LDSF aç** ile kaydı seç, soldan kanalları işaretle, zaman grafiğinde aralığı sürükle.
3. Sol menüden analizi seç. CSV ondalık ayırıcısı **Grafik ayarları** altındadır.

## v6.7: anomali taramasında parametre seçimi

- "Anomali bul" içinde taranacak parametreler seçilir (arama, toplu seçim, yalnız grafiktekiler)

## v6.6: tek testte anomali bulma

- Test verisi sekmesinde "Anomali bul": devir değişmemişken değişen sensörü ve zamanını listeler
- Her sensörün tepki süresi, gecikmesi ve yavaş oturması ayrı hesaplanır; normal oturma anomali sayılmaz
- Yalnız yapay veriyle denendi

## v6.5: İngilizce modda motor yapılandırması hatası

- İngilizce açılışta "Configuration format not recognised" veriyor ve yapılandırma kaydedilemiyordu (çeviri, iç çizgi stili değerini de değiştiriyordu); düzeltildi

## v6.4: program içi kullanım kılavuzu

- Üst çubukta "Kullanım kılavuzu" (TR/EN, arama, yazdır/PDF); Türkçe metin `docs/KULLANIM-KILAVUZU.md`
- CWT imleç yazısındaki "koni dışında" hatası "koni içinde" olarak düzeltildi

## v6.3: yeni dosya formatları, grafik düzenleyici, proje ve rapor

- CSV/metin, WAV, UFF/UNV 58 ve 58b, MAT v5/v7, JSON açılır (HDF5, MAT v7.3 ve v4 okunmaz)
- Grafik düzenleyici, JSON proje kaydı (ham veri saklanmaz), SVG/PNG/HTML/yazdırma raporu (yalnız Titreşim bölümü)
- Kokpit, istatistik tablosu, order takibi, tako senkron, Bode/Polar ve envelope'ta mm/s (yalnız ivmeden)
- Karşılaştırma analizleri arka planda çalışır, iptal edilebilir
- v6.2 hataları düzeltildi: Band RMS grafiği boş çıkıyordu; analiz hata verince önceki sekmenin grafiği kalıyordu
- Gerçek motor verisi ve Testlab/MATLAB karşılaştırması yapılmadı

## v6.2: rotor dinamiği, modal, yorulma, iki kayıt farkı

- Motor konfigürasyonu (mil, dişli, rulman, kademe) ve karakteristik frekans çizgileri; JSON olarak kaydedilir
- Full spectrum, orbit, mil merkez hattı, Bode, Nyquist, order haritası, kritik hız adayları
- İki kayıt farkı: FFT, PSD, Campbell, waterfall
- Modal: FRF, FDD/EFDD, SSI, sönüm, MAC, ODS
- Rainflow, S-N/Miner, FDS, DEL
- v6.1 hatası düzeltildi: kısa zoom sonrası "Analiz yapılamadı… null"
- Yalnız sentetik veriyle denetlendi; gerçek motor verisi ve Testlab karşılaştırması yapılmadı

## v6.1: ileri titreşim analizi, karşılaştırma istatistikleri, performans

- **Titreşim bölümü, 12 yeni sekme:** filtreler, pencere/ASD, hareketli istatistik, histogram/kutu, değişim hızı, korelasyon, oktav, cepstrum, spectral kurtosis/kurtogram, CWT, DWT, TSA.
- **Karşılaştırma:** otomatik zaman kaydırması, spektrum farkı, IQR/SPC/EWMA/CUSUM, değişim noktası, Mahalanobis ve PCA, korelasyon ve Granger, veri kalitesi, kullanıcı kuralları.
- **Performans bölümü (yeni):** güç, düzeltilmiş devir ve debi, basınç oranı, verim, SFC/TSFC, EGT, kompresör haritası, belirsizlik, matematiksel kanal. Birim, mutlak/gösterge ve toplam/statik seçilmeden ilgili hesap yapılmaz.
- **Az referansla z-skoru yanlış alarm verir:** 3 referansla sağlıklı bir test tek noktada %12 olasılıkla eşiği aşar. Program bunu sonuçların üstünde yazar.
- **Doğrulama durumu:** yalnızca yapay veriyle sınandı. Gerçek motor verisiyle ve Testlab sonucuyla karşılaştırılmadı.

## v6.0: frekansa göre hız, mm/s ve karşılaştırma

- **Overall sekmesi:** yatay eksende bütün frekanslar, dikey eksende titreşim hızı (mm/s). Seçili zaman aralığında en yüksek (peak hold) ya da RMS ortalama. v = a / (2πf); alt kesimin altında ve 0 Hz'de değer çizilmez. Eski devir / zaman görünümü aynı sekmede seçilir.
- **mm/s:** zaman grafiği, Peak / EO, Trend / Kesit, test karşılaştırma ve limit profiline eklendi.
- **Karşılaştırma sekmesi:** sağlıklı referans ile incelenen test (TXT, TDMS): üst üste çizim, fark, yüzde, oran, istatistik, sapma olayları, ısı haritası, veri kalitesi. Teşhis üretmez.
- **Doğrulama durumu:** yalnızca yapay veri ve küçük örnek LDSF ile sınandı. Gerçek motor verisiyle ve Testlab sonucuyla karşılaştırılmadı.
- Şartnamenin tamamı uygulanmadı: `docs/V6-gereksinim-tablosu.md`.

## TDMS dosyaları (v5.5)

Test verisi bölümü TXT'nin yanında NI **TDMS** dosyalarını da açar (LabVIEW, DIAdem, DAQmx). Kurulum gerekmez, dosya bilgisayardan çıkmaz.

- Aynı zaman eksenini paylaşan kanallar bir test olarak açılır; farklı hızdaki gruplar listede ayrı görünür.
- `Duration` ve `Time` sütunları dosyadaki dalga bilgisinden (`wf_increment`, `wf_start_time`) kurulur. Saat, bilgisayarın yerel saatidir.
- Doğrusal, polinom, tablo, toplama ve çıkarma ölçekleri uygulanır. Termokupl, RTD, strain ve termistör ölçeği ham kaydedilmiş kanallar atlanır ve adları yazılır.
- Birimde büyük/küçük harf ayrımı yapılmaz (RPM = Rpm = rpm); MPa ile mPa ayrı kalır (v5.6).
- Dosya açılırken ve veri okunurken ekranın altında, ne yapıldığını yazan ilerleme çubuğu çıkar (v5.7).
- Grafiklerde kaydırma: **✋ Kaydır** düğmesi açıkken sol tuşla sürükle; düğmeye basmadan orta tuş veya Shift + sürükle de kaydırır. Devir / zaman grafiğine yakınlaştırma da eklendi (v5.7).
- 4 milyondan uzun kanallarda her aralığın en düşük ve en yüksek değeri gösterilir.
- Okuyucu, npTDMS'in sınama dosyalarından 242'si ile karşılaştırıldı: 510 kanalın değerleri aynı.
- Titreşim bölümü (FFT, Campbell) TDMS açmaz.

## Test verisinden devir alma (v5.3)

Titreşim dosyasında NG ya da NP eksikse devir, test verisinden (TXT) alınır: **Analiz ayarları → Test verisinden devir al**.

- TXT dosyası menüden ya da **Test verisi (TXT)** bölümünden açılır. NG ve NP parametreleri addan bulunur, değiştirilebilir.
- **Eşle ve al**: titreşim dosyasındaki dolu devir (NG veya NP) test verisindekiyle karşılaştırılır, zaman farkı bulunur ve `(test)` kanalları eklenir. Dosyada ölçülmüş devir varsa o kalır.
- Devir farkı %2'yi aşarsa ya da devir sabit olduğu için zaman farkı belirsizse kanal eklenmez, nedeni yazılır. **Bu farkla al** elle yazılan farkı kullanır.
- Test verisi olmayan yerler boş kalır. İki sistemin saat hızı aynı kabul edilir.
- Yapay kayıtlarda sınandı: 10 Hz test verisinde zaman farkı 0,01 s içinde bulundu. Gerçek motor kaydıyla denenmedi.

## Türkçe / İngilizce (v5.2)

- Sağ üstteki **TR / EN** düğmesi iki bölümün de dilini değiştirir. Açık dosya kapanmaz, seçim hatırlanır.
- Campbell, FFT, PSD, Overlap, EO, RMS, Bode, Orbit, SRS gibi terimler iki dilde de aynıdır. Kanal adları dosyada nasılsa öyle kalır.

### Kodu değiştirenler için

`ldsf-goruntuleyici.html` üretilen dosyadır, elle düzenlenmez. Kaynaklar:

- `kaynak/titresim.html`: titreşim bölümü (Türkçe yazılır)
- `test-data-grafik.html`: test verisi bölümü (Türkçe yazılır)
- `karsilastirma.html`, `performans.html`: Karşılaştırma ve Performans bölümleri
- `kaynak/moduller/`: yeni titreşim sekmeleri (`README.md` orada)
- `kaynak/dil.json`, `kaynak/dil-karsilastirma.json`, `kaynak/dil-performans.json`: Türkçe metin → İngilizcesi

Biri değişince `python3 birlestir.py` çalıştırılır (Node.js gerekir). Çevirisi olmayan metinleri ekrana yazar.

## Tek program, iki bölüm (v5.0)

Üstteki **Titreşim (LDSF)** ve **Test verisi (TXT)** düğmeleri iki bölüm arasında geçer. İkisinde açık olan veri geçişte kaybolmaz. 

## Devri titreşimden çıkarma (v4.19)

- **Analiz ayarları → Devri titreşimden çıkar**: yaklaşık devrin (ör. NP 23000 rpm) çevresindeki titreşim çizgisini bütün kayıtta izler ve `NP (titreşimden)` kanalını ekler. Sonuç tahmindir, ölçüm değildir.
- NG en az üç farklı devir kademesinde duruyorsa, NG ile orantılı değişen çizgiler (aksesuar, dişli) önce bulunup elenir. Kademe yetersizse uyarı yazar.
- İz net değilse o bölüm boş kalır; hiç iz yoksa kanal eklenmez.
- Yapay kayıtta sınandı (1154 s, basamaklı NG, NG'ye bağlı güçlü çizgi, gürültü): ortalama sapma 8-9 rpm, en çok 119 rpm. Gerçek NP ölçümüyle karşılaştırılmadı.

## Test Verisi Analizi

`test-data-grafik.html`: sekme ayırıcılı TXT test çıktılarını (rpm, sıcaklık, basınç, zaman) grafik ve tablo yapar.

- Birden fazla test üst üste karşılaştırılır. Zaman kaydırma elle ya da bir parametrenin eşiği geçtiği ana göre yapılır.
- X ekseni seçilir; en fazla 8 grafik açılır, her birine 12 parametre eklenir. Her birim kendi Y eksenini alır.
- Şablon: parametre seçimi, grafik düzeni, limitler ve hesaplanan kanallar adla kaydedilir, JSON olarak dışa aktarılır.
- Tablo: min, maks, ortalama, std, testler arası fark, A/B imleç değerleri, alt/üst limit.
- Mouse: tık A/B imleci, sürükle zoom, Shift+sürükle, orta tuş veya ✋ Kaydır ile kaydırma (dikey sürükleme eksenleri de kaydırır), teker zoom, çift tık sıfırlama.
- Yatay ve dikey referans çizgisi eklenir, sürüklenir. Her çizginin rengi, kalınlığı ve türü ayarlanır.
- Parametreler türe (sıcaklık, basınç, devir) veya birime göre süzülür. Çizginin üstüne gelince değeri çıkar.
- Grafik ayrı pencerede açılabilir. PNG, yazdır/PDF, CSV çıktısı.

## Dosya raporu (v4.18)

- **Dosya raporu**: dosyadaki bütün grupları ve kanalları, programın atladıkları dahil, örnek sayısı ve ham min/maks ile listeler. Devir ve takometre kayıtları en üsttedir.
- **Tüm dosyayı tara ve yeniden aç**: başta ve sonda bulunamayan kanal başlıklarını bütün dosyada arar. Büyük dosyada uzun sürer.
- Ondalıklı darbe/tur değeri (ör. 22,739) doğru okunur; v4.17 bunu yanlış okuyordu.

## Ham takometreden devir (v4.17)

- Testlab'ın ham takometre kaydı (`TachoMoments_raw`: her darbenin zamanı) okunur; tur başına darbe sayısı dosyadan alınır. Kanal listesinde `… (darbe)` adıyla görünür.
- Örnek dosyada, dosyadaki devir kanalından farkı en çok 0,012 rpm. 40 ms pencerede, 100 Hz ızgarada hesaplanır.
- Dosyadaki devir kanalı baştan sona 0 ise yerine darbelerden hesaplanan kanal seçilir.

## Motor üstünde üç eksenli sensörler, bölge netleştirme (v4.16)

- **Motor görseli**: Turbofan, Turboşaft veya kendi görselin. NP kanalı olan kayıtta turboşaft kendiliğinden seçilir; kutular NG/NP olarak adlanır.
- **＋ Sensör ekle**: motorda yerini tıkla, sensörü seç. Üç eksen kanal adından bulunur (`_A_`/EKSENEL, `_R_`/RADYAL, `_T_`/TEGETSEL veya sondaki X/Y/Z). A/R/T düğmeleri ekseni grafiklere ekler. Yerleşim tarayıcıda, kanal adına göre saklanır.
- **Eksen takımı** solda alttadır; tıklayınca eksenel yön ters döner. Yalnız gösterimdir, ölçüm işaretini değiştirmez.
- **Devir / zaman** grafiği bütün kaydı gösterir; sürükleyerek analiz aralığı seçilir.
- **A− / A+** kanal adlarını küçültür veya büyütür.
- **Bölgeyi netleştir** (Campbell): yakınlaştırılan alanı en çok %98 overlap ve 600 sütunla yeniden hesaplar.
- Turboşaft görseli Blender ile bu proje için modellendi, temsilidir; belirli bir motoru göstermez.

## N1/N2 kutusunda kayıt aralığı (v4.15)

N1/N2 kutuları seçili aralığın orta anındaki devri gösterir. Altında artık kanalın bütün kayıttaki en düşük ve en yüksek devri de yazar. Kanal baştan sona 0 ise uyarı çıkar.

## Küçük dosya kaydetme ve uzun aralıkta overlap (v4.14)

- **Küçük dosya kaydet**: seçilen kanalları ve zaman aralığını `.aksi` dosyasına yazar. Örnekler dosyadaki ham haliyle kopyalanır. Dosyayı yalnız bu program açar (**LDSF aç** ile); Testlab açmaz. Kaynak LDSF dosyasını silme.
- 20 GB deneme dosyasından 3 kanalın tamamı (3,4 GB) 20 s'de kaydedildi; küçük dosyada ilk kanal, zaman grafiğiyle birlikte 0,6 s'de açıldı.
- **Overlap** elle seçilirse Campbell ve Waterfall uzun aralıkta da bütün blokları hesaplar; sütunlar kendi bloklarının güç ortalamasıdır. 370 milyon örnekte %75 için 60 s, %90 için 134 s sürdü. **Otomatik** hızlı örneklemeyi kullanır.
- Overview'daki küçük Campbell, EO kesiti ve Overall uzun aralıkta yine sınırlı sayıda blok kullanır.

## Overlap ayarı (v4.13)

- **Overlap** kutusu FFT bloklarının örtüşmesini belirler: %0, 25, 50, 66,7, 75, 80, 90, 95. **Otomatik**: FFT, PSD ve coherence'ta %50, haritalarda (Campbell, Waterfall, EO kesiti, seviye) %75.
- Haritada blok sayısı sınırlıdır. Uzun seçimde istenen overlap uygulanamazsa grafiğin altında yazar.
- Order tracking (açısal örnekleme) ve Bode kendi blok düzenini kullanır, bu ayardan etkilenmez.

## Campbell renk skalası (v4.12)

- **Renk üst sınır** ve **Renk alt sınır** renk skalasının uçlarını belirler. Boş bırakılan sınır otomatiktir. Üst sınırı aşan değerler en üst renkle, alt sınırın altındakiler en alt renkle gösterilir.
- Sınırlar her birim için ayrı saklanır (mm/s, mm/s², g) ve seçili **Genlik** türüne (0-tepe, RMS, tepe-tepe) göre okunur.
- **Renk paleti**: Mor-yeşil-sarı veya Mavi-yeşil-kırmızı. **Renk**: dB (logaritmik) veya doğrusal.

## Campbell'da devir boşlukları ve yön kutusu (v4.11)

- Uzun kayıtta Campbell ve Waterfall blokları zamana değil devire göre dağıtılır; motorun hızlı geçtiği devirler de haritada görünür. Kalan boş sütun, seçilen aralıkta o devrin olmadığını gösterir.
- **Campbell yönü** kutusu odak görünümünde de görünür (önceden yalnız kokpit görünümündeydi).

## Campbell düzeltmesi (v4.10)

- v4.7-v4.9 hatası giderildi: büyük dosyada arka plan doğrulaması biterken Overview'daki Campbell hesabı iptal oluyor ve grafik gelmiyordu.
- Devir kanalı okunamazsa harita zaman ekseniyle çizilir. Zaman ekseninin neden kullanıldığı grafiğin altında yazar.

## Büyük dosyada devir (RPM) okuma (v4.9)

- Devir kanalı işaretlenmeden de okunur. Yalnızca seçili bölüm okunur, kanalın bütünü arka planda doğrulanır; doğrulanamazsa ona dayanan sonuçlar kaldırılır.
- Overview'daki Campbell ilk devir kanalını kendiliğinden kullanır. N1/N2 kutuları, kanal adında N1, NL, LP / N2, NH, HP geçiyorsa kendiliğinden dolar; geçmiyorsa **Kanal eşleştir** ile seçilir.
- Sabit örnekleme hızı olmayan ham takometre darbeleri okunmaz; bu durumda devir elle girilir.

## Campbell yönü (v4.8)

Sağdaki **Campbell yönü** kutusu renk haritasının eksenlerini değiştirir: **Frekans dikey** (devir yatayda) veya **Frekans yatay** (devir dikeyde). Overview'daki harita, 02 menüsündeki Campbell ve ayrı pencereler birlikte döner; seçim hatırlanır.

## Büyük dosyada hızlı açılış (v4.7)

- Büyük kayıtlarda seçili bölümün analizi hemen gelir. Kanalın tamamının okunması, zaman grafiği ve dosyadaki min/maks ile doğrulama arka planda sürer; ilerleme üst satırda yazar. Doğrulanamayan kanal ekrandan kaldırılır.
- Kapatılıp yeniden açılan kanal bellekteki özetten gelir (son 20 kanal).
- 20 GB, 18 kanallı deneme dosyasında (2 çekirdekli makine) v4.6 → v4.7: ilk analiz 12,1 → 3,1 s, ikinci kanalın analizi 9,8 → 0,8 s, kapatılan kanalı yeniden açma 9,2 → 0,3 s. Bir kanalın baştan sona okunması yine 11-13 s sürer.
- Dosyayı ağ sürücüsü veya USB disk yerine bilgisayarın SSD diskinde tut.

## Titreşim hızı (v4.6)

FFT, PSD, Campbell, Waterfall, EO cut ve Overall ekranlarında **Büyüklük** kutusundan **Titreşim hızı mm/s** seçilir. Hız, ivmeden frekans alanında hesaplanır (v = a / 2πf). **Hız alt frekansı** altındaki kısım dışarıda bırakılır (başlangıç değeri 10 Hz, en az 3 FFT çizgisi); üst sınır **En yüksek frekans** kutusudur. Overall her zaman RMS değeridir. Zaman grafiği ivme olarak kalır.

## Yakınlaştırma, ayrı pencere ve fare değerleri (v4.5)

- Fareyi grafiğe getirince değer kutusu ve artı imleç çıkar; spektrumlarda yakındaki tepenin değeri ve frekansı yazar.
- Sürükle: seçilen kutuya yaklaşır, sürüklerken Δx ve Δy gösterir. Ana ekrandaki zaman grafiğinde sürüklemek analiz aralığını seçer.
- **Ctrl + tekerlek**: yaklaş/uzaklaş (ayrı pencerede Ctrl gerekmez). **✋ Kaydır**, **orta tuş** veya **Shift + sürükle**: kaydır (önce yakınlaştır). **Çift tık** veya **Tümü**: sıfırla.
- **Ayrı pencere**: grafiği ikinci ekrana taşınabilen bir pencerede açar. Aynı analiz ana ekranda yeniden hesaplanınca güncellenir. Yeni dosya açılınca kapanır.

## N1 / N2 devrini elle girme (v4.4)

Sağdaki **Analiz ayarları** panelinde **N1 / N2 devrini elle gir** bölümünü aç. Sabit devir için tek sayı (`9600`), değişen devir için her satıra `saniye ; rpm` yaz veya Excel'den iki sütun yapıştır. Noktalar arası doğrusal hesaplanır; girilen zaman aralığının dışında devir yok sayılır.

## v4.3 düzeltmeleri

- Order tracking devir kanalını kendiliğinden kullanır; sabit devir varsayılırsa ekranda yazar.
- Order tracking, Tach synchronous ve Bode bant sınırlı yeniden örnekleme kullanır: sahte EO tepeleri ve yüksek EO genlik kaybı giderildi. Gösterilen en yüksek EO, örnek/devir değerinin 0,4 katıdır (512 örnek/devir ile 204).
- Yavaş kaydedilen devir kanalları (5 Hz ve üstü denendi) okunur.
- Min/maks doğrulaması kanalın kendi büyüklüğüne göre yapılır.
- EO alanında `0,5` doğru okunur.
- Karşılaştırma sonrası birim değişimi hatası giderildi; iki test yakın frekans çözünürlüğüyle karşılaştırılır.
- Ana ekrandaki Campbell, devir %10'dan az değişiyorsa zaman ekseni kullanır.
- XY / Orbit seçimin ortasından istenen devir sayısını kesintisiz çizer.
- Modal taramada çözünürlüğü yetersiz sönüm tahminleri işaretlenir.
- Rulman tablosu ayarlanabilir kayma aralığında tepe arar.
- Bozuk dosya, zaman grafiği dönüşü, Envelope/SRS varsayılanları ve ikinci kanal seçimi düzeltildi.

## Test

`node test/test-core.cjs`, `test-advanced.cjs`, `test-ui-simulated.cjs`, `test-fixes.cjs`

## Sınırlar

Resmi Siemens yazılımı değildir. Bir gerçek LDSF örneği ve sentetik sinyallerle denendi; değişken devirli gerçek motor kaydıyla denenmedi. Motor kabulü veya uçuşa elverişlilik kararı için tek başına kullanılmaz; sonuçları Testlab ile karşılaştırın. Eski sürüm notları `docs/` içindedir ve v4.3 değişikliklerini yansıtmaz.

LDSF yapısı bilgisi: [testlab-ldsf-reader](https://github.com/masonacezllk/testlab-ldsf-reader), MIT, Copyright (c) 2026 Masonacez Liu. Lisans metni HTML içindedir.
