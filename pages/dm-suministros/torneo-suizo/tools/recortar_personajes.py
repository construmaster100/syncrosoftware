# Recorta los personajes del Mundo Gamer MG para el Torneo suizo de DM SUMINISTROS.
#
# Cada imagen de img/personajes/PJ (fondo blanco) trae el piloto sobre su plataforma, el logo MG y el escudo.
# Este programa quita el fondo blanco, separa las piezas y guarda, en versión liviana (WebP):
#   img/personajes/PJ/pilotos/<id>.webp   el piloto de cuerpo entero con su plataforma (emparejamientos)
#   img/personajes/PJ/escudos/<id>.webp   el escudo, en un cuadrado (clasificación, mesas y posiciones)
# El <id> sale del nombre del archivo ("aguila roja.png" -> aguila-roja). El póster no se recorta.
#
# Uso (desde cualquier carpeta):  python recortar_personajes.py
# Después, cada personaje nuevo se agrega al final de la lista PERSONAJES de js/torneo-suizo/personajes.js.
import os, re, sys, unicodedata
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

PJ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'personajes', 'PJ')
NOMBRES = {'piloto blanco mg en plataforma futurista': 'caballo'}   # archivos cuyo nombre no es el del escudo
ALTO_PILOTO, LADO_ESCUDO = 480, 192


def ident(nombre):
    base = unicodedata.normalize('NFD', os.path.splitext(nombre)[0].lower())
    base = ''.join(c for c in base if unicodedata.category(c) != 'Mn')
    base = NOMBRES.get(base, base)
    return re.sub(r'[^a-z0-9]+', '-', base).strip('-')


def fondo(rgb):
    """Fondo = blanco o gris muy claro sin color, unido al borde de la imagen."""
    mn, mx = rgb.min(2), rgb.max(2)
    cand = (mn >= 214) & (mx - mn <= 30)
    # reconstrucción desde el borde a la mitad del tamaño (rápido) y luego ajuste fino
    c2 = cand[::2, ::2]
    bg = np.zeros_like(c2)
    bg[0, :], bg[-1, :], bg[:, 0], bg[:, -1] = c2[0, :], c2[-1, :], c2[:, 0], c2[:, -1]
    while True:
        d = bg.copy()
        d[1:] |= bg[:-1]; d[:-1] |= bg[1:]; d[:, 1:] |= bg[:, :-1]; d[:, :-1] |= bg[:, 1:]
        d &= c2
        if (d == bg).all():
            break
        bg = d
    full = np.repeat(np.repeat(bg, 2, 0), 2, 1)[:cand.shape[0], :cand.shape[1]]
    for _ in range(3):   # recupera el detalle fino a tamaño completo
        d = full.copy()
        d[1:] |= full[:-1]; d[:-1] |= full[1:]; d[:, 1:] |= full[:, :-1]; d[:, :-1] |= full[:, 1:]
        full = d & cand
    return full


def componentes(fg, paso=4):
    """Etiqueta las manchas de la figura (a 1/4 del tamaño) y devuelve (etiquetas, cajas)."""
    q = fg[::paso, ::paso]
    et = np.zeros(q.shape, np.int32)
    cajas = []
    alto, ancho = q.shape
    for y0, x0 in zip(*np.nonzero(q)):
        if et[y0, x0]:
            continue
        n = len(cajas) + 1
        et[y0, x0] = n
        cola = deque([(y0, x0)])
        y1 = y2 = y0; x1 = x2 = x0; area = 0
        while cola:
            y, x = cola.popleft(); area += 1
            y1, y2, x1, x2 = min(y1, y), max(y2, y), min(x1, x), max(x2, x)
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < alto and 0 <= xx < ancho and q[yy, xx] and not et[yy, xx]:
                        et[yy, xx] = n
                        cola.append((yy, xx))
        cajas.append(dict(n=n, y1=y1 * paso, y2=(y2 + 1) * paso, x1=x1 * paso, x2=(x2 + 1) * paso, area=area))
    return et, cajas


def recorte(rgb, alfa, caja, margen=6):
    h, w = alfa.shape
    y1, y2 = max(0, caja['y1'] - margen), min(h, caja['y2'] + margen)
    x1, x2 = max(0, caja['x1'] - margen), min(w, caja['x2'] + margen)
    return rgb[y1:y2, x1:x2], alfa[y1:y2, x1:x2]


