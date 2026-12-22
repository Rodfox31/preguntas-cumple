/* =========================================================
   JUEGOS DEL CUMPLE — Trivia (pantalla de la TV)

   Fases: sala → pregunta → resultados → pregunta → … → podio → tabla
   El puntaje de cada pregunta es estilo Kahoot; al terminar, los puntos de
   la partida se pasan a la escala del ranking (PUNTOS_TRIVIA_POR_PUNTO).
   ========================================================= */
'use strict';

JUEGOS_TV.trivia = (() => {
  // Margen para las respuestas del último instante, que tardan un poco en llegar al servidor.
  const TOLERANCIA_MS = 1000;
  const CIRCUNFERENCIA_RELOJ = 2 * Math.PI * 44;
  const CLAVE_USADAS = 'trivia.usadas';

  const el = {};
  ['preguntaNumero', 'reloj', 'relojArco', 'relojNumero', 'respondieron', 'habilitados', 'preguntaTexto', 'opciones',
    'resNumero', 'resPregunta', 'resCorrecta', 'grafico', 'tabla', 'pistaResultados'].forEach((id) => { el[id] = porId(id); });

  let respuestas = {};       // id → { opcion, ts } de la pregunta actual
  let refRespuestas = null;
  let timerReloj = null;
  let ultimoSegundo = null;

  /** Incorrecta o sin responder: 0. Correcta: según la velocidad (ESCALA_TRIVIA en config.js). */
  function puntosPorRespuesta(acierto, msTardados, msTotales) {
    if (!acierto) return 0;
    const fraccion = Math.min(Math.max(msTardados / msTotales, 0), 1);
    return Math.round(ESCALA_TRIVIA.alInstante - (ESCALA_TRIVIA.alInstante - ESCALA_TRIVIA.alFinal) * fraccion);
  }

  /** La partida usa un subconjunto de PREGUNTAS, en el orden guardado en estado.orden. */
  const preguntaActual = () => PREGUNTAS[estado.orden[estado.indice]];
  const refActual = () => sala.child(`respuestas/${estado.partida}-${estado.indice}`);

  const porPuntos = () => participan().sort((a, b) => (b.puntos || 0) - (a.puntos || 0) || comoSeLlama(a).localeCompare(comoSeLlama(b)));

  /** Pueden responder: los conectados que entraron antes de que empezara la pregunta. */
  const habilitados = () => participanConectados().filter((j) => participantes[j.id] <= estado.inicio);

  /* ---------- Partida ---------- */

  function alAbrir() {
    const cambios = {};
    listaDe(jugadores).forEach((j) => {
      cambios[`jugadores/${j.id}/puntos`] = 0;
      cambios[`jugadores/${j.id}/racha`] = 0;
      cambios[`jugadores/${j.id}/ultima`] = null;
    });
    return cambios;
  }

  const empezar = () => irAPregunta(0, elegirPreguntas());

  const nivelElegido = () => (NIVELES[ajustes.nivel] ? ajustes.nivel : AJUSTES_INICIALES.nivel);
  const detalleSala = () => `Nivel ${NIVELES[nivelElegido()].nombre.toLowerCase()}`;

  /** Cuántas preguntas tocan de cada tema para mantener la proporción del nivel. */
  function repartir(grupos, cantidad, total) {
    const partes = mezclar(Object.keys(grupos)).map((tema) => {
      const exacto = (cantidad * grupos[tema].length) / total;
      return { tema, cuantas: Math.floor(exacto), resto: exacto % 1 };
    });
    let faltan = cantidad - partes.reduce((suma, p) => suma + p.cuantas, 0);
    partes.sort((a, b) => b.resto - a.resto).forEach((p) => {
      if (faltan > 0) { p.cuantas++; faltan--; }
    });
    return partes;
  }

  /**
   * Elige al azar las preguntas del nivel (devuelve sus posiciones en PREGUNTAS).
   * Recuerda las que ya salieron (en esta TV): en cada tema usa primero las
   * nuevas y, cuando no alcanzan, completa con otras y empieza a contar de nuevo.
   */
  function elegirPreguntas() {
    let usadas = [];
    try { usadas = JSON.parse(localStorage.getItem(CLAVE_USADAS)) || []; } catch (e) { usadas = []; }
    const nivel = nivelElegido();
    const grupos = {};           // tema → posiciones
    let total = 0;
    PREGUNTAS.forEach((p, i) => {
      if (p.nivel !== nivel) return;
      (grupos[p.tema] = grupos[p.tema] || []).push(i);
      total++;
    });
    const cantidad = Math.max(1, Math.min(ajustes.preguntas, total));
    let elegidas = [];
    repartir(grupos, cantidad, total).forEach(({ tema, cuantas }) => {
      const yaSalio = (i) => usadas.indexOf(PREGUNTAS[i].id) !== -1;
      const nuevas = mezclar(grupos[tema].filter((i) => !yaSalio(i)));
      const repetidas = mezclar(grupos[tema].filter(yaSalio));
      const deEsteTema = nuevas.concat(repetidas).slice(0, cuantas);
      if (nuevas.length < cuantas) {
        const ids = grupos[tema].map((i) => PREGUNTAS[i].id);
        usadas = usadas.filter((id) => ids.indexOf(id) === -1);
      }
      usadas = usadas.concat(deEsteTema.map((i) => PREGUNTAS[i].id));
      elegidas = elegidas.concat(deEsteTema);
    });
    try { localStorage.setItem(CLAVE_USADAS, JSON.stringify(usadas)); } catch (e) { /* sin almacenamiento */ }
    return mezclar(elegidas);
  }

  async function irAPregunta(indice, orden) {
    const p = PREGUNTAS[orden[indice]];
    soltar();
    const nuevo = {
      juego: 'trivia',
      fase: 'pregunta',
      partida: estado.partida,
      indice,
      total: orden.length,
      orden,
      duracion: p.tiempo || NIVELES[p.nivel].tiempo,
      opciones: p.opciones.length,
      inicio: MARCA_SERVIDOR(),
    };
    await sala.child('estado').set(nuevo);
    // La hora de inicio la pone el servidor: se lee la que quedó guardada
    const inicio = (await sala.child('estado/inicio').once('value')).val();
    estado = Object.assign({}, nuevo, { inicio });
    mostrar();
    sonido.tocar('pregunta');
  }

  function mostrar() {
    soltar();
    if (estado.fase === 'pregunta') {
      mostrarPregunta();
      escucharRespuestas();
      arrancarReloj();
    } else {
      mostrarResultados();
    }
  }

  async function avanzar(forzar) {
    if (estado.fase === 'resultados') {
      if (estado.indice + 1 < estado.orden.length) await irAPregunta(estado.indice + 1, estado.orden);
      else await terminar();
    } else if (forzar) {
      await cerrarPregunta();
    }
    // Con OK, durante una pregunta no se hace nada: se espera el reloj o que respondan todos
  }

  async function terminar() {
    const filas = conPuestos(porPuntos(), (j) => j.puntos || 0).map((j) => ({
      id: j.id,
      puesto: j.puesto,
      puntos: puntosFinales(j.puntos),
      detalle: `${formatoMiles(j.puntos)} en la trivia`,
    }));
    await terminarJuego(filas);
  }

  function soltar() {
    clearInterval(timerReloj);
    timerReloj = null;
    if (refRespuestas) refRespuestas.off();
    refRespuestas = null;
    respuestas = {};
  }

  /* ---------- Pregunta en curso ---------- */

  const encabezado = () => `Pregunta ${estado.indice + 1} de ${estado.orden.length} · ${TEMAS[preguntaActual().tema]}`;

  function mostrarPregunta() {
    const p = preguntaActual();
    mostrarPantalla('pregunta');
    el.preguntaNumero.textContent = encabezado();
    el.preguntaTexto.textContent = p.pregunta;
    el.preguntaTexto.classList.toggle('larga', p.pregunta.length > 70);

    el.opciones.textContent = '';
    p.opciones.forEach((texto, i) => {
      const opcion = crear('div', `opcion opcion--${FORMAS[i].clase}`);
      opcion.append(iconoForma(i), crear('span', 'opcion-texto', texto));
      el.opciones.appendChild(opcion);
    });
    actualizarContador();
    requestAnimationFrame(pintarQR);
  }

  function escucharRespuestas() {
    refRespuestas = refActual();
    refRespuestas.on('value', (s) => {
      const nuevas = s.val() || {};
      if (Object.keys(nuevas).length > Object.keys(respuestas).length) sonido.tocar('pop');
      respuestas = nuevas;
      actualizarContador();
    });
  }

  function actualizarContador() {
    if (estado.fase !== 'pregunta') return;
    const lista = habilitados();
    const cuantos = lista.filter((j) => respuestas[j.id]).length;
    el.respondieron.textContent = cuantos;
    el.habilitados.textContent = lista.length;
    // Si ya respondieron todos, no tiene sentido esperar al reloj
    if (lista.length > 0 && cuantos >= lista.length) pedirCierre();
  }

  function arrancarReloj() {
    ultimoSegundo = null;
    const total = estado.duracion * 1000;
    const fin = estado.inicio + total;
    el.relojArco.style.strokeDasharray = CIRCUNFERENCIA_RELOJ.toFixed(1);

    const paso = () => {
      const restante = Math.max(0, fin - ahora());
      const segundos = Math.ceil(restante / 1000);
      el.relojNumero.textContent = segundos;
      el.relojArco.style.strokeDashoffset = (CIRCUNFERENCIA_RELOJ * (1 - restante / total)).toFixed(1);
      el.reloj.classList.toggle('urgente', segundos <= 5);
      if (segundos !== ultimoSegundo) {
        if (ultimoSegundo !== null) {
          if (segundos === 0) sonido.tocar('tiempo');
          else sonido.tocar(segundos <= 5 ? 'pitido' : 'tic', segundos);
        }
        ultimoSegundo = segundos;
      }
      // Se espera un instante extra por las respuestas que vienen en camino
      if (ahora() >= fin + TOLERANCIA_MS) pedirCierre();
    };
    timerReloj = setInterval(paso, 100);
    paso();
  }

  /** Cierra la pregunta una sola vez; si Firebase falla, vuelve a intentar. */
  let cierrePedido = '';
  function pedirCierre() {
    const clave = claveDe(estado);
    if (cierrePedido === clave) return;
    cierrePedido = clave;
    enFila(async () => {
      try {
        await cerrarPregunta();
      } catch (e) {
        setTimeout(() => { cierrePedido = ''; if (clave === claveDe(estado)) pedirCierre(); }, 3000);
        throw e;
      }
    }, clave);
  }

  /** Calcula los puntos de todos y los guarda junto con el cambio de fase, en una sola escritura. */
  async function cerrarPregunta() {
    // Se vuelven a leer las respuestas para no perder ninguna de último momento
    const recibidas = (await refActual().once('value')).val() || {};
    const p = preguntaActual();
    const total = estado.duracion * 1000;
    const fin = estado.inicio + total;
    const conteo = p.opciones.map(() => 0);
    const cambios = {};

    participan().forEach((j) => {
      const r = recibidas[j.id];
      const valida = !!r && typeof r.opcion === 'number' && r.opcion < p.opciones.length &&
        typeof r.ts === 'number' && r.ts <= fin + TOLERANCIA_MS;
      if (valida) conteo[r.opcion]++;
      const acierto = valida && r.opcion === p.correcta;
      const puntos = puntosPorRespuesta(acierto, valida ? r.ts - estado.inicio : 0, total);
      cambios[`jugadores/${j.id}/puntos`] = (j.puntos || 0) + puntos;
      cambios[`jugadores/${j.id}/racha`] = acierto ? (j.racha || 0) + 1 : 0;
      cambios[`jugadores/${j.id}/ultima`] = {
        partida: estado.partida,
        indice: estado.indice,
        opcion: valida ? r.opcion : -1,
        acierto,
        puntos,
      };
    });
    await fijarEstado(Object.assign({}, estado, { fase: 'resultados', correcta: p.correcta, conteo }), cambios);
    mostrar();
    sonido.tocar('revelar');
  }

  /* ---------- Resultados de la pregunta ---------- */

  function mostrarResultados() {
    const p = preguntaActual();
    const ultima = estado.indice + 1 >= estado.orden.length;
    mostrarPantalla('resultados');
    el.resNumero.textContent = encabezado();
    el.resPregunta.textContent = p.pregunta;

    el.resCorrecta.textContent = '';
    const marca = iconoForma(p.correcta);
    marca.classList.add(`forma--${FORMAS[p.correcta].clase}`);
    el.resCorrecta.append(marca, crear('span', 'correcta-texto', p.opciones[p.correcta]));

    // Gráfico de barras: cuántos eligieron cada opción
    const conteo = p.opciones.map((_, i) => Number((estado.conteo || [])[i]) || 0);
    const maximo = Math.max(1, ...conteo);
    el.grafico.textContent = '';
    p.opciones.forEach((opcion, i) => {
      const correcta = i === p.correcta;
      const columna = crear('div', `columna columna--${FORMAS[i].clase}${correcta ? ' columna--correcta' : ''}`);
      const barra = crear('div', 'columna-barra');
      barra.style.height = `${Math.max(4, (conteo[i] / maximo) * 100)}%`;
      const pie = crear('div', 'columna-pie');
      pie.appendChild(iconoForma(i));
      if (correcta) pie.appendChild(crear('span', 'columna-tilde', '✔'));
      columna.append(crear('span', 'columna-numero', String(conteo[i])), barra, pie);
      el.grafico.appendChild(columna);
    });

    pintarTop();
    el.pistaResultados.textContent = ultima ? 'para ver el podio 🏆' : 'para la siguiente pregunta';
  }

  function pintarTop() {
    el.tabla.textContent = '';
    porPuntos().slice(0, 5).forEach((j, i) => {
      const fila = crear('li', 'tabla-fila');
      fila.append(
        crear('span', 'tabla-puesto', String(i + 1)),
        avatarDe(j),
        crear('span', 'tabla-nombre', comoSeLlama(j) + ((j.racha || 0) >= 3 ? ' 🔥' : '')),
        crear('span', 'tabla-puntos', formatoMiles(j.puntos)),
      );
      const u = j.ultima;
      if (u && u.partida === estado.partida && u.indice === estado.indice && u.puntos > 0) {
        fila.appendChild(crear('span', 'tabla-suma', `+${u.puntos}`));
      }
      el.tabla.appendChild(fila);
    });
  }

  function alCambiarJugadores() {
    if (estado.fase === 'pregunta') actualizarContador();
    else if (estado.fase === 'resultados') pintarTop();
  }

  return { detalleSala, alAbrir, empezar, mostrar, avanzar, terminar, alCambiarJugadores, soltar };
})();
