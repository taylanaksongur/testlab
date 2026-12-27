# Kod inceleme ve değişiklik özeti
## Düzeltilenler
- Aynı grafikte farklı örnekleme hızları varsa ilk kanalın Nyquist ötesinde CSV satırı üretilmesi: ilk kanalın geçerli FFT dizisiyle sınırlandı.
- Kanal kayıt aralıkları örtüşmediğinde negatif veya kanal dışı indeks: alt/üst örnek indeksleri [0,n] sınırına alındı; boş kanal aralığı çizilmez.
- Devir gruplamada boş kutulara yakın kutulardan veri kopyalanması: kaldırıldı; ölçülmeyen bölgeler boş bırakılır. RPM penceresi ilgili kanal kapsamı dışında ise geçersiz işaretlenir.
- Demo kanalı bırakılıp tekrar okunduğunda hazır segment eksik olabileceği: demo read yeniden üretir; demo artık deterministiktir.
- Farklı zaman serisi gridlerinin ortak CSV'de eşzamanlı varsayılması: adım ve gerçek zaman örnekleri eşleşmeli.
- FFT genliği DC/Nyquist uç binlerinde tek taraflı ölçek düzeltmesi; PSD normalizasyonu korundu.
- Yeni order spektrumunda test ile yakalanan RMS/0-peak genlik farkı düzeltildi.
- 24-bit veri için Float64; NaN/Infinity, geçersiz blok örnek sayıları, ofsetler, zaman ekseni ve örnek sayısı denetimleri eklendi.
- Min/maks kıyaslamasında sıfıra yakın değerler için mutlak tolerans; bu kontrol veri doğru birimde veya kanalda demek değildir.
- Google Fonts ve Claude özel indirme bağımlılığı kaldırıldı; yerel, standart tarayıcı indirme yöntemi.
- Campbell ve waterfall CSV (1M satır üstü sınır), PNG seçimi, grafik ayarları, Peak-to-peak ve özet rapor eklendi.
- Tüm ek analizlerin hesap formülleri ve sınırlamaları README'de.

## Açık kalan riskler
- Gerçek LDSF örneği ve Testlab referans çıktısı olmadan ayrıştırıcı, birim çarpanları, blok ofseti ve 20 GB performansı garanti edilemez.
- Ham takometre darbe tabanlı senkronizasyona destek yok. Devir interpolasyonu yüksek orderlarda ve hızlanmada hatalı genlik verebilir; antialias filtre tasarımı gerekir.
- Büyük dosya analizi ana thread üzerinde olduğu için tarayıcı gecikmesi olabilir.
- Temel grafik UI çağrıları simüle edildi, gerçek tarayıcı ekranı doğrulanamadı.
