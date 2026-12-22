/* =========================================================
   JUEGOS DEL CUMPLE — núcleo de la TV

   La TV es la que manda: ejecuta los juegos, calcula los puntos y escribe
   todo en Firebase. Los celulares juegan y el maestro le manda órdenes.

   Cada juego es un módulo (tv/trivia.js, tv/carrera.js, tv/ruleta.js) que se
   anota en JUEGOS_TV con estas funciones:
     alAbrir()     cambios extra para guardar al abrir el juego
     empezar()     de la sala a la primera ronda
     mostrar()     pinta la fase actual (también al recargar la página)
     avanzar(forzar)  OK del control remoto o del maestro
     terminar()    corta donde esté y suma los puntos conseguidos
     alCambiarJugadores()
     detalleSala() texto para la sala de entrada (opcional)
     soltar()      frena relojes y deja de escuchar Firebase
   Lo que comparten (sala de entrada, podio, tabla y suma de puntos) está acá.
   ========================================================= */
'use strict';

const porId = (id) => document.getElementById(id);

const PANTALLAS = {
  hub: porId('pantallaHub'),
  sala: porId('pantallaSala'),
  pregunta: porId('pantallaPregunta'),
  resultados: porId('pantallaResultados'),
  carrera: porId('pantallaCarrera'),
  ruleta: porId('pantallaRuleta'),
  podio: porId('pantallaPodio'),
  tabla: porId('pantallaTabla'),
  configurar: porId('pantallaConfigurar'),
  ocupada: porId('pantallaOcupada'),
};

/** Navegadores de Smart TV: menos confeti y sin efectos caros, para que no se trabe. */
const MODO_LIVIANO = /SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast|HbbTV|BRAVIA|AFT[A-Z]|CrKey|GoogleTV|Android TV/i.test(navigator.userAgent);


const sonido = crearSonido({ alCambiar: (activo) => { porId('avisoSonido').hidden = activo; } });
const db = conectarFirebase();
const ahora = db ? relojServidor(db) : () => Date.now();

const JUEGOS_TV = {};
const ESTADO_INICIAL = () => ({ juego: 'hub', fase: 'hub' });

let sala = null;              // referencia a salas/<SALA>
let estado = ESTADO_INICIAL();
let jugadores = {};           // id → { nombre, apodo, avatar, totales, conectado… }
let fotos = {};               // id → imagen
let participantes = {};       // id → hora en que entró al juego abierto
let infoJuegos = {};          // juego → { cerrado, jugadas }
let ajustes = Object.assign({}, AJUSTES_INICIALES);

/* ---------------------------------------------------------
   Utilidades
   --------------------------------------------------------- */

const avatarDe = (j) => crearAvatar(j, fotos[j.id]);

/** Jugadores que entraron al juego abierto. */
const participan = () => listaDe(jugadores).filter((j) => participantes[j.id]);
const participanConectados = () => participan().filter((j) => j.conectado);

function mostrarPantalla(nombre) {
  Object.keys(PANTALLAS).forEach((clave) => { PANTALLAS[clave].hidden = clave !== nombre; });
  porId('botonCerrar').hidden = !JUEGOS_TV[estado.juego] || estado.fase === 'podio' || estado.fase === 'tabla';
}

let timerToast = null;
function toast(texto, ms = 3500) {
  const e = porId('toast');
  e.textContent = texto;
  e.hidden = false;
  clearTimeout(timerToast);
  timerToast = setTimeout(() => { e.hidden = true; }, ms);
}

/** Explica los errores más comunes de Firebase. */
function explicarError(error) {
  const texto = String((error && (error.code || error.message)) || error);
  if (/permission/i.test(texto)) return 'Firebase rechazó el acceso: faltan las reglas de database.rules.json.';
  return `Error de Firebase: ${texto}`;
}

/**
 * Todo lo que cambia el estado pasa por esta fila, de a uno por vez: así un OK,
 * una orden del maestro y un reloj que vence al mismo tiempo no se pisan.
 * Si se pasa `clave`, la acción solo corre si el juego sigue en ese momento.
 */
let fila = Promise.resolve();
function enFila(fn, clave) {
  fila = fila.then(async () => {
    if (clave !== undefined && clave !== claveDe(estado)) return;
    await fn();
  }).catch((e) => {
    console.error('[juegos]', e);
    toast(explicarError(e), 6000);
  });
  return fila;
}

/** Guarda el estado nuevo (y otros cambios) en una sola escritura. */
async function fijarEstado(nuevo, otros) {
  await sala.update(Object.assign({}, otros, { estado: nuevo }));
  estado = nuevo;
}

function mezclar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

/** Reparte una lista en dos columnas si hace falta y achica las filas cuando son muchas. */
function acomodarLista(lista, cantidad) {
  lista.classList.toggle('dos-columnas', cantidad > 10);
  lista.classList.toggle('muchas', cantidad > 20);
  lista.style.gridTemplateRows = cantidad > 10 ? `repeat(${Math.max(10, Math.ceil(cantidad / 2))}, auto)` : '';
}

