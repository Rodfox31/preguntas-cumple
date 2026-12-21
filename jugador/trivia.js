/* =========================================================
   JUEGOS DEL CUMPLE — Trivia (celular)
   El celular no sabe las preguntas ni las respuestas: solo muestra los
   botones de colores y manda la opción elegida.
   ========================================================= */
'use strict';

JUEGOS_CELU.trivia = (() => {
  const respondidas = {};   // clave de pregunta → opción enviada
  const chequeadas = {};    // claves cuya respuesta previa ya se buscó en Firebase
  let botonesDe = null;     // clave de la pregunta cuyos botones están en pantalla
  let timer = null;

  const claveActual = () => `${estado.partida}-${estado.indice}`;
  const finMs = () => estado.inicio + estado.duracion * 1000;
  const llegoTarde = () => participantes[id] > estado.inicio;

  function render(yo) {
    if (estado.fase !== 'pregunta') {
      salir();
      mostrarResultado(yo);
      return;
    }
    const clave = claveActual();
    if (llegoTarde()) {
      salir();
      esperar('👋', '¡Bienvenido!', 'Entras en la próxima pregunta. Mientras tanto, mira la tele.');
    } else if (respondidas[clave] !== undefined) {
      salir();
      mostrarEnviada(respondidas[clave]);
    } else if (ahora() > finMs()) {
      salir();
      esperar('⏱', '¡Se acabó el tiempo!', 'Los resultados están en la tele.');
    } else {
      mostrarBotones(clave);
      buscarRespuestaPrevia(clave);
    }
  }

  /** Si recargó la página después de responder, no se le vuelven a mostrar los botones. */
  function buscarRespuestaPrevia(clave) {
    if (chequeadas[clave]) return;
    chequeadas[clave] = true;
    sala.child(`respuestas/${clave}/${id}`).once('value').then((s) => {
      if (s.exists() && respondidas[clave] === undefined) {
        respondidas[clave] = s.val().opcion;
        renderizar();
      }
    }).catch(() => {});
  }

  function mostrarBotones(clave) {
    if (vistaActual === 'vPregunta' && botonesDe === clave) return;
    porId('jNumero').textContent = `Pregunta ${estado.indice + 1} de ${estado.total}`;
    const botones = porId('jBotones');
    botones.textContent = '';
    botones.dataset.cantidad = estado.opciones;
    for (let i = 0; i < estado.opciones; i++) {
      const boton = crear('button', `j-opcion j-opcion--${FORMAS[i].clase}`);
      boton.type = 'button';
      boton.setAttribute('aria-label', `Respuesta ${i + 1}: ${FORMAS[i].nombre}`);
      boton.appendChild(iconoForma(i));
      boton.addEventListener('click', () => responder(i, clave));
      botones.appendChild(boton);
    }
    mostrarVista('vPregunta');
    botonesDe = clave;
    clearInterval(timer);
    timer = setInterval(paso, 250);
    paso();
  }

  function paso() {
    const segundos = Math.max(0, Math.ceil((finMs() - ahora()) / 1000));
    porId('jTiempo').textContent = segundos;
    porId('jTiempo').classList.toggle('urgente', segundos <= 5);
    if (segundos <= 0) renderizar();
  }

  function salir() {
    clearInterval(timer);
    timer = null;
    botonesDe = null;
  }

  function responder(opcion, clave) {
    if (respondidas[clave] !== undefined || !estado || claveActual() !== clave || ahora() > finMs()) return;
    respondidas[clave] = opcion;
    sonido.tocar('pop');
    vibrar(30);
    renderizar();

    // La hora la pone el servidor: así nadie gana por tener el reloj adelantado
    const ref = sala.child(`respuestas/${clave}/${id}`);
    ref.set({ opcion, ts: MARCA_SERVIDOR() }).catch(async () => {
      // Si ya había una respuesta guardada (por ejemplo, doble toque), está todo bien
      const previa = await ref.once('value').catch(() => null);
      if (previa && previa.exists()) return;
      delete respondidas[clave];
      avisoBreve('No se pudo enviar la respuesta. Toca de nuevo.');
      renderizar();
    });
  }

  function mostrarEnviada(opcion) {
    const elegida = porId('jElegida');
    elegida.textContent = '';
    elegida.className = `j-elegida j-opcion--${FORMAS[opcion].clase}`;
    elegida.appendChild(iconoForma(opcion));
    mostrarVista('vEnviada');
  }

  function mostrarResultado(yo) {
    const u = yo.ultima;
    if (!u || u.partida !== estado.partida || u.indice !== estado.indice) {
      esperar('👀', 'Mira la tele', 'Entras en la próxima pregunta.');
      return;
    }
    const vista = porId('vResultado');
    vista.classList.toggle('j-resultado--bien', u.acierto);
    vista.classList.toggle('j-resultado--mal', !u.acierto);
    const sinResponder = u.opcion === -1;
    porId('resIcono').textContent = u.acierto ? '✔' : (sinResponder ? '⏱' : '✖');
    porId('resTitulo').textContent = u.acierto ? '¡Correcto!'
      : (llegoTarde() ? 'Esta no la jugaste' : (sinResponder ? 'Sin respuesta a tiempo' : 'Incorrecto'));
    porId('resSuma').textContent = `+${formatoMiles(u.puntos)}`;
    porId('resRacha').hidden = !((yo.racha || 0) >= 2);
    porId('resRacha').textContent = `🔥 ${yo.racha} seguidas`;
    const lista = listaDe(jugadores).filter((j) => participantes[j.id]);
    const puesto = lista.filter((j) => (j.puntos || 0) > (yo.puntos || 0)).length + 1;
    porId('resPuesto').textContent = `${puesto}° de ${lista.length} · ${formatoMiles(yo.puntos)} en la trivia`;
    mostrarVista('vResultado');
    unaVez(claveActual(), () => {
      if (u.acierto) {
        sonido.tocar('correcto');
        vibrar([40, 40, 80]);
      } else if (!llegoTarde()) {
        sonido.tocar('incorrecto');
        vibrar(200);
      }
    });
  }

  return { render, salir };
})();
