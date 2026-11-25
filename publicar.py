"""Publica el sitio en el Web hosting de GoDaddy (cPanel, construmaster.co) por FTP con TLS.

  1. genera dist/ (node construir.js);
  2. sube a la raíz pública solo lo que cambió (cada archivo con nombre temporal y renombrado al terminar);
  3. en el .htaccess de la raíz agrega o reemplaza solo el bloque "# BEGIN SYNCRO ... # END SYNCRO" y conserva lo
     demás (cPanel guarda ahí, por ejemplo, la versión de PHP).
No toca /catastro ni /api (se publican aparte, desde SYNCRO SOFTWARE\\WEB).

Credenciales: fuera del repositorio, en %USERPROFILE%\\.construmaster_ftp.json
  {"servidor": "...", "usuario": "...", "clave": "...", "raiz": "public_html", "puerto": 21}
"raiz" es la carpeta pública vista por esa cuenta FTP (vacía si la cuenta ya entra en public_html).

Uso:  python publicar.py [--simular]
"""
import ftplib
import io
import json
import re
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
DIST = AQUI / "dist"
CREDENCIALES = Path.home() / ".construmaster_ftp.json"
ESTADO = AQUI / ".publicado.json"                    # lo subido desde este equipo (fuera de git)
BLOQUE = ("# BEGIN SYNCRO (lo escribe publicar.py del repositorio syncrosoftware; no editar a mano)\n"
          "Options -Indexes\n"
          "ErrorDocument 404 /404.html\n"
          "# END SYNCRO\n")


def conectar():
    if not CREDENCIALES.exists():
        sys.exit(f"Falta el archivo de credenciales {CREDENCIALES}")
    c = json.loads(CREDENCIALES.read_text(encoding="utf-8"))
    faltan = [k for k in ("servidor", "usuario", "clave") if not str(c.get(k, "")).strip()]
    if faltan:
        sys.exit(f"Faltan datos en {CREDENCIALES}: {', '.join(faltan)}")
    ftp = ftplib.FTP_TLS(timeout=120)
    ftp.connect(c["servidor"].strip(), int(c.get("puerto", 21)))
    ftp.login(c["usuario"].strip(), c["clave"])
    ftp.prot_p()
    raiz = str(c.get("raiz", "public_html")).strip("/ ")
    if raiz:
        ftp.cwd(raiz)
    return ftp


def subir_bytes(ftp, datos, remoto, creadas):
    if "/" in remoto:
        partes = remoto.split("/")[:-1]
        for i in range(1, len(partes) + 1):
            p = "/".join(partes[:i])
            if p not in creadas:
                try:
                    ftp.mkd(p)
                except ftplib.error_perm:
                    pass
                creadas.add(p)
    tmp = remoto + ".subiendo"
    ftp.storbinary(f"STOR {tmp}", io.BytesIO(datos))
    try:
        ftp.rename(tmp, remoto)
    except ftplib.error_perm:
        ftp.delete(remoto)
        ftp.rename(tmp, remoto)


def htaccess(actual):
    """.htaccess de la raíz con el bloque SYNCRO puesto (reemplaza el anterior si existe)."""
    sin_bloque = re.sub(r"# BEGIN SYNCRO.*?# END SYNCRO\n?", "", actual, flags=re.S).rstrip("\n")
    return (sin_bloque + "\n\n" if sin_bloque else "") + BLOQUE


def main():
    simular = "--simular" in sys.argv
    subprocess.run(["node", str(AQUI / "construir.js")], check=True, cwd=AQUI)
    import hashlib
    estado = json.loads(ESTADO.read_text(encoding="utf-8")) if ESTADO.exists() else {}
    archivos = sorted(f for f in DIST.rglob("*") if f.is_file())
    pendientes = []
    for f in archivos:
        datos = f.read_bytes()
        remoto = f.relative_to(DIST).as_posix()
        firma = hashlib.sha1(datos).hexdigest()
        if estado.get(remoto) != firma:
            pendientes.append((remoto, datos, firma))
    print(f"sitio: {len(pendientes)} de {len(archivos)} archivos por subir")
    for remoto, datos, _ in pendientes:
        print(f"  {remoto}  ({len(datos) / 1e3:.1f} kB)")
    if simular:
        print("(simulación: no se subió nada)")
        return
    ftp, creadas = conectar(), set()
    for remoto, datos, firma in pendientes:
        subir_bytes(ftp, datos, remoto, creadas)
        estado[remoto] = firma
        ESTADO.write_text(json.dumps(estado, indent=0), encoding="utf-8")
    lineas = []
    try:
        ftp.retrlines("RETR .htaccess", lineas.append)
    except ftplib.error_perm:
        pass                                           # no había .htaccess
    actual = "\n".join(lineas) + ("\n" if lineas else "")
    nuevo = htaccess(actual)
    if nuevo != actual:
        if actual:
            subir_bytes(ftp, actual.encode("utf-8"), ".htaccess.antes-de-syncro", creadas)   # respaldo
        subir_bytes(ftp, nuevo.encode("utf-8"), ".htaccess", creadas)
        print(".htaccess de la raíz: bloque SYNCRO " + ("actualizado (respaldo en .htaccess.antes-de-syncro)" if actual else "creado"))
    ftp.quit()
    print("sitio publicado")


if __name__ == "__main__":
    main()