/* ---------------------------------------------------------
   Sala de entrada (igual para los tres juegos)
   --------------------------------------------------------- */

let enSalaAntes = [];

function mostrarSala() {
  const info = JUEGOS[estado.juego];
  porId('salaEmoji').textContent = info.emoji;
  porId('salaTitulo').textContent = info.nombre;
  const pasos = porId('salaPasos');
  pasos.textContent = '';
  info.pasos.forEach((texto, i) => {
    const paso = crear('li');
    paso.append(crear('span', '', String(i + 1)), document.createTextNode(texto));
    pasos.appendChild(paso);
  });
  mostrarPantalla('sala');
  enSalaAntes = [];
  pintarSala();
}

function pintarSala() {
  const detalle = JUEGOS_TV[estado.juego].detalleSala ? JUEGOS_TV[estado.juego].detalleSala() : '';
  porId('salaDetalle').textContent = detalle;
  porId('salaDetalle').hidden = !detalle;
  const lista = participanConectados().sort((a, b) => participantes[a.id] - participantes[b.id]);
  const nuevos = lista.filter((j) => enSalaAntes.indexOf(j.id) === -1).map((j) => j.id);
  if (nuevos.length) sonido.tocar('entrada');
  enSalaAntes = lista.map((j) => j.id);
  porId('cantidadJugadores').textContent = lista.length;
  porId('palabraJugadores').textContent = lista.length === 1 ? 'jugador' : 'jugadores';
  porId('salaVacio').hidden = lista.length > 0;
  const chips = porId('listaJugadores');
  chips.classList.toggle('muchas', lista.length > 20);
  chips.textContent = '';
  lista.forEach((j) => {
    const chip = crear('li', nuevos.indexOf(j.id) !== -1 ? 'chip nuevo' : 'chip');
    chip.style.setProperty('--color', colorDe(j.id));
    chip.append(avatarDe(j), crear('span', '', comoSeLlama(j)));
    chips.appendChild(chip);
  });
}

/* ---------------------------------------------------------
   Fin de un juego: suma los puntos y muestra el podio y la tabla
   --------------------------------------------------------- */

/**
 * filas: [{ id, puntos, detalle, puesto }] en orden. Los puntos se suman al
 * ranking en la misma escritura que cambia de fase: nunca se suman dos veces.
 */
async function terminarJuego(filas) {
  const juego = estado.juego;
  const validas = filas.filter((f) => jugadores[f.id]);
  const cambios = { respuestas: null, toques: null, pedidoGiro: null };
  if (validas.length) {
    const sumar = firebase.database.ServerValue.increment;
    validas.forEach((f) => { cambios[`jugadores/${f.id}/totales/${juego}`] = sumar(f.puntos); });
    cambios[`juegos/${juego}/jugadas`] = sumar(1);
  }
  JUEGOS_TV[juego].soltar();
  if (!validas.length) {
    cambios.participantes = null;
    await fijarEstado(ESTADO_INICIAL(), cambios);
    mostrarEstado();
    return;
  }
  await mostrarResultadosDe(juego, validas, cambios);
}

/** Pasa al podio con esas filas (la usan los juegos y el resultado final). */
async function mostrarResultadosDe(juego, filas, cambios) {
  const resultados = filas.map((f) => ({
    id: f.id,
    nombre: comoSeLlama(jugadores[f.id]),
    puntos: f.puntos,
    puesto: f.puesto,
    detalle: f.detalle || '',
  }));
  await fijarEstado({ juego, fase: 'podio', partida: estado.partida || idAleatorio(6), resultados }, cambios);
  mostrarPodio();
  sonido.tocar('fanfarria');
  confeti.lanzar();
  setTimeout(() => confeti.lanzar(), 1600);
}

const jugadorDeFila = (f) => Object.assign({ id: f.id }, jugadores[f.id]);

function mostrarPodio() {
  const final = estado.juego === 'final';
  porId('podioTitulo').textContent = final ? '¡Resultado final!' : `¡Ganadores de la ${JUEGOS[estado.juego].nombre}!`;
  const filas = estado.resultados || [];
  const escalones = porId('podioEscalones');
  escalones.textContent = '';
  // Orden visual: 2° - 1° - 3°
  [1, 0, 2].forEach((lugar) => {
    const f = filas[lugar];
    if (!f) return;
    const escalon = crear('div', `escalon escalon--${lugar + 1}`);
    const cara = avatarDe(jugadorDeFila(f));
    cara.classList.add('escalon-avatar');
    escalon.append(
      cara,
      crear('span', 'escalon-nombre', f.nombre),
      crear('span', 'escalon-puntos', textoPuntos(f.puntos)),
      crear('span', 'escalon-detalle', f.detalle),
      crear('div', 'escalon-base', String(f.puesto)),
    );
    escalones.appendChild(escalon);
  });
  mostrarPantalla('podio');
}

