# Une cada avatar del Mundo Gamer MG con su piloto, para el Torneo suizo de DM SUMINISTROS.
#
# Toma los avatares de img/personajes/PJ/avatar (fondo blanco, 1086 x 1448) y los pilotos ya recortados de
# img/personajes/PJ/pilotos (los hace tools/recortar_personajes.py) y guarda, sin fondo:
#   img/personajes/PJ/avatar-piloto/<id>.png    a tamaño completo (para usarla donde se quiera)
#   img/personajes/PJ/avatar-piloto/<id>.webp   la misma, liviana, para la página
#   img/personajes/PJ/avatares/<id>.webp        el avatar solo (720 px de alto), para las mesas del torneo, donde
#                                               el piloto se disuelve en él; casi entero, solo se desvanece al pie
# En las de avatar-piloto el avatar va a tamaño normal, sin fondo, y se desvanece en degradé hacia abajo; delante,
# abajo y al centro, el piloto con su plataforma a 1/4 del alto de la imagen.
# A cada avatar le corresponde el piloto con su mismo animal y color (lista AVATARES).
#
# Uso (desde cualquier carpeta):  python avatar_piloto.py
import os, sys, unicodedata
import numpy as np
from PIL import Image, ImageFilter

PJ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'personajes', 'PJ')
SALIDA = os.path.join(PJ, 'avatar-piloto')
SOLOS = os.path.join(PJ, 'avatares')   # el avatar solo, sin fondo, para las mesas del torneo
ALTO_SOLO = 720

# palabra del nombre del archivo del avatar -> id del piloto (pilotos/<id>.webp)
AVATARES = [
    ('cobra', 'cobra'),
    ('caballo', 'caballo'),
    ('aguila de energia roja', 'aguila-roja'),
    ('kraken', 'pulpo'),
    ('lobo', 'lobo'),
    ('carnero', 'cabra'),
    ('cocodrilo', 'croc'),
    ('dragon', 'dragon'),
    ('tiburon', 'tiburon'),
    ('leon', 'leon'),
    ('toro', 'toro'),
    ('aguila bicefala', 'aguilas'),
]
ALTO_PILOTO = 1 / 4                 # alto del piloto frente al alto de la imagen
DEGRADE = (0.42, 0.97)              # el avatar empieza a desvanecerse aquí (fracción del alto) y desaparece aquí
DEGRADE_SOLO = (0.86, 1.0)          # el avatar solo llega casi hasta abajo: se desvanece apenas al pie


def sin_tildes(texto):
    texto = unicodedata.normalize('NFD', texto.lower())
    return ''.join(c for c in texto if unicodedata.category(c) != 'Mn')


def unido_al_borde(cand):
    """Los píxeles de cand que se unen con el borde de la imagen pasando solo por píxeles de cand."""
    c2 = cand[::2, ::2]
    zona = np.zeros_like(c2)
    zona[0, :], zona[-1, :], zona[:, 0], zona[:, -1] = c2[0, :], c2[-1, :], c2[:, 0], c2[:, -1]
    while True:
        d = zona.copy()
        d[1:] |= zona[:-1]; d[:-1] |= zona[1:]; d[:, 1:] |= zona[:, :-1]; d[:, :-1] |= zona[:, 1:]
        d &= c2
        if (d == zona).all():
            break
        zona = d
    full = np.repeat(np.repeat(zona, 2, 0), 2, 1)[:cand.shape[0], :cand.shape[1]]
    for _ in range(3):   # recupera el detalle fino a tamaño completo
        d = full.copy()
        d[1:] |= full[:-1]; d[:-1] |= full[1:]; d[:, 1:] |= full[:, :-1]; d[:, :-1] |= full[:, 1:]
        full = d & cand
    return full


def quitar_fondo(rgb):
    """Alfa del avatar: el blanco del fondo se vuelve transparente y el humo gris claro unido a él, translúcido
    (más transparente mientras más claro), sin bordes duros. La figura queda opaca."""
    c = rgb.astype(np.float32)
    claro, gris = c.min(2), c.max(2) - c.min(2)
    zona = unido_al_borde((claro >= 150) & (gris <= 42))
    alfa = np.ones(claro.shape, np.float32)
    alfa[zona] = np.clip((246 - claro[zona]) / (246 - 150), 0, 1) ** 0.8
    a = Image.fromarray((alfa * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    return np.asarray(a).astype(np.float32) / 255


def avatar_sin_fondo(rgb, alfa, degrade):
    """El avatar sin fondo, diluyéndose en degradé hacia abajo entre las fracciones del alto de degrade."""
    y = np.linspace(0, 1, rgb.shape[0], dtype=np.float32)[:, None]
    k = np.clip((y - degrade[0]) / (degrade[1] - degrade[0]), 0, 1)
    alfa = alfa * (1 - k * k * (3 - 2 * k))
    return Image.fromarray(np.dstack([rgb, (alfa * 255).astype(np.uint8)]), 'RGBA')


def componer(lienzo, ruta_piloto):
    lienzo = lienzo.copy()
    w, h = lienzo.size
    piloto = Image.open(ruta_piloto).convert('RGBA')
    alto = round(h * ALTO_PILOTO)
    piloto = piloto.resize((round(piloto.width * alto / piloto.height), alto), Image.LANCZOS)
    lienzo.alpha_composite(piloto, ((w - piloto.width) // 2, h - alto - round(h * 0.012)))
    return lienzo


def main():
    carpeta = os.path.join(PJ, 'avatar')
    os.makedirs(SALIDA, exist_ok=True)
    os.makedirs(SOLOS, exist_ok=True)
    archivos = [f for f in sorted(os.listdir(carpeta)) if f.lower().endswith('.png')]
    hechos = []
    for clave, ident in AVATARES:
        elegidos = [f for f in archivos if clave in sin_tildes(f)]
        if len(elegidos) != 1:
            print(f'{clave}: se esperaba un avatar y hay {len(elegidos)}: {elegidos}')
            continue
        rgb = np.asarray(Image.open(os.path.join(carpeta, elegidos[0])).convert('RGB'))
        alfa = quitar_fondo(rgb)
        avatar = avatar_sin_fondo(rgb, alfa, DEGRADE)
        solo = avatar_sin_fondo(rgb, alfa, DEGRADE_SOLO)
        solo = solo.resize((round(solo.width * ALTO_SOLO / solo.height), ALTO_SOLO), Image.LANCZOS)
        solo.save(os.path.join(SOLOS, ident + '.webp'), 'WEBP', quality=84, method=6)
        imagen = componer(avatar, os.path.join(PJ, 'pilotos', ident + '.webp'))
        imagen.save(os.path.join(SALIDA, ident + '.png'), optimize=True)
        imagen.save(os.path.join(SALIDA, ident + '.webp'), 'WEBP', quality=86, method=6)
        hechos.append(ident)
        print(f'{elegidos[0]:48s} -> {ident}')
    print(len(hechos), 'de', len(AVATARES), 'avatares unidos con su piloto')
    return 0 if len(hechos) == len(AVATARES) else 1


if __name__ == '__main__':
    sys.exit(main())
