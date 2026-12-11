"""Planos de vivienda de GrafiCad: de PDF a JPG para la galería PLANOS de pages/graficad/index.html.

Uso:  python -I planos_a_jpg.py "C:/…/SYNCRO SOFTWARE/Estructural/planos de vivienda"

Por cada PDF de la carpeta (primera página) escribe, en pages/graficad/img/planos/:
  alta/NOMBRE.jpg   6000 px de ancho: la que se abre en el visor para ampliar el plano
  vista/NOMBRE.jpg  1800 px de ancho: la que se ve en el carrusel
  mini/NOMBRE.jpg    360 px de ancho: las miniaturas de abajo
NOMBRE es el comienzo del nombre del archivo, en minúsculas ("E-001 modelo a desarrollar.pdf" → e-001).

Datos personales: la página se publica en internet, así que antes de convertir el plano se tapan en blanco el
número de cédula (C.C. 1.234.567) con el nombre que va justo encima (el titular), la cédula catastral y el número de
la matrícula inmobiliaria. Además, si existe tapar.txt junto a este archivo, se tapa cada texto que tenga (uno por
renglón; por ejemplo, los nombres de los vecinos escritos en los linderos del lote, aunque estén girados). tapar.txt
no se sube al repositorio (.gitignore): así los nombres no quedan publicados. Los PDF originales no se tocan. Los
créditos de los profesionales se dejan.
Necesita PyMuPDF (pip install pymupdf) y Pillow.
"""
import io
import re
import sys
from pathlib import Path

import pymupdf
from PIL import Image

DESTINO = Path(__file__).resolve().parent.parent / 'img' / 'planos'
TAMANOS = {'alta': (6000, 82), 'vista': (1800, 80), 'mini': (360, 78)}

CEDULA = re.compile(r'C\.?\s?C\.?\s*\d{1,3}(?:\.\d{3}){2,}')
CATASTRAL = re.compile(r'\b\d{2}(?:-\d{1,4}){5,}\b')
INMOBILIARIA = re.compile(r'\b\d{3}-\d{5,7}\b')
LISTA = Path(__file__).resolve().parent / 'tapar.txt'
EXTRA = [t.strip() for t in LISTA.read_text(encoding='utf-8').splitlines() if t.strip()] if LISTA.exists() else []


def lineas(pagina):
    """Cada renglón de texto de la página: (texto, rectángulo)."""
    for bloque in pagina.get_text('dict')['blocks']:
        for linea in bloque.get('lines', []):
            texto = ''.join(s['text'] for s in linea['spans']).strip()
            if texto:
                yield texto, pymupdf.Rect(linea['bbox'])


def tapar_datos(pagina):
    renglones = list(lineas(pagina))
    tapar = []
    for texto, caja in renglones:
        hallados = [m.group(0) for m in CEDULA.finditer(texto)]
        if hallados:
            tapar.append(caja)
            # el nombre del titular: el renglón que está justo encima, en la misma columna
            arriba = [c for t, c in renglones
                      if c.y1 <= caja.y0 + 1 and caja.y0 - c.y1 < 2.5 * caja.height
                      and abs((c.x0 + c.x1) / 2 - (caja.x0 + caja.x1) / 2) < 40]
            if arriba:
                tapar.append(max(arriba, key=lambda c: c.y1))
        hallados += [m.group(0) for m in CATASTRAL.finditer(texto)]
        if 'inmobiliaria' in texto.lower():
            hallados += [m.group(0) for m in INMOBILIARIA.finditer(texto)]
        for h in hallados:
            tapar += [r for r in pagina.search_for(h) if r.intersects(caja)]
    for r in tapar:
        pagina.draw_rect(r + (-1.5, -1.5, 1.5, 1.5), color=None, fill=(1, 1, 1), overlay=True)
    # textos de tapar.txt: se tapa su cuadrilátero (sirve también para textos girados)
    girados = 0
    for texto in EXTRA:
        for q in pagina.search_for(texto, quads=True):
            forma = pagina.new_shape()
            forma.draw_quad(q)
            forma.finish(color=(1, 1, 1), fill=(1, 1, 1), width=3)
            forma.commit(overlay=True)
            girados += 1
    return len(tapar) + girados


def convertir(pdf):
    nombre = pdf.stem.split(' ')[0].lower()
    doc = pymupdf.open(pdf)
    pagina = doc[0]
    tapados = tapar_datos(pagina)
    ancho_max = TAMANOS['alta'][0]
    zoom = ancho_max / pagina.rect.width
    pix = pagina.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
    grande = Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB')
    for carpeta, (ancho, calidad) in TAMANOS.items():
        img = grande if ancho == grande.width else grande.resize((ancho, round(grande.height * ancho / grande.width)), Image.LANCZOS)
        salida = DESTINO / carpeta / f'{nombre}.jpg'
        salida.parent.mkdir(parents=True, exist_ok=True)
        img.save(salida, 'JPEG', quality=calidad, optimize=True, progressive=True)
    print(f'{nombre}: {grande.width}x{grande.height}, {tapados} datos tapados')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    for pdf in sorted(Path(sys.argv[1]).glob('*.pdf')):
        convertir(pdf)
