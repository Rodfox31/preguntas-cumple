/* =========================================================
   JUEGOS DEL CUMPLE — pantalla de la TV: inicio con el ranking, órdenes del
   maestro, control remoto y arranque. Se carga último.
   ========================================================= */
'use strict';

const CLAVE_TV = 'juegos.tv';
const CLAVE_TOMAR = 'juegos.tomar';
const SESION = idAleatorio(12);
let hostId = null;

/* ---------------------------------------------------------
   Inicio: ranking y juegos disponibles
   --------------------------------------------------------- */

function mostrarHub() {
  mostrarPantalla('hub');
  pintarHub();
  requestAnimationFrame(pintarQR);
}

function pintarHub() {
  const lista = rankingGeneral(jugadores);
  porId('hubVacio').hidden = lista.length > 0;
  const ranking = porId('ranking');
  acomodarLista(ranking, lista.length);
  ranking.textContent = '';
  lista.forEach((j) => {
    const total = totalDe(j);
    const conMedalla = total > 0 && j.puesto <= 3;
    const fila = crear('li', `ranking-fila${conMedalla ? ` ranking-fila--${j.puesto}` : ''}${j.conectado ? '' : ' ranking-fila--ausente'}`);
    const desglose = crear('span', 'ranking-desglose');
    ORDEN_JUEGOS.forEach((id) => desglose.appendChild(crear('span', '', `${JUEGOS[id].emoji} ${formatoPuntos(puntosEn(j, id))}`)));
    fila.append(
      crear('span', 'ranking-puesto', conMedalla ? MEDALLAS[j.puesto] : (total > 0 ? `${j.puesto}°` : '–')),
      avatarDe(j),
      crear('span', 'ranking-nombre', comoSeLlama(j)),
      desglose,
      crear('span', 'ranking-total', formatoPuntos(total)),
    );
    ranking.appendChild(fila);
  });

  const enfocado = document.activeElement && document.activeElement.dataset.juego;
  const tarjetas = porId('hubJuegos');
  tarjetas.textContent = '';
  ORDEN_JUEGOS.forEach((id) => {
    const info = infoJuegos[id] || {};
    const boton = crear('button', `tarjeta-juego${info.cerrado ? ' tarjeta-juego--cerrado' : ''}`);
    boton.type = 'button';
    boton.dataset.juego = id;
    const textos = crear('span', 'tarjeta-juego-textos');
    const jugadas = info.jugadas || 0;
    textos.append(
      crear('strong', '', JUEGOS[id].nombre),
      crear('span', '', info.cerrado ? 'Cerrado' : (jugadas ? `✔ Jugado${jugadas > 1 ? ` ×${jugadas}` : ''}` : JUEGOS[id].descripcion)),
    );
    boton.append(crear('span', 'tarjeta-juego-emoji', JUEGOS[id].emoji), textos);
    boton.addEventListener('click', () => enFila(() => abrirJuego(id)));
    tarjetas.appendChild(boton);
    if (enfocado === id) boton.focus();
  });
}

/** Pinta lo que corresponde al estado actual (también al recargar la página). */
function mostrarEstado() {
  if (estado.fase === 'podio') mostrarPodio();
  else if (estado.fase === 'tabla') mostrarTabla();
  else if (!JUEGOS_TV[estado.juego]) mostrarHub();
  else if (estado.fase === 'sala') mostrarSala();
  else JUEGOS_TV[estado.juego].mostrar();
}

function alCambiarJugadores() {
  if (estado.juego === 'hub') pintarHub();
  else if (estado.fase === 'sala') pintarSala();
  else if (JUEGOS_TV[estado.juego] && estado.fase !== 'podio' && estado.fase !== 'tabla') JUEGOS_TV[estado.juego].alCambiarJugadores();
}

/* ---------------------------------------------------------
   Acciones (siempre dentro de enFila)
   --------------------------------------------------------- */

const LIMPIAR_JUEGO = () => ({ participantes: null, respuestas: null, toques: null, pedidoGiro: null });

async function abrirJuego(id) {
  if (!JUEGOS_TV[id]) return;
  if (estado.juego !== 'hub' && estado.fase !== 'podio' && estado.fase !== 'tabla') {
    toast('Ya hay un juego abierto.');
    return;
  }
  if ((infoJuegos[id] || {}).cerrado) {
    toast('Ese juego está cerrado.');
    return;
  }
  await fijarEstado({ juego: id, fase: 'sala', partida: idAleatorio(6) }, Object.assign(LIMPIAR_JUEGO(), JUEGOS_TV[id].alAbrir()));
  mostrarEstado();
}

async function volverAlHub() {
  Object.keys(JUEGOS_TV).forEach((id) => JUEGOS_TV[id].soltar());
  await fijarEstado(ESTADO_INICIAL(), LIMPIAR_JUEGO());
  mostrarEstado();
}

