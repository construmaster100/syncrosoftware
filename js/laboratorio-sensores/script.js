// Fuente única de los 21 módulos: alimenta las fichas, el visor, la tabla de inventario y la lista de pruebas.
// n = número en la lámina del kit (el 12 es el cable Dupont, que no es sensor).
// spec = [señal, alimentación, uso en Arduino]. Valores típicos: confírmalos con la hoja de datos de tu versión.
// Fotos: img/modulos/<archivo>.jpg (original) e img/modulos/min/<archivo>.jpg (miniatura).
const MODULES = [
  {id:'dht11', n:'01', ref:'DHT11', name:'Temperatura y humedad',
   desc:'Mide temperatura (0–50 °C, ±2 °C) y humedad relativa (20–90 %, ±5 %) con un elemento capacitivo y un termistor. Entrega los datos ya digitalizados por un solo cable con un protocolo propio; no conviene leerlo más de una vez por segundo.',
   spec:['Digital · un hilo','3,3–5 V','Biblioteca «DHT sensor library»'],
   photos:[['01-dht11-frente','Frente'],['01-dht11-reverso','Reverso']]},
  {id:'sr501', n:'02', ref:'SR501', name:'Sensor infrarrojo PIR',
   desc:'Detecta el movimiento de personas o animales por el cambio de radiación infrarroja que recibe a través de la lente Fresnel. En el reverso, un potenciómetro ajusta la sensibilidad (hasta unos 7 m) y otro el tiempo que la salida permanece activa; el jumper elige disparo único o repetible. Al energizarlo necesita cerca de un minuto para estabilizarse.',
   spec:['Digital · 3,3 V en alto','4,5–20 V (regulador integrado)','digitalRead()'],
   photos:[['02-sr501-frente','Frente · lente Fresnel'],['02-sr501-reverso','Reverso · potenciómetros y jumper']]},
  {id:'bmp280', n:'03', ref:'GY-BMP280', name:'Presión barométrica',
   desc:'Sensor Bosch BMP280 de presión atmosférica (300–1100 hPa) y temperatura; a partir de la presión se estima la altitud. No mide humedad (eso lo hace el BME280). Esta placa HW-611 expone VCC, GND, SCL, SDA, CSB y SDO, y se comunica por I²C (dirección 0x76 o 0x77) o por SPI.',
   spec:['I²C o SPI','3,3 V (verifica si la placa tiene regulador)','Biblioteca «Adafruit BMP280»'],
   photos:[['03-bmp280-frente','Frente · sensor'],['03-bmp280-reverso','Reverso · serigrafía de pines']]},
  {id:'lm393', n:'04', ref:'LM393', name:'Sensor fotosensible',
   desc:'Una fotorresistencia (LDR) forma un divisor de tensión cuya salida analógica varía con la luz. El comparador LM393 convierte esa señal en un nivel digital según el umbral fijado con el potenciómetro, y un LED indica cuándo se supera. Útil para encender algo al oscurecer.',
   spec:['Analógica (AO) y digital (DO)','3,3–5 V','analogRead() / digitalRead()'],
   photos:[['04-lm393-frente','Frente'],['04-lm393-reverso','Reverso']]},
  {id:'suelo', n:'05', ref:'', name:'Humedad del suelo',
   desc:'La sonda de dos electrodos mide la resistencia del sustrato: cuanto más húmedo, mejor conduce y más cambia la tensión de salida. Se conecta a una placa comparadora LM393 que entrega la señal analógica y una digital con umbral ajustable. Los electrodos se corroen con la corriente; conviene alimentarla solo durante la lectura.',
   spec:['Analógica y digital','3,3–5 V','analogRead()'],
   photos:[['05-humedad-suelo-sonda','Sonda'],['05-humedad-suelo-comparador-frente','Comparador · frente'],['05-humedad-suelo-comparador-reverso','Comparador · reverso']]},
  {id:'ky008', n:'06', ref:'KY-008', name:'Láser rojo',
   desc:'Módulo con un diodo láser rojo (≈650 nm, baja potencia) y su resistencia limitadora. Se enciende y apaga desde un pin digital; junto con un sensor fotosensible forma una barrera de luz. No lo apuntes a los ojos ni a superficies reflectantes.',
   spec:['Salida de control (on/off)','5 V','digitalWrite()'],
   photos:[['06-ky008-frente','Frente'],['06-ky008-reverso','Reverso']]},
  {id:'ttp223b', n:'07', ref:'TTP223B', name:'Sensor táctil',
   desc:'Sensor capacitivo basado en el circuito TTP223: detecta el contacto o la cercanía del dedo sobre la zona circular, incluso a través de plástico o vidrio delgado. No tiene partes móviles. En su configuración habitual, la salida SIG pasa a nivel alto mientras se toca.',
   spec:['Digital (SIG)','2–5,5 V','digitalRead()'],
   photos:[['07-ttp223b-frente','Frente'],['07-ttp223b-reverso','Reverso · zona táctil']]},
  {id:'nivel', n:'08', ref:'', name:'Nivel de agua',
   desc:'Placa con pistas expuestas en paralelo: el agua las une y un transistor amplifica la corriente, de modo que la salida aumenta cuanto más sumergida está la zona de pistas. Sirve para detectar agua o estimar un nivel aproximado, no para medir con precisión. Mantén secos los componentes y aliméntala solo al leer para reducir la corrosión.',
   spec:['Analógica (S)','3–5 V','analogRead()'],
   photos:[['08-nivel-agua-frente','Frente'],['08-nivel-agua-reverso','Reverso']]},
  {id:'voltaje', n:'09', ref:'', name:'Sensor de voltaje',
   desc:'Divisor resistivo (30 kΩ y 7,5 kΩ) que reduce cinco veces la tensión aplicada en la bornera, para medir hasta 25 V de corriente continua con una entrada analógica de 0–5 V. La tensión real es la lectura convertida a voltios multiplicada por 5. Solo para continua: nunca lo conectes a la red eléctrica.',
   spec:['Analógica (S)','Sin alimentación propia · entrada ≤ 25 V CC','analogRead() × 5/1023 × 5'],
   photos:[['09-voltaje-frente','Frente'],['09-voltaje-reverso','Reverso']]},
  {id:'velocidad', n:'10', ref:'', name:'Sensor de velocidad',
   desc:'Optointerruptor de ranura: un LED infrarrojo y un fototransistor quedan enfrentados en la horquilla. Al girar dentro de ella un disco ranurado (encoder), el haz se interrumpe y el comparador LM393 genera un pulso por ranura. Contando pulsos por unidad de tiempo se calculan las RPM.',
   spec:['Digital (pulsos) y analógica','3,3–5 V','attachInterrupt() en D2 o D3'],
   photos:[['10-velocidad-frente','Frente'],['10-velocidad-reverso','Reverso']]},
  {id:'ky024', n:'11', ref:'KY-024', name:'Hall lineal magnético',
   desc:'Sensor de efecto Hall lineal (49E) con comparador LM393. La salida analógica es proporcional a la intensidad y la polaridad del campo: sin imán queda cerca de la mitad del rango y sube o baja según el polo que se acerque. La salida digital se activa al superar el umbral del potenciómetro.',
   spec:['Analógica (AO) y digital (DO)','3,3–5 V','analogRead()'],
   photos:[['11-ky024-frente','Frente'],['11-ky024-reverso','Reverso']]},
  {id:'hcsr04', n:'13', ref:'HC-SR04', name:'Ultrasónico',
   desc:'Mide distancias de 2 a 400 cm con ultrasonido de 40 kHz. Un pulso de 10 µs en Trig dispara la emisión y el pin Echo permanece en alto el tiempo que tarda el eco en volver; la distancia en centímetros es ese tiempo en microsegundos dividido entre 58. Funciona mejor frente a superficies planas y perpendiculares.',
   spec:['Digital · pulsos Trig/Echo','5 V','pulseIn()'],
   photos:[['13-hc-sr04-frente','Frente · transductores'],['13-hc-sr04-reverso','Reverso · circuito']]},
  {id:'sw420', n:'14', ref:'SW-420', name:'Vibración',
   desc:'El interruptor SW-420 (el cilindro azul) está normalmente cerrado y se abre brevemente con golpes o vibraciones. El comparador LM393 convierte esas aperturas en una salida digital, con la sensibilidad ajustable en el potenciómetro. Indica si hay vibración, no su intensidad.',
   spec:['Digital (DO)','3,3–5 V','digitalRead() o interrupción'],
   photos:[['14-sw420-frente','Frente'],['14-sw420-reverso','Reverso']]},
  {id:'tcrt5000', n:'15', ref:'TCRT5000', name:'Seguimiento infrarrojo',
   desc:'El TCRT5000 reúne un LED infrarrojo y un fototransistor orientados hacia la misma superficie y mide cuánta luz se refleja: el blanco refleja mucho y una línea negra casi nada. Por eso se usa en robots seguidores de línea. Trabaja a pocos milímetros de la superficie; el potenciómetro fija el umbral de la salida digital.',
   spec:['Analógica (AO) y digital (DO)','3,3–5 V','analogRead() / digitalRead()'],
   photos:[['15-tcrt5000-frente','Lado de componentes'],['15-tcrt5000-sensor','Lado del sensor']]},
  {id:'ky037', n:'16', ref:'KY-037', name:'Micrófono',
   desc:'Micrófono electret de alta sensibilidad con comparador LM393. La salida digital se activa cuando el sonido supera el umbral del potenciómetro multivuelta (aplausos, golpes) y la analógica sigue la señal del micrófono. Sirve para detectar sonido, no para grabarlo ni reconocer voz.',
   spec:['Analógica (AO) y digital (DO)','3,3–5 V','digitalRead() / analogRead()'],
   photos:[['16-ky037-frente','Frente'],['16-ky037-reverso','Reverso']]},
  {id:'ky018', n:'17', ref:'KY-018', name:'Fotosensible',
   desc:'Fotorresistencia (LDR) con una resistencia de 10 kΩ que forman un divisor de tensión: la salida analógica varía con la intensidad de la luz. A diferencia del módulo 04, no tiene comparador; el umbral se define en el programa.',
   spec:['Analógica (S)','3,3–5 V','analogRead()'],
   photos:[['17-ky018-frente','Frente'],['17-ky018-reverso','Reverso']]},
  {id:'obstaculos', n:'18', ref:'', name:'Evitación de obstáculos',
   desc:'Un LED infrarrojo emite luz y un receptor capta la que rebota en un objeto cercano. El comparador LM393 activa la salida —normalmente a nivel bajo— cuando hay un obstáculo dentro del alcance fijado con el potenciómetro, de unos 2 a 30 cm. La luz solar directa y las superficies negras reducen el alcance.',
   spec:['Digital (OUT)','3,3–5 V','digitalRead()'],
   photos:[['18-obstaculos-frente','Frente'],['18-obstaculos-reverso','Reverso']]},
  {id:'lluvia', n:'19', ref:'', name:'Sensor de lluvia',
   desc:'La placa de pistas entrelazadas detecta gotas: el agua reduce la resistencia entre las pistas. Se une con dos cables a la placa comparadora LM393, que entrega una señal analógica (cantidad aproximada de agua) y una digital con umbral ajustable. Solo la placa sensora debe quedar a la intemperie.',
   spec:['Analógica y digital','3,3–5 V','analogRead()'],
   photos:[['19-lluvia-placa-frente','Placa sensora · frente'],['19-lluvia-placa-reverso','Placa sensora · reverso'],['19-lluvia-comparador-frente','Comparador · frente'],['19-lluvia-comparador-reverso','Comparador · reverso']]},
  {id:'inclinacion', n:'20', ref:'', name:'Sensor de inclinación',
   desc:'El cilindro metálico contiene un interruptor de bola: según la orientación, la bola cierra o abre el contacto. El comparador LM393 entrega una salida digital que cambia cuando el módulo se inclina más allá de cierto ángulo. Detecta inclinación como sí o no; no mide grados.',
   spec:['Digital (DO)','3,3–5 V','digitalRead()'],
   photos:[['20-inclinacion-frente','Frente'],['20-inclinacion-reverso','Reverso']]},
  {id:'ky022', n:'21', ref:'KY-022', name:'Receptor infrarrojo',
   desc:'Receptor infrarrojo de 38 kHz (tipo VS1838B) para mandos a distancia. Demodula la señal del control remoto y entrega los pulsos por su salida digital, que en reposo permanece en alto. Con una biblioteca se decodifica el código de cada botón.',
   spec:['Digital (S)','3,3–5 V','Biblioteca «IRremote»'],
   photos:[['21-ky022-frente','Frente'],['21-ky022-reverso','Reverso']]},
  {id:'ky003', n:'22', ref:'KY-003', name:'Hall magnético',
   desc:'Sensor Hall digital A3144 (la cápsula marcada «3144»): actúa como un interruptor que se activa al acercar un imán y se desactiva al alejarlo; responde a un solo polo. La salida pasa a nivel bajo con el imán presente. A diferencia del KY-024, solo indica presencia, sin medir intensidad.',
   spec:['Digital (S)','5 V','digitalRead()'],
   photos:[['22-ky003-frente','Frente'],['22-ky003-reverso','Reverso']]},
];
const LAMINA = {n:'', ref:'', name:'Lámina de identificación del kit', photos:[['lamina-identificacion','21 módulos + cable Dupont']], dir:'img/'};
const SPEC = ['Señal', 'Alimentación', 'En Arduino'];

