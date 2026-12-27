# Aksi Turbine Lab v4.4

Simcenter Testlab `.ldsf` titreşim kayıtlarını tarayıcıda açan analiz programı. Kurulum ve internet gerekmez, veri bilgisayardan çıkmaz.

## Kullanım

1. `ldsf-goruntuleyici.html` dosyasını indir (**Download raw file**) ve Chrome ya da Edge ile aç.
2. **LDSF aç** ile kaydı seç, soldan kanalları işaretle, zaman grafiğinde aralığı sürükle.
3. Sol menüden analizi seç. CSV ondalık ayırıcısı **Grafik ayarları** altındadır.

## N1 / N2 devrini elle girme (v4.4)

Sağdaki **Analysis settings** panelinde **N1 / N2 devrini elle gir** bölümünü aç. Sabit devir için tek sayı (`9600`), değişen devir için her satıra `saniye ; rpm` yaz veya Excel'den iki sütun yapıştır. Noktalar arası doğrusal hesaplanır; girilen zaman aralığının dışında devir yok sayılır.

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
