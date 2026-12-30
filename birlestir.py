"""Programı yeniden kurar: kaynak/titresim.html + test-data-grafik.html + karsilastirma.html + kaynak/dil*.json -> ldsf-goruntuleyici.html
Kaynaklardan biri değişince çalıştır: python3 birlestir.py   (Node.js gerekir)
Yeni yazılan Türkçe metinlerin İngilizcesi kaynak/dil.json dosyasına eklenir; eksikler ekrana yazılır."""
import pathlib, subprocess, sys
a = pathlib.Path(__file__).parent/'araclar'
if not (a/'node_modules'/'acorn').exists():
    subprocess.run(['npm', 'i', '--no-save', '--prefix', str(a), 'acorn'], check=True)
sys.exit(subprocess.run(['node', str(a/'birlestir.cjs')]).returncode)
