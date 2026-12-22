/* =========================================================
   JUEGOS DEL CUMPLE — pantalla del maestro

   No pide usuario ni clave: quien abre esta dirección es el maestro.
   Lo que mueve los juegos se pide a la TV con órdenes (salas/<SALA>/ordenes);
   las opciones (mensaje, título, juegos cerrados, puntos) se guardan directo.
   ========================================================= */
'use strict';

const porId = (id) => document.getElementById(id);

const db = conectarFirebase();
const sala = db ? db.ref(`salas/${SALA}`) : null;

let estado = { juego: 'hub', fase: 'hub' };
let jugadores = {};
let fotos = {};
let participantes = {};
let infoJuegos = {};
let ajustes = Object.assign({}, AJUSTES_INICIALES);
let tv = {};
let host = null;
let abierto = null;        // jugador con el detalle desplegado

const AJUSTES = {
  trivia: [
    { campo: 'nivel', texto: 'Nivel', valores: Object.keys(NIVELES), nombre: (v) => NIVELES[v].nombre },
    { campo: 'preguntas', texto: 'Preguntas', valores: [5, 10, 15, 20, 30, 40, 50] },
  ],
  carrera: [{ campo: 'meta', texto: 'Toques', valores: [60, 100, 150, 200] }],
  ruleta: [{ campo: 'giros', texto: 'Giros por jugador', valores: [1, 2, 3] }],
};

const teleLista = () => !!host && host.conectado === true;
const enCurso = () => !!JUEGOS[estado.juego] && estado.fase !== 'podio' && estado.fase !== 'tabla';

let timerAviso = null;
function aviso(texto) {
  porId('jAviso').textContent = texto;
  porId('jAviso').hidden = false;
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => { porId('jAviso').hidden = true; }, 3500);
}

function guardar(ruta, valor) {
  return sala.child(ruta).set(valor).catch(() => aviso('No se pudo guardar. Prueba de nuevo.'));
}

/** Manda una orden a la TV. La TV la borra al recibirla: si sigue ahí, no llegó. */
async function ordenar(tipo, datos) {
  if (!teleLista()) {
    aviso('La tele no está conectada: abre la página principal en la tele.');
    return;
  }
  try {
    const ref = await sala.child('ordenes').push(Object.assign({ tipo, ts: MARCA_SERVIDOR() }, datos));
    setTimeout(async () => {
      if (!(await ref.once('value')).exists()) return;
      ref.remove();
      aviso('La tele no respondió. Prueba de nuevo.');
    }, 4000);
  } catch (e) {
    aviso('No se pudo enviar. Revisa la conexión.');
  }
}

/* ---------------------------------------------------------
   Qué está pasando en la tele
   --------------------------------------------------------- */

