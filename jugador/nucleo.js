/* =========================================================
   JUEGOS DEL CUMPLE — núcleo del celular

   El celular solo lee el estado que escribe la TV y manda lo suyo:
   respuestas, toques y pedidos de giro. Los puntos los calcula la TV.
   Cada juego se anota en JUEGOS_CELU con:
     render(yo)   pinta la fase actual
     salir()      frena lo que esté corriendo
   ========================================================= */
'use strict';

const porId = (id) => document.getElementById(id);

const VISTAS = ['vCargando', 'vPerfil', 'vInicio', 'vEspera', 'vPregunta', 'vEnviada', 'vResultado', 'vCarrera', 'vRuleta', 'vFinal', 'vMensaje'];

const JUEGOS_CELU = {};

const sonido = crearSonido();
const db = conectarFirebase();
const ahora = db ? relojServidor(db) : () => Date.now();
const sala = db ? db.ref(`salas/${SALA}`) : null;

let id = null;            // mi id de jugador
let estado = null;        // salas/<SALA>/estado
let jugadores = {};
let participantes = {};
let infoJuegos = {};
let miFoto = '';
let conectado = false;
let hostConectado = true;
let vistaActual = 'vCargando';
let festejado = '';       // para no repetir sonidos y vibraciones del mismo resultado

const participo = () => !!(id && participantes[id]);

function mostrarVista(nombre) {
  if (vistaActual === nombre) return;
  VISTAS.forEach((v) => { porId(v).hidden = v !== nombre; });
  vistaActual = nombre;
  window.scrollTo(0, 0);
}

function esperar(emoji, titulo, texto) {
  porId('esperaEmoji').textContent = emoji;
  porId('esperaTitulo').textContent = titulo;
  porId('esperaTexto').textContent = texto;
  mostrarVista('vEspera');
}

function mensaje({ emoji, titulo, texto, boton, alTocar }) {
  porId('mensajeEmoji').textContent = emoji;
  porId('mensajeTitulo').textContent = titulo;
  porId('mensajeTexto').textContent = texto;
  porId('mensajeBoton').hidden = !boton;
  porId('mensajeBoton').textContent = boton || '';
  porId('mensajeBoton').onclick = alTocar || null;
  mostrarVista('vMensaje');
}

/** Ejecuta algo una sola vez por resultado (sonidos y vibraciones). */
function unaVez(clave, fn) {
  if (festejado === clave) return;
  festejado = clave;
  fn();
}

function actualizarAviso() {
  let texto = '';
  if (id && !conectado) texto = 'Sin conexión. Reconectando…';
  else if (id && !hostConectado) texto = 'La tele se desconectó. Esperando que vuelva…';
  porId('jAviso').textContent = texto;
  porId('jAviso').hidden = !texto;
  porId('jConexion').dataset.estado = conectado ? 'ok' : 'error';
}

let timerAviso = null;
function avisoBreve(texto) {
  porId('jAviso').textContent = texto;
  porId('jAviso').hidden = false;
  clearTimeout(timerAviso);
  timerAviso = setTimeout(actualizarAviso, 4000);
}