function mostrarTabla() {
  const final = estado.juego === 'final';
  porId('tablaTitulo').textContent = final ? 'Tabla final' : `Puntos de la ${JUEGOS[estado.juego].nombre}`;
  const filas = estado.resultados || [];
  const lista = porId('tablaFinal');
  acomodarLista(lista, filas.length);
  lista.textContent = '';
  filas.forEach((f, i) => {
    const fila = crear('li', f.puesto <= 3 ? `final-fila final-fila--${f.puesto}` : 'final-fila');
    fila.style.animationDelay = `${Math.min(i, 19) * 0.06}s`;
    fila.append(
      crear('span', 'final-puesto', MEDALLAS[f.puesto] || `${f.puesto}°`),
      avatarDe(jugadorDeFila(f)),
      crear('span', 'final-nombre', f.nombre),
      crear('span', 'final-detalle', f.detalle),
      crear('span', 'final-puntos', (final ? '' : '+') + formatoPuntos(f.puntos)),
    );
    lista.appendChild(fila);
  });
  mostrarPantalla('tabla');
}

/* ---------------------------------------------------------
   QR
   --------------------------------------------------------- */

function urlJugador() {
  const emulador = parametroEmulador();
  const url = new URL('player.html', esLocal() && !emulador ? URL_PUBLICA : location.href);
  return `${url.origin}${url.pathname}${emulador}`;
}

function dibujarQR(canvas, texto) {
  if (typeof qrcode === 'undefined' || !canvas.clientWidth) return;
  const qr = qrcode(0, 'M');
  qr.addData(texto);
  qr.make();
  const modulos = qr.getModuleCount();
  const borde = 2;
  const total = modulos + borde * 2;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const porModulo = Math.max(2, Math.floor((canvas.clientWidth * dpr) / total));
  canvas.width = canvas.height = porModulo * total;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#1b0640';
  for (let fila = 0; fila < modulos; fila++) {
    for (let col = 0; col < modulos; col++) {
      if (qr.isDark(fila, col)) ctx.fillRect((col + borde) * porModulo, (fila + borde) * porModulo, porModulo, porModulo);
    }
  }
}

function pintarQR() {
  dibujarQR(porId('qrHub'), urlJugador());
  dibujarQR(porId('qrChico'), urlJugador());
}

/* ---------------------------------------------------------
   Confeti (Canvas)
   --------------------------------------------------------- */

const confeti = (() => {
  const ctx = porId('confeti').getContext('2d');
  const COLORES = ['#FFD700', '#FF2D87', '#00C2FF', '#FFC83D', '#7CB800', '#FFFFFF', '#C13BF0', '#FF7B00'];
  let piezas = [];
  let corriendo = false;
  let anterior = 0;
  let ancho = 0;
  let alto = 0;

  function ajustar() {
    const dpr = MODO_LIVIANO ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    ancho = window.innerWidth;
    alto = window.innerHeight;
    porId('confeti').width = Math.round(ancho * dpr);
    porId('confeti').height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function lanzar() {
    ajustar();
    const cantidad = MODO_LIVIANO ? 120 : 320;
    for (let i = 0; i < cantidad; i++) {
      const izquierda = i % 2 === 0;
      const angulo = ((20 + aleatorio() * 38) * Math.PI) / 180;
      const velocidad = alto * (1.5 + aleatorio() * 1.3);
      const tam = alto / 80;
      piezas.push({
        x: izquierda ? -10 : ancho + 10,
        y: alto + 10,
        vx: Math.sin(angulo) * velocidad * (izquierda ? 1 : -1),
        vy: -Math.cos(angulo) * velocidad,
        w: tam * (0.6 + aleatorio() * 0.8),
        h: tam * (0.9 + aleatorio() * 1.1),
        giro: aleatorio() * Math.PI * 2,
        velGiro: (aleatorio() - 0.5) * 12,
        volteo: aleatorio() * Math.PI * 2,
        velVolteo: 4 + aleatorio() * 8,
        fase: aleatorio() * Math.PI * 2,
        color: COLORES[Math.floor(aleatorio() * COLORES.length)],
      });
    }
    if (!corriendo) {
      corriendo = true;
      anterior = performance.now();
      requestAnimationFrame(paso);
    }
  }

  function paso(t) {
    const dt = Math.min(0.033, (t - anterior) / 1000);
    anterior = t;
    const freno = Math.exp(-2.6 * dt);
    ctx.clearRect(0, 0, ancho, alto);
    piezas = piezas.filter((p) => {
      p.vx *= freno;
      p.vy = p.vy * freno + alto * 1.2 * dt;
      p.x += (p.vx + Math.sin(t / 300 + p.fase) * alto * 0.04) * dt;
      p.y += p.vy * dt;
      p.giro += p.velGiro * dt;
      p.volteo += p.velVolteo * dt;
      if (p.y > alto + 40) return false;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.giro);
      ctx.scale(1, Math.cos(p.volteo));
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
      return true;
    });
    if (piezas.length) requestAnimationFrame(paso);
    else {
      corriendo = false;
      ctx.clearRect(0, 0, ancho, alto);
    }
  }

  return { lanzar, ajustar };
})();