/** Texto y botón principal según el momento del juego. */
function describir() {
  const nombre = JUEGOS[estado.juego] ? JUEGOS[estado.juego].nombre : '';
  const dentro = listaDe(jugadores).filter((j) => participantes[j.id] && j.conectado).length;
  const quien = comoSeLlama(jugadores[estado.turno]);
  if (estado.juego === 'hub') {
    const jugados = ORDEN_JUEGOS.filter((j) => (infoJuegos[j] || {}).jugadas).length;
    return {
      titulo: 'Ranking en la tele',
      texto: jugados === ORDEN_JUEGOS.length ? 'Ya se jugaron los tres juegos: es momento del resultado final.' : `Juegos jugados: ${jugados} de ${ORDEN_JUEGOS.length}. Abre uno para empezar.`,
    };
  }
  if (estado.fase === 'podio') return { titulo: estado.juego === 'final' ? 'Podio final' : `Podio · ${nombre}`, texto: 'Los puntos ya están sumados.', boton: 'Ver tabla completa' };
  if (estado.fase === 'tabla') return { titulo: estado.juego === 'final' ? 'Tabla final' : `Tabla · ${nombre}`, texto: '', boton: 'Volver al ranking' };
  if (estado.fase === 'sala') return { titulo: `${nombre}${estado.juego === 'trivia' ? ` ${(NIVELES[ajustes.nivel] || NIVELES.simple).nombre.toLowerCase()}` : ''} · esperando`, texto: dentro === 1 ? 'Entró 1 jugador.' : `Entraron ${dentro} jugadores.`, boton: dentro ? 'Empezar' : '' };
  if (estado.fase === 'pregunta') return { titulo: `Pregunta ${estado.indice + 1} de ${estado.total}`, texto: 'Se cierra sola cuando responden todos o se acaba el tiempo.', boton: 'Cerrar pregunta' };
  if (estado.fase === 'resultados') return { titulo: `Resultados ${estado.indice + 1} de ${estado.total}`, texto: '', boton: estado.indice + 1 < estado.total ? 'Siguiente pregunta' : 'Ver podio' };
  if (estado.fase === 'corriendo') return { titulo: '¡Carrera en marcha!', texto: 'Termina sola cuando llegan todos o se acaba el tiempo.' };
  if (estado.fase === 'turno') return { titulo: `Turno de ${quien}`, texto: `Después quedan ${(estado.cola || []).length} turnos.`, boton: `Girar por ${quien}`, saltar: true };
  if (estado.fase === 'girando') return { titulo: `Gira ${quien}`, texto: 'La ruleta está girando.' };
  if (estado.fase === 'resultado') return { titulo: `${quien} sacó ${estado.ultimo.puntos}`, texto: 'Sigue sola en unos segundos.', boton: 'Siguiente turno' };
  return { titulo: nombre, texto: '' };
}

function pintarAhora() {
  const d = describir();
  porId('ahoraTitulo').textContent = d.titulo;
  porId('ahoraTexto').textContent = d.texto;
  porId('ahoraTexto').hidden = !d.texto;
  const boton = porId('botonPrincipal');
  boton.hidden = !d.boton;
  boton.textContent = d.boton || '';
  const acciones = porId('ahoraAcciones');
  acciones.textContent = '';
  const agregar = (texto, clase, alTocar) => {
    const b = crear('button', `m-boton ${clase}`, texto);
    b.type = 'button';
    b.addEventListener('click', alTocar);
    acciones.appendChild(b);
  };
  if (d.saltar) agregar('Saltar turno', '', () => ordenar('saltar', { clave: claveDe(estado) }));
  if (enCurso()) {
    if (estado.fase !== 'sala') {
      agregar('Terminar y sumar', '', () => { if (confirm('¿Terminar ahora y sumar los puntos conseguidos hasta ahora?')) ordenar('terminar'); });
    }
    agregar('Cerrar sin sumar', 'm-boton--peligro', () => {
      if (estado.fase === 'sala' || confirm('¿Cerrar el juego? Los puntos de esta partida se pierden.')) ordenar('cerrar');
    });
  }
}

porId('botonPrincipal').addEventListener('click', () => ordenar('avanzar', { clave: claveDe(estado) }));

/* ---------------------------------------------------------
   Juegos
   --------------------------------------------------------- */