async function avanzar(forzar) {
  if (estado.juego === 'hub') return;
  if (estado.fase === 'podio') {
    await fijarEstado(Object.assign({}, estado, { fase: 'tabla' }));
    mostrarTabla();
    sonido.tocar('revelar');
  } else if (estado.fase === 'tabla') {
    await volverAlHub();
  } else if (estado.fase === 'sala') {
    if (!participanConectados().length) toast('Todavía no entró nadie al juego 📱');
    else await JUEGOS_TV[estado.juego].empezar();
  } else {
    await JUEGOS_TV[estado.juego].avanzar(forzar);
  }
}

/** Corta el juego donde esté y suma lo que cada uno consiguió. */
async function terminar() {
  if (!JUEGOS_TV[estado.juego] || estado.fase === 'podio' || estado.fase === 'tabla') return;
  if (estado.fase === 'sala') await volverAlHub();
  else await JUEGOS_TV[estado.juego].terminar();
}

async function resultadoFinal() {
  if (estado.juego !== 'hub') return;
  const filas = rankingGeneral(jugadores).map((j) => ({
    id: j.id,
    puesto: j.puesto,
    puntos: totalDe(j),
    detalle: ORDEN_JUEGOS.map((id) => `${JUEGOS[id].emoji} ${formatoPuntos(puntosEn(j, id))}`).join('  '),
  }));
  if (!filas.length) {
    toast('Todavía no hay jugadores.');
    return;
  }
  await mostrarResultadosDe('final', filas);
}

/** Puntos a cero; con `todo`, además salen todos los jugadores. */
async function reiniciar(todo) {
  const cambios = { juegos: null };
  if (todo) Object.assign(cambios, { jugadores: null, fotos: null, tv: null, ajustes: null });
  else {
    listaDe(jugadores).forEach((j) => {
      cambios[`jugadores/${j.id}/totales`] = null;
      cambios[`jugadores/${j.id}/puntos`] = 0;
    });
  }
  await sala.update(cambios);
  await volverAlHub();
  toast(todo ? 'Todo listo para una fiesta nueva.' : 'Los puntos volvieron a cero.');
}

/* ---------------------------------------------------------
   Órdenes del maestro
   --------------------------------------------------------- */

const ORDENES = {
  abrir: (o) => abrirJuego(o.juego),
  avanzar: () => avanzar(true),
  saltar: () => (estado.juego === 'ruleta' ? JUEGOS_TV.ruleta.saltar() : null),
  terminar,
  cerrar: volverAlHub,
  final: resultadoFinal,
  confeti: () => { confeti.lanzar(); sonido.tocar('fanfarria'); },
  reiniciar: (o) => reiniciar(o.todo === true),
};

function escucharOrdenes() {
  sala.child('ordenes').on('child_added', (s) => {
    const o = s.val() || {};
    s.ref.remove(); // sirve también de acuse de recibo para el maestro
    // Una orden vieja (dada con la tele apagada) no se ejecuta
    if (!ORDENES[o.tipo] || !(ahora() - o.ts < 15000)) return;
    enFila(() => ORDENES[o.tipo](o), o.clave);
  });
}

/* ---------------------------------------------------------
   Arranque
   --------------------------------------------------------- */

function mostrarConexion(estadoConexion, texto) {
  porId('conexion').dataset.estado = estadoConexion;
  porId('conexionTexto').textContent = texto;
}