const title = m => m.ref ? `${m.ref} · ${m.name}` : m.name;
const src = (m, file, thumb) => (m.dir || 'img/modulos/') + (thumb ? 'min/' : '') + file + '.jpg';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const thumb = (m, file = m.photos[0][0]) => { const img = el('img'); img.src = src(m, file, true); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; return img; };

// ---------- Fichas de módulos ----------
const gallery = document.getElementById('gallery');
const indice = document.getElementById('indice');
MODULES.forEach(m => { const a = el('a', '', `${m.n} · ${m.ref || m.name}`); a.href = '#m-' + m.id; indice.append(a); });
MODULES.forEach(m => {
  const card = el('article', 'ficha'); card.id = 'm-' + m.id;
  const pic = el('button', 'ficha-img'); pic.type = 'button';
  pic.setAttribute('aria-label', `Ver ${m.photos.length} fotografías: ${title(m)}`);
  m.photos.slice(0, 2).forEach(([file]) => pic.append(thumb(m, file)));
  pic.append(el('span', 'ficha-count', `${m.photos.length} vistas`));
  pic.addEventListener('click', () => openViewer(m, 0));
  const head = el('div', 'ficha-head');
  head.append(el('p', 'ficha-n', m.ref ? `${m.n} · ${m.ref}` : m.n), el('h3', '', m.name));
  const spec = el('dl', 'ficha-spec');
  m.spec.forEach((v, i) => { const d = el('div'); d.append(el('dt', '', SPEC[i]), el('dd', '', v)); spec.append(d); });
  card.append(pic, head, el('p', 'ficha-desc', m.desc), spec);
  const zhs = PLANOS.zh(m.id);  // serigrafías en chino ubicadas en el plano
  if (zhs.length) {
    const box = el('div', 'ficha-zh'), ul = el('ul');
    zhs.forEach(z => { const li = el('li'); li.append(el('b', '', z.s), el('span', 'py', z.py), el('span', '', `${z.es}. Ubicación: ${z.where}.`)); ul.append(li); });
    box.append(el('p', 'ficha-zh-t', 'Serigrafía en chino'), ul); card.append(box);
  }
  const plano = el('figure', 'ficha-plano');
  plano.innerHTML = PLANOS.html(m.id, title(m));
  card.append(plano);
  gallery.append(card);
});
document.getElementById('lamina').addEventListener('click', () => openViewer(LAMINA, 0));