function pintarJuegos() {
  const caja = porId('juegos');
  caja.textContent = '';
  ORDEN_JUEGOS.forEach((juego) => {
    const info = infoJuegos[juego] || {};
    const fila = crear('div', `m-juego${estado.juego === juego ? ' m-juego--activo' : ''}`);
    const textos = crear('div', 'm-juego-textos');
    textos.append(crear('strong', '', `${JUEGOS[juego].emoji} ${JUEGOS[juego].nombre}`), crear('span', '', info.jugadas ? `Jugado ${info.jugadas === 1 ? 'una vez' : `${info.jugadas} veces`}` : 'Sin jugar'));

    const abrir = crear('button', 'm-boton m-boton--dorado', 'Abrir');
    abrir.type = 'button';
    abrir.disabled = !!info.cerrado || enCurso();
    abrir.addEventListener('click', () => ordenar('abrir', { juego }));

    const opciones = crear('div', 'm-juego-opciones');
    AJUSTES[juego].forEach((conf) => {
      const etiqueta = crear('label', '', `${conf.texto} `);
      const selector = crear('select');
      selector.dataset.ajuste = conf.campo;
      conf.valores.forEach((v) => {
        const o = crear('option', '', conf.nombre ? conf.nombre(v) : String(v));
        o.value = v;
        o.selected = ajustes[conf.campo] === v;
        selector.appendChild(o);
      });
      selector.addEventListener('change', () => guardar(`ajustes/${conf.campo}`, conf.valores[selector.selectedIndex]));
      etiqueta.appendChild(selector);
      opciones.appendChild(etiqueta);
    });

    const disponible = crear('label', '');
    const casilla = crear('input');
    casilla.type = 'checkbox';
    casilla.checked = !info.cerrado;
    casilla.addEventListener('change', () => guardar(`juegos/${juego}/cerrado`, casilla.checked ? null : true));
    disponible.append(casilla, document.createTextNode(' Disponible'));
    opciones.appendChild(disponible);

    fila.append(textos, abrir, opciones);
    caja.appendChild(fila);
  });
  porId('botonFinal').disabled = estado.juego !== 'hub';
}

porId('botonFinal').addEventListener('click', () => ordenar('final'));

/* ---------------------------------------------------------
   Jugadores
   --------------------------------------------------------- */

function pintarJugadores() {
  const lista = rankingGeneral(jugadores);
  porId('cantidad').textContent = lista.length ? `(${lista.length})` : '';
  const caja = porId('jugadores');
  caja.textContent = '';
  if (!lista.length) caja.appendChild(crear('p', 'm-texto', 'Todavía no entró nadie.'));
  lista.forEach((j) => {
    const fila = crear('div', 'm-jugador');
    const cabeza = crear('button', 'm-jugador-cabeza');
    cabeza.type = 'button';
    cabeza.setAttribute('aria-expanded', String(abierto === j.id));
    const textos = crear('span', 'm-juego-textos');
    textos.append(crear('strong', '', comoSeLlama(j)), crear('span', '', `${j.apodo ? `${j.nombre} · ` : ''}${j.conectado ? 'conectado' : 'desconectado'}`));
    cabeza.append(crearAvatar(j, fotos[j.id]), textos, crear('span', 'm-total', formatoPuntos(totalDe(j))));
    cabeza.addEventListener('click', () => {
      abierto = abierto === j.id ? null : j.id;
      pintarJugadores();
    });
    fila.appendChild(cabeza);
    if (abierto === j.id) fila.appendChild(detalleDe(j));
    caja.appendChild(fila);
  });
}

function detalleDe(j) {
  const detalle = crear('div', 'm-detalle');
  ORDEN_JUEGOS.forEach((juego) => {
    const linea = crear('div', 'm-puntos');
    const boton = (texto, cambio) => {
      const b = crear('button', 'm-boton m-boton--redondo', texto);
      b.type = 'button';
      b.setAttribute('aria-label', `${cambio > 0 ? 'Sumar' : 'Restar'} un punto de ${JUEGOS[juego].nombre} a ${comoSeLlama(j)}`);
      b.addEventListener('click', () => {
        sala.child(`jugadores/${j.id}/totales/${juego}`).transaction((n) => Math.max(0, redondear((n || 0) + cambio)))
          .catch(() => aviso('No se pudo guardar. Prueba de nuevo.'));
      });
      return b;
    };
    linea.append(crear('span', '', `${JUEGOS[juego].emoji} ${JUEGOS[juego].nombre}`), boton('−', -1), crear('strong', '', formatoPuntos(puntosEn(j, juego))), boton('+', 1));
    detalle.appendChild(linea);
  });
  const quitar = crear('button', 'm-boton m-boton--peligro', 'Quitar jugador');
  quitar.type = 'button';
  quitar.addEventListener('click', () => {
    if (!confirm(`¿Quitar a ${comoSeLlama(j)}? Se pierden sus puntos.`)) return;
    abierto = null;
    const cambios = {};
    cambios[`jugadores/${j.id}`] = null;
    cambios[`fotos/${j.id}`] = null;
    cambios[`participantes/${j.id}`] = null;
    sala.update(cambios).catch(() => aviso('No se pudo quitar. Prueba de nuevo.'));
  });
  detalle.appendChild(quitar);
  return detalle;
}

