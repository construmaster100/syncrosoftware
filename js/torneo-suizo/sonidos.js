/*
 * sonidos.js: efectos cortos para los botones, generados con Web Audio
 * (no necesitan archivos de audio). Uso: Sonidos.hover(), Sonidos.click(),
 * o Sonidos.enlazar(elemento) para ponerle ambos a un botón.
 */
window.Sonidos = (function () {
  let ctx = null;
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Un tono con envolvente rápida: frecuencia inicial -> final, duración en segundos
  function tono(f0, f1, dur, vol, tipo) {
    const a = audio();
    if (!a) return;
    const t = a.currentTime;
    const osc = a.createOscillator(), gain = a.createGain();
    osc.type = tipo || 'triangle';
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(a.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  const api = {
    // Roce suave al pasar el ratón
    hover() { tono(660, 880, 0.07, 0.035, 'sine'); },
    // "Clic" de pieza: golpe grave + brillo corto
    click() { tono(220, 110, 0.12, 0.18, 'triangle'); setTimeout(() => tono(990, 1320, 0.08, 0.06, 'sine'), 25); },
    // Confirmación ascendente (entrar al torneo)
    entrar() { tono(523, 523, 0.1, 0.12, 'triangle'); setTimeout(() => tono(784, 784, 0.16, 0.12, 'triangle'), 90); },
    enlazar(el, alPulsar) {
      el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') api.hover(); });
      el.addEventListener('click', () => (alPulsar || api.click)());
    }
  };
  return api;
})();