// ---------- Portada: mosaico de módulos ----------
const mosaic = document.getElementById('hero-mosaic');
['hcsr04','sr501','bmp280','dht11','ttp223b','lluvia','ky037','nivel','ky008']
  .forEach(id => { const img = thumb(MODULES.find(m => m.id === id)); img.loading = 'eager'; mosaic.append(img); });

// ---------- Inventario: columna de fotografía y enlace a la ficha ----------
const table = document.querySelector('#inventario table');
table.classList.add('photo-table');
table.tHead.rows[0].prepend(el('th', '', 'Foto'));
[...table.tBodies[0].rows].forEach(row => {
  const m = MODULES.find(x => x.n === row.cells[0].textContent.trim());
  const td = el('td', 'thumb');
  if (m) {
    const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', `Ver fotografías: ${title(m)}`);
    b.append(thumb(m)); b.addEventListener('click', () => openViewer(m, 0)); td.append(b);
    const cell = row.cells[2], a = el('a', '', cell.textContent); a.href = '#m-' + m.id;
    cell.replaceChildren(a);
  } else td.append(el('span', 'muted', '—'));
  row.prepend(td);
});

// ---------- Visor ----------
const viewer = document.getElementById('viewer');
const vImg = document.getElementById('viewer-img');
const vThumbs = document.getElementById('viewer-thumbs');
let cur = null, idx = 0;
function openViewer(m, i){
  cur = m;
  document.getElementById('viewer-title').textContent = m.n ? `${m.n} · ${title(m)}` : title(m);
  vThumbs.innerHTML = '';
  m.photos.forEach(([file, view], k) => {
    const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', view);
    const t = el('img'); t.src = src(m, file, !m.dir); t.alt = ''; b.append(t);
    b.addEventListener('click', () => show(k)); vThumbs.append(b);
  });
  viewer.classList.toggle('single', m.photos.length < 2);
  show(i);
  if (!viewer.open) viewer.showModal();
}
function show(i){
  const n = cur.photos.length; idx = (i + n) % n;
  const [file, view] = cur.photos[idx];
  vImg.src = src(cur, file, false); vImg.alt = `${title(cur)} — ${view}`;
  document.getElementById('viewer-caption').textContent = n > 1 ? `${view} · ${idx + 1} / ${n}` : view;
  [...vThumbs.children].forEach((b, k) => b.setAttribute('aria-current', k === idx));
}
document.getElementById('viewer-prev').addEventListener('click', () => show(idx - 1));
document.getElementById('viewer-next').addEventListener('click', () => show(idx + 1));
document.getElementById('viewer-close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') show(idx - 1);
  if (e.key === 'ArrowRight') show(idx + 1);
});

