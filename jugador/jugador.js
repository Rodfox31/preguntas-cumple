/* =========================================================
   JUEGOS DEL CUMPLE — celular: perfil, inicio y entrada a los juegos.
   Se carga último.
   ========================================================= */
'use strict';

const CLAVE_JUGADOR = 'juegos.jugador';

/* ---------------------------------------------------------
   Jugador guardado en este celular
   - sessionStorage: esta pestaña (si se recarga, vuelve sí o sí con su jugador).
   - localStorage: el navegador (si se cerró y se vuelve a escanear el QR).
   --------------------------------------------------------- */

function leerGuardado(almacen) {
  try { return JSON.parse(window[almacen].getItem(CLAVE_JUGADOR)) || {}; } catch (e) { return {}; }
}

function guardar(datos) {
  ['localStorage', 'sessionStorage'].forEach((almacen) => {
    try { window[almacen].setItem(CLAVE_JUGADOR, JSON.stringify(datos)); } catch (e) { /* sin almacenamiento */ }
  });
}

/* ---------------------------------------------------------
   Arranque
   --------------------------------------------------------- */

async function iniciar() {
  porId('titulo').textContent = TITULO;
  document.title = `Jugar · ${TITULO.replace(/[¡!]/g, '').trim()}`;
  if (!db) {
    mensaje({ emoji: '🔧', titulo: 'Falta configurar', texto: 'La configuración de Firebase va en config.js.' });
    return;
  }

  db.ref('.info/connected').on('value', (s) => {
    conectado = s.val() === true;
    actualizarAviso();
    if (conectado) registrarPresencia();
  });
  sala.child('tv/titulo').on('value', (s) => { porId('titulo').textContent = s.val() || TITULO; });

  // ¿Ya había entrado? Vuelve con sus puntos
  const dePestania = leerGuardado('sessionStorage').id;
  const delNavegador = leerGuardado('localStorage').id;
  for (const guardado of [dePestania, delNavegador]) {
    if (!guardado) continue;
    try {
      const j = (await sala.child(`jugadores/${guardado}`).once('value')).val();
      // Uno guardado en el navegador solo se recupera si no lo está usando otra pestaña
      if (j && typeof j.nombre === 'string' && (guardado === dePestania || !j.conectado)) {
        entrar(guardado);
        return;
      }
    } catch (e) { /* si falla, que entre de nuevo */ }
  }
  abrirPerfil();
}

function entrar(idJugador) {
  id = idJugador;
  estado = null;
  sala.child(`fotos/${id}`).once('value').then((s) => {
    miFoto = s.val() || '';
    renderizar();
  }).catch(() => {});
  registrarPresencia();

  let faltan = 3; // no se pinta nada hasta tener estado, jugadores y participantes
  const escuchar = (nodo, alCambiar) => {
    let primera = true;
    sala.child(nodo).on('value', (s) => {
      alCambiar(s.val());
      if (primera) { primera = false; faltan--; }
      if (faltan <= 0) renderizar();
    });
  };
  escuchar('estado', (v) => { estado = v || { juego: 'hub', fase: 'hub' }; });
  escuchar('participantes', (v) => { participantes = v || {}; });
  escuchar('jugadores', (v) => {
    jugadores = v || {};
    if (id && (!jugadores[id] || typeof jugadores[id].nombre !== 'string')) quedoAfuera();
  });
  sala.child('juegos').on('value', (s) => { infoJuegos = s.val() || {}; renderizar(); });
  sala.child('host/conectado').on('value', (s) => { hostConectado = s.val() !== false; actualizarAviso(); });
  mantenerPantallaEncendida();
}

/** Marca al jugador como conectado y le pide a Firebase que lo marque desconectado si se corta. */
function registrarPresencia() {
  if (!id || !conectado) return;
  const yo = sala.child(`jugadores/${id}`);
  // Solo si el jugador sigue existiendo (si no, se crearía uno "fantasma" sin nombre)
  yo.child('nombre').once('value').then((n) => {
    if (!n.exists() || !id) return;
    yo.child('conectado').onDisconnect().set(false);
    yo.child('conectado').set(true);
  }).catch(() => {});
}