async function iniciar() {
  document.title = TITULO.replace(/[¡!]/g, '').trim();
  porId('titulo').textContent = TITULO;
  porId('avisoLocal').hidden = !(esLocal() && !parametroEmulador());
  document.querySelectorAll('.enlace-tv').forEach((a) => { a.href += parametroEmulador(); });
  if (MODO_LIVIANO) document.documentElement.classList.add('liviano');
  if (!db) {
    mostrarPantalla('configurar');
    return;
  }
  mostrarHub();

  let conectadoAlgunaVez = false;
  db.ref('.info/connected').on('value', (s) => {
    if (s.val()) {
      conectadoAlgunaVez = true;
      mostrarConexion('ok', 'Conectado');
      marcarHostConectado();
    } else if (conectadoAlgunaVez) {
      mostrarConexion('conectando', 'Sin internet. Reconectando…');
    }
  });
  setTimeout(() => {
    if (!conectadoAlgunaVez) mostrarConexion('error', 'No conecta con Firebase');
  }, 12000);

  try {
    try { hostId = localStorage.getItem(CLAVE_TV); } catch (e) { /* sin almacenamiento */ }
    if (!hostId) {
      hostId = idAleatorio(12);
      try { localStorage.setItem(CLAVE_TV, hostId); } catch (e) { /* sin almacenamiento */ }
    }
    let tomar = false;
    try { tomar = sessionStorage.getItem(CLAVE_TOMAR) === '1'; sessionStorage.removeItem(CLAVE_TOMAR); } catch (e) { /* nada */ }

    const ref = db.ref(`salas/${SALA}`);
    const host = (await ref.child('host').once('value')).val();
    if (host && host.conectado && host.id !== hostId && !tomar) {
      mostrarOcupada();
      return;
    }
    await ref.update({ creado: MARCA_SERVIDOR(), host: { id: hostId, sesion: SESION, conectado: true } });
    sala = ref;
    marcarHostConectado();
    vigilarOtraTV();

    const datos = (await sala.once('value')).val() || {};
    jugadores = datos.jugadores || {};
    fotos = datos.fotos || {};
    participantes = datos.participantes || {};
    infoJuegos = datos.juegos || {};
    ajustes = Object.assign({}, AJUSTES_INICIALES, datos.ajustes);
    if (estadoValido(datos.estado)) estado = datos.estado;
    else await fijarEstado(ESTADO_INICIAL(), LIMPIAR_JUEGO());
    mostrarEstado();

    const escuchar = (nodo, alCambiar) => sala.child(nodo).on('value', (s) => alCambiar(s.val() || {}));
    escuchar('jugadores', (v) => { jugadores = v; alCambiarJugadores(); });
    escuchar('fotos', (v) => { fotos = v; alCambiarJugadores(); });
    escuchar('participantes', (v) => { participantes = v; alCambiarJugadores(); });
    escuchar('juegos', (v) => { infoJuegos = v; if (estado.juego === 'hub') pintarHub(); });
    escuchar('ajustes', (v) => {
      ajustes = Object.assign({}, AJUSTES_INICIALES, v);
      if (estado.fase === 'sala') pintarSala();
    });
    escuchar('tv', (v) => {
      porId('titulo').textContent = v.titulo || TITULO;
      porId('cartel').textContent = v.mensaje || '';
      porId('cartel').hidden = !v.mensaje;
      document.body.classList.toggle('con-cartel', !!v.mensaje);
      if (!!v.mudo !== sonido.enMudo()) sonido.alternarMudo();
      porId('mudo').hidden = !v.mudo;
    });
    escucharOrdenes();
    limpiarSalasViejas();
  } catch (e) {
    console.error('[juegos]', e);
    mostrarConexion('error', explicarError(e));
  }
}

/** ¿Se puede retomar lo que quedó guardado? */
function estadoValido(e) {
  if (!e || !e.juego || !e.fase) return false;
  if (e.juego === 'hub') return true;
  if (e.fase === 'podio' || e.fase === 'tabla') return Array.isArray(e.resultados) && (e.juego === 'final' || !!JUEGOS[e.juego]);
  if (!JUEGOS_TV[e.juego]) return false;
  if (e.juego === 'trivia' && e.fase !== 'sala') return Array.isArray(e.orden) && !!PREGUNTAS[e.orden[e.indice]];
  return true;
}

function marcarHostConectado() {
  if (!sala) return;
  sala.child('host/conectado').onDisconnect().set(false);
  sala.child('host/conectado').set(true);
}

/** Solo manda una TV: si otra toma el lugar, esta deja de jugar para no sumar puntos dos veces. */
function vigilarOtraTV() {
  sala.child('host').on('value', (s) => {
    const host = s.val();
    if (!host || !host.sesion) return;
    if (host.sesion !== SESION) {
      Object.keys(JUEGOS_TV).forEach((id) => JUEGOS_TV[id].soltar());
      sala.child('host').off();
      sala.child('ordenes').off();
      const anterior = sala;
      sala = null;
      mostrarOcupada();
      anterior.child('host/conectado').onDisconnect().cancel(() => db.goOffline());
    } else if (host.conectado === false) {
      marcarHostConectado(); // lo apagó la conexión anterior de esta misma TV
    }
  });
}

function mostrarOcupada() {
  estado = ESTADO_INICIAL();
  mostrarPantalla('ocupada');
  ocupada = true;
}

let ocupada = false;
function usarEstaPantalla() {
  try { sessionStorage.setItem(CLAVE_TOMAR, '1'); } catch (e) { /* sin almacenamiento */ }
  location.reload();
}
porId('usarEsta').addEventListener('click', usarEstaPantalla);

/** Borra salas de más de 2 días (las creaba la versión anterior) para que la base no se llene. */
async function limpiarSalasViejas() {
  try {
    const limite = ahora() - 2 * 24 * 60 * 60 * 1000;
    const viejas = await db.ref('salas').orderByChild('creado').endAt(limite).limitToFirst(25).once('value');
    viejas.forEach((hijo) => {
      if (hijo.key !== SALA) hijo.ref.remove();
    });
  } catch (e) { /* no es importante */ }
}

