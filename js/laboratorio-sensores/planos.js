// Planos de los módulos por ambas caras: vista en planta a escala, cotas generales en mm y una llamada
// numerada por cada elemento (forma poligonal, medidas y material). Los elementos iguales se agrupan (×n).
// Medidas aproximadas (±1–2 mm): dimensiones habituales de cada tipo de módulo, contrastadas en las
// fotografías con el paso de 2,54 mm de los pines como escala. Verifícalas con calibrador.
// Coordenadas en mm desde la esquina superior izquierda de la placa. La cara A sigue la orientación de la
// fotografía indicada en «view». La cara B es la placa volteada sobre su eje vertical: el contorno, los
// agujeros, las vías y los pines se reflejan solos desde la cara A; «back.parts» trae los elementos propios
// de la cara B, ya en sus coordenadas. Las piezas se ubican por su centro (x, y); «anchor» fija, si hace
// falta, el punto donde termina la línea de llamada.
const PLANOS = (() => {
  const INK = '#18201d', PAPER = '#fbfaf6', METAL = '#b8bdc2', TIN = '#d9cf9f', COPPER = '#d08a4a', SILK = '#eef2f4';
  const MASK = {blue:'#2f5f9e', lblue:'#3a74b8', navy:'#26364a', navy2:'#1f4a6b', red:'#c3343e', black:'#2a2d31', purple:'#5f3f8f', green:'#3b8a48', teal:'#1f7d86'};
  const MASK_NAME = {blue:'azul', lblue:'azul', navy:'azul oscuro', navy2:'azul petróleo', red:'roja', black:'negra', purple:'morada', green:'verde', teal:'turquesa'};
  const LW = 'stroke="#18201d" stroke-width=".14"';
  const DIM = 'stroke="#18201d" stroke-width=".12"', TICK = 'stroke="#18201d" stroke-width=".3"';
  const MONO = 'font-family="DM Mono, ui-monospace, monospace"', SANS = 'font-family="Manrope, Arial, sans-serif"';
  const CJK = 'font-family="Microsoft YaHei, SimHei, Noto Sans SC, sans-serif"';
  const n2 = v => Math.round(v * 100) / 100;
  const mm = v => String(n2(v)).replace('.', ',');
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const R = (x, y, w, h, fill, a = '') => `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" fill="${fill}" ${a}/>`;
  const C = (x, y, r, fill, a = '') => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" fill="${fill}" ${a}/>`;
  const L = (x1, y1, x2, y2, a) => `<line x1="${n2(x1)}" y1="${n2(y1)}" x2="${n2(x2)}" y2="${n2(y2)}" ${a}/>`;
  const T = (x, y, s, a = '', fill = INK, font = MONO) => `<text x="${n2(x)}" y="${n2(y)}" ${font} fill="${fill}" ${a}>${s}</text>`;
  const rot = p => p.rot ? ` transform="rotate(${p.rot} ${n2(p.x)} ${n2(p.y)})"` : '';
  const joint = (x, y, r = .85, sq) => (sq ? R(x - r, y - r, 2 * r, 2 * r, TIN, LW) : C(x, y, r, TIN, LW)) + C(x, y, r * .38, '#857c5c');

  // ---------- Símbolos ----------
  const DRAW = {
    hole: p => {
      const d = p.d || 3, ring = p.ring || d + 1.2;
      let s = p.sq ? R(p.x - ring / 2, p.y - ring / 2, ring, ring, TIN, LW) : C(p.x, p.y, ring / 2, TIN, LW);
      for (let i = 0; i < (p.vias || 0); i++) {
        const a = 2 * Math.PI * i / p.vias, r = (ring + d) / 4;
        s += C(p.x + r * Math.cos(a), p.y + r * Math.sin(a), (ring - d) / 8, '#2b2a24');
      }
      return s + C(p.x, p.y, d / 2, PAPER, LW);
    },
    via: p => p.pts.map(([x, y]) => C(x, y, (p.ring || 1.1) / 2, TIN, LW) + C(x, y, (p.d || .5) / 2, PAPER)).join(''),
    joint: p => joint(p.x, p.y, (p.d || 1.7) / 2, p.sq),
    smd: p => {
      let w = p.w || 1.8, h = p.h || .9; if (p.v) [w, h] = [h, w];
      const x = p.x - w / 2, y = p.y - h / 2;
      const ends = w > h ? R(x, y, w * .22, h, METAL) + R(x + w * .78, y, w * .22, h, METAL) : R(x, y, w, h * .22, METAL) + R(x, y + h * .78, w, h * .22, METAL);
      return R(x, y, w, h, '#34363a', LW) + ends;
    },
    fp: p => {
      let w = p.w || 2.6, h = p.h || 1; if (p.v) [w, h] = [h, w];
      const x = p.x - w / 2, y = p.y - h / 2;
      return w > h ? R(x, y, w * .36, h, TIN, LW) + R(x + w * .64, y, w * .36, h, TIN, LW) : R(x, y, w, h * .36, TIN, LW) + R(x, y + h * .64, w, h * .36, TIN, LW);
    },
    led: p => { const [w, h] = p.v ? [1.2, 2] : [2, 1.2]; return R(p.x - w / 2, p.y - h / 2, w, h, '#f1efe2', LW) + R(p.x - w / 4, p.y - h / 4, w / 2, h / 2, '#79c46a'); },
    ic: p => {
      const w = p.w || 4, h = p.h || 4.4, x = p.x - w / 2, y = p.y - h / 2, n = p.n || 4; let s = '';
      for (let i = 0; i < n; i++) {
        const t = (i + .5) / n;
        s += p.legs === 'tb' ? R(x + t * w - .22, y - .7, .44, h + 1.4, METAL) : R(x - .7, y + t * h - .22, w + 1.4, .44, METAL);
      }
      return s + R(x, y, w, h, '#1c1e20', LW + ' rx=".2"') + C(x + .6, y + .6, .25, '#6b6f73');
    },
    pot: p => {
      const w = p.w || 6.4, h = p.h || w, r = Math.min(w, h) * .3;
      return R(p.x - w / 2, p.y - h / 2, w, h, p.color || '#3f6fcf', LW + ' rx=".4"') + C(p.x, p.y, r, '#ece8d8', LW)
        + L(p.x - r * .65, p.y, p.x + r * .65, p.y, TICK) + L(p.x, p.y - r * .65, p.x, p.y + r * .65, TICK);
    },
    ldr: p => {
      const r = (p.d || 5) / 2, k = r * .55, st = n2(k * .53);
      return C(p.x, p.y, r, '#e7c393', LW) + `<path d="M${n2(p.x - k)} ${n2(p.y - k * .8)} h${n2(2 * k)} v${st} h${n2(-2 * k)} v${st} h${n2(2 * k)} v${st} h${n2(-2 * k)}" fill="none" stroke="#9a4b2b" stroke-width=".35"/>`;
    },
    dht: p => {
      const x = p.x - p.w / 2, y = p.y - p.h / 2; let s = R(x, y, p.w, p.h, '#4fa5ab', LW + ' rx=".5"');
      for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) s += R(x + p.w * (c + .5) / 4 - .6, y + (p.h - 2.5) * (r + .5) / 5 - .6, 1.2, 1.2, '#2f7f86');
      return s;
    },
    opp: p => {
      const a = 'fill="none" stroke="#18201d" stroke-width=".22" stroke-dasharray="1 .7"';
      return p.shape === 'circle' ? `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="${n2(p.d / 2)}" ${a}/>` : `<rect x="${n2(p.x - p.w / 2)}" y="${n2(p.y - p.h / 2)}" width="${n2(p.w)}" height="${n2(p.h)}" ${a}/>`;
    },
    trans: p => { const r = p.d / 2, a = 'stroke="#9aa0a6" stroke-width=".25"'; return C(p.x, p.y, r, '#c9cdd1', LW) + C(p.x, p.y, r - 1.3, '#6f757b', LW) + C(p.x, p.y, r * .45, 'none', a) + C(p.x, p.y, r * .22, 'none', a); },
    xtal: p => R(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, '#d3d6d9', LW + ` rx="${n2(p.h / 2)}"`),
    term: p => {
      let s = R(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, '#2f6fd6', LW + ' rx=".3"'); const n = p.n || 2;
      for (let i = 0; i < n; i++) {
        const cy = p.y - p.h / 2 + p.h * (i + .5) / n, r = Math.min(p.w, p.h / n) * .32;
        s += C(p.x, cy, r, '#cfd3d7', LW) + L(p.x - r * .7, cy + r * .7, p.x + r * .7, cy - r * .7, 'stroke="#18201d" stroke-width=".35"');
      }
      return s;
    },
    mic: p => { const r = p.d / 2, a = 'stroke="#6b7075" stroke-width=".25"'; return C(p.x, p.y, r, '#2b2d30', LW) + C(p.x, p.y, r * .72, 'none', a) + C(p.x, p.y, r * .42, 'none', a); },
    laser: p => {
      const x = p.x - p.w / 2, y = p.y - p.h / 2, a = 'stroke="#8d6e28" stroke-width=".25"';
      return R(x, y, p.w, p.h, '#c9a24a', LW + ' rx=".4"') + L(x, y + p.h * .3, x + p.w, y + p.h * .3, a) + C(p.x, y + p.h - 1, .8, '#6d5420');
    },
    to92: p => R(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, '#1c1e20', LW + ' rx=".5"'),
    irrx: p => R(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, '#c4c8cc', LW + ' rx=".4"') + R(p.x - p.w * .3, p.y - p.h * .3, p.w * .6, p.h * .6, '#2a2c2f', LW + ' rx=".6"'),
    cyl: p => R(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.color, LW + ` rx="${n2(Math.min(p.w, p.h) / 2)}"`),
    slot: p => {
      const x = p.x - p.w / 2, y = p.y - p.h / 2, a = (p.w - p.gap) / 2;
      return R(x, y + p.h * .55, p.w, p.h * .45, '#1c1e20', LW) + R(x, y, a, p.h, '#1c1e20', LW + ' rx=".3"') + R(x + a + p.gap, y, a, p.h, '#1c1e20', LW + ' rx=".3"');
    },
    irled: p => { const w = p.d, h = p.d * 1.4; return R(p.x - w / 2, p.y - h / 2, w, h, p.dark ? '#2a2c2f' : '#e8eef2', LW + ` rx="${n2(w / 2)}"`); },
    pad: p => [1, .72, .46, .2].map(k => C(p.x, p.y, p.d / 2 * k, 'none', 'stroke="#e9eef2" stroke-width=".3"')).join(''),
    cap: p => {
      const r = p.d / 2;
      return C(p.x, p.y, r, '#2c2f33', LW) + `<path d="M${n2(p.x - r * .6)} ${n2(p.y - r * .8)} A${n2(r)} ${n2(r)} 0 0 1 ${n2(p.x + r * .6)} ${n2(p.y - r * .8)}" fill="none" stroke="#c9cdd1" stroke-width=".6"/>` + C(p.x, p.y, r * .3, '#8a8f94');
    },
    jmp: p => R(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, '#e2b52a', LW + ' rx=".3"'),
    cu: p => p.d ? C(p.x, p.y, p.d / 2, TIN, LW) : R(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, TIN, LW + ' rx=".2"'),
    ring: p => C(p.x, p.y, p.d / 2, 'none', `stroke="${SILK}" stroke-width=".22"`),
    blocks: p => p.rects.map(([x, y, w, h]) => R(x, y, w, h, '#d9dee0')).join(''),
    sticker: p => R(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, '#f2f1ea', LW + ' rx=".3"'),
    lga: p => R(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, METAL, LW + ' rx=".15"') + R(p.x - p.w * .3, p.y - p.h * .3, p.w * .6, p.h * .6, '#e6e8ea') + C(p.x - p.w * .18, p.y, .16, INK),
    tcrt: p => {
      const r = Math.min(p.w / 4, p.h / 2) * .8;
      return R(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, '#1c1e20', LW + ' rx=".4"') + C(p.x - p.w / 4, p.y, r, '#3a3d40', LW) + C(p.x + p.w / 4, p.y, r, '#3f8fd8', LW);
    },
    lens: p => R(p.x - p.w / 2, p.y - p.w / 2, p.w, p.w, '#f4f6f6', LW + ' fill-opacity=".78" rx=".8"') + C(p.x, p.y, p.d / 2, '#ffffff', LW + ' fill-opacity=".6"')
      + C(p.x, p.y, p.d * .17, 'none', 'stroke="#9aa3a8" stroke-width=".2"') + C(p.x, p.y, p.d * .34, 'none', 'stroke="#c3c9cc" stroke-width=".15"'),
    zh: p => T(p.x, p.y, p.s, `font-size="${p.size}" text-anchor="middle" dominant-baseline="central" transform="rotate(${p.rot} ${n2(p.x)} ${n2(p.y)})"`, SILK, CJK),
    txt: p => T(p.x, p.y, p.s, 'font-size="1.3" text-anchor="middle" dominant-baseline="central"' + rot(p), SILK),
    label: p => {
      const lines = [].concat(p.s), k = p.size || 1.3, y0 = p.y - (lines.length - 1) * k * .6;
      return `<text ${MONO} font-size="${k}" fill="${SILK}" text-anchor="middle" dominant-baseline="central"${rot(p)}>`
        + lines.map((ln, i) => `<tspan x="${n2(p.x)}" y="${n2(y0 + i * k * 1.2)}">${esc(ln)}</tspan>`).join('') + '</text>';
    },
    trace: (p, b) => {
      const col = p.color || COPPER; let s = '';
      if (p.kind === 'v') for (let i = 0; i < p.n; i++) s += R(p.x0 + (p.x1 - p.x0) * i / (p.n - 1) - .35, p.y0, .7, p.y1 - p.y0, col);
      if (p.kind === 'comb') {
        s = R(p.x0, p.y0, .9, p.y1 - p.y0, col) + R(p.x1 - .9, p.y0, .9, p.y1 - p.y0, col);
        for (let i = 0; i < p.n; i++) {
          const y = p.y0 + (p.y1 - p.y0) * i / (p.n - 1) - .45, len = p.x1 - p.x0 - 2.2;
          s += R(i % 2 ? p.x0 : p.x0 + 2.2, y, len, .9, col);
        }
      }
      if (p.kind === 'tines') s = R(4, b.tine / 2 - .9, b.base - 6, 1.8, '#d8b24a') + R(4, b.h - b.tine / 2 - .9, b.base - 6, 1.8, '#d8b24a');
      return s;
    },
  };

  // Nombre y material por tipo de elemento (se pueden sustituir con «name», «line2» y «mat» en cada pieza).
  const INFO = {
    hole: ['Agujero de montaje', 'Cobre estañado (metalizado)'],
    via: ['Vías', 'Cobre metalizado pasante, anillo estañado'],
    joint: ['Soldaduras de pines pasantes', 'Estaño sobre pad de cobre'],
    smd: ['Resistencia o condensador SMD', 'Cerámica con terminales estañados'],
    fp: ['Huella SMD sin componente', 'Pads de cobre estañado, vacíos'],
    led: ['LED indicador SMD', 'Semiconductor en resina epóxica'],
    ic: ['Circuito integrado', 'Resina epóxica y patas de cobre estañado'],
    pot: ['Potenciómetro de ajuste', 'Plástico y pista de cermet'],
    ldr: ['Fotorresistencia LDR', 'Sulfuro de cadmio sobre cerámica'],
    dht: ['Sensor DHT11', 'Carcasa de plástico ABS'],
    opp: ['Elemento en la cara opuesta', ''],
    trans: ['Transductor ultrasónico', 'Aluminio con malla protectora'],
    xtal: ['Cristal oscilador', 'Cuarzo en cápsula metálica'],
    term: ['Bornera de tornillo', 'Plástico PA y tornillos de acero'],
    trace: ['Zona sensora', 'Cobre expuesto estañado'],
    mic: ['Micrófono electret', 'Cápsula de aluminio y membrana electret'],
    laser: ['Cabezal láser', 'Latón con diodo láser y lente'],
    to92: ['Sensor en encapsulado TO-92', 'Resina epóxica'],
    irrx: ['Receptor IR VS1838B', 'Resina con blindaje de acero'],
    cyl: ['Interruptor cilíndrico', ''],
    slot: ['Optointerruptor de ranura', 'Plástico PBT negro, LED IR y fototransistor'],
    irled: ['LED emisor IR de 5 mm', 'Resina epóxica transparente'],
    pad: ['Electrodo táctil', 'Cobre bajo la máscara de soldadura'],
    cap: ['Condensador electrolítico', 'Aluminio con funda de PVC'],
    jmp: ['Jumper de configuración', 'Plástico y contacto de latón'],
    cu: ['Pad de cobre estañado', 'Cobre con acabado de estaño (HASL)'],
    ring: ['Contorno serigrafiado', 'Tinta epóxica blanca'],
    blocks: ['Áreas de marcado', 'Tinta epóxica blanca (serigrafía rellena)'],
    sticker: ['Etiqueta adhesiva', 'Papel adhesivo blanco'],
    lga: ['Sensor BMP280 (LGA-8)', 'Tapa metálica con orificio de ventilación'],
    tcrt: ['Sensor TCRT5000', 'Plástico negro, LED IR (azul) y fototransistor (negro)'],
    lens: ['Lente Fresnel', 'Polietileno HDPE translúcido'],
    label: ['Serigrafía', 'Tinta epóxica blanca'],
  };
  const LM393 = 'Comparador LM393 (SOIC-8)';
  const PAD0 = 'Pad pasante sin usar';
  // Serigrafías en chino: texto → [pinyin, significado corto, significado largo].
  const ZH = {
    '电源指示': ['diànyuán zhǐshì', 'indicador de alimentación', 'indicador de alimentación: LED encendido mientras el módulo recibe tensión'],
    '开关指示': ['kāiguān zhǐshì', 'indicador de conmutación (salida DO)', 'indicador de conmutación: LED de la salida digital DO'],
    '输出指示': ['shūchū zhǐshì', 'indicador de salida (OUT)', 'indicador de salida: LED de OUT, se enciende al detectar un obstáculo'],
    '土壤温湿度监测': ['tǔrǎng wēnshīdù jiāncè', 'monitoreo de temperatura y humedad del suelo', 'monitoreo de temperatura y humedad del suelo (la sonda solo mide humedad)'],
  };
  const zh = (x, y, s, extra = {}) => ({t:'zh', x, y, s, rot:90, size:1.3, ...extra});
  const pads = (pts, extra = {}) => pts.map(([x, y, sq]) => ({t:'hole', x, y, d:.9, ring:2, name:PAD0, ...(sq ? {sq:1} : {}), ...extra}));
  const joints = (name, pts, extra = {}) => pts.map(([x, y]) => ({t:'joint', x, y, name, ...extra}));
  const POT = 'Soldaduras del potenciómetro';
  const SMD06 = {w:1.6, h:.8};

  // ---------- Datos de cada módulo ----------
  const SPECS = {
    dht11:{view:'Frente', boards:[{w:14, h:30, c:'navy',
      parts:[{t:'dht', x:7, y:9, w:12, h:15.5}, {t:'hole', x:7, y:23, d:3, ring:5}, {t:'smd', x:12, y:19.6, v:1}],
      pins:[{side:'bottom', c:7, labels:['+','OUT','−']}],
      back:{parts:[{t:'ring', x:6.5, y:7.6, d:12, name:'Contorno serigrafiado de una huella sin usar'}, {t:'cu', x:6.5, y:7.3, w:6, h:5.5, name:'Pad cuadrado sin usar'},
        ...pads([[2.6, 7.6], [10.4, 7.6], [4.6, 15.4], [7, 15.4], [9.4, 15.4]]), {t:'fp', x:2.1, y:13, w:3.2, h:1.3},
        ...joints('Soldaduras de las patas del DHT11', [[3.19, 17.9], [5.73, 17.9], [8.27, 17.9], [10.81, 17.9]]),
        {t:'smd', x:11.2, y:14, v:1, ...SMD06}, {t:'smd', x:11.2, y:22.5, v:1, ...SMD06}, {t:'smd', x:2.3, y:23, v:1, ...SMD06},
        {t:'opp', x:7, y:9, w:12, h:15.5, anchor:[1, 3], name:'Sensor DHT11 (cara opuesta)', mat:'Carcasa de plástico ABS'}]}}]},
    sr501:{view:'Reverso (componentes)', view2:'Frente (lente)',
      note:'La serigrafía de los pines (VCC, OUT y GND) queda bajo la lente y no se ve en las fotos; identifícala antes de conectar.',
      boards:[{w:32, h:24, c:'green',
      parts:[{t:'hole', x:2.3, y:12.2, d:2, ring:3}, {t:'hole', x:29.7, y:12.2, d:2, ring:3},
        ...pads([[5.8, 11.6, 1], [8.4, 11.6], [12.4, 19.6], [14.8, 19.6, 1]], {name:'Huellas opcionales RL y RT (LDR y termistor)', line2:'Pads de 2 mm (uno cuadrado por par), agujero Ø 0,9 mm'}),
        {t:'pot', x:9, y:3.8, w:5.5, h:4.6, color:'#e2983a', name:'Potenciómetro de sensibilidad'}, {t:'pot', x:17.6, y:3.8, w:5.5, h:4.6, color:'#e2983a', name:'Potenciómetro de tiempo'},
        {t:'jmp', x:30.3, y:4.4, w:3, h:5, name:'Jumper de disparo (H/L)'},
        {t:'cap', x:2.6, y:2.6, d:4.6}, {t:'cap', x:25, y:3.4, d:4.6}, {t:'cap', x:2.6, y:21.4, d:5}, {t:'cap', x:29.6, y:21.6, d:5},
        {t:'ic', x:24.8, y:12.8, w:4, h:9.6, legs:'lr', n:8, name:'Controlador BISS0001 (SOIC-16)'}, {t:'ic', x:6, y:16.8, w:5.6, h:3.6, legs:'tb', n:3, name:'Regulador de tensión (SOT-223)'},
        ...[[2.4, 8.2], [5.6, 8.2], [8.8, 8.2], [11.9, 8.2], [15.3, 8.2], [23.9, 6.2], [27, 6.2], [23.9, 7.6], [27, 7.6], [30.5, 9.3], [30.5, 16.6], [30.5, 18.2],
          [11, 11.8], [11, 13.4], [13.8, 14.3], [13.8, 15.7], [13.8, 17.2], [17.8, 18.2], [17.8, 19.5], [9.7, 19.7], [23.5, 22]].map(([x, y]) => ({t:'smd', x, y})),
        {t:'smd', x:11.4, y:16, v:1}, {t:'smd', x:10.2, y:22.2, w:2.6, h:1.2, name:'Diodo SMD', mat:'Silicio en resina epóxica'},
        ...joints('Soldaduras del sensor piroeléctrico', [[14.3, 11.1], [17.8, 11.1], [17.9, 14.6]]),
        {t:'opp', shape:'circle', x:16, y:12, d:22.5, anchor:[24.1, 20.1], name:'Lente Fresnel (cara opuesta)', mat:'Polietileno HDPE translúcido'}],
      pins:[{side:'bottom', c:17, perp:1, labels:['','','']}],
      back:{anchor:[.4, 17], parts:[...joints('Soldaduras del jumper', [[1.5, 2.2], [1.5, 4.6], [1.5, 7]]),
        ...joints('Soldaduras de los condensadores', [[29.4, 1.4], [29.4, 3.6], [1.4, 22.2], [3, 22.2], [30.6, 20.6], [30.6, 22.4]]),
        {t:'lens', x:16, y:12, w:23, d:22.5, top:1, anchor:[22, 19]}]}}]},
    bmp280:{view:'Reverso (pines)', view2:'Frente (sensor)', boards:[{w:15.5, h:11.5, c:'purple', anchor:[.4, 4],
      parts:[{t:'hole', x:3.4, y:8.5, d:3, ring:4.2}, {t:'hole', x:12.1, y:8.5, d:3, ring:4.2},
        {t:'label', x:7.75, y:7.9, s:['HW-611','E/P','280'], size:1.1, name:'Serigrafía de identificación', line2:'Textos «HW-611», «E/P» y «280» (modelo de la placa)'},
        {t:'opp', x:7.75, y:8.2, w:2.5, h:2, anchor:[8.9, 9.2], name:'Sensor BMP280 (cara opuesta)', mat:'Cápsula metálica LGA'}],
      pins:[{side:'top', c:7.75, perp:1, labels:['VCC','GND','SCL','SDA','CSB','SDO']}],
      back:{anchor:[15.1, 6], parts:[{t:'lga', x:7.75, y:8.2, w:2.5, h:2},
        ...[4, 6, 8, 9.9, 11.5].map(x => ({t:'smd', x, y:4.4, v:1, ...SMD06, name:'Resistencia o condensador SMD 0603'})), {t:'smd', x:7.2, y:10.6, ...SMD06, name:'Resistencia o condensador SMD 0603'}]}}]},
    lm393:{view:'Frente', boards:[{w:14, h:31, c:'blue',
      parts:[{t:'hole', x:7, y:6.9, d:3}, {t:'led', x:2.9, y:6.9, v:1}, {t:'led', x:11.1, y:6.9, v:1}, {t:'smd', x:3.6, y:10.7}, {t:'smd', x:10.4, y:10.7},
        {t:'pot', x:4.4, y:15.2, w:6.3}, {t:'ic', x:10.6, y:15.4, legs:'tb', name:LM393},
        {t:'smd', x:3.4, y:22.4, v:1}, {t:'smd', x:5.8, y:22.4, v:1}, {t:'smd', x:8.7, y:22.4, v:1}, {t:'smd', x:11.1, y:22.4, v:1},
        {t:'ldr', x:6.8, y:27.2, d:5}, {t:'hole', x:1.3, y:26.9, d:1.6, ring:2.6, name:'Agujero metalizado'}, {t:'hole', x:11.4, y:26.9, d:1.6, ring:2.6, name:'Agujero metalizado'}],
      pins:[{side:'top', c:7, labels:['VCC','GND','DO','AO']}],
      back:{parts:[...joints(POT, [[9.6, 13.3], [7.3, 15.7], [9.6, 18.2]]), ...joints('Soldaduras de la fotorresistencia', [[5.8, 26.9], [8.6, 26.9]]),
        {t:'label', x:5.6, y:18.5, s:'Sensor-Series', rot:90}]}}]},
    suelo:{view:'Frente', boards:[
      {title:'Sonda HW-080', w:60, h:20, c:'black', shape:'fork', tine:6.4, base:48, anchor:[51, 2],
        parts:[{t:'trace', kind:'tines', name:'Electrodos de la sonda', mat:'Cobre expuesto con acabado metálico'},
          {t:'via', pts:[1.55, 4.85, 15.15, 18.45].flatMap(y => [6, 11, 16, 21, 26, 31, 36, 41].map(x => [x, y])), name:'Vías de los electrodos', anchor:[41, 4.85]},
          {t:'hole', x:57.4, y:2.6, d:2.4, ring:3.4}, {t:'hole', x:57.4, y:17.4, d:2.4, ring:3.4},
          {t:'label', x:50, y:1.6, s:'HW-080', rot:180, name:'Serigrafía «HW-080» (modelo)'},
          zh(52.5, 10, '土壤温湿度监测', {size:1.5, where:'cuerpo de la sonda, junto a los pines'})], pins:[{side:'right', c:10, at:2.5, labels:['','']}],
        back:{anchor:[10, 19.6], note:'Sonda: no hay foto de su reverso; en la cara B se dibujan solo los elementos pasantes (agujeros, vías y pines).', parts:[]}},
      {title:'Comparador LM393', w:30, h:16, c:'navy2', anchor:[28.6, 15],
        parts:[{t:'hole', x:2.2, y:2.4, d:1.8, ring:2.8}, {t:'hole', x:2.2, y:13.6, d:1.8, ring:2.8}, {t:'pot', x:14.6, y:3.8, w:6.3},
          {t:'ic', x:15, y:11.6, w:4.6, h:3.8, legs:'tb', name:LM393}, {t:'hole', x:23.5, y:7.8, d:3}, {t:'led', x:23.4, y:4}, {t:'led', x:23.4, y:11.6},
          {t:'smd', x:7.6, y:3.4}, {t:'smd', x:7.6, y:6.2}, {t:'smd', x:7.6, y:9.6}, {t:'smd', x:7.7, y:12.6, w:3.2, h:1.6, name:'Resistencia SMD 1206'}, {t:'smd', x:20, y:5, v:1}, {t:'smd', x:19.4, y:11.6, v:1}],
        pins:[{side:'left', c:8, labels:['','']}, {side:'right', c:8, labels:['VCC','GND','DO','AO']}],
        back:{anchor:[1.4, 15.6], parts:[...joints(POT, [[17.8, 4.3], [16.2, 6.6], [13.8, 4.3]])]}}]},
    ky008:{view:'Frente', boards:[{w:15, h:18.5, c:'black',
      parts:[{t:'hole', x:1.8, y:13.2, d:2.8, ring:3.6}, {t:'hole', x:13.2, y:13.2, d:2.8, ring:3.6},
        {t:'hole', x:3.8, y:10, d:2, ring:3, name:'Pad pasante grande sin usar'}, {t:'hole', x:11.2, y:10, d:2, ring:3, name:'Pad pasante grande sin usar'},
        ...pads([[3.5, 4.6], [11.4, 4.4], [5.3, 7], [9.9, 6.9], [3.6, 16.6], [11.6, 16.4]], {d:.8, ring:1.7}),
        {t:'smd', x:7.5, y:5.4, name:'Resistencia limitadora SMD'}, {t:'laser', x:7.5, y:16.5, w:6, h:14}],
      pins:[{side:'top', c:7.5, labels:['−','','S']}],
      back:{parts:[...pads([[5.1, 13.2], [9.7, 13.2]], {d:.8, ring:1.7}), ...joints('Soldaduras del cabezal láser', [[5.8, 10], [9.4, 10]]),
        {t:'opp', x:7.5, y:16.5, w:6, h:14, anchor:[10.5, 20.5], name:'Cabezal láser (cara opuesta)', mat:'Latón con diodo láser y lente'}]}}]},
    ttp223b:{view:'Frente', boards:[{w:24, h:24, c:'blue',
      parts:[{t:'hole', x:2.2, y:2.2, d:2.6}, {t:'hole', x:21.8, y:2.2, d:2.6}, {t:'hole', x:2.2, y:21.8, d:2.6}, {t:'hole', x:21.8, y:21.8, d:2.6},
        {t:'pad', x:16.4, y:11.6, d:11}, {t:'ic', x:6, y:3.6, w:2.2, h:3, legs:'lr', n:3, name:'Circuito TTP223 (SOT-23-6)'}, {t:'smd', x:9.1, y:3.6, v:1},
        {t:'smd', x:9.6, y:17.6}, {t:'smd', x:5.9, y:19, v:1}, {t:'led', x:8.9, y:21}],
      pins:[{side:'left', c:11, at:4, labels:['GND','VCC','SIG']}],
      back:{anchor:[12, 23.6], parts:[{t:'cu', x:7.8, y:12, d:11, name:'Electrodo táctil (pad estañado)'}, {t:'via', pts:[[11.6, 6]], name:'Vía del electrodo'}]}}]},
    nivel:{view:'Frente', boards:[{w:20, h:62, c:'red', shape:'water',
      parts:[{t:'trace', kind:'v', x0:2, x1:18, y0:16.5, y1:60.5, n:10, color:'#e2ddd0', name:'Pistas sensoras paralelas'},
        {t:'via', pts:[3.78, 7.33, 10.89, 14.44, 18].map(x => [x, 19.2]), name:'Vías de las pistas', anchor:[18, 19.2]},
        {t:'hole', x:2.9, y:3, d:2.2, ring:3.2}, {t:'hole', x:17.1, y:3, d:2.2, ring:3.2}, {t:'led', x:14.6, y:5.2, v:1},
        {t:'ic', x:9.6, y:8.8, w:2.6, h:1.4, legs:'tb', n:2, name:'Transistor SMD (SOT-23)'}, {t:'smd', x:6.4, y:8.8, v:1}, {t:'smd', x:12.6, y:8.8, v:1}, {t:'smd', x:14.6, y:8.8, v:1},
        {t:'label', x:10, y:14.2, s:'Water Sensor.', size:1.6}],
      pins:[{side:'top', c:10, labels:['S','+','−']}],
      back:{parts:[{t:'label', x:10.5, y:37.5, s:'Water Sensor', rot:-90, size:1.9}]}}]},
    voltaje:{view:'Frente', boards:[{w:27, h:16, c:'blue', anchor:[14, 15.5],
      parts:[{t:'smd', x:8.6, y:4.4, w:3.2, h:1.6, v:1, name:'Resistencias del divisor (1206)'}, {t:'smd', x:8.6, y:11.6, w:3.2, h:1.6, v:1, name:'Resistencias del divisor (1206)'},
        {t:'hole', x:12.6, y:8, d:3, ring:6.5, vias:8}, {t:'term', x:21, y:8, w:7.6, h:13, n:2, name:'Bornera de entrada (VCC/GND)'},
        {t:'txt', x:25.9, y:4.8, s:'VCC', rot:-90}, {t:'txt', x:25.9, y:11.2, s:'GND', rot:-90},
        {t:'label', x:12.9, y:2.1, s:'VCC<25V', rot:180, size:1.6, name:'Serigrafía «VCC<25V»', line2:'Texto invertido · tensión máxima de entrada: 25 V'},
        {t:'label', x:12.1, y:14.6, s:'Voltage Sensor', rot:180, size:1.3}],
      pins:[{side:'left', c:8, labels:['−','+','S']}],
      back:{anchor:[13.5, 15.6], parts:[...joints('Soldaduras de la bornera', [[6, 5.1], [6, 10.9]], {d:2.4}), {t:'label', x:15.5, y:2.6, s:'MH-Electronic', rot:180, size:1.7}]}}]},
    velocidad:{view:'Frente', boards:[{w:14, h:31.5, c:'blue',
      parts:[{t:'slot', x:7, y:4.2, w:13, h:8.4, gap:4.4}, ...[2, 4.6, 7, 9.4, 11.9].map(x => ({t:'smd', x, y:10.1, v:1})),
        {t:'ic', x:4.2, y:16, legs:'tb', name:LM393}, {t:'smd', x:10.8, y:14.4}, {t:'smd', x:10.8, y:18.9}, {t:'smd', x:4, y:21.4}, {t:'smd', x:10.8, y:21.4},
        {t:'led', x:2.8, y:25, v:1}, {t:'led', x:11.2, y:25, v:1}, {t:'hole', x:7, y:24.8, d:3}, zh(1.1, 24.8, '开关指示'), zh(12.9, 24.8, '电源指示')],
      pins:[{side:'bottom', c:7, labels:['A0','D0','GND','VCC']}],
      back:{parts:[...joints('Soldaduras del optointerruptor', [[1.9, 2.6], [1.9, 5], [11.4, 2.5], [11.4, 4.9]], {line2:'Círculos Ø 1,7 mm (pin 1 cuadrado)'}),
        {t:'label', x:9.6, y:15, s:'MH-Sensor-Series', rot:-90, size:1.4}]}}]},
    ky024:{view:'Frente', boards:[{w:31, h:15.5, c:'red', notch:{side:'right', a0:4.6, a1:11.8, d:4.4}, anchor:[25.5, 15.1],
      parts:[{t:'pot', x:16.3, y:3.5, w:9.5, h:6, name:'Potenciómetro multivuelta'}, {t:'hole', x:8, y:7.9, d:3, ring:5.4}, {t:'ic', x:17.2, y:12.4, w:4.2, h:3.8, legs:'lr', name:LM393},
        {t:'led', x:9.1, y:2.5}, {t:'led', x:10.4, y:14.2}, {t:'smd', x:6.3, y:2.6}, {t:'smd', x:6.2, y:14.2}, {t:'smd', x:23.3, y:1.8}, {t:'smd', x:23.3, y:4}, {t:'smd', x:24, y:11.2}, {t:'smd', x:24, y:13.4},
        ...pads([[28.8, 1.7], [28.9, 14]], {d:.8, ring:1.7}),
        {t:'to92', x:27.9, y:8.2, w:3.2, h:4, name:'Sensor Hall lineal 49E (TO-92)'}],
      pins:[{side:'left', c:8, labels:['AO','G','+','DO']}],
      back:{anchor:[.4, 13.5], parts:[...joints(POT, [[12.8, 3.1], [15.1, 3.1], [17.4, 3.1]]), ...joints('Soldaduras del sensor Hall', [[5.8, 6.5], [5.8, 9.5], [5.8, 14.2]]),
        {t:'opp', x:3.1, y:8.2, w:3.2, h:4, anchor:[2, 10.2], name:'Sensor Hall 49E (cara opuesta)', mat:'Resina epóxica'}]}}]},
    hcsr04:{view:'Frente', boards:[{w:45, h:20, c:'teal', anchor:[.4, 10],
      parts:[{t:'hole', x:1.6, y:1.6, d:1.8, ring:2.6}, {t:'hole', x:43.4, y:1.6, d:1.8, ring:2.6}, {t:'hole', x:1.6, y:18.4, d:1.8, ring:2.6}, {t:'hole', x:43.4, y:18.4, d:1.8, ring:2.6},
        {t:'trans', x:9.5, y:10.5, d:16, name:'Transductor emisor (T)'}, {t:'trans', x:35.5, y:10.5, d:16, name:'Transductor receptor (R)'}, {t:'xtal', x:22.5, y:16.2, w:10, h:3.6}],
      pins:[{side:'top', c:22.5, labels:['GND','ECHO','TRIG','VCC']}],
      back:{anchor:[.4, 17.4], parts:[{t:'ic', x:3.3, y:10.1, w:3.9, h:9.9, legs:'lr', n:8, name:'Circuito integrado U3 (SOIC-16)'},
        {t:'ic', x:23, y:9.9, w:9.9, h:3.9, legs:'tb', n:8, name:'Circuito integrado U2 (SOIC-16)'}, {t:'ic', x:40.4, y:10, w:8.7, h:3.9, legs:'tb', n:7, name:'Amplificador LM324, U1 (SOIC-14)'},
        ...[5, 6.4, 7.9, 9.4, 10.8, 12.3, 13.7, 15.2].map(y => ({t:'smd', x:30.6, y, ...SMD06, name:'Resistencias SMD R1 a R8 (0603)'})),
        {t:'smd', x:15.8, y:5, ...SMD06, name:'Condensadores SMD C1 y C2 (0603)'}, {t:'smd', x:15.6, y:15.4, ...SMD06, name:'Condensadores SMD C1 y C2 (0603)'},
        {t:'fp', x:15.2, y:9.4, w:2, h:.8, name:'Huellas R4 y R5 sin componente', line2:'2 pares de pads · 2 × 0,8 mm', mat:'Sin soldar: modo estándar Trig/Echo'}, {t:'fp', x:15.2, y:11, w:2, h:.8, name:'Huellas R4 y R5 sin componente', line2:'2 pares de pads · 2 × 0,8 mm', mat:'Sin soldar: modo estándar Trig/Echo'},
        ...joints('Soldaduras de los transductores', [[9.4, 4.4], [9.4, 15.6], [35.6, 4.8], [35.6, 15.4]], {d:2}), ...joints('Soldaduras del cristal', [[20, 17.3], [25, 17.3]]),
        ...[[13.4, 7.4, ['R5/UART', 'R4/IIC']], [13.6, 12, ['Trig/Rx/SCL', 'Echo/Tx/SDA']], [12, 17.4, 'R4+R5/1-WIRE']].map(([x, y, s]) => ({t:'label', x, y, s, rot:180, size:1.1,
          name:'Serigrafía de modos de interfaz', line2:'R4: I²C · R5: UART · R4+R5: 1-Wire (texto invertido)'})),
        {t:'label', x:7.4, y:2, s:'2020', rot:180, size:1.6, name:'Serigrafía «2020» (revisión de la placa)'}]}}]},
    sw420:{view:'Frente', boards:[{w:15, h:30, c:'blue',
      parts:[{t:'hole', x:7.5, y:6.7, d:2.6}, {t:'led', x:2.8, y:6.6, v:1}, {t:'led', x:12.2, y:6.6, v:1}, {t:'smd', x:3.8, y:10.8}, {t:'smd', x:10.6, y:10.8},
        {t:'pot', x:4.4, y:15.1, w:6.4}, {t:'ic', x:11, y:15.3, legs:'tb', name:LM393},
        {t:'smd', x:3.8, y:22.5, v:1}, {t:'smd', x:6.5, y:22.5, v:1}, {t:'smd', x:9.2, y:22.5, v:1}, {t:'smd', x:11.8, y:22.5, v:1},
        {t:'hole', x:2.4, y:27.2, d:1.6, ring:2.6, name:'Pad pasante de una pata del interruptor'},
        {t:'cyl', x:8.8, y:29.2, w:10, h:6.2, color:'#3f7fc6', name:'Interruptor de vibración SW-420', mat:'Cápsula plástica con contactos metálicos'}],
      pins:[{side:'top', c:7.5, labels:['VCC','GND','DO']}],
      back:{parts:[...joints(POT, [[10.3, 12.6], [7.6, 14.9], [10.3, 17.4]]), ...joints('Soldaduras del interruptor SW-420', [[1.6, 26.9], [12.6, 27.2]]),
        ...joints('Pads pasantes soldados', [[5.2, 26.9], [7.9, 26.9]]),
        {t:'opp', x:6.2, y:29.2, w:10, h:6.2, anchor:[3, 31.5], name:'Interruptor SW-420 (cara opuesta)', mat:'Cápsula plástica'}]}}]},
    tcrt5000:{view:'Frente (componentes)', view2:'Reverso (sensor)', boards:[{w:15.5, h:32, c:'teal',
      parts:[{t:'smd', x:2.6, y:9.6, v:1}, {t:'smd', x:5.2, y:9.6, v:1}, {t:'smd', x:7.8, y:9.6, v:1}, {t:'smd', x:10.4, y:9.6, v:1}, {t:'smd', x:13, y:9.6, v:1},
        {t:'ic', x:4.4, y:16.6, legs:'tb', name:LM393}, {t:'pot', x:11.3, y:16.6, w:6.4}, {t:'smd', x:6.1, y:21.8},
        {t:'led', x:2.8, y:25.2, v:1}, {t:'led', x:12.7, y:25.2, v:1}, {t:'hole', x:7.75, y:25, d:3}, zh(1.1, 25, '开关指示'), zh(14.4, 25, '电源指示'),
        ...joints('Soldaduras del TCRT5000', [[4.4, 3], [4.4, 5.5], [10, 2.8], [10, 5.3]]),
        {t:'opp', x:7.75, y:3.2, w:10.2, h:5.8, anchor:[2.65, 1.2], name:'Sensor TCRT5000 (cara opuesta)', mat:'Plástico con LED IR y fototransistor'}],
      pins:[{side:'bottom', c:7.75, labels:['A0','D0','GND','VCC']}],
      back:{parts:[{t:'tcrt', x:7.75, y:3.2, w:10.2, h:5.8}, ...joints(POT, [[3.8, 13.2], [6.2, 16], [3.8, 18.8]]),
        {t:'label', x:10, y:16.5, s:'MH-Sensor-Series', rot:-90, size:1.4}]}}]},
    ky037:{view:'Frente', boards:[{w:14, h:34, c:'red', notch:{side:'bottom', a0:3.2, a1:10.8, d:5},
      parts:[{t:'hole', x:7, y:7.8, d:3, ring:5.4}, {t:'pot', x:10.4, y:15.8, w:5, h:9.6, name:'Potenciómetro multivuelta'}, {t:'ic', x:3.2, y:17, legs:'tb', name:LM393},
        {t:'smd', x:1.6, y:5.6, v:1}, {t:'smd', x:12.4, y:5.6, v:1}, {t:'smd', x:1.6, y:10, v:1}, {t:'smd', x:12.4, y:10, v:1}, {t:'smd', x:1.6, y:22.4, v:1}, {t:'smd', x:12.4, y:22.4, v:1},
        ...[1.1, 3.3, 10.7, 12.9].map(x => ({t:'smd', x, y:24.6, v:1})),
        ...pads([[1.6, 31.6], [12.4, 31.6]], {d:.8, ring:1.7}), {t:'mic', x:7, y:30, d:9.7}],
      pins:[{side:'top', c:7, labels:['DO','+','G','AO']}],
      back:{parts:[...joints(POT, [[3.5, 14.3], [3.5, 16.8], [3.3, 19.3]]), ...joints('Soldaduras del micrófono', [[5.6, 27.1], [8, 27.1]]),
        {t:'sticker', x:10, y:17, w:7.2, h:8.6},
        {t:'opp', shape:'circle', x:7, y:30, d:9.7, anchor:[7, 33.6], name:'Micrófono electret (cara opuesta)', mat:'Cápsula de aluminio'}]}}]},
    ky018:{view:'Frente', boards:[{w:15, h:18.5, c:'black',
      parts:[{t:'hole', x:1.6, y:4.4, d:2.4, ring:3.2}, {t:'hole', x:13.3, y:4.4, d:2.4, ring:3.2},
        ...pads([[3.6, 1.4], [10.8, 1.4], [5.2, 4], [9.8, 4], [3.6, 7.5], [11.8, 7.5], [5.4, 10.8], [9.8, 10.6], [4, 13.3], [11.6, 13]], {d:.8, ring:2.2, name:'Pad pasante estañado sin usar'}),
        {t:'ldr', x:7.5, y:6.8, d:5}, {t:'smd', x:9, y:12.8, name:'Resistencia SMD de 10 kΩ'}],
      pins:[{side:'bottom', c:7.5, labels:['−','(+)','S']}],
      back:{parts:[...joints('Soldaduras de la fotorresistencia', [[5.7, 7.4], [9.3, 7.4]], {d:2}), {t:'fp', x:6.8, y:12.8, w:3.2, h:1.4, name:'Huella SMD R1 sin componente'},
        {t:'label', x:1.5, y:13.8, s:'R1', rot:-90, size:1.4},
        {t:'opp', shape:'circle', x:7.5, y:6.8, d:5, anchor:[7.5, 4.3], name:'Fotorresistencia LDR (cara opuesta)', mat:'Sulfuro de cadmio sobre cerámica'}]}}]},
    obstaculos:{view:'Frente', boards:[{w:13.5, h:25.5, c:'lblue',
      parts:[{t:'irled', x:3.8, y:-3, d:5}, {t:'irled', x:9.7, y:-3, d:5, dark:1, name:'Receptor IR de 5 mm', mat:'Resina epóxica oscura'},
        ...[1.1, 3.4, 6.2, 8.6, 11.3].map(x => ({t:'smd', x, y:5.6, v:1})),
        {t:'ic', x:3.2, y:11.6, legs:'tb', name:LM393}, {t:'pot', x:9.6, y:11.2, w:6.4}, {t:'smd', x:3.9, y:15.9}, {t:'smd', x:10.1, y:15.9},
        {t:'led', x:2.8, y:19.4, v:1}, {t:'led', x:10.7, y:19.4, v:1}, {t:'hole', x:6.75, y:19.4, d:3}, zh(1.1, 19.2, '输出指示'), zh(12.4, 19.2, '电源指示')],
      pins:[{side:'bottom', c:6.75, labels:['OUT','GND','VCC']}],
      back:{parts:[...joints('Soldaduras de los LED IR', [[1.2, 1.8], [3.8, 1.8], [8.3, 1.7], [10.9, 1.7]]), ...joints(POT, [[3.6, 10.8], [6.2, 13.2], [3.8, 15.4]]),
        {t:'opp', x:9.7, y:-3, w:5, h:7, anchor:[9.7, -6.2], name:'LED emisor y receptor IR (cara opuesta)', mat:'Resina epóxica'}, {t:'opp', x:3.8, y:-3, w:5, h:7, anchor:[3.8, -6.2], name:'LED emisor y receptor IR (cara opuesta)', mat:'Resina epóxica'}]}}]},
    lluvia:{view:'Frente', note:'La comparadora no muestra la serigrafía de sus pines en la foto; suelen ser AO, DO, GND y VCC: confírmalo en tu placa.',
      boards:[
      {title:'Placa sensora MH-RD', w:40, h:54, c:'black', anchor:[.4, 30],
        parts:[{t:'trace', kind:'comb', x0:4.5, x1:35.5, y0:7, y1:49, n:15, name:'Pistas sensoras entrelazadas', mat:'Cobre expuesto'},
          {t:'hole', x:2.6, y:2.6, d:2.8}, {t:'hole', x:37.4, y:2.6, d:2.8}, {t:'hole', x:2.6, y:51.4, d:2.8}, {t:'hole', x:37.4, y:51.4, d:2.8},
          ...[[12.5, 3.4, 'DSK', 1.8], [29.5, 4, 'MH-RD', 2.2], [20, 52, 'Raindrops module', 2]].map(([x, y, s, size]) => ({t:'label', x, y, s, size,
            name:'Serigrafía de identificación', line2:'Textos «DSK», «MH-RD» y «Raindrops module»'}))],
        pins:[{side:'top', c:20, labels:['','']}],
        back:{anchor:[.4, 30], parts:[]}},
      {title:'Comparador', w:16, h:30, c:'teal',
        parts:[...pads([[3.2, 1.4], [12.8, 1.4]], {d:.8, ring:1.7}), {t:'hole', x:8, y:8, d:3.4}, {t:'led', x:3, y:6.8}, {t:'led', x:13, y:6.8}, zh(1.1, 7.2, '电源指示'), zh(14.9, 7.2, '开关指示'),
          {t:'smd', x:3.2, y:10}, {t:'smd', x:12.8, y:10}, {t:'pot', x:5, y:14.8, w:6.4}, {t:'ic', x:11.8, y:15.8, legs:'tb', name:LM393},
          {t:'smd', x:3, y:23.6, v:1, w:2.4, h:1.4}, {t:'smd', x:6.4, y:23.6, v:1}, {t:'smd', x:9.6, y:23.6, v:1}, {t:'smd', x:13, y:23.6, v:1, w:2.4, h:1.4}],
        pins:[{side:'top', c:8, at:3.6, labels:['','','','']}, {side:'bottom', c:8, labels:['','']}],
        back:{parts:[...joints(POT, [[8.9, 16.3], [13.7, 16.3], [11.4, 18.6]])]}}]},
    inclinacion:{view:'Frente', boards:[{w:14.5, h:32, c:'blue',
      parts:[{t:'hole', x:7.25, y:6.6, d:2.6}, {t:'led', x:2.8, y:6.6, v:1}, {t:'led', x:11.7, y:6.6, v:1}, {t:'smd', x:3.8, y:10.2}, {t:'smd', x:10.7, y:10.2},
        {t:'pot', x:4.3, y:14.6, w:6}, {t:'ic', x:10.9, y:14.8, legs:'tb', name:LM393},
        {t:'smd', x:3.7, y:21, v:1}, {t:'smd', x:6.4, y:21, v:1}, {t:'smd', x:9.1, y:21, v:1}, {t:'smd', x:11.8, y:21, v:1},
        {t:'hole', x:2.4, y:29.2, d:1.6, ring:2.6, name:'Agujero metalizado'}, {t:'hole', x:12.1, y:29.2, d:1.6, ring:2.6, name:'Agujero metalizado'},
        {t:'cyl', x:6.6, y:38.5, w:5.5, h:18, color:'#d8b65c', name:'Interruptor de bola', mat:'Cápsula metálica con bola de acero'}],
      pins:[{side:'top', c:7.25, labels:['VCC','GND','DO']}],
      back:{parts:[...joints(POT, [[10.7, 13.1], [8.3, 15.7], [11.2, 18]]), ...joints('Soldaduras del interruptor de bola', [[7.1, 29.7], [9.6, 29.7]]),
        {t:'opp', x:7.9, y:38.5, w:5.5, h:18, anchor:[7.9, 47.5], name:'Interruptor de bola (cara opuesta)', mat:'Cápsula metálica'}]}}]},
    ky022:{view:'Frente', boards:[{w:15, h:18.5, c:'black',
      parts:[...pads([[5.4, 7, 1], [7.8, 7], [10.3, 7]], {line2:'Círculos Ø 2 mm (uno cuadrado), agujero Ø 0,9 mm'}),
        {t:'irrx', x:6.2, y:11.4, w:7.4, h:5.6}, {t:'smd', x:12.4, y:7.6, v:1}, {t:'led', x:12.4, y:11.6, v:1}, {t:'hole', x:2.4, y:16.2, d:2.8}, {t:'hole', x:12.6, y:16.2, d:2.8}],
      pins:[{side:'top', c:7.5, labels:['S','(+)','−']}],
      back:{parts:[...pads([[4.8, 13.2], [7.3, 13.2], [9.7, 13.2, 1]], {line2:'Círculos Ø 2 mm (uno cuadrado), agujero Ø 0,9 mm'}),
        ...joints('Soldaduras del receptor IR', [[4.7, 10.3], [7.2, 10.3], [9.6, 10.3]]),
        {t:'blocks', rects:[[2.8, 4, 8.2, 1], [4, 11.4, 7.4, .7], [11.8, 4.4, 2, 7]], anchor:[12.8, 5]},
        {t:'label', x:2, y:9, s:'QC', size:1.6, name:'Serigrafía «QC» (control de calidad)'},
        {t:'opp', x:8.8, y:11.4, w:7.4, h:5.6, anchor:[12.5, 13.4], name:'Receptor IR VS1838B (cara opuesta)', mat:'Resina con blindaje de acero'}]}}]},
    ky003:{view:'Frente', boards:[{w:15, h:18.5, c:'black',
      parts:[...pads([6.8, 10.4, 13.3].flatMap(y => [[4.9, y, 1], [7.3, y], [9.7, y]]), {line2:'Círculos Ø 2 mm (uno cuadrado por fila), agujero Ø 0,9 mm'}),
        {t:'smd', x:12.2, y:6, v:1}, {t:'led', x:12.4, y:10.6, v:1}, {t:'hole', x:2.4, y:16.2, d:2.8}, {t:'hole', x:12.6, y:16.2, d:2.8},
        {t:'to92', x:7.5, y:21, w:4, h:3, name:'Sensor Hall A3144 (TO-92)'}],
      pins:[{side:'top', c:7.5, labels:['S','(+)','−']}],
      back:{parts:[...joints('Soldaduras del sensor Hall', [[10.1, 10.4], [7.7, 10.4], [5.3, 10.4]]),
        {t:'blocks', rects:[[3.8, 3.8, 8, 1], [12.4, 4, 2, 6.4], [4.8, 11.6, 7.4, .9]], anchor:[13.4, 5]},
        {t:'label', x:2.6, y:9, s:'QC', size:1.6, name:'Serigrafía «QC» (control de calidad)'},
        {t:'opp', x:7.5, y:21, w:4, h:3, anchor:[9.5, 21], name:'Sensor Hall A3144 (cara opuesta)', mat:'Resina epóxica'}]}}]},
  };

  // ---------- Dibujo ----------
  const SHAPE = {fork:'Polígono de 10 lados', water:'Polígono de 12 lados'};
  function outline(b) {
    const w = b.w, h = b.h, a = `fill="${MASK[b.c]}" ${LW}`;
    let s;
    if (b.shape === 'fork') {
      const t = b.tine, k = 3;
      s = `<path d="M${w} 0 H${k} L0 ${n2(t / 2)} L${k} ${t} H${b.base} V${n2(h - t)} H${k} L0 ${n2(h - t / 2)} L${k} ${h} H${w} Z" ${a}/>`;
    } else if (b.shape === 'water') s = `<path d="M0 0 H${w} V5 L${n2(w - 3.6)} 7 V14 L${w} 17.5 V${h} H0 V17.5 L3.6 14 V7 L0 5 Z" ${a}/>`;
    else if (b.notch) {
      const {side, a0, a1, d} = b.notch;
      s = `<path d="${{right:`M0 0 H${w} V${a0} H${n2(w - d)} V${a1} H${w} V${h} H0 Z`, bottom:`M0 0 H${w} V${h} H${a1} V${n2(h - d)} H${a0} V${h} H0 Z`}[side]}" ${a}/>`;
    } else return R(0, 0, w, h, MASK[b.c], LW + ' rx=".6"');
    return b.mirror ? `<g transform="matrix(-1 0 0 1 ${w} 0)">${s}</g>` : s;
  }

  function header(b, pin, grow) {
    const n = pin.labels.length, P = 2.54, len = pin.perp ? 0 : 6, half = n * P / 2, c = pin.c, side = pin.side, at = pin.at || 1.25, B = b.face === 'B';
    let s = '';
    if (!B) s = side === 'top' || side === 'bottom'
      ? R(c - half, side === 'top' ? at - 1.25 : b.h - at - 1.25, n * P, 2.5, '#1d1f21', LW)
      : R(side === 'left' ? at - 1.25 : b.w - at - 1.25, c - half, 2.5, n * P, '#1d1f21', LW);
    const pad = (x, y) => B ? joint(x, y) : R(x - .45, y - .45, .9, .9, METAL);
    pin.labels.forEach((lab, i) => {
      const o = c - half + P * (i + .5), lt = lab.length * .95, ta = 'font-size="1.55"';
      if (side === 'top') {
        if (len) s += R(o - .32, -len, .64, len + at, METAL, LW);
        s += pad(o, at);
        if (lab) s += T(o + .55, -len - 1, lab, `${ta} transform="rotate(-90 ${n2(o + .55)} ${n2(-len - 1)})"`);
        grow(o - 1, -len - 1 - lt, o + 1, 0);
      } else if (side === 'bottom') {
        if (len) s += R(o - .32, b.h - at, .64, len + at, METAL, LW);
        s += pad(o, b.h - at);
        if (lab) s += T(o + .55, b.h + len + 1, lab, `${ta} text-anchor="end" transform="rotate(-90 ${n2(o + .55)} ${n2(b.h + len + 1)})"`);
        grow(o - 1, b.h, o + 1, b.h + len + 1 + lt);
      } else if (side === 'left') {
        if (len) s += R(-len, o - .32, len + at, .64, METAL, LW);
        s += pad(at, o);
        if (lab) s += T(-len - 1, o + .55, lab, `${ta} text-anchor="end"`);
        grow(-len - 1 - lt, o - 1, 0, o + 1);
      } else {
        if (len) s += R(b.w - at, o - .32, len + at, .64, METAL, LW);
        s += pad(b.w - at, o);
        if (lab) s += T(b.w + len + 1, o + .55, lab, ta);
        grow(b.w, o - 1, b.w + len + 1 + lt, o + 1);
      }
    });
    return s;
  }

  // Cara B: la placa volteada sobre su eje vertical. Se reflejan el contorno, los agujeros, las vías y los
  // pines (las filas de arriba y abajo invierten su orden); se agregan los elementos propios del reverso.
  function flip(b) {
    const mx = x => n2(b.w - x), back = b.back || {}, horiz = s => s === 'top' || s === 'bottom';
    const thru = (b.parts || []).filter(p => p.t === 'hole' || p.t === 'via')
      .map(p => p.t === 'via' ? {...p, pts:p.pts.map(([x, y]) => [mx(x), y]), anchor:p.anchor && [mx(p.anchor[0]), p.anchor[1]]} : {...p, x:mx(p.x)});
    const pins = (b.pins || []).map(p => ({...p, side:{left:'right', right:'left'}[p.side] || p.side, c:horiz(p.side) ? mx(p.c) : p.c, labels:horiz(p.side) ? [...p.labels].reverse() : p.labels}));
    return {...b, face:'B', mirror:1, anchor:back.anchor, parts:[...thru, ...(back.parts || [])], pins};
  }

  const dimH = (x0, x1, yc) => L(x0, -1, x0, yc - 1.2, DIM) + L(x1, -1, x1, yc - 1.2, DIM) + L(x0 - 1.2, yc, x1 + 1.2, yc, DIM)
    + L(x0 - .9, yc + .9, x0 + .9, yc - .9, TICK) + L(x1 - .9, yc + .9, x1 + .9, yc - .9, TICK)
    + T((x0 + x1) / 2, yc - .9, mm(x1 - x0) + ' mm', 'font-size="1.8" text-anchor="middle"');
  const dimV = (y0, y1, xRef, xc) => L(xRef + 1, y0, xc + 1.2, y0, DIM) + L(xRef + 1, y1, xc + 1.2, y1, DIM) + L(xc, y0 - 1.2, xc, y1 + 1.2, DIM)
    + L(xc - .9, y0 + .9, xc + .9, y0 - .9, TICK) + L(xc - .9, y1 + .9, xc + .9, y1 - .9, TICK)
    + T(xc - .9, (y0 + y1) / 2, mm(y1 - y0) + ' mm', `font-size="1.8" text-anchor="middle" transform="rotate(-90 ${n2(xc - .9)} ${n2((y0 + y1) / 2)})"`);

  const pbox = p => {
    if (['trace', 'txt', 'zh', 'smd', 'led', 'label', 'blocks', 'via', 'joint', 'fp'].includes(p.t)) return null;
    const w = p.d || p.w || 3, h = p.t === 'irled' ? p.d * 1.4 : (p.d || p.h || w);
    return [p.x - w / 2 - .8, p.y - h / 2 - .8, p.x + w / 2 + .8, p.y + h / 2 + .8];
  };

  // Forma, medidas y material de una pieza.
  function describe(p, b) {
    if (p.t === 'zh') {
      const [py, es] = ZH[p.s];  // significado corto en la llamada
      return {name:`«${p.s}» · ${py}`, line2:`Significa: ${es}`, mat:`Serigrafía blanca · texto vertical ≈ ${mm(p.s.length * p.size)} × ${mm(p.size)} mm`, anchor:[p.x, p.y]};
    }
    const [name, mat] = INFO[p.t]; let shape = 'Rectángulo', dims, anchor = p.anchor || [p.x, p.y];
    switch (p.t) {
      case 'hole': shape = p.sq ? 'Cuadrado' : 'Círculo'; dims = `Ø ${mm(p.d || 3)} mm, ${p.sq ? 'pad' : 'anillo Ø'} ${mm(p.ring || (p.d || 3) + 1.2)}${p.sq ? ' × ' + mm(p.ring) : ''} mm${p.vias ? `, ${p.vias} vías en el anillo` : ''}`; break;
      case 'via': shape = `${p.pts.length} círculo${p.pts.length > 1 ? 's' : ''}`; dims = `Ø ${mm(p.ring || 1.1)} mm, agujero Ø ${mm(p.d || .5)} mm`; anchor = p.anchor || p.pts[0]; break;
      case 'joint': shape = p.sq ? 'Cuadrado' : 'Círculo'; dims = `Ø ${mm(p.d || 1.7)} mm`; break;
      case 'ldr': case 'trans': case 'mic': case 'cap': case 'pad': case 'ring': shape = p.t === 'ring' ? 'Circunferencia' : 'Círculo'; dims = `Ø ${mm(p.d)} mm`; break;
      case 'cu': if (p.d) { shape = 'Círculo'; dims = `Ø ${mm(p.d)} mm`; } else dims = `${mm(p.w)} × ${mm(p.h)} mm`; break;
      case 'opp': if (p.shape === 'circle') { shape = 'Círculo'; dims = `Ø ${mm(p.d)} mm`; } else dims = `${mm(p.w)} × ${mm(p.h)} mm`; break;
      case 'smd': case 'fp': {
        const w0 = p.w || (p.t === 'fp' ? 2.6 : 1.8), h0 = p.h || (p.t === 'fp' ? 1 : .9);
        dims = `${mm(Math.max(w0, h0))} × ${mm(Math.min(w0, h0))} mm`;
        if (p.t === 'fp') { shape = '2 pads rectangulares'; dims = 'huella de ' + dims; }
        break;
      }
      case 'led': dims = '2 × 1,2 mm'; break;
      case 'ic': dims = `${mm(p.w || 4)} × ${mm(p.h || 4.4)} mm (cuerpo)`; break;
      case 'pot': dims = `${mm(p.w || 6.4)} × ${mm(p.h || p.w || 6.4)} mm`; break;
      case 'cyl': case 'xtal': shape = 'Cápsula'; dims = `${mm(p.w)} × ${mm(p.h)} mm`; break;
      case 'irled': shape = 'Cápsula'; dims = `Ø ${mm(p.d)} × ${mm(p.d * 1.4)} mm`; break;
      case 'slot': shape = 'Polígono en U'; dims = `${mm(p.w)} × ${mm(p.h)} mm, ranura ${mm(p.gap)} mm`; break;
      case 'term': dims = `${mm(p.w)} × ${mm(p.h)} mm, ${p.n || 2} vías`; break;
      case 'lens': shape = 'Cuadrado con cúpula'; dims = `${mm(p.w)} × ${mm(p.w)} mm, cúpula Ø ${mm(p.d)} mm`; break;
      case 'blocks': shape = `${p.rects.length} rectángulos`; dims = p.rects.map(r => `${mm(r[2])} × ${mm(r[3])}`).join('; ') + ' mm'; anchor = p.anchor || [p.rects[0][0], p.rects[0][1]]; break;
      case 'label': {
        const lines = [].concat(p.s), k = p.size || 1.3, r = Math.abs(p.rot || 0) % 360;
        shape = r === 90 || r === 270 ? 'Texto vertical' : r === 180 ? 'Texto invertido' : 'Texto';
        dims = `≈ ${mm(Math.max(...lines.map(x => x.length)) * k * .62)} × ${mm(k * (1.2 * lines.length - .2))} mm`;
        return {name: p.name ? esc(p.name) : `Serigrafía «${esc(lines.join(' / '))}»`, line2: p.line2 ? esc(p.line2) : `${shape} · ${dims}`, mat: p.mat || mat, anchor};
      }
      case 'trace':
        if (p.kind === 'v') { shape = `${p.n} rectángulos`; dims = `0,7 × ${mm(p.y1 - p.y0)} mm c/u`; anchor = [p.x0, (p.y0 + p.y1) / 2]; }
        else if (p.kind === 'comb') { shape = `2 peines de ${p.n} dedos`; dims = `en ${mm(p.x1 - p.x0)} × ${mm(p.y1 - p.y0)} mm`; anchor = [p.x0 + .45, (p.y0 + p.y1) / 2]; }
        else { shape = '2 rectángulos'; dims = `${mm(b.base - 6)} × 1,8 mm c/u`; anchor = [4 + (b.base - 6) / 2, b.tine / 2]; }
        break;
      default: dims = `${mm(p.w)} × ${mm(p.h)} mm`;
    }
    return {name: p.name || name, line2: p.line2 || `${shape} · ${dims}`, mat: p.mat || mat, anchor};
  }

  // Llamadas numeradas a ambos lados del dibujo.
  function callouts(b, groups, bb) {
    const GAP = 7.4, cx = b.w / 2, left = [], right = [];
    groups.forEach(g => (g.anchor[0] < cx ? left : right).push(g));
    const balance = (a, z) => { while (a.length > z.length + 1) { a.sort((p, q) => Math.abs(p.anchor[0] - cx) - Math.abs(q.anchor[0] - cx)); z.push(a.shift()); } };
    balance(left, right); balance(right, left);
    const box = [...bb]; let lines = '', marks = '';
    const tw = (s, k) => [...s.replace(/&[a-z]+;/g, '_')].reduce((a, ch) => a + (ch.charCodeAt(0) > 0x2e80 ? 1.8 : 1) * k, 0);
    const width = g => Math.max(tw(g.name, .92) + (g.qty > 1 ? 3.6 : 0), tw(g.line2, .74), tw(g.mat, .74));
    [[left, -1], [right, 1]].forEach(([col, dir]) => {
      if (!col.length) return;
      col.sort((p, q) => p.anchor[1] - q.anchor[1]);
      let prev = -Infinity;
      col.forEach(g => { g.y = Math.max(g.anchor[1], prev + GAP); prev = g.y; });
      const over = prev - (Math.max(bb[3], b.h) - 1);
      if (over > 0) { const up = Math.min(over, col[0].y - (bb[1] + 2)); if (up > 0) col.forEach(g => { g.y -= up; }); }
      const bx = dir < 0 ? bb[0] - 5 : bb[2] + 5, tx = bx + dir * 2.6, anchor = dir < 0 ? 'text-anchor="end"' : '';
      col.forEach(g => {
        const [ax, ay] = g.anchor;
        lines += L(ax, ay, bx - dir * 1.6, g.y, 'stroke="#18201d" stroke-width=".13"');
        marks += C(ax, ay, .4, INK) + C(bx, g.y, 1.6, '#fff', 'stroke="#18201d" stroke-width=".2"') + T(bx, g.y + .55, g.no, 'font-size="1.55" text-anchor="middle"')
          + T(tx, g.y - 1.1, g.name + (g.qty > 1 ? ` <tspan font-weight="400" fill="#5f6a62">×${g.qty}</tspan>` : ''), `font-size="1.6" font-weight="700" ${anchor}`, INK, SANS)
          + T(tx, g.y + .8, g.line2, `font-size="1.35" ${anchor}`, '#3e4741', SANS)
          + (g.mat ? T(tx, g.y + 2.7, g.mat, `font-size="1.35" ${anchor}`, '#6f7a71', SANS) : '');
        if (dir < 0) box[0] = Math.min(box[0], tx - width(g) - 1); else box[2] = Math.max(box[2], tx + width(g) + 1);
        box[1] = Math.min(box[1], g.y - 3.2); box[3] = Math.max(box[3], g.y + 3.6);
      });
    });
    return {s: lines + marks, box};
  }

  function board(b, counter) {
    const bb = [0, 0, b.w, b.h], B = b.face === 'B';
    const grow = (x0, y0, x1, y1) => { bb[0] = Math.min(bb[0], x0); bb[1] = Math.min(bb[1], y0); bb[2] = Math.max(bb[2], x1); bb[3] = Math.max(bb[3], y1); };
    const parts = b.parts || [], pins = b.pins || [], sides = new Set(pins.map(p => p.side));
    const draw = p => { s += DRAW[p.t](p, b); const k = pbox(p); if (k) grow(...k); };
    let s = outline(b);
    parts.filter(p => p.t !== 'opp' && !p.top).forEach(draw);
    pins.forEach(pin => { s += header(b, pin, grow); });
    parts.filter(p => p.top).forEach(draw);
    parts.filter(p => p.t === 'opp').forEach(p => { s += DRAW.opp(p); grow(...pbox(p)); });
    const yc = bb[1] - 3.5, xc = bb[2] + 3.5;
    s += dimH(0, b.w, yc) + dimV(0, b.h, b.w, xc);
    bb[1] = yc - 2.6; bb[2] = xc + 1.4;

    // Elementos agrupados: placa, conectores y piezas.
    const groups = [], add = d => {
      const k = `${d.name}|${d.line2}|${d.mat}`, g = groups.find(x => x.k === k);
      if (g) g.qty++; else groups.push({...d, k, qty:1});
    };
    const boardAnchor = b.anchor || (!sides.has('left') ? [.4, b.h * .3] : !sides.has('right') ? [b.w - .4, b.h * .3] : [b.w / 2, b.h - .4]);
    const notchName = b.notch ? 'Polígono de 8 lados' : 'Rectángulo';
    add({name:'Placa de circuito impreso', line2:`${SHAPE[b.shape] || notchName} · ${mm(b.w)} × ${mm(b.h)} mm, espesor ≈ 1,6 mm`,
      mat:`FR-4 (fibra de vidrio y epoxi), cobre, máscara ${MASK_NAME[b.c]}`, anchor:boardAnchor});
    pins.forEach(pin => {
      const n = pin.labels.length, at = pin.at || 1.25, a = {top:[pin.c, at], bottom:[pin.c, b.h - at], left:[at, pin.c], right:[b.w - at, pin.c]}[pin.side];
      add(B ? {name:`Soldaduras del conector de ${n} pines`, line2:`${n} círculos Ø 1,7 mm · paso 2,54 mm`, mat:'Estaño sobre pad de cobre; pines de latón estañado', anchor:a}
        : {name:`Conector de ${n} pines${pin.perp ? ' (verticales)' : ''}`, line2:`Rectángulo · ${mm(n * 2.54)} × 2,5 mm, paso 2,54 mm`, mat:'Plástico PBT y pines de latón estañado', anchor:a});
    });
    parts.filter(p => p.t !== 'txt').forEach(p => add(describe(p, b)));
    groups.forEach(g => { g.no = ++counter.n; });

    const co = callouts(b, groups, bb);
    s += co.s;
    let top = co.box[1];
    if (b.title) { s += T(0, top - 1, b.title, 'font-size="2.2" font-weight="700"', INK, SANS); top -= 4.2; }
    return {s, box:[co.box[0] - 1, top, co.box[2] + 1, co.box[3] + 1]};
  }

  function svg(b, counter, label) {
    const g = board(b, counter), [x0, y0, x1, y1] = g.box;
    let W = x1 - x0, H = y1 - y0;
    const sy = H + 2.5, sx = n2(-x0 + b.w / 2 - 5);  // escala gráfica de 10 mm, centrada bajo la placa
    let s = `<g transform="translate(${n2(-x0)} ${n2(-y0)})">${g.s}</g>`
      + R(sx, sy, 5, 1, INK) + R(sx + 5, sy, 5, 1, '#fff') + R(sx, sy, 10, 1, 'none', LW)
      + T(sx, sy + 3.2, '0', 'font-size="1.6" text-anchor="middle"') + T(sx + 5, sy + 3.2, '5', 'font-size="1.6" text-anchor="middle"') + T(sx + 10, sy + 3.2, '10 mm', 'font-size="1.6" text-anchor="middle"') + T(sx + 5, sy + 5.6, 'Escala gráfica', 'font-size="1.3" text-anchor="middle"', '#6f7a71');
    H = sy + 6.6;
    const px = Math.round((W + 2) * PX);
    return {px, s:`<svg viewBox="-1 -1 ${n2(W + 2)} ${n2(H + 2)}" style="max-width:${px}px" aria-label="${label}"><title>${label}</title>${s}</svg>`};
  }
  const PX = 12;  // píxeles por mm: la misma escala en las dos caras

  // Una cara: sus planos apilados; su ancho base es el del plano más ancho, para que las dos caras se
  // pongan lado a lado solo si caben a escala completa.
  function face(boards, counter, tag, title) {
    const g = boards.map(b => svg(b.b, counter, b.label));
    return `<section class="plano-cara" style="flex-basis:${Math.max(...g.map(x => x.px))}px"><h4 class="plano-cara-tit">${tag} ${title}</h4>`
      + `<div class="plano-lienzo">${g.map(x => x.s).join('')}</div></section>`;
  }

  return {
    specs: SPECS, flip,
    zh: id => SPECS[id].boards.flatMap(b => (b.parts || []).filter(p => p.t === 'zh').map(p => ({s:p.s, py:ZH[p.s][0], es:ZH[p.s][2], where:(b.title ? b.title + ': ' : '') + (p.where || (p.x < b.w / 2 ? 'junto al LED izquierdo' : 'junto al LED derecho'))}))),
    html(id, name) {
      const P = SPECS[id], notes = [];
      if (P.boards.some(x => (x.pins || []).some(p => p.labels.includes('(+)')))) notes.push('(+): pin sin serigrafía; en estos módulos suele ser la alimentación.');
      if (P.note) notes.push(P.note);
      P.boards.forEach(b => { if (b.back && b.back.note) notes.push(b.back.note); });
      const counter = {n:0}, label = (b, cara) => `Plano de ${name}${b.title ? ', ' + b.title : ''}, ${cara}: placa de ${mm(b.w)} × ${mm(b.h)} mm`;
      return '<div class="plano-caras">'
        + face(P.boards.map(b => ({b, label:label(b, 'cara A')})), counter, '<b>Cara A</b>', P.view)
        + face(P.boards.map(b => ({b:flip(b), label:label(b, 'cara B')})), counter, '<b>Cara B</b>', `${P.view2 || 'Reverso'} <span>· volteada sobre su eje vertical</span>`) + '</div>'
        + '<figcaption>Plano a escala de ambas caras · cara A: orientada como su fotografía · cara B: la placa volteada sobre su eje vertical, por eso lo que está a la izquierda en A aparece a la derecha en B · medidas en mm, aprox. · cada número identifica un elemento: forma, medidas y material · línea discontinua: elemento de la otra cara · textos en chino traducidos en su llamada</figcaption>'
        + (notes.length ? `<p class="plano-nota">${notes.join(' ')}</p>` : '');
    },
  };
})();