function soltarTodo() {
  Object.keys(JUEGOS_CELU).forEach((j) => JUEGOS_CELU[j].salir());
  ['estado', 'participantes', 'jugadores', 'juegos', 'host/conectado'].forEach((nodo) => sala.child(nodo).off());
  if (id) sala.child(`jugadores/${id}/conectado`).onDisconnect().cancel();
  id = null;
  miFoto = '';
  porId('jCabecera').hidden = true;
  porId('salirJuego').hidden = true;
  guardar({});
  actualizarAviso();
}

let saliendo = false;
function quedoAfuera() {
  const voluntario = saliendo;
  saliendo = false;
  soltarTodo();
  if (voluntario) abrirPerfil();
  else mensaje({ emoji: '👋', titulo: 'La sesión terminó', texto: 'El maestro reinició los juegos.', boton: 'Volver a entrar', alTocar: () => abrirPerfil() });
}

/* ---------------------------------------------------------
   Perfil: nombre, apodo y foto o avatar
   --------------------------------------------------------- */

const perfil = { avatar: AVATARES[0], foto: '', editando: false };

function abrirPerfil(yo) {
  perfil.editando = !!yo;
  perfil.avatar = yo ? yo.avatar : AVATARES[Math.floor(aleatorio() * AVATARES.length)];
  perfil.foto = yo ? miFoto : '';
  porId('inputNombre').value = yo ? yo.nombre : '';
  porId('inputApodo').value = yo ? (yo.apodo || '') : '';
  porId('botonPerfil').textContent = yo ? 'Guardar' : '¡Entrar!';
  porId('cancelarPerfil').hidden = !yo;
  porId('errorPerfil').hidden = true;
  pintarPerfil();
  mostrarVista('vPerfil');
}

function pintarPerfil() {
  const cara = porId('perfilAvatar');
  cara.textContent = '';
  cara.appendChild(crearAvatar({ id: id || 'nuevo', avatar: perfil.avatar }, perfil.foto));
  porId('quitarFoto').hidden = !perfil.foto;
  const lista = porId('listaAvatares');
  lista.textContent = '';
  AVATARES.forEach((avatar) => {
    const boton = crear('button', 'j-avatar-opcion', avatar);
    boton.type = 'button';
    boton.setAttribute('aria-pressed', String(!perfil.foto && avatar === perfil.avatar));
    boton.addEventListener('click', () => {
      perfil.avatar = avatar;
      perfil.foto = '';
      pintarPerfil();
    });
    lista.appendChild(boton);
  });
}

function errorPerfil(texto) {
  porId('errorPerfil').textContent = texto;
  porId('errorPerfil').hidden = !texto;
}