/* ---------------------------------------------------------
   Cerrar el juego desde la tele (botón de la esquina, tecla N o tecla roja)
   --------------------------------------------------------- */

const confirmar = porId('confirmar');
const confirmarNo = porId('confirmarNo');
const confirmarSi = porId('confirmarSi');

function pedirCerrar() {
  if (porId('botonCerrar').hidden) return;
  confirmar.hidden = false;
  confirmarNo.focus(); // por defecto queda marcado Cancelar
}

function cerrarConfirmacion() {
  confirmar.hidden = true;
  if (document.activeElement) document.activeElement.blur();
}

porId('botonCerrar').addEventListener('click', pedirCerrar);
confirmarNo.addEventListener('click', cerrarConfirmacion);
confirmarSi.addEventListener('click', () => {
  cerrarConfirmacion();
  enFila(volverAlHub);
});
// Tocar afuera de la caja cancela
confirmar.addEventListener('click', (e) => { if (e.target === confirmar) cerrarConfirmacion(); });

const esOK = (e) => e.key === 'Enter' || e.key === ' ' || e.keyCode === 13;

/** Teclas mientras está abierta la confirmación: flechas cambian de botón, OK elige, Atrás cancela. */
function teclaEnConfirmacion(e) {
  const atras = e.key === 'Escape' || e.key === 'Backspace' || e.keyCode === 10009 || e.keyCode === 461;
  if (atras) cerrarConfirmacion();
  else if (/^Arrow/.test(e.key)) (document.activeElement === confirmarNo ? confirmarSi : confirmarNo).focus();
  else if (esOK(e)) (document.activeElement === confirmarSi ? confirmarSi : confirmarNo).click();
  else return;
  e.preventDefault();
}

/** En el inicio, las flechas recorren los juegos y OK abre el marcado. */
function teclaEnHub(e) {
  const botones = Array.prototype.slice.call(document.querySelectorAll('.tarjeta-juego'));
  const actual = botones.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') botones[(actual + 1) % botones.length].focus();
  else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') botones[actual <= 0 ? botones.length - 1 : actual - 1].focus();
  else if (esOK(e)) { if (actual !== -1) botones[actual].click(); } else return;
  e.preventDefault();
}

/* ---------------------------------------------------------
   Control remoto / teclado
   --------------------------------------------------------- */

function avanzarConOK() {
  if (sala) enFila(() => avanzar(false), claveDe(estado));
}

let yaActivado = false;
function activarTV() {
  sonido.activar();
  mantenerPantallaEncendida();
  if (!yaActivado) {
    yaActivado = true;
    const doc = document.documentElement;
    if (!ocupada && !document.fullscreenElement && doc.requestFullscreen) sinErrores(doc.requestFullscreen());
  }
}

const TECLAS_AVANZAR = ['PageDown', 'ArrowRight', 'MediaPlayPause'];

document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (ocupada) {
    if (esOK(e) && document.activeElement.tagName !== 'A') { e.preventDefault(); usarEstaPantalla(); }
    return;
  }
  activarTV();
  const tecla = (e.key || '').toLowerCase();
  if (!confirmar.hidden) teclaEnConfirmacion(e);
  else if (tecla === 'n' || e.keyCode === 403) { // 403: tecla roja de muchos controles de Smart TV
    e.preventDefault();
    pedirCerrar();
  } else if (tecla === 'f') {
    if (document.fullscreenElement) sinErrores(document.exitFullscreen());
    else if (document.documentElement.requestFullscreen) sinErrores(document.documentElement.requestFullscreen());
  } else if (tecla === 'm' && sala) {
    sala.child('tv/mudo').set(!sonido.enMudo());
  } else if (estado.juego === 'hub') teclaEnHub(e);
  else if (esOK(e) || TECLAS_AVANZAR.indexOf(e.key) !== -1) {
    e.preventDefault();
    avanzarConOK();
  }
});

document.addEventListener('pointerdown', activarTV);
// Con mouse también se puede avanzar tocando el cartel "OK para…"
document.querySelectorAll('.pista-ok').forEach((p) => p.addEventListener('click', avanzarConOK));

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && yaActivado) mantenerPantallaEncendida();
});

let esperaRedimension = null;
window.addEventListener('resize', () => {
  clearTimeout(esperaRedimension);
  esperaRedimension = setTimeout(() => {
    pintarQR();
    confeti.ajustar();
    JUEGOS_TV.ruleta.alRedimensionar();
  }, 150);
});
// La rueda usa la tipografía del título: se redibuja cuando termina de cargar
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => JUEGOS_TV.ruleta.alRedimensionar());

iniciar();
