/* =========================================================
   JUEGOS DEL CUMPLE — código compartido por la TV, los celulares y el maestro
   Firebase, hora del servidor, jugadores, avatares y sonidos.

   Datos en Firebase (salas/<SALA>/…):
     host          { id, sesion, conectado }   la TV que manda
     estado        { juego, fase, partida, … } lo que se está mostrando
     jugadores     <id> → { nombre, apodo, avatar, foto, totales, conectado, … }
     fotos         <id> → imagen chica en base64 (aparte, para no enviarla a todos)
     participantes <id> → hora en que entró al juego abierto
     juegos        <juego> → { cerrado, jugadas }
     ajustes, tv   opciones que cambia el maestro
     ordenes       pedidos del maestro a la TV
     respuestas (trivia) · toques (carrera) · pedidoGiro (ruleta)
   ========================================================= */
'use strict';

const $ = (sel) => document.querySelector(sel);

/** Número aleatorio en [0, 1) con calidad criptográfica. */
function aleatorio() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 4294967296;
}

function idAleatorio(largo = 10) {
  const abc = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < largo; i++) s += abc[Math.floor(aleatorio() * abc.length)];
  return s;
}

/* ---------------------------------------------------------
   Firebase
   --------------------------------------------------------- */

/** true si en config.js ya se pegó la configuración real. */
function configuracionCompleta() {
  return (
    typeof firebaseConfig === 'object' &&
    /^https:\/\/\S+/.test(firebaseConfig.databaseURL || '') &&
    JSON.stringify(firebaseConfig).indexOf('PEGAR_AQUI') === -1
  );
}

/**
 * Conecta con Firebase y devuelve la base de datos (o null si falta configurar).
 * Para probar sin un proyecto real se puede usar el emulador oficial:
 * agregá ?emulador=127.0.0.1:9000 a la dirección.
 */
function conectarFirebase() {
  if (typeof firebase === 'undefined') return null;
  const emulador = new URLSearchParams(location.search).get('emulador');
  if (emulador) {
    const [host, puerto] = emulador.split(':');
    // El emulador aplica las reglas a la base "<proyecto>-default-rtdb"
    firebase.initializeApp({ projectId: 'demo-trivia', databaseURL: `http://${host}:${puerto}?ns=demo-trivia-default-rtdb` });
    const db = firebase.database();
    db.useEmulator(host, Number(puerto));
    return db;
  }
  if (!configuracionCompleta()) return null;
  firebase.initializeApp(firebaseConfig);
  return firebase.database();
}

/** Marca de tiempo que pone el servidor (igual para todos, no depende del reloj de cada aparato). */
const MARCA_SERVIDOR = () => firebase.database.ServerValue.TIMESTAMP;

/** Devuelve una función que da la hora del servidor de Firebase, en milisegundos. */
function relojServidor(db) {
  let diferencia = 0;
  db.ref('.info/serverTimeOffset').on('value', (s) => { diferencia = s.val() || 0; });
  return () => Date.now() + diferencia;
}

/** Lo que se agrega a los links para seguir usando el emulador (solo en pruebas). */
function parametroEmulador() {
  const emulador = new URLSearchParams(location.search).get('emulador');
  return emulador ? `?emulador=${encodeURIComponent(emulador)}` : '';
}

function esLocal() {
  return location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
}

/* ---------------------------------------------------------
   Jugadores, puntos y estado
   --------------------------------------------------------- */

/** Lista de jugadores válidos (con su id) a partir del nodo de Firebase. */
function listaDe(jugadores) {
  return Object.keys(jugadores || {})
    .filter((id) => jugadores[id] && typeof jugadores[id].nombre === 'string')
    .map((id) => Object.assign({}, jugadores[id], { id }));
}

/** El apodo es lo que se ve en todos lados; si no hay, el nombre. */
const comoSeLlama = (j) => (j && (j.apodo || j.nombre)) || '—';

/** Dos decimales: evita restos como 9,299999 al sumar. */
const redondear = (n) => Math.round((n || 0) * 100) / 100;
const puntosEn = (j, juego) => redondear(Number(j && j.totales && j.totales[juego]));
const totalDe = (j) => redondear(ORDEN_JUEGOS.reduce((suma, juego) => suma + puntosEn(j, juego), 0));

/** Agrega el puesto a una lista ya ordenada; con los mismos puntos se comparte. */
function conPuestos(lista, valor) {
  let puesto = 0;
  return lista.map((j, i) => {
    if (i === 0 || valor(j) !== valor(lista[i - 1])) puesto = i + 1;
    return Object.assign({}, j, { puesto });
  });
}

/** Ranking general: la suma de los tres juegos. */
function rankingGeneral(jugadores) {
  const lista = listaDe(jugadores).sort((a, b) => totalDe(b) - totalDe(a) || comoSeLlama(a).localeCompare(comoSeLlama(b)));
  return conPuestos(lista, totalDe);
}

const MEDALLAS = ['', '🥇', '🥈', '🥉'];