/** Recorta la foto al centro y la achica: queda de unos 15 KB. */
function achicarFoto(archivo) {
  return new Promise((resolver, rechazar) => {
    const img = new Image();
    const url = URL.createObjectURL(archivo);
    img.onload = () => {
      const lado = Math.min(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      canvas.getContext('2d').drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, 256, 256);
      URL.revokeObjectURL(url);
      resolver(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rechazar(new Error('imagen'));
    };
    img.src = url;
  });
}

porId('inputFoto').addEventListener('change', async (e) => {
  const archivo = e.target.files[0];
  e.target.value = '';
  if (!archivo) return;
  try {
    perfil.foto = await achicarFoto(archivo);
    errorPerfil('');
    pintarPerfil();
  } catch (error) {
    errorPerfil('No se pudo abrir esa imagen. Prueba con otra o elige un avatar.');
  }
});

porId('quitarFoto').addEventListener('click', () => {
  perfil.foto = '';
  pintarPerfil();
});

porId('cancelarPerfil').addEventListener('click', () => {
  perfil.editando = false;
  renderizar();
});

porId('formPerfil').addEventListener('submit', async (e) => {
  e.preventDefault();
  const limpiar = (campo) => porId(campo).value.replace(/\s+/g, ' ').trim();
  const nombre = limpiar('inputNombre');
  const apodo = limpiar('inputApodo');
  if (!nombre) {
    errorPerfil('Falta el nombre.');
    return;
  }
  porId('botonPerfil').disabled = true;
  errorPerfil('');
  try {
    await guardarPerfil(nombre, apodo);
  } catch (error) {
    errorPerfil(/permission/i.test(String(error && (error.code || error.message)))
      ? 'Firebase rechazó el acceso: faltan las reglas de la base.'
      : error.message || 'No se pudo guardar. Prueba de nuevo.');
  } finally {
    porId('botonPerfil').disabled = false;
  }
});

async function guardarPerfil(nombre, apodo) {
  const todos = listaDe((await sala.child('jugadores').once('value')).val());
  const visible = (apodo || nombre).toLowerCase();
  const igual = todos.find((j) => j.id !== id && comoSeLlama(j).toLowerCase() === visible);
  const eraNuevo = !id;

  // La misma persona desde otro navegador: mismo nombre y apodo, y el otro ya no está conectado
  if (igual && eraNuevo && !igual.conectado && igual.nombre.toLowerCase() === nombre.toLowerCase() &&
      confirm(`${comoSeLlama(igual)} ya está en el ranking con ${textoPuntos(totalDe(igual))}. ¿Continuar con ese jugador?`)) {
    guardar({ id: igual.id });
    entrar(igual.id);
    return;
  }
  if (igual) throw new Error('Ese apodo ya está en uso. Elige otro.');
  if (eraNuevo && todos.length >= MAX_JUGADORES) throw new Error(`Ya hay ${MAX_JUGADORES} jugadores, que es el máximo.`);

  const mio = id || idAleatorio(12);
  const cambios = {};
  const poner = (campo, valor) => { cambios[`jugadores/${mio}/${campo}`] = valor; };
  poner('nombre', nombre);
  poner('apodo', apodo || null);
  poner('avatar', perfil.avatar);
  cambios[`fotos/${mio}`] = perfil.foto || null;
  if (eraNuevo) {
    poner('puntos', 0);
    poner('conectado', true);
    poner('unido', MARCA_SERVIDOR());
  }
  await sala.update(cambios);
  miFoto = perfil.foto;
  perfil.editando = false;
  if (eraNuevo) {
    guardar({ id: mio });
    entrar(mio);
  } else {
    renderizar();
  }
}

/* ---------------------------------------------------------
   Qué se muestra en cada momento
   --------------------------------------------------------- */

function renderizar() {
  const yo = id && jugadores[id];
  if (!yo || !estado) return;
  pintarCabecera(yo);
  const enJuego = !!JUEGOS_CELU[estado.juego];
  const enFinal = estado.fase === 'podio' || estado.fase === 'tabla';
  Object.keys(JUEGOS_CELU).forEach((j) => { if (j !== estado.juego || enFinal || !participo()) JUEGOS_CELU[j].salir(); });
  porId('salirJuego').hidden = !(enJuego && participo() && !enFinal && estado.fase !== 'corriendo');

  if (perfil.editando) return;
  const mio = enFinal && (estado.resultados || []).find((f) => f.id === id);
  if (mio) mostrarFinal(mio);
  else if (enJuego && participo() && !enFinal) {
    if (estado.fase === 'sala') {
      esperar(JUEGOS[estado.juego].emoji, `¡Estás en la ${JUEGOS[estado.juego].nombre}!`, 'Empieza en un momento. Mira la tele.');
    } else {
      JUEGOS_CELU[estado.juego].render(Object.assign({ id }, yo));
    }
  } else mostrarInicio(yo);
}

function pintarCabecera(yo) {
  porId('jCabecera').hidden = false;
  porId('jNombre').textContent = comoSeLlama(yo);
  porId('jPuntos').textContent = textoPuntos(totalDe(yo));
  pintarCara('jAvatar', yo);
}

/** La foto solo se vuelve a crear si cambió (el estado llega muy seguido). */
function pintarCara(destino, yo) {
  const e = porId(destino);
  const clave = `${yo.avatar}|${miFoto.length}|${miFoto.slice(-24)}`;
  if (e.dataset.clave === clave) return;
  e.dataset.clave = clave;
  e.textContent = '';
  e.appendChild(crearAvatar(Object.assign({ id }, yo), miFoto));
}

function mostrarInicio(yo) {
  const ranking = rankingGeneral(jugadores);
  const mio = ranking.find((j) => j.id === id);
  const total = totalDe(yo);
  pintarCara('inicioAvatar', yo);
  porId('inicioNombre').textContent = comoSeLlama(yo);
  porId('inicioPuesto').textContent = total > 0 ? `${mio.puesto}° de ${ranking.length}` : 'Todavía sin puntos';
  porId('inicioTotal').textContent = formatoPuntos(total);
  porId('inicioUnidad').textContent = total === 1 ? 'punto' : 'puntos';

  const lista = porId('jJuegos');
  lista.textContent = '';
  let hayAbierto = false;
  ORDEN_JUEGOS.forEach((juego) => {
    const info = infoJuegos[juego] || {};
    const abierto = estado.juego === juego && estado.fase !== 'podio' && estado.fase !== 'tabla';
    hayAbierto = hayAbierto || abierto;
    const tarjeta = crear('div', `j-juego${abierto ? ' j-juego--abierto' : ''}${info.cerrado ? ' j-juego--cerrado' : ''}`);
    const textos = crear('div', 'j-juego-textos');
    textos.append(crear('strong', '', JUEGOS[juego].nombre), crear('span', '', info.cerrado && !abierto ? 'Cerrado' : JUEGOS[juego].descripcion));
    tarjeta.append(crear('span', 'j-juego-emoji', JUEGOS[juego].emoji), textos);
    if (abierto) {
      const boton = crear('button', 'j-juego-entrar', 'Entrar');
      boton.type = 'button';
      boton.addEventListener('click', () => {
        sonido.tocar('pop');
        sala.child(`participantes/${id}`).set(MARCA_SERVIDOR()).catch(() => avisoBreve('No se pudo entrar. Prueba de nuevo.'));
      });
      tarjeta.appendChild(boton);
    } else {
      tarjeta.appendChild(crear('span', 'j-juego-puntos', formatoPuntos(puntosEn(yo, juego))));
    }
    lista.appendChild(tarjeta);
  });
  porId('inicioPista').textContent = hayAbierto ? '¡Hay un juego abierto!' : 'Cuando se abra un juego, aparecerá aquí el botón para entrar.';
  mostrarVista('vInicio');
  if (hayAbierto) {
    unaVez(`abierto-${estado.partida}`, () => {
      sonido.tocar('entrada');
      vibrar([60, 40, 60]);
    });
  }
}

function mostrarFinal(mio) {
  const final = estado.juego === 'final';
  porId('finalMedalla').textContent = MEDALLAS[mio.puesto] || '🎉';
  porId('finalTitulo').textContent = mio.puesto === 1
    ? (final ? '¡Ganaste la fiesta!' : '¡Ganaste!')
    : `${mio.puesto}° de ${estado.resultados.length}`;
  porId('finalPuntos').textContent = (final ? '' : '+') + textoPuntos(mio.puntos);
  porId('finalDetalle').textContent = mio.detalle || '';
  mostrarVista('vFinal');
  unaVez(`${estado.partida}-${estado.juego}-podio`, () => {
    if (mio.puesto <= 3) {
      sonido.tocar('fanfarria');
      vibrar([80, 60, 80, 60, 300]);
    }
  });
}

/* ---------------------------------------------------------
   Botones y varios
   --------------------------------------------------------- */

porId('editarPerfil').addEventListener('click', () => abrirPerfil(jugadores[id]));

porId('salirJuego').addEventListener('click', () => {
  if (estado.fase !== 'sala' && !confirm('¿Salir de este juego? No sumarás los puntos de esta partida.')) return;
  sala.child(`participantes/${id}`).remove().catch(() => avisoBreve('No se pudo salir. Revisa la conexión.'));
});

porId('salirFiesta').addEventListener('click', async () => {
  if (!confirm('¿Salir y borrar tu jugador? Se pierden todos tus puntos.')) return;
  saliendo = true;
  const cambios = {};
  cambios[`jugadores/${id}`] = null;
  cambios[`fotos/${id}`] = null;
  cambios[`participantes/${id}`] = null;
  try {
    await sala.child(`jugadores/${id}/conectado`).onDisconnect().cancel();
    await sala.update(cambios); // el aviso de jugadores se encarga del resto
  } catch (e) {
    saliendo = false;
    avisoBreve('No se pudo salir. Revisa la conexión.');
  }
});

// Cualquier toque habilita el sonido (los celulares lo exigen)
document.addEventListener('pointerdown', () => sonido.activar());

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && id) mantenerPantallaEncendida();
});

iniciar();
