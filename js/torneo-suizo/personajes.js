/*
 * PERSONAJES del Mundo Gamer MG: la lista única que usan el torneo (torneo_suizo.html) y las pantallas de
 * selección de personaje de cada juego (ajedrez.html, fifa.html, mortal-kombat.html, blur.html).
 * Imágenes en img/personajes/PJ: pilotos/<id>.webp (cuerpo entero sobre su plataforma) y escudos/<id>.webp.
 * El color es el de la luz de su plataforma.
 * Para agregar uno: se pone la imagen en PJ, se corre tools/recortar_personajes.py y se añade aquí al final
 * (no cambie el orden: el torneo guarda a cada jugador por su posición en esta lista).
 */
const PJ_DIR = 'img/personajes/PJ/';
const PERSONAJES = [
  { id: 'aguila-roja', nombre: 'Águila roja',     color: '#ff3b3b' },
  { id: 'aguilas',     nombre: 'Águila bicéfala', color: '#ffc21a' },
  { id: 'caballo',     nombre: 'Caballo',         color: '#dfe3ec' },
  { id: 'cabra',       nombre: 'Cabra',           color: '#2fd35a' },
  { id: 'cobra',       nombre: 'Cobra',           color: '#b04dff' },
  { id: 'croc',        nombre: 'Cocodrilo',       color: '#7dff3a' },
  { id: 'dragon',      nombre: 'Dragón',          color: '#ff2440' },
  { id: 'leon',        nombre: 'León',            color: '#f0a91c' },
  { id: 'lobo',        nombre: 'Lobo',            color: '#c3c9d4' },
  { id: 'pulpo',       nombre: 'Pulpo',           color: '#ff8a1f' },
  { id: 'tiburon',     nombre: 'Tiburón',         color: '#2f7bff' },
  { id: 'toro',        nombre: 'Toro',            color: '#e6b422' }
];
