# Titreşim modülleri

`kaynak/moduller/<ad>.js` dosyaları (ve isteğe bağlı `<ad>.dil.json`) `python3 birlestir.py` ile kendiliğinden programa eklenir. `titresim.html` ve `birlestir.cjs` düzenlenmez.

## Kurallar

- Sıra: adı `_` ile başlayanlar önce (`_cerceve.js` çerçeve, `_dsp.js` sayısal işlevler), sonra ad sırası. Yeni modül için `50-…js` gibi ad ver.
- Her dosya kendi işlev kapsamında (`(()=>{ … })()`) uygulama bloğunun içine konur: adlar modüller arasında çakışmaz; uygulamanın adları (`S`, `$`, `f4`, `read`, `need`, `idx`, `fft`, `ifft`, `tachEdges`, `velSeries`, `css`, `fail` …) doğrudan kullanılır. Kodda `</script` ve `<!--` olamaz.
- **Dil:** kod Türkçe yazılır. `<ad>.dil.json` = `{"Türkçe metin":"English"}`. Şablon metnin anahtarı `"Pencere ${0} örnek"` biçimindedir. İçinde Türkçe harf olan çevirisiz metin derlemeyi hatalı bitirir; Türkçe harfi olmayan metin (ör. `Genlik`) **uyarı vermeden çevrilmez**, sözlüğe elle ekle. Sözlükteki bir metni kimlik/değer olarak kullanma (çevrilir ve karşılaştırma bozulur): değerleri kısa ASCII tut (`'lp'`, `'rms'`).
- Metinler `aksiModul(()=>({…}))` içindeki işlevde kalmalı; dil değişince yeniden çağrılır. Metin içeren sabitleri işlev yap: `const L=()=>[['a','Ad']]`.
- Uydurma yok: hesap tanımı `cap` ile grafiğin üstüne yazılır; geçersiz durumda `h.hata('neden')` (hiçbir şey çizilmez, neden görünür).

## Kayıt

```js
aksiModul(()=>({
  id:'mornek',              // benzersiz; data-nav ve dosya adı eki (CSV/PNG: _mornek)
  ad:'Örnek',               // menü ve başlık
  grup:'istat',             // 'filtre' | 'istat' | 'frekans' | 'zf' ya da yeni grup başlığı (ör. '09 · AD')
  aciklama:'Kısa açıklama.',
  kontroller:[ … ],
  async ciz(h){ … }
}));
```

### kontroller

| tur | alanlar | `h.v[id]` |
|---|---|---|
| `'kanal'` | `filtre`: `'titresim'` (varsayılan: devir olmayanlar), `'devir'`, `'hepsi'`; `sira` (0: ilk seçili kanal, 1: ikinci); `tercih`: ada uyan RegExp | kanal nesnesi veya `null` |
| `'select'` | `secenekler:[[deger,ad],…]`, `def` (değer veya işlev; işlev önceki denetimlerin değerlerini alır: `v=>…`) | metin |
| `'number'` | `def` (metin), `birim`, `ipucu` | sayı; boş/geçersiz → `NaN` (virgül ondalık olur) |
| `'checkbox'` | `def` | boolean |

Ortak: `id`, `etiket`, `goster:v=>bool`. Değerler sekme başına oturum boyunca saklanır. Değişince analiz yeniden çalışır. Modül sekmesinde FFT'ye ait temel denetimler gizlenir.

## `h`

- `h.v` denetim değerleri · `h.sec` `[t0,t1]` seçili aralık · `h.kanallar` soldan işaretli titreşim kanalları · `h.tumKanallar` (devir dahil; `c.spd` ≠ 0 ise devir kanalı, rpm = değer·`c.spd`).
- `await h.oku(c,{enAz=2,enCok=2**22,sec=S.sel})` → `{x:Float64Array, fs, dt, n, t0, birim, ad}`; seçili aralığın örnekleri, kanal biriminde. Sınır dışı veya sonlu olmayan örnek → hata. İşaretli olmayan kanal da okunur.
- `await h.ilerle(p)` (0–1): uzun döngüde ara ara çağır; kullanıcı başka analize geçtiyse kendiliğinden keser.
- `h.hata(metin)` → fırlatır. `h.not(metin)` → grafiğin altına not.
- `h.csv(basliklar, satirlar)` → “Grafik CSV” düğmesi. `h.tablo(basliklar, satirlar)` → grafik altı tablo (en çok 500 satır).
- `h.grafik({cap, paneller})` — bir kez çağır. PNG, ayrı pencere, yakınlaştırma, kaydırma ve fare değeri kendiliğinden çalışır.

### grafik

```js
h.grafik({
  cap:['Tanım satırı', …],                 // grafiğin üstüne, PNG'ye de girer
  paneller:[{
    xl:'Zaman [s]', yl:'Genlik [g]', h:240, // eksen adları, yükseklik (px)
    xlim:[a,b], ylim:[a,b],                 // isteğe bağlı
    ylog:false,                             // true: y değerlerini log10 olarak VER
    xetiket:[[x,'ad'],…],                   // sayısal yerine adlı x etiketleri
    isaretler:[{x, ad}],                    // dikey kesikli çizgi
    okuma:(x,y)=>'metin',                   // fare yazısını kendin ver
    seriler:[
      {ad:'Önce', x, y, renk:'--c1'},       // çizgi; x artan olmalı, NaN boşluk. sirali:false → XY izi. nokta:true → nokta
      {cubuk:true, x0, x1, y}               // çubuk; panelde tabanYok:true → alttan doldur
    ]
  },{ // renk haritası (seriler yerine)
    xl, yl, isi:{x0,x1,y0,y1, satir:[Float64Array,…] /* 0. satır altta */, z0,z1, zl:'birim', koni:y=>[xBaş,xSon] /* dışı karartılır */}
  },{ // kutu grafiği
    yl, xetiket:[], kutular:[aksiDsp.kutuOzet(dizi,'ad'),…]
  }]
});
```

Panel sayısı 1 ise “Grafik ayarları”ndaki X/Y sınırları uygulanır.

## `aksiDsp` (`_dsp.js`)

`butter(tip,n,fs,f1,f2)`, `notch`, `sosfilt`, `filtfilt`, `sosH`, `fir`, `merkezli`, `hareketliMedyan`, `sgKatsayi`, `pencere`, `welch(x,fs,N,overlap,pencere,beta)` → `{p (PSD), genlik, tepe, df, M, …}`, `olcutler`, `kutuOzet`, `histogram`, `korelasyon`, `oktavBantlari`, `bantGuc`, `kepstrum`, `spektralKurtosis`, `kurtogram`, `cwt`, `dwt`, `idwt`, `tsa`. Sınamalar: `node test/test-v6-sinyal.cjs`.
