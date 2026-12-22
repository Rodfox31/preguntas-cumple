/* =========================================================
   JUEGOS DEL CUMPLE — configuración
   ========================================================= */
'use strict';

// ✏️ Título que se ve en la TV y en los celulares (el maestro puede cambiarlo en vivo).
const TITULO = '¡Juegos del Cumple!';

// Sala única: la TV, los celulares y el maestro usan siempre esta.
// Son 4 números porque así lo piden las reglas de Firebase (database.rules.json).
const SALA = '0001';

// Máximo de jugadores: 20 invitados y un margen por si alguien entra dos veces.
// Las pantallas de la TV están preparadas para 30 como mucho.
const MAX_JUGADORES = 30;

/* ---------------------------------------------------------
   ✏️ LOS TRES JUEGOS
   --------------------------------------------------------- */

const ORDEN_JUEGOS = ['trivia', 'carrera', 'ruleta'];

const JUEGOS = {
  trivia: {
    nombre: 'Trivia',
    emoji: '🧠',
    descripcion: 'Preguntas contra reloj',
    pasos: ['Lee la pregunta en la tele', 'Toca el color de la respuesta', 'Más rápido = más puntos'],
  },
  carrera: {
    nombre: 'Carrera',
    emoji: '🏁',
    descripcion: 'Toques a toda velocidad',
    pasos: ['Espera la cuenta: 3, 2, 1…', 'Toca el botón lo más rápido posible', 'El primero en llegar suma más'],
  },
  ruleta: {
    nombre: 'Ruleta',
    emoji: '🎡',
    descripcion: 'Un giro, de 0 a 10 puntos',
    pasos: ['La tele anuncia el turno', 'Gira la ruleta desde el celular', 'Suma lo que salga'],
  },
};

// Avatares para quien no quiere subir una foto.
const AVATARES = ['🦊', '🐼', '🦁', '🐸', '🐵', '🦄', '🐙', '🐧', '🐯', '🐨', '🐶', '🐱', '🦖', '🐝', '🦉', '👽', '🤖', '👻', '🎃', '🤠'];

// ✏️ Valores iniciales; el maestro los puede cambiar desde su pantalla.
const AJUSTES_INICIALES = {
  nivel: 'simple', // nivel de la trivia (ver NIVELES)
  preguntas: 50, // preguntas por partida de trivia (se eligen al azar)
  meta: 100,     // toques para llegar a la meta en la carrera
  giros: 1,      // giros por jugador en la ruleta
};

// Carrera: el primero suma puntosPrimero y el último 1; quien no toca, 0.
const CARRERA = { segundosMaximo: 40, puntosPrimero: 10 };

// Ruleta: segundos para girar antes de perder el turno (vuelve al final de la fila una vez).
const RULETA = { segundosTurno: 30, segundosResultado: 6 };

/*
  ✏️ Tajadas de la ruleta: todas del mismo tamaño. "cantidad" es cuántas veces
  aparece cada número (más tajadas = más chances).
  festejo: 'triste' | 'normal' | 'jackpot'
*/
const SECTORES = [
  { puntos: 0, cantidad: 3, color: '#7B2FF7', festejo: 'triste', descripcion: 'Esta vez no hay puntos.' },
  { puntos: 1, cantidad: 3, color: '#FF2D87', festejo: 'normal', descripcion: 'Algo es algo.' },
  { puntos: 2, cantidad: 3, color: '#C13BF0', festejo: 'normal', descripcion: 'Poquito, pero cuenta.' },
  { puntos: 3, cantidad: 3, color: '#12B76A', festejo: 'normal', descripcion: 'Suma, y suma bien.' },
  { puntos: 4, cantidad: 2, color: '#00A6E8', festejo: 'normal', descripcion: 'Ni mucho ni poco.' },
  { puntos: 5, cantidad: 2, color: '#00B3A4', festejo: 'normal', descripcion: '¡Mitad de tabla, nada mal!' },
  { puntos: 6, cantidad: 2, color: '#7CB800', festejo: 'normal', descripcion: '¡Muy buena tirada!' },
  { puntos: 7, cantidad: 2, color: '#E3243B', festejo: 'normal', descripcion: '¡El número de la suerte!' },
  { puntos: 8, cantidad: 2, color: '#FF7B00', festejo: 'normal', descripcion: '¡Una tirada de lujo!' },
  { puntos: 9, cantidad: 1, color: '#2B50FF', festejo: 'normal', descripcion: '¡Casi el máximo!' },
  { puntos: 10, cantidad: 1, color: '#FFB800', festejo: 'jackpot', descripcion: '¡El premio mayor de la noche!' },
];

/* ---------------------------------------------------------
   Trivia
   --------------------------------------------------------- */

// ✏️ Niveles de dificultad. "tiempo": segundos para responder cada pregunta.
const NIVELES = {
  simple: { nombre: 'Simple', tiempo: 20 },
  intermedio: { nombre: 'Intermedio', tiempo: 25 },
};

/*
  ✏️ Escala de la trivia. Cada pregunta depende de dos cosas:
  - si la respuesta es correcta: incorrecta o sin responder, 0;
  - la velocidad: de "alInstante" a "alFinal" (en el último segundo), bajando
    parejo con el tiempo que tarda. Entre dos aciertos suma más el más rápido.
*/
const ESCALA_TRIVIA = { alInstante: 1000, alFinal: 500 };

/*
  ✏️ Los puntos de la partida se dividen por este número al pasar al ranking,
  con dos decimales para no perder la diferencia de velocidad.
  Con 1000: 4.900 → 4,9 y 4.630 → 4,63. El máximo es un punto por pregunta:
  50 con 50 preguntas. Para que el máximo con 50 preguntas sea 10, usar 5000.
*/
const PUNTOS_TRIVIA_POR_PUNTO = 1000;

/*
  ✏️ PEGÁ ACÁ LA CONFIGURACIÓN DE TU PROYECTO DE FIREBASE
  (ver guia_firebase.md, paso 4). Firebase te da un bloque igual a este:
  copiá los valores y reemplazá los "PEGAR_AQUI".
  Estas claves NO son secretas: identifican tu proyecto, y lo que protege
  los datos son las reglas de seguridad (database.rules.json).
*/
const firebaseConfig = {
  apiKey: 'AIzaSyDkkKBUIJxPnQtRXj8Xtz-cwLia4XhBVbM',
  authDomain: 'trivia-cumple-d0aa9.firebaseapp.com',
  databaseURL: 'https://trivia-cumple-d0aa9-default-rtdb.firebaseio.com',
  projectId: 'trivia-cumple-d0aa9',
  storageBucket: 'trivia-cumple-d0aa9.firebasestorage.app',
  messagingSenderId: '675926581432',
  appId: '1:675926581432:web:f3eeaddc3d0d4920edd44d',
};

// Dirección publicada. Si la TV se abre en local (localhost o el archivo),
// el QR igual manda a los celulares acá, porque no pueden abrir la compu.
const URL_PUBLICA = 'https://rodfox31.github.io/preguntas-cumple/';
