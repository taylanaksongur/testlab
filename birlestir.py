"""test-data-grafik.html dosyasını ldsf-goruntuleyici.html içine ikinci sekme olarak gömer.
test-data-grafik.html değişince yeniden çalıştır: python3 birlestir.py"""
import json, re, pathlib
d = pathlib.Path(__file__).parent
ana, td = d/'ldsf-goruntuleyici.html', (d/'test-data-grafik.html').read_text(encoding='utf-8')
link = '<a href="ldsf-goruntuleyici.html">Titreşim (LDSF) →</a>'
assert td.count(link) == 1
td = td.replace(link, '')
veri = json.dumps(td, ensure_ascii=False).replace('<', '\\u003c')
blok = '''<!--TD-->
<script type="application/json" id="tdSrc">''' + veri + '''</script>
<script>
{const f=document.getElementById('tdFrame'),b=[document.getElementById('appLdsf'),document.getElementById('appTd')];
const tab=k=>{document.body.classList.toggle('td',k===1);b.forEach((e,i)=>e.setAttribute('aria-selected',i===k));if(k===1&&!f.srcdoc)f.srcdoc=JSON.parse(document.getElementById('tdSrc').textContent);
requestAnimationFrame(()=>{if(k===1)f.contentWindow?.dispatchEvent(new Event('resize'));else dispatchEvent(new Event('resize'))})};
b.forEach((e,i)=>e.onclick=()=>tab(i))}
</script>
<!--/TD-->'''
s = ana.read_text(encoding='utf-8')
s = re.sub(r'<!--TD-->.*?<!--/TD-->', '', s, flags=re.S)
i = s.rindex('</body>')
ana.write_text(s[:i] + blok + s[i:], encoding='utf-8')
print('birleştirildi:', ana.stat().st_size, 'bayt')