/** Identifica el momento exacto del juego: evita que un toque repetido avance dos veces. */
function claveDe(estado) {
  return ['juego', 'partida', 'fase', 'indice', 'giro']
    .map((campo) => (estado && estado[campo] !== undefined && estado[campo] !== null ? estado[campo] : ''))
    .join('|');
}

const COLORES_JUGADOR = ['#FF2D87', '#7B2FF7', '#00A6E8', '#12B76A', '#FF7B00', '#E3243B', '#00B3A4', '#C13BF0'];

function colorDe(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return COLORES_JUGADOR[h % COLORES_JUGADOR.length];
}

/** Círculo con la foto del jugador o, si no subió, su avatar. */
function crearAvatar(j, foto) {
  const marco = crear('span', 'avatar');
  marco.style.setProperty('--color', colorDe((j && j.id) || ''));
  if (typeof foto === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(foto)) {
    const img = document.createElement('img');
    img.alt = '';
    img.src = foto;
    marco.appendChild(img);
  } else {
    marco.textContent = AVATARES.indexOf(j && j.avatar) !== -1 ? j.avatar : AVATARES[0];
  }
  return marco;
}

/** Crea un elemento con clase y texto. */
function crear(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

/** Convierte los puntos de la trivia a la escala del ranking: 1.850 → 1,85. */
function puntosFinales(puntosTrivia) {
  return redondear((puntosTrivia || 0) / PUNTOS_TRIVIA_POR_PUNTO);
}

/** Puntos del ranking: 5 → "5", 4.63 → "4,63". */
const formatoPuntos = (n) => String(redondear(n)).replace('.', ',');
const textoPuntos = (n) => `${formatoPuntos(n)} ${n === 1 ? 'punto' : 'puntos'}`;
const formatoMiles = (n) => (n || 0).toLocaleString('es-AR');

/* ---------------------------------------------------------
   Formas y colores de las 4 respuestas (como en la TV)
   --------------------------------------------------------- */

const FORMAS = [
  { nombre: 'triángulo', clase: 'roja', svg: '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,10 94,88 6,88"/></svg>' },
  { nombre: 'rombo', clase: 'azul', svg: '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,4 96,50 50,96 4,50"/></svg>' },
  { nombre: 'círculo', clase: 'amarilla', svg: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/></svg>' },
  { nombre: 'cuadrado', clase: 'verde', svg: '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="9" y="9" width="82" height="82" rx="6"/></svg>' },
];

/** Crea el ícono de la forma (los SVG son fijos, no vienen de afuera). */
function iconoForma(indice) {
  const span = document.createElement('span');
  span.className = 'forma';
  span.innerHTML = FORMAS[indice].svg;
  return span;
}

/* ---------------------------------------------------------
   Varios
   --------------------------------------------------------- */

async function mantenerPantallaEncendida() {
  try {
    if ('wakeLock' in navigator && document.visibilityState === 'visible') {
      await navigator.wakeLock.request('screen');
    }
  } catch (e) { /* no soportado: no pasa nada */ }
}

/** Los navegadores viejos (algunas Smart TV) no devuelven una promesa: se ignora el resultado. */
function sinErrores(resultado) {
  if (resultado && typeof resultado.catch === 'function') resultado.catch(() => {});
}

function vibrar(patron) {
  if (navigator.vibrate) {
    try { navigator.vibrate(patron); } catch (e) { /* nada */ }
  }
}

/* ---------------------------------------------------------
   Sonido (Web Audio API, sin archivos externos)
   --------------------------------------------------------- */

function crearSonido({ volumen = 0.8, alCambiar = () => {} } = {}) {
  let ctx = null;
  let salida = null;
  let mudo = false;

  /** Crea o despierta el audio. Los navegadores exigen un toque, clic o tecla antes. */
  function activar() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      const compresor = ctx.createDynamicsCompressor();
      compresor.connect(ctx.destination);
      salida = ctx.createGain();
      salida.gain.value = volumen;
      salida.connect(compresor);
      ctx.addEventListener('statechange', () => alCambiar(activo()));
    }
    if (ctx.state === 'suspended') sinErrores(ctx.resume());
    alCambiar(activo());
  }

  const activo = () => !!ctx && ctx.state === 'running';
  const disponible = () => activo() && !mudo;

  function nota(frecuencia, inicio, duracion, { tipo = 'square', vol = 0.12, vibrato = 0, hasta = null, destino = salida } = {}) {
    const osc = ctx.createOscillator();
    osc.type = tipo;
    osc.frequency.setValueAtTime(frecuencia, inicio);
    if (hasta) osc.frequency.linearRampToValueAtTime(hasta, inicio + duracion);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, inicio);
    env.gain.exponentialRampToValueAtTime(vol, inicio + 0.015);
    env.gain.setValueAtTime(vol, inicio + duracion * 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
    if (vibrato) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 6;
      const profundidad = ctx.createGain();
      profundidad.gain.value = vibrato;
      lfo.connect(profundidad).connect(osc.frequency);
      lfo.start(inicio);
      lfo.stop(inicio + duracion);
    }
    osc.connect(env).connect(destino);
    osc.start(inicio);
    osc.stop(inicio + duracion + 0.05);
  }

  /** Nota "de bronce": cuadrada + triangular superpuestas. */
  function metal(frecuencia, inicio, duracion, vibrato = 0) {
    nota(frecuencia, inicio, duracion, { tipo: 'square', vol: 0.06, vibrato });
    nota(frecuencia, inicio, duracion, { tipo: 'triangle', vol: 0.16, vibrato });
  }

  const N = { C4: 261.63, G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5, G6: 1568 };

  const sonidos = {
    /** Tic de cada segundo de la cuenta regresiva. */
    tic() {
      nota(1000, ctx.currentTime, 0.05, { tipo: 'triangle', vol: 0.08 });
    },
    /** Pitido de los últimos 5 segundos (más agudo al final). */
    pitido(segundo) {
      nota(segundo <= 1 ? 1320 : 880, ctx.currentTime, 0.14, { tipo: 'square', vol: 0.1 });
    },
    /** Se terminó el tiempo. */
    tiempo() {
      const t = ctx.currentTime;
      nota(330, t, 0.5, { tipo: 'sawtooth', vol: 0.12, hasta: 220 });
    },
    /** Alguien respondió / tocó un botón. */
    pop() {
      nota(660, ctx.currentTime, 0.08, { tipo: 'sine', vol: 0.18, hasta: 990 });
    },
    /** Alguien entró a la sala. */
    entrada() {
      const t = ctx.currentTime;
      nota(N.E5, t, 0.09, { tipo: 'triangle', vol: 0.14 });
      nota(N.A5, t + 0.08, 0.14, { tipo: 'triangle', vol: 0.14 });
    },
    /** Aparece una pregunta. */
    pregunta() {
      const t = ctx.currentTime;
      [N.C5, N.E5, N.G5].forEach((f, i) => nota(f, t + i * 0.07, 0.12, { tipo: 'triangle', vol: 0.12 }));
    },
    /** Se revela la respuesta correcta. */
    revelar() {
      const t = ctx.currentTime;
      metal(N.G5, t, 0.12);
      metal(N.C6, t + 0.12, 0.5, 4);
    },
    correcto() {
      const t = ctx.currentTime;
      metal(N.C5, t, 0.1);
      metal(N.E5, t + 0.1, 0.1);
      metal(N.G5, t + 0.2, 0.35, 4);
    },
    incorrecto() {
      const t = ctx.currentTime;
      nota(N.G4, t, 0.18, { tipo: 'sawtooth', vol: 0.1 });
      nota(N.C4 * 1.5, t + 0.2, 0.35, { tipo: 'sawtooth', vol: 0.1, hasta: N.C4 });
    },
    /** Clavija de la ruleta. */
    clavija() {
      nota(1300, ctx.currentTime, 0.035, { tipo: 'triangle', vol: 0.22, hasta: 450 });
    },
    /** Largada de la carrera. */
    largada() {
      nota(1320, ctx.currentTime, 0.6, { tipo: 'square', vol: 0.12 });
    },
    /** Salió 0 en la ruleta. */
    triste() {
      const t = ctx.currentTime + 0.05;
      [293.66, 277.18, 261.63].forEach((f, i) => nota(f, t + i * 0.42, 0.38, { tipo: 'sawtooth', vol: 0.1 }));
      nota(246.94, t + 1.26, 1.3, { tipo: 'sawtooth', vol: 0.1, vibrato: 7, hasta: 238 });
    },
    /** Fanfarria final de ganadores. */
    fanfarria() {
      const t = ctx.currentTime + 0.05;
      const paso = 0.13;
      [N.G4, N.C5, N.E5, N.G5].forEach((f, i) => metal(f, t + i * paso, 0.18));
      metal(N.E5, t + 4 * paso, 0.12);
      metal(N.G5, t + 5 * paso, 0.12);
      [N.C5, N.E5, N.G5, N.C6].forEach((f) => metal(f, t + 6 * paso, 1.4, 5));
      const t2 = t + 6 * paso + 1.2;
      [N.C6, N.E6, N.G6].forEach((f, i) => metal(f, t2 + i * 0.09, 0.14));
      [N.C5, N.G5, N.C6, N.E6].forEach((f) => metal(f, t2 + 0.3, 1.6, 6));
    },
  };

  /** Reproduce un sonido por nombre (si el audio está habilitado y no está en silencio). */
  function tocar(nombre, ...args) {
    if (!disponible() || !sonidos[nombre]) return;
    try { sonidos[nombre](...args); } catch (e) { /* el sonido nunca debe frenar el juego */ }
  }

  function alternarMudo() {
    mudo = !mudo;
    return mudo;
  }

  return { activar, activo, tocar, alternarMudo, enMudo: () => mudo };
}