def imagen(rgb, mascara):
    """Borde suave sin halo blanco: se encoge 1 px, se difumina y se quita el blanco mezclado en el borde."""
    m = Image.fromarray((mascara * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
    a = np.asarray(m).astype(np.float32) / 255
    c = rgb.astype(np.float32)
    borde = (a > 0.02) & (a < 0.98)
    c[borde] = np.clip((c[borde] - 255 * (1 - a[borde, None])) / a[borde, None], 0, 255)
    return Image.fromarray(np.dstack([c, a * 255]).astype(np.uint8), 'RGBA')


def procesar(ruta):
    rgb = np.asarray(Image.open(ruta).convert('RGB'))
    h, w, _ = rgb.shape
    fg = ~fondo(rgb)
    et, cajas = componentes(fg)
    grandes = [c for c in cajas if c['area'] > 40]
    piloto = max(grandes, key=lambda c: c['y2'] - c['y1'])                        # la mancha más alta
    escudos = [c for c in grandes if c is not piloto and (c['x1'] + c['x2']) / 2 > w * .5
               and .28 * h < (c['y1'] + c['y2']) / 2 < .8 * h]
    escudo = max(escudos, key=lambda c: c['area'])
    # El blanco entre las piernas queda encerrado por las piernas y la plataforma y no toca el borde: es una mancha
    # blanca pura grande dentro del piloto (las partes blancas del traje son mucho más pequeñas o tienen sombra).
    mn, mx = rgb.min(2), rgb.max(2)
    et_b, cajas_b = componentes((mn >= 246) & (mx - mn <= 12) & fg)
    huecos = [c['n'] for c in cajas_b if c['area'] >= 1000
              and piloto['x1'] <= (c['x1'] + c['x2']) / 2 <= piloto['x2']
              and (c['y1'] + c['y2']) / 2 > piloto['y1'] + .4 * (piloto['y2'] - piloto['y1'])]
    if huecos:
        fg = fg & ~np.isin(np.repeat(np.repeat(et_b, 4, 0), 4, 1)[:h, :w], huecos)
    etq = np.repeat(np.repeat(et, 4, 0), 4, 1)[:h, :w]
    salida = {}
    for clave, caja in (('piloto', piloto), ('escudo', escudo)):
        # la pieza y todo lo que quede dentro de su caja que no sea otra pieza grande (detalles sueltos)
        otras = [c['n'] for c in grandes if c is not caja]
        mascara = fg & ~np.isin(etq, otras)
        c_rgb, c_m = recorte(rgb, mascara, caja)
        salida[clave] = imagen(c_rgb, c_m)
    return salida, (piloto, escudo)


def main():
    os.makedirs(os.path.join(PJ, 'pilotos'), exist_ok=True)
    os.makedirs(os.path.join(PJ, 'escudos'), exist_ok=True)
    hechos = []
    for nombre in sorted(os.listdir(PJ)):
        if not nombre.lower().endswith('.png') or nombre.lower().startswith(('póster', 'poster')):
            continue
        i = ident(nombre)
        piezas, (cp, ce) = procesar(os.path.join(PJ, nombre))
        p = piezas['piloto']
        p = p.resize((round(p.width * ALTO_PILOTO / p.height), ALTO_PILOTO), Image.LANCZOS)
        p.save(os.path.join(PJ, 'pilotos', i + '.webp'), 'WEBP', quality=86, method=6)
        e = piezas['escudo']
        k = (LADO_ESCUDO - 12) / max(e.width, e.height)
        e = e.resize((round(e.width * k), round(e.height * k)), Image.LANCZOS)
        lienzo = Image.new('RGBA', (LADO_ESCUDO, LADO_ESCUDO), (0, 0, 0, 0))
        lienzo.paste(e, ((LADO_ESCUDO - e.width) // 2, (LADO_ESCUDO - e.height) // 2), e)
        lienzo.save(os.path.join(PJ, 'escudos', i + '.webp'), 'WEBP', quality=88, method=6)
        hechos.append(i)
        print(f'{nombre:48s} -> {i:14s} piloto {p.width}x{p.height}  escudo caja {ce["x2"]-ce["x1"]}x{ce["y2"]-ce["y1"]}')
    print(len(hechos), 'personajes:', ', '.join(hechos))


if __name__ == '__main__':
    sys.exit(main())