// ---------- Registro de pruebas ----------
const root = document.getElementById('checklist');
const key = 'lab-sensores-completados-v2';
// La v1 guardaba índices de una lista con "Sensor de lluvia" duplicado; se convierte una sola vez.
const LEGACY = ['dht11','sr501','bmp280','lm393','suelo','ky008','ttp223b','nivel','voltaje','velocidad','ky024','hcsr04','sw420','tcrt5000','ky037','ky018','lluvia','obstaculos','lluvia','inclinacion','ky022','ky003'];
let done = JSON.parse(localStorage.getItem(key) || 'null');
if (!done) {
  done = [...new Set(JSON.parse(localStorage.getItem('lab-sensores-completados-v1') || '[]').map(i => LEGACY[i]).filter(Boolean))];
  localStorage.setItem(key, JSON.stringify(done)); localStorage.removeItem('lab-sensores-completados-v1');
}
function render(){
  root.innerHTML = '';
  MODULES.forEach(m => {
    const label = el('label', 'check');
    const input = el('input'); input.type = 'checkbox'; input.checked = done.includes(m.id);
    input.addEventListener('change', () => {
      done = input.checked ? [...done, m.id] : done.filter(x => x !== m.id);
      localStorage.setItem(key, JSON.stringify(done)); render();
    });
    label.append(input, thumb(m), el('span', '', `${m.n} · ${title(m)}`)); root.append(label);
  });
  document.getElementById('progress-bar').style.width = (done.length / MODULES.length * 100) + '%';
  document.getElementById('progress-text').textContent = `${done.length} de ${MODULES.length} módulos probados`;
}
document.getElementById('reset').addEventListener('click', () => { if (confirm('¿Reiniciar el registro de pruebas?')) { done = []; localStorage.removeItem(key); render(); } });
render();
