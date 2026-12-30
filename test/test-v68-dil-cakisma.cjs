// Çeviri, programın iç değerlerini değiştirmemeli: İngilizce açılışta motor yapılandırması kaydedilip uygulanabilmeli (v6.4 hatası: 'nokta' -> 'point').
const assert=require('assert'),fs=require('fs'),path=require('path'),R=path.join(__dirname,'..')+'/';
const html=fs.readFileSync(R+'ldsf-goruntuleyici.html','utf8');
for(const w of ['duz','kesik','nokta','yok','kanal','sabit','oran'])assert(!new RegExp(`\\(LG==='en'\\?"[a-z]+":"${w}"\\)`).test(html),`iç değer çevriliyor: ${w}`);
console.log('çeviri / iç değer çakışması testi geçti');
