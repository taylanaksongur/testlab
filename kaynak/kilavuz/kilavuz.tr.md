## Hızlı başlangıç {#hizli}
Program tek bir HTML dosyasıdır ve internet bağlantısı olmadan çalışır. Açtığın veri bilgisayardan çıkmaz. Üstte dört bölüm (sekme) vardır: [[Titreşim (LDSF)]], [[Test verisi (TXT, TDMS)]], [[Karşılaştırma]] ve [[Performans]]. Dil, sağ üstteki [[TR]] / [[EN]] düğmeleriyle değişir.

Titreşim için en kısa yol:
1. [[＋ Veri dosyası aç]] ile dosyanı seç (veya sürükleyip bırak). Denemek için [[Demo test]] yapay bir kayıt açar.
2. Soldaki [[Kanallar]] listesinden incelenecek kanalları işaretle (aynı anda en fazla 8).
3. [[Zaman grafiği · zaman aralığı seçimi]] panelinde sürükleyerek analiz aralığını seç.
4. Soldaki menüden bir analiz seç (ör. [[FFT]] veya [[Campbell]]).
5. Ayarları [[Analiz ayarları]] bölümünden değiştir; sonucu grafik altındaki açıklamayla birlikte oku.

Sonuçların tamamı **inceleme amaçlıdır**. Doğrulanmadan motor kabul veya uçuşa elverişlilik kararı için tek başına kullanılmaz. Önce [Neler doğrulanmadı](#dogrulanmadi) bölümünü oku.

## Dosya açma {#dosya}
### Titreşim sekmesinin okuduğu biçimler {#bicimler}
| Biçim | Uzantı | Ne okunur, neye dikkat |
| LDSF (LMS Data Streaming Format) | .ldsf, .lsdf | Zaman kanalları. Başlık ve bayt sırası tanınmalıdır. Yalnız küçük örnek dosyalarla denendi. |
| Küçük dosya | .aksi | Programın kendi kaydettiği kesit. |
| Metin | .csv, .tsv, .txt, .dat, .asc | Sütunlu zaman verisi. |
| WAV | .wav | PCM 8/16/24/32 bit ve 32/64 bit float. Fiziksel birim yoktur; birim ve ölçek sorulur. |
| Universal File | .uff, .unv | Yalnız dataset 58 ve 58b zaman kayıtları. |
| MATLAB | .mat | v5, v6, v7: gerçel sayısal diziler ve tekil struct. |
| JSON | .json | Aşağıdaki yapı. |

TDMS dosyaları Titreşim sekmesinde açılmaz; [[Test verisi (TXT, TDMS)]] sekmesini kullan.

Metin dosyası kuralları: kodlama UTF-8 veya Windows-1254 (UTF-16 reddedilir). Ayırıcı sekme, noktalı virgül, virgül veya boşluk. Ondalık nokta ya da virgül olabilir, ikisi karışık olamaz; binlik ayırıcı kullanılmaz. Bir başlık satırı ve isteğe bağlı bir [birim] satırı bulunur; birim "ad [birim]" biçiminde de yazılabilir. # ile başlayan satırlar açıklamadır. Örnekleme sabit olmalıdır. Zaman sütununun adı time, zaman, süre, sure, duration veya t, birimi s, ms, µs, min ya da h ise örnekleme hızı oradan bulunur; adım sapması %5'i geçerse uyarı yazılır.

JSON yapısı: `{"sampleRate": 10000, "channels": [{"name": "A1", "unit": "g", "data": [..]}]}` (kanal bazında sampleRate ve t0 verilebilir) veya "time" dizisi ile dizilerden oluşan düz bir nesne.

UFF: frekans ve kompleks kayıtlar gerekçesiyle atlanır, başka dataset'ler okunmaz, 164 numaralı birim katsayıları uygulanmaz, eşit aralıklı olmayan 58b reddedilir.

MAT: v7.3 (HDF5) reddedilir (MATLAB'da `save('dosya.mat','-v7')` ile yeniden kaydet), v4 tanınmaz; kompleks, mantıksal, cell, sparse ve table değişkenler atlanır. Matrislerde her kanal için sütun veya satır seçilir; en fazla 256 kanal.

### Eksik bilgi penceresi {#eksik}
Dosyada örnekleme hızı, zaman sütunu veya birim yoksa «eksik bilgiler» penceresi açılır. Değerleri girip [[Aç]] de ya da [[Vazgeç]]. Program birim tahmin etmez. İvme olarak tanınan birimler g, m/s² ve mm/s²'dir (büyük G tanınmaz); rpm birimli kanal devir kanalı sayılır. NaN veya boş örnek içeren kanallar açılmaz. Atlananlar ve uyarılar [[Okuma notları]] bölümünde yazılır; kanalları kullanmadan önce oku.

### Sınırlar {#sinirlar}
- HDF5, MAT v7.3, MAT v4, RF64/BW64 WAV desteklenmez. Düzensiz örneklenmiş veri kabul edilmez.
- LDSF dışındaki biçimler en fazla 512 MB (JSON 256 MB); metin dosyasında en fazla 134 milyon değer.
- Yeni analiz sekmeleri (menüde 05 ve sonrası) en çok 4.194.304 örnekle çalışır; bazıları daha düşük sınır koyar.
- Çok uzun kanallarda (4 milyon örnekten fazla) genel görünüm zarf olarak çizilir; büyük dosyada ilk seçim bir parça ile başlar.
- LDSF başlığı dosyanın başından ve sonundan taranır. Kanal eksikse [[Dosya raporu]] içindeki [[Tüm dosyayı tara ve yeniden aç]] düğmesini kullan.

## Titreşim sekmesi: ekran {#titresim}
### Üst düğmeler ve görünüm {#ust}
- [[◉ Genel bakış]]: motor sensör haritası, devir/zaman, Campbell ve göstergelerin birlikte olduğu görünüm. [[Odak görünümü]] yalnız seçili analizi büyütür; aynı düğme [[Kokpit görünümü]] ile geri döner.
- [[Küçük dosya kaydet]]: yalnız seçtiğin kanalları ve zaman aralığını kaydeder; örnek değerleri değişmez. [[Kaydet]] ile yazılır.
- [[Dosya raporu]]: dosyadaki bütün kanalların dökümü.
- [[Özet CSV]]: açık kanalların RMS, tepe, tepe-tepe, crest, ortalama özeti. Analiz bitmeden boştur.
- [[Rapor / PDF]]: tarayıcının yazdırma penceresini açar.

### Kanallar ve zaman aralığı {#kanallar}
[[Kanallar]] listesinde arama kutusu vardır. Zaman grafiğinde sürüklemek **analiz aralığını** seçer. [[Seçime yaklaş]], [[Tüm kayıt]] ve Başlangıç/Bitiş kutuları aynı işi yapar. [[İvme birimi]] gösterim birimini değiştirir. [[Zaman CSV]] ve [[Zaman PNG]] zaman grafiğini dışa aktarır. İstatistiklerde RMS, tepe ve crest ortalama çıkarılarak hesaplanır.

### Motor sensör haritası ve devir {#harita}
[[Motor sensör haritası]] üzerinde [[＋ Sensör ekle]] ile sensör yeri ve yönü tanımlanır (turbofan, turboşaft veya kendi görselin). [[Devir kanalları]] hangi kanalın N1/N2 olduğunu belirler. Devir kanalı yoksa [[Analiz ayarları]] içinde üç yol vardır:
- [[N1 / N2 devrini elle gir]]: tek rpm değeri veya «saniye ; rpm» satırları; [[Devirleri uygula]].
- [[Test verisinden devir al]]: [[Test dosyası aç]], devir sütunlarını ve eşleme kanalını seç, [[Eşle ve al]]. Eşleme bulunamazsa başlangıç farkını yazıp [[Bu farkla al]].
- [[Devri titreşimden çıkar]]: [[Devri çıkar]] titreşimden devir **kestirir**; ölçüm değildir, grafikte kontrol et.

### Analiz ayarları {#ayarlar}
FFT bloğu büyüdükçe frekans çizgileri sıklaşır, zaman ayrıntısı azalır. Overlap otomatik seçildiğinde spektrumda %50, haritalarda %75'tir; spektrum penceresi Hann'dır. [[İstatistik ve göstergeler]] kutusunda göstergeler kanal birimi veya mm/s hız olarak seçilir. Büyüklük mm/s hız yalnız ivme kanalından integralle bulunur ve seçtiğin alt frekansın altı atılır. Haritalarda [[Bölgeyi netleştir]] yakınlaştırılan bölgeyi daha ince hesaplar.

### Motor çizgileri {#cizgiler}
[[Motor yapılandırması]] penceresinde milleri (devir kaynağı, oran, keyphasor), palet kademelerini, dişlileri ve rulmanları motorun dokümanından gir; program sayı varsaymaz. [[＋ Satır ekle]], [[JSON kaydet]], [[JSON yükle]], [[Uygula]] düğmeleri vardır. [[Motor çizgileri]] açıkken hesaplanan frekanslar grafiklere çizilir. Bunlar **beklenen** frekanslardır, ölçüm veya tanı değildir.

## Titreşim sekmesi: analiz menüsü {#menu}
Her başlık menüdeki düğmenin adıdır. Analizler seçili zaman aralığında ve seçili kanal(lar)da çalışır.

### 01 · SPEKTRAL {#g1}
#### [[FFT]] {#m-amp}
**Ne yapar:** Açık kanalların genlik spektrumu (Hann, blok ortalaması). **Gerekli:** en az bir titreşim kanalı. **Okuma:** tepe frekanslarını ve genliklerini okur; genlik tipi 0-tepe, RMS veya tepe-tepe seçilebilir. **Sınır:** çözünürlük FFT bloğuna bağlıdır; iki yakın frekans tek tepe görünebilir.
#### [[PSD]] {#m-psd}
**Ne yapar:** Güç spektral yoğunluğu (birim²/Hz). **Gerekli:** titreşim kanalı. **Okuma:** geniş bantlı titreşimi karşılaştırmak için; blok boyundan az etkilenir. **Sınır:** tek bir sinüsün genliği doğrudan okunmaz.
#### [[Band RMS]] {#m-band}
**Ne yapar:** Alt ve üst frekans arasındaki RMS değeri (Welch, DC hariç). **Gerekli:** bant sınırları; hesap türü sensör birimi, hız mm/s veya yer değiştirme µm. İsteğe bağlı referans limit. **Sınır:** hız ve yer değiştirme yalnız ivme kanalından ve pozitif alt frekansla hesaplanır.
#### [[Peak / EO]] {#m-peak}
**Ne yapar:** En büyük 15 tepeyi listeler ve girilen N1/N2 devirlerinin 0,5X, 1X, 2X, 3X ve palet geçiş frekanslarıyla karşılaştırır. **Gerekli:** N1/N2 rpm ve palet sayısı (kutulardaki başlangıç değerlerini kendi motoruna göre değiştir). **Sınır:** frekans eşleşmesi arıza tanısı değildir.
#### [[Trend / Kesit]] {#m-cut}
**Ne yapar:** Seçilen bandın RMS değerinin zamanla değişimi. **Gerekli:** kanal, bant sınırları, isteğe bağlı limit. **Sınır:** en çok 800 blok gösterilir; kısa olaylar blok içinde yayılır.

### 02 · ROTORDİNAMİK {#g2}
#### [[Campbell]] {#m-spec}
**Ne yapar:** Frekans (veya EO) – devir (veya zaman) renk haritası. **Gerekli:** titreşim kanalı; devir ekseni için devir kanalı veya elle devir. **Okuma:** eğik çizgiler devirle orantılı (order) kaynakları, yatay çizgiler sabit frekansları gösterir. [[Ayrı pencere]], [[PNG]] ve CSV dışa aktarımı vardır. **Sınır:** renk ölçeği ve dB aralığı zayıf bileşenleri gizleyebilir.
#### [[Şelale]] {#m-wf}
**Ne yapar:** Spektrumları devir veya zaman boyunca üst üste dizer. **Gerekli:** Campbell ile aynı. **Sınır:** öndeki izler arkadakileri örtebilir.
#### [[EO kesiti]] {#m-ord}
**Ne yapar:** Seçilen engine order'ların genliğini devire karşı çizer. **Gerekli:** devir kanalı veya sabit devir, EO listesi, EO bant genişliği. **Sınır:** devir yanlışsa order da yanlıştır.
#### [[Toplam seviye]] {#m-lvl}
**Ne yapar:** Ya frekansa göre hız spektrumu (mm/s) ya da devire/zamana göre toplam RMS. **Gerekli:** hız görünümü için ivme kanalı ve hız alt frekansı. **Sınır:** alt frekans seçimi sonucu değiştirir.
#### [[Order tracking]] {#m-ang}
**Ne yapar:** Devir kanalıyla açısal yeniden örnekleme yapıp order genliklerini izler. **Gerekli:** devir referansı (sabit N1 veya devir kanalı), devir başına örnek ve devir/blok. **Sınır:** en çok 2.000.000 örnek; mutlak tach fazı yoktur.
#### [[Tach senkron]] {#m-sync}
**Ne yapar:** Keyphasor darbeleriyle senkron order genliği ve fazı. **Gerekli:** keyphasor kanalı, yükselen eşik ve histerezis; devir başına 1 darbe varsayılır. **Sınır:** en çok 2.000.000 örnek; keyphasor gecikmesi düzeltilmez, faz değerini kullanmadan önce doğrula.
#### [[Bode / Polar]] {#m-bode}
**Ne yapar:** Seçili EO için genlik-devir, faz-devir veya polar görünüm. **Gerekli:** Tach senkron ile aynı girdiler. **Sınır:** faz keyphasor'a bağlıdır.
#### [[XY / Orbit]] {#m-orbit}
**Ne yapar:** Referans X'e karşı Yanıt Y. **Gerekli:** aynı birimli iki farklı kanal, gösterilecek devir sayısı. **Sınır:** ivme kanallarıyla çizilen şekil Lissajous eğrisidir, mil yörüngesi değildir.

### 03 · TEŞHİS {#g3}
#### [[Zarf]] {#m-env}
**Ne yapar:** Seçilen bandı süzüp zarfının spektrumunu verir (darbeli kusur tekrarları için). **Gerekli:** bant alt/üst frekansı (Nyquist altında). **Sınır:** seçimin ortasından en çok 131.072 örnek kullanılır; bant yanlışsa darbe görünmez.
#### [[Rulman]] {#m-bearing}
**Ne yapar:** Zarf spektrumu üzerinde FTF, BPFO, BPFI ve BSF frekanslarını gösterir. **Gerekli:** şaft rpm, eleman sayısı ve çapı, pitch çapı, temas açısı, kayma payı; bant. Kutulardaki başlangıç değerleri örnektir, rulman kataloğundan gir. **Sınır:** çizgi ile tepe çakışması kusur kanıtı değildir; BSF için ekrandaki nota bak.
#### [[SRS]] {#m-srs}
**Ne yapar:** Şok cevap spektrumu (Newmark, seçilen sönümle). **Gerekli:** kalibre ivme kanalı, frekans aralığı, sönüm, nokta/oktav. **Sınır:** en çok 250.000 örnek ve 240 frekans noktası; üst frekans örnekleme hızının 1/20'sini geçemez; DC çıkarılmaz.
#### [[Çapraz / Faz]] {#m-cross}
**Ne yapar:** İki kanal arasında coherence, faz, H1 veya cross PSD. **Gerekli:** aynı örnekleme hızı ve zaman tabanı, en az 3 FFT bloğu. **Okuma:** coherence düşükse faz ve H1 güvenilmez.
#### [[Modal tarama]] {#m-modal}
**Ne yapar:** Kuvvet referansıyla H1 ve yarı güç yöntemiyle tepe frekansı/sönüm. **Gerekli:** birimi N olan kuvvet kanalı, coherence alt sınırı. **Sınır:** tam modal analiz değildir; yakın modlar ayrılmaz.

### 04 · DEĞERLENDİRME {#g4}
#### [[Test karşılaştırma]] {#m-compare}
**Ne yapar:** Açık kaydı bir referans kayıtla FFT veya PSD olarak karşılaştırır. **Gerekli:** [[Referans LDSF aç]] veya [[Demo referans]], referans kanal ve referans başlangıcı. **Sınır:** iki testin çalışma koşulunun eşdeğer olduğunu program denetlemez.
#### [[Limit profili]] {#m-limits}
**Ne yapar:** Kanal ve banda göre RMS değerlerini senin limitlerinle karşılaştırır. **Gerekli:** satır biçimi "Kanal adı; alt Hz; üst Hz; RMS limit; birim". [[Demo kuralı]], [[Profil JSON indir]], [[Profil JSON aç]], [[Profili uygula]]. İvme kanalında birim mm/s yazılırsa hız RMS karşılaştırılır. **Sınır:** limitler senin girdiğindir; program kabul kararı vermez.

### 05 · FİLTRE VE PENCERE {#g5}
#### [[Filtreler]] {#m-mfiltre}
**Ne yapar:** Butterworth, FIR, notch, hareketli ortalama, medyan ve Savitzky-Golay; önce/sonra ve filtre cevabı. **Gerekli:** kanal, filtre türü, kesim frekansları veya pencere. **Sınır:** filtrelenen sinyal diğer analizlere aktarılmaz; medyan doğrusal olmadığı için cevap grafiği yoktur.
#### [[Pencere / ASD]] {#m-mpencere}
**Ne yapar:** Seçtiğin pencereyle genlik spektrumu, PSD veya ASD. **Okuma:** pencere seçimi yalnız bu analizde geçerlidir; diğer spektrumlar Hann kullanır.

### 06 · İSTATİSTİK {#g6}
#### [[Hareketli istatistik]] {#m-mhareket}
**Ne yapar:** Kayan pencerede RMS, ortalama, tepe, crest, kurtosis ve diğerleri. **Gerekli:** pencere süresi (en az 8 örnek). **Sınır:** en çok 20.000 pencere; sabit veya sıfır pencerede bazı ölçütler tanımsızdır.
#### [[Histogram / kutu]] {#m-mdagilim}
**Ne yapar:** Genlik dağılımı veya seçili kanalların kutu grafiği. **Sınır:** kutu grafiğinde kanallar aynı birimde olmalıdır; örnek sınırı 2.097.152.
#### [[Değişim hızı]] {#m-mturev}
**Ne yapar:** Sinyalin zamana göre türevi. **Gerekli:** kanal; merkezi fark veya Savitzky-Golay. **Sınır:** türev gürültüyü büyütür.
#### [[Korelasyon]] {#m-mkorel}
**Ne yapar:** Otokorelasyon veya iki kanal arasında çapraz korelasyon. **Gerekli:** aynı örnekleme hızı ve zaman ekseni. **Sınır:** örnek sınırı 2.097.152.

### 07 · İLERİ FREKANS {#g7}
#### [[Oktav bantları]] {#m-moktav}
**Ne yapar:** 1/1 – 1/12 oktav bant RMS değerleri (RMS veya dB, dB referansı 1 kanal birimi). **Sınır:** bant en az 3 FFT çizgisi genişliğinde olmalıdır; alçak bantlar için büyük blok seç.
#### [[Cepstrum]] {#m-mcepstrum}
**Ne yapar:** Spektrumdaki eşit aralıklı yapıları (yan bant, harmonik ailesi) quefrency ekseninde gösterir. **Gerekli:** kanal, quefrency aralığı.
#### [[Spectral kurtosis]] {#m-msk}
**Ne yapar:** Darbeli içeriğin hangi bantta olduğunu gösterir (spectral kurtosis veya kurtogram). **Okuma:** zarf analizi bandını seçmeye yardım eder. **Sınır:** tek bir büyük sıçrama sonucu yönlendirebilir.

### 08 · ZAMAN-FREKANS VE DEVİR {#g8}
#### [[CWT (Morlet)]] {#m-mcwt}
**Ne yapar:** Zaman-frekans genlik haritası ve etki konisi. **Gerekli:** kanal, frekans aralığı, ölçek sayısı. **Sınır:** 64 – 262.144 örnek; grafikte karartılan kenar bölgesindeki (etki konisi) değerler güvenilmez.
#### [[DWT]] {#m-mdwt}
**Ne yapar:** Haar, db2 veya db4 ile yaklaşım ve detay bileşenleri. **Gerekli:** dalgacık, seviye (1–8). **Sınır:** en çok 1.048.576 örnek.
#### [[TSA / artık]] {#m-mtsa}
**Ne yapar:** Devirle senkron zaman ortalaması ve artık sinyal (dişli ve palet periyodikliği). **Gerekli:** tach kanalı (en az 11 yükselen kenar), devir kanalı veya sabit devir. **Sınır:** devirle senkron olmayan bileşenler ortalamada söner.

### 09 · MODAL VE YAPISAL DİNAMİK {#g9}
#### [[FRF (H1/H2/Hv)]] {#m-mfrf}
**Ne yapar:** Ölçülen kuvvetle receptance, mobility veya accelerance ve coherence. **Gerekli:** birimi N veya kN olan kuvvet kanalı ve en az 4 blok. **Sınır:** exponential/force penceresi yoktur; darbe testinde sonucu buna göre değerlendir.
#### [[Cross PSD ve coherence]] {#m-mcsd}
**Ne yapar:** İki eşzamanlı kanalın çapraz güç yoğunluğu, fazı ve coherence'ı. **Gerekli:** iki kanal, yeterli sayıda blok.
#### [[Modal tepe tablosu]] {#m-mtepe}
**Ne yapar:** Tepe frekansı, yarı güç sönümü, coherence ve geçerlilik işareti. **Okuma:** geçerlilik için tepe yalıtılmış, bant genişliği çizgi aralığına göre yeterli, sönüm %10'un altında ve coherence sınırın üstünde olmalıdır. **Sınır:** PSD'den okumada en az 8 blok gerekir.
#### [[Serbest sönüm]] {#m-msonum}
**Ne yapar:** Darbe sonrası serbest titreşimden logaritmik azalma ile sönüm. **Gerekli:** en az 5 tam periyot içeren serbest sönüm aralığı. **Sınır:** uyum kalitesi (R²) 0,95 altındaysa sonuç güvenilmez.
#### [[FDD / EFDD]] {#m-mfdd}
**Ne yapar:** Yalnız cevap ölçümüyle modal frekans, biçim ve sönüm. **Gerekli:** aynı birimli en az 2, en çok 12 cevap kanalı; en az 20 blok. **Sınır:** beyaz gürültüye yakın uyarım varsayılır; dönen harmonikler mod gibi görünebilir.
#### [[SSI kararlılık diyagramı]] {#m-mssi}
**Ne yapar:** SSI-COV ile model derecesine göre kutuplar. **Gerekli:** aynı birimli cevap kanalları, derece 4–80. **Okuma:** dereceler boyunca sabit kalan kutuplar adaydır. **Sınır:** kararlı görünen her kutup fiziksel mod değildir.
#### [[MAC]] {#m-mmac}
**Ne yapar:** Mod biçimlerinin benzerliği (0–1). **Gerekli:** aynı sensör noktalarında en az 3 kanal. **Sınır:** az sensörle farklı modlar benzer görünebilir.
#### [[ODS (çalışma sehim biçimi)]] {#m-mods}
**Ne yapar:** Tek frekansta sensör noktalarının genlik ve fazıyla hareket, animasyonlu. **Gerekli:** [[＋ Sensör ekle]] ile en az iki ölçüm yönü ve faz referansı; polarite için «Ters» kutuları. **Sınır:** doğal mod değildir; noktalar arası ara değer yoktur; 2B temsilidir.

### 10 · MOTOR VE ROTOR {#g10}
#### [[Karakteristik frekanslar]] {#m-motorfrek}
**Ne yapar:** Motor yapılandırmasından mil, palet, dişli ve rulman frekanslarını hesaplar. **Gerekli:** yapılandırmada millerin devir kaynağı. **Sınır:** ölçüm değil, beklenen frekanstır.
#### [[Full spectrum]] {#m-fullspec}
**Ne yapar:** X-Y problarından ileri ve geri dönen bileşenler. **Gerekli:** yer değiştirme birimli (µm, mm, mil) prob çifti ve prob açıları. **Sınır:** prob açısı yalnız ±90° olabilir.
#### [[Full spectrum şelale]] {#m-fullwf}
**Ne yapar:** Full spectrumun zaman veya devirle değişimi. **Gerekli:** Full spectrum ile aynı.
#### [[Mil merkez hattı]] {#m-sclmerkez}
**Ne yapar:** Probların DC konumundan mil merkezinin hareketi. **Gerekli:** yer değiştirme birimli problar ve [[Kanallar DC konum içeriyor (AC kuplaj yok)]] onayı. **Sınır:** eksenler yerçekimine döndürülmez.
#### [[Bode (açılmış faz)]] {#m-bodeac}
**Ne yapar:** Keyphasor referanslı order genliği ve açılmış fazı; hızlanma ve yavaşlama ayrı. **Gerekli:** keyphasor kanalı. **Sınır:** keyphasor gecikmesi düzeltilmez.
#### [[Nyquist]] {#m-nyquist}
**Ne yapar:** Senkron order cevabının veya FRF H1'in kompleks düzlemdeki izi. **Gerekli:** keyphasor veya kuvvet kanalı; en az 4096 örnek.
#### [[Kritik devir adayları]] {#m-kritik}
**Ne yapar:** Order genliğinin devire göre tepeleri. **Gerekli:** EO, devir; devir %5'ten fazla değişmelidir. **Sınır:** sonuçlar adaydır; kesin kritik hız veya arıza tanısı değildir.
#### [[Orbit (1X / 2X)]] {#m-orbit12}
**Ne yapar:** Keyphasor senkron ham, 1X ve 2X yörünge, dönüş yönü. **Gerekli:** yer değiştirme birimli X-Y probları ve keyphasor. **Sınır:** süzülmüş yörünge için devir değişimi en çok %5 olmalıdır.
#### [[Order haritası]] {#m-ordermap}
**Ne yapar:** Order genliğinin devir veya zamanla değişimi. **Gerekli:** devir referansı; en büyük EO (1–200).
#### [[Hızlanma / yavaşlama]] {#m-runcoast}
**Ne yapar:** Bir order'ın genliğini hızlanma ve yavaşlamada devire karşı ayrı çizer. **Gerekli:** kanal, devir kanalı veya keyphasor, «Kararlı sayılan devir eğimi». **Sınır:** iki evrenin yük ve sıcaklık koşulu farklı olabilir.

### 11 · İKİ KAYIT FARKI {#g11}
İkinci kayıt [[İkinci kayıt aç]] veya [[Demo referans]] ile verilir; aynı dosyanın başka bir aralığı da referans olabilir. Kanal birimleri aynı olmalı, örnekleme hızlarının oranı ikinin kuvveti olmalıdır; yeniden örnekleme yapılmaz.
#### [[Fark FFT ve tepeler]] {#m-farkfft}
**Ne yapar:** Genlik spektrumlarının farkı ve tepe değişim tablosu (Δ, Δ % veya dB). **Sınır:** iki sinyalin farkının spektrumu değildir.
#### [[Fark PSD]] {#m-farkpsd}
**Ne yapar:** İki kaydın PSD farkı. **Gerekli:** ikinci kayıt ve eşleşen kanal.
#### [[Fark Campbell]] {#m-farkcamp}
**Ne yapar:** Spektrum haritalarının farkı, sıfır merkezli renk. **Gerekli:** devir ekseni için iki kayıtta da devir kanalı ve ortak devir aralığı.
#### [[Fark şelale]] {#m-farkwf}
**Ne yapar:** Devir veya zaman dilimlerinde fark spektrumu izleri. **Gerekli:** Fark Campbell ile aynı.

### 12 · ŞOK VE YORULMA {#g12}
Gerilme veya uzama kanalı ya da transfer katsayısı gerekir. Sonuçlar parça ömrü belgesi değildir.
#### [[Rainflow]] {#m-yrf}
**Ne yapar:** ASTM E1049 çevrim sayımı; histogram ve ortalama-genlik matrisi. **Gerekli:** kanal, gerekirse transfer katsayısı (MPa/birim) veya E (GPa). **Sınır:** çevrim başına 10 örnekte genlik %5'e kadar düşük okunabilir.
#### [[S-N ve Miner hasarı]] {#m-ysn}
**Ne yapar:** Girdiğin S-N eğrisiyle doğrusal hasar birikimi; ortalama gerilme düzeltmesi (yok, Goodman, Gerber, Soderberg, SWT). **Gerekli:** malzeme parametreleri. **Sınır:** Miner doğrusal bir varsayımdır.
#### [[Fatigue damage spectrum]] {#m-yfds}
**Ne yapar:** İvmeden SDOF modelle hasar indeksi spektrumu. **Gerekli:** ivme kanalı, MPa/mm katsayısı, sönüm, frekans aralığı. **Sınır:** üst frekans örnekleme hızının 1/10'unu geçemez; alt frekans × süre en az 10; en çok 1.048.576 örnek; parça ömrü değildir.
#### [[Hasar eşdeğer yükü]] {#m-ydel}
**Ne yapar:** Yük bloklarında sabit genlikli eşdeğer yük aralığı (DEL). **Gerekli:** eğri üssü m ve referans çevrim sayısı.

## Grafik kontrolleri {#grafik}
- Ctrl + teker: yakınlaştır. Orta tuş veya Shift + sürükle: kaydır (ya da [[✋ Kaydır]] açıkken sol tuş). Kutu sürükle: yakınlaştır. Çift tık veya [[Tümü]]: tüm aralık. Zaman grafiğinde sürükleme analiz aralığını seçer.
- [[Ayrı pencere]] grafiği yeni pencereye taşır; tarayıcı açılır pencereyi engellerse izin ver.
- Frekans birimi Hz, kHz veya CPM seçilebilir; imleç, limit kutuları ve CSV Hz olarak kalır.
- [[⚙ Grafik ayarları]]: tema (koyu veya açık/rapor), eksen sınırları, çizgi, renk, PNG kalitesi, CSV ondalık ayırıcısı, ızgara; [[Eksenleri sıfırla]].
- [[↓ Grafik CSV]] ve [[↓ PNG kaydet]] grafiği dışa aktarır. CSV 1 milyon satırı geçemez.

## Grafik düzenleyici {#duzenle}
[[✎ Grafik düzenle]] ile başlık, eksen adları ve sınırları, logaritmik eksen (çizgi grafiklerinde), çizgi kalınlığı ve rengi, ızgara ve lejant değiştirilir. [[＋ Not / işaret ekle]] ile dikey çizgi, yatay çizgi veya işaret noktası konur. [[Uygula]] kaydeder, [[Bu grafiği sıfırla]] geri alır, [[Vazgeç]] kapatır. Ayarlar analiz sekmesine göre tarayıcıda saklanır ve başka dosyada da geçerli kalır. Zaman grafiğinde eksen sınırı ve logaritmik seçenek yoktur.

## Proje kaydetme ve yükleme {#proje}
[[▣ Proje kaydet / yükle]] → [[Projeyi kaydet (JSON)]] veya [[Proje yükle]]. Kaydedilenler: ayarlar, seçili kanallar ve zaman aralığı, motor yapılandırması, sensör yerleşimi, grafik ayarları. **Ham veri kaydedilmez**: projeyi yüklemeden önce aynı veri dosyasını aç. Dosya adı, boyutu, tarihi veya kanalları farklıysa uyarı çıkar ama ayarlar yine uygulanır. Zamanla değişen elle devir tablosu ve referans dosyası projeye girmez. Diğer üç sekmenin ayarları dahil değildir. Proje dosyası en fazla 2 MB.

## Rapor dışa aktarma {#rapor}
[[▤ Rapor dışa aktar]]: [[HTML raporu indir]], [[Yazdır / PDF]], [[PNG raporu]], [[Analiz grafiği SVG]], [[Zaman grafiği SVG]]. Önce dosya açıp kanal seçmelisin. Rapor yalnız Titreşim bölümünü kapsar. Yazdırma çıktısını göndermeden önce gözle kontrol et.

## Test verisi sekmesi {#testverisi}
Yavaş test parametreleri (devir, sıcaklık, basınç…) içindir. [[＋ Dosya ekle]] (TXT veya TDMS, birden fazla olabilir), sürükle-bırak veya [[Demo]].

**Metin dosyası:** ilk satır başlık, ayırıcı sekme, noktalı virgül veya virgül; birim "ad [birim]" biçiminde. UTF-16 kabul edilmez. Zaman sütunu tarih-saat veya saniye cinsinden süre olabilir.

**Kullanım:**
- X ekseni bütün grafikler için seçilir; Y parametreleri soldaki listeden seçili grafiğe eklenir ([[Listelenenleri ekle]], [[Temizle]]). Bir grafikte en fazla 12 parametre, en fazla 8 grafik ([[＋ Grafik]], [[✕ Grafiği kaldır]]).
- Testleri hizalamak için parametre ve eşik gir, [[Hizala]]; geri almak için [[Sıfırla]]. Süre (Duration) sütunu gerekir. Her test için elle zaman kaydırma da yazılabilir.
- [[Hesaplanan kanal]]: ad, formül (ör. {T2}-{T1}), birim, [[Ekle]].
- Şablon: [[Kaydet]], [[Sil]], [[Dışa aktar]], [[İçe aktar]].
- Tık: A imleci, ikinci tık: B; tablo Min, Maks, Ortalama, Std ve B−A verir. Sağ tık: çizgi ayarı. [[＋ Yatay çizgi]], [[＋ Dikey çizgi]], [[⧉ Ayrı pencere]].
- [[Zoom/imleç sıfırla]], [[Açık tema]], [[PNG]], [[Yazdır/PDF]], [[Tablo CSV]], [[Veri CSV]].

**Sınır:** çok uzun TDMS kayıtlarında her aralığın en düşük ve en yüksek değeri gösterilir.

### Tek testte anomali bulma {#anomali}
**Ne yapar:** devir değişmemişken bir sensörün ne zaman değiştiğini bulur. Referans test gerekmez.

1. Test dosyasını aç, [[Anomali bul]] düğmesine bas.
2. Devir kanalını kontrol et (çoğu sıcaklık ve basınç için NG). Ortam sıcaklığı, yük, bleed veya VGV kaydedildiyse [[Ayarlar]] içindeki diğer etkenlerden seç.
3. [[Taranacak parametreler]] listesinde istediklerini işaretle; başta hepsi seçilidir. Aramaya «sıcaklık» veya «kPa» yazıp [[Görünenleri seç]] / [[Görünenleri bırak]] ile toplu seç; [[Yalnız grafiktekiler]] çizdiğin parametreleri alır.
4. [[Tara]]. Tabloda bir satıra tıkla: ölçülen, beklenen, aradaki fark ve devir alt alta çizilir.

**Geç tepki ve oturma:** her sensörün tepki süresi, gecikmesi ve varsa yavaş oturması veriden ayrı ayrı hesaplanır ([[Sensörlerin tepki süreleri]]). Devir yeni değişmişken süren normal oturma bu yüzden anomali sayılmaz. O sırada görülen değişimler gizlidir; [[Devir değişirken olanları da göster]] ile açılır ve güveni düşüktür.

**Okuma:** «yalnız bu» yazıyorsa değişen tek kanaldır: önce sensörü ve kablosunu kontrol et. Birkaç kanal aynı anda değiştiyse motorda veya test koşulunda bir değişiklik olması daha olasıdır. Belirginlik gürültüye orandır, olasılık değildir.

**Sınır:** testin başından beri var olan sapma, çok yavaş kayma ve bir dilimden kısa olaylar kaçabilir. Yavaş değişimlerde başlangıç anı yaklaşıktır. Arıza devri de değiştirdiyse olay gizli listede kalabilir. Seçilmeyen etkenler (ortam, bleed, yük) sapma gibi görünür. Yalnız yapay veriyle denendi.

## Karşılaştırma sekmesi {#karsilastirma}
Bir incelenen testi sağlıklı referans testlerle karşılaştırır. Yalnız TXT ve TDMS açar (LDSF açılmaz).

1. [[＋ Sağlıklı referans ekle]] ve [[＋ İncelenen dosya ekle]].
2. [[Ortak eksen]]: zaman veya çalışma noktası (devir). Zaman ekseninde kaydırma için [[Çapraz korelasyonla bul]].
3. [[Sapma ölçütü]]: z-skoru, robust z (medyan/MAD), mutlak veya yüzde tolerans bandı; eşik ve en kısa süre.
4. [[Karşılaştır]].

[[Kanal eşleştirme]] tablosunda adları veya birimleri farklı kanalları elle eşle ([[Tümünü işaretle]], [[Hiçbirini işaretleme]], [[Eşleştirme CSV]]).

Sonuç sayfaları: [[Karşılaştırma]] (grafikler; [[PNG (grafikler)]], [[Izgara verisi CSV]]), [[Harita ve olaylar]] (sapma haritası, kalıcı sapma olayları, senin tanımladığın gözlem kuralları), [[İstatistik]], [[Anomali]] (sapma skoru arıza olasılığı **değildir**), [[Çok değişkenli]] (Mahalanobis, PCA), [[İlişkiler]] (korelasyon nedensellik göstermez), [[Spektrum]], [[Veri kalitesi]], [[Ham sinyal]].

**Sınırlar:** z-skoru en az 3 referans ister ve referans sayısı azken yanlış alarm olasılığı yüksektir (ekrandaki açıklamayı oku). Referans saçılımı sıfırsa o kanal için sapma hesaplanmaz. TDMS kanalı en fazla 4 milyon örnek. CSV çıktıları ondalık virgül kullanır. Program arıza nedeni veya kabul/ret kararı üretmez.

## Performans sekmesi {#performans}
Ölçülen istasyon değerlerinden güç, düzeltilmiş devir ve debi, basınç oranı, verim gibi büyüklükleri hesaplar.

1. [[＋ Test dosyası aç]] (TXT veya TDMS).
2. [[Referans koşulları]] ve [[Hesap ayarları]] (γ, SFC güç kaynağı, kapsam katsayısı) kendi motor tanımına göre.
3. [[Kanal eşleme]]: her büyüklüğe kanal ve birim; basınçta mutlak/gösterge, istasyonda toplam/statik seç. Program birim tahmin etmez.
4. [[Hesapla]], sonra [[CSV (sonuçlar)]].

Her sonucun altında formül, girdiler, varsayımlar ve belirsizlik yazılır. Belirsizlik alanları boşsa belirsizlik hesaplanmaz. İlişkili girdiler [[Korelasyonlu girdi çifti ekle]] ile tanımlanır. [[EGT ve ısıl çiftler]] dağılımı, [[Kompresör haritası]] (dosya başlığı type;nc_rpm;wc_kg_s;pr;eta_pct) ve [[Matematiksel kanal editörü]] ([[Kanalı hesapla]]) de buradadır.

**Sınırlar:** γ ve cp senin girdiğin sabitlerdir. Harita yüklemezsen surge/choke çizgisi çizilmez. Fiziksel olmayan sonuç kırpılmaz, işaretlenir.

## Sık hata mesajları {#hatalar}
| Mesaj | Ne yapmalı |
| «Bu dosya LDSF başlığı taşımıyor.» | Dosya LDSF değil veya desteklenen uzantılardan biri değil. Biçimi kontrol et. |
| «Okunabilir zaman kanalı bulunamadı.» | Dosyada zaman verisi yok. Kaynaktan yeniden dışa aktar. |
| «dosya eksik veya yarım» | Kopyalama yarım kalmış olabilir; dosyayı yeniden al. |
| «Dosya okunamadı. Taşınmış, değişmiş veya izni kapalı olabilir.» | Dosyayı yeniden seç. |
| «Bellek yetmedi.» | Diğer sekmeleri kapat, daha kısa kesit veya daha az kanal dene. |
| «TDMS dosyaları "Test verisi" sekmesinde açılır.» | TDMS'i Test verisi sekmesinde aç. |
| «Dosya UTF-16 kodlu.» | UTF-8 olarak kaydedip aç. |
| «Aynı anda en fazla 8 kanal gösterilir.» | Bir kanalın işaretini kaldır. |
| «seçimde geçersiz (sonlu olmayan) örnek var» | Aralığı bozuk örneklerin dışına taşı. |
| «Aralığı daraltın» | Analizin örnek sınırı aşıldı; daha kısa aralık seç. |
| «Örnekleme hızları aynı olmalı» | Aynı hızda kanallar seç; program yeniden örnekleme yapmaz. |
| «ivme kanalı değil» | Hız yalnız ivme biriminden (g, m/s², mm/s²) hesaplanır. |
| «Devir kanalı seçili aralığı tam kapsamıyor.» | Aralığı devir verisinin içine al. |
| «Önce analiz tamamlanmalı.» | Hesabın bitmesini bekle, sonra dışa aktar. |
| «Tarayıcı ayrı pencereyi engelledi» | Tarayıcıda açılır pencereye izin ver. |
| «Bu dosya bir titreşim projesi değil veya daha yeni bir sürümle kaydedilmiş.» | Programın kaydettiği proje JSON'unu seç. |
| «Dosyada veri satırı bulunamadı.» | Başlık satırının altında veri olduğundan emin ol. |

## Neler doğrulanmadı {#dogrulanmadi}
- **Gerçek motor kaydıyla doğrulama yapılmadı.** Hiçbir gerçek motor kaydının sonucu Testlab, MATLAB veya SciPy sonucuyla karşılaştırılmadı. Gereksinim tablosunda "referans veriyle doğrulandı" işaretli satır yoktur.
- Sonradan eklenen analizler yalnız yapay (sentetik) veriyle sınandı; LDSF okuyucusu yalnız küçük örnek dosyalarla denendi.
- Yazdırma ve PDF çıktıları gözle denetlenmedi.
- Kendi kararında kullanmadan önce, bildiğin bir kayıtla güvendiğin bir araçtan aynı ayarlarla sonuç alıp karşılaştır.