/* ---------------------------------------------------------
   Mensaje, título, sonido y reinicio
   --------------------------------------------------------- */

function pintarTele() {
  porId('tele').textContent = teleLista() ? 'Tele conectada' : 'Tele apagada';
  porId('tele').dataset.estado = teleLista() ? 'ok' : 'error';
  porId('quitarMensaje').hidden = !tv.mensaje;
  porId('botonMudo').textContent = tv.mudo ? '🔇 Activar sonido' : '🔊 Silenciar tele';
  if (document.activeElement !== porId('inputTitulo')) porId('inputTitulo').value = tv.titulo || TITULO;
}

porId('formMensaje').addEventListener('submit', (e) => {
  e.preventDefault();
  const texto = porId('inputMensaje').value.trim();
  if (!texto) return;
  guardar('tv/mensaje', texto);
  porId('inputMensaje').value = '';
  porId('inputMensaje').blur();
});
porId('quitarMensaje').addEventListener('click', () => guardar('tv/mensaje', null));
porId('formTitulo').addEventListener('submit', (e) => {
  e.preventDefault();
  guardar('tv/titulo', porId('inputTitulo').value.trim() || null);
  porId('inputTitulo').blur();
});
porId('botonConfeti').addEventListener('click', () => ordenar('confeti'));
porId('botonMudo').addEventListener('click', () => guardar('tv/mudo', !tv.mudo));
porId('puntosCero').addEventListener('click', () => {
  if (confirm('¿Poner en cero los puntos de todos? Los jugadores siguen adentro.')) ordenar('reiniciar');
});
porId('borrarTodo').addEventListener('click', () => {
  if (confirm('¿Borrar jugadores, fotos y puntos? Todos tendrán que volver a entrar.')) ordenar('reiniciar', { todo: true });
});

/* ---------------------------------------------------------
   Arranque
   --------------------------------------------------------- */

function pintarTodo() {
  pintarAhora();
  pintarJuegos();
  pintarTele();
}

function iniciar() {
  if (!db) {
    porId('ahoraTitulo').textContent = 'Falta configurar Firebase en config.js';
    return;
  }
  db.ref('.info/connected').on('value', (s) => { porId('conexion').dataset.estado = s.val() ? 'ok' : 'error'; });
  const escuchar = (nodo, alCambiar) => sala.child(nodo).on('value', (s) => alCambiar(s.val()));
  escuchar('estado', (v) => { estado = v || { juego: 'hub', fase: 'hub' }; pintarTodo(); });
  escuchar('jugadores', (v) => { jugadores = v || {}; pintarAhora(); pintarJugadores(); });
  escuchar('fotos', (v) => { fotos = v || {}; pintarJugadores(); });
  escuchar('participantes', (v) => { participantes = v || {}; pintarAhora(); });
  escuchar('juegos', (v) => { infoJuegos = v || {}; pintarTodo(); });
  escuchar('ajustes', (v) => { ajustes = Object.assign({}, AJUSTES_INICIALES, v); pintarAhora(); pintarJuegos(); });
  escuchar('tv', (v) => { tv = v || {}; pintarTele(); });
  escuchar('host', (v) => { host = v; pintarTele(); });
  document.addEventListener('pointerdown', mantenerPantallaEncendida, { once: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') mantenerPantallaEncendida(); });
}

iniciar();
