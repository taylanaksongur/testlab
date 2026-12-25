# LDSF görüntüleyici

Simcenter Testlab `.ldsf` zaman kayıtlarını tarayıcıda açar. Kurulum gerekmez.

## Kullanım

1. `ldsf-goruntuleyici.html` dosyasını indir (dosyayı aç, sağ üstteki **Download raw file** düğmesine bas).
2. Dosyaya çift tıkla; Chrome veya Edge'de açılır.
3. **LDSF dosyası aç** ile kaydı seç ya da sayfaya sürükle.

**İvme birimi** kutusundan g, m/s² veya mm/s² seçilir; grafikler, tablo ve CSV birlikte değişir.

Ölçüm dosyası bilgisayardan çıkmaz. İnternet yalnızca yazı tipleri için kullanılır, bağlantı olmadan da çalışır.

## Sınırlar

- Resmi Siemens yazılımı değildir; tek bir gerçek LDSF örneğiyle ve üretilmiş 20 GB'lık bir dosyayla denendi.
- Kritik kararlardan önce bir kanalın RMS veya tepe değerini Testlab sonucuyla karşılaştırın.
- °C/°F kanalları SI değeriyle gösterilir. Ham takometre darbeleri atlanır.

## Kaynak

LDSF yapısı bilgisi [testlab-ldsf-reader](https://github.com/masonacezllk/testlab-ldsf-reader) projesinden (MIT, Copyright (c) 2026 Masonacez Liu) uyarlandı. Lisans metni HTML dosyasının içindedir.
