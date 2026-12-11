/*
 * musica.js: tema de fondo en bucle infinito mientras la página está abierta.
 * - Los navegadores bloquean el audio hasta que el usuario interactúa: si el
 *   arranque automático falla, empieza con el primer clic o tecla.
 * - Al cambiar de página continúa desde el mismo segundo.
 * - Botón flotante para silenciar; la preferencia se recuerda.
 */
(function () {
  const script = document.currentScript;
  // Copia para DM SUMINISTROS: la canción no viene incluida. Para tener música se pone un .mp3 propio en
  // pages/dm-suministros/torneo-suizo/music/tema.mp3; sin ese archivo no aparece el botón de sonido.
  const src = new URL('../../pages/dm-suministros/torneo-suizo/music/tema.mp3', script.src).href;
  const K_TIEMPO = 'musica.tiempo', K_MUDO = 'musica.mudo';
  const leer = (store, k) => { try { return store.getItem(k); } catch (e) { return null; } };
  const escribir = (store, k, v) => { try { store.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };

  const audio = new Audio(src);
  audio.loop = true;
  audio.volume = 0.35;
  audio.preload = 'auto';
  const t = parseFloat(leer(sessionStorage, K_TIEMPO));
  if (t > 0) audio.addEventListener('loadedmetadata', () => { audio.currentTime = t % (audio.duration || Infinity); }, { once: true });

  let mudo = leer(localStorage, K_MUDO) === '1';
  let sinArchivo = false;

  // Botón flotante de sonido
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'musica-btn';
  btn.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:5000;width:42px;height:42px;border-radius:50%;' +
    'border:1px solid #c79a3e;background:rgba(20,36,25,.85);color:#eee7d4;font-size:18px;line-height:1;cursor:pointer;' +
    'display:grid;place-items:center;box-shadow:0 6px 14px -4px rgba(0,0,0,.7);padding:0';
  const pintar = () => {
    btn.textContent = mudo ? '🔇' : '🔊';
    btn.title = mudo ? 'Activar música' : 'Silenciar música';
    btn.setAttribute('aria-label', btn.title);
    btn.setAttribute('aria-pressed', String(!mudo));
  };
  pintar();
  // Sin archivo de música: se quita el botón y no se intenta sonar
  audio.addEventListener('error', () => { sinArchivo = true; btn.remove(); });

  function sonar() {
    if (mudo || sinArchivo) return;
    audio.play().catch(() => { /* bloqueado hasta la primera interacción */ });
  }
  btn.addEventListener('click', e => {
    e.stopPropagation();
    mudo = !mudo;
    escribir(localStorage, K_MUDO, mudo ? '1' : '0');
    if (mudo) audio.pause(); else sonar();
    pintar();
  });

  // Primer gesto del usuario: desbloquea el audio si el navegador lo impidió
  const desbloquear = () => {
    if (audio.paused) sonar();
    if (!audio.paused || mudo) ['pointerdown', 'keydown'].forEach(ev => window.removeEventListener(ev, desbloquear, true));
  };
  ['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, desbloquear, true));

  // Guarda el punto de la canción para continuar en la siguiente página
  const recordar = () => escribir(sessionStorage, K_TIEMPO, String(audio.currentTime || 0));
  window.addEventListener('pagehide', recordar);
  setInterval(recordar, 2000);

  const montar = () => { if (!sinArchivo) document.body.appendChild(btn); sonar(); };
  if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);
})();
