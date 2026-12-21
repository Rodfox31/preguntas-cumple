/* =========================================================
   JUEGOS DEL CUMPLE — Carrera de toques (pantalla de la TV)

   Fases: sala → corriendo → podio → tabla
   Cada celular cuenta sus toques y manda el total varias veces por segundo a
   toques/<partida>/<id>. Quien llega a la meta manda también la hora del
   servidor, que define el orden de llegada.
   ========================================================= */
'use strict';

JUEGOS_TV.carrera = (() => {
  const CUENTA_MS = 4000;      // 3, 2, 1 antes de largar
  const TOLERANCIA_MS = 1000;  // para los toques que vienen en camino

  const pista = porId('pista');
  const cuenta = porId('carreraCuenta');
  const tiempo = porId('carreraTiempo');

  let toques = {};
  let refToques = null;
  let timer = null;
  let carriles = {};           // id → elementos de su carril
  let ultimaCuenta = null;
  let llegaron = [];           // ids en la meta (para el sonido y la medalla)

  const finMs = () => estado.inicio + estado.limite * 1000;
  const corredores = () => (estado.corredores || []).filter((id) => jugadores[id] && participantes[id]);
  const cantidad = (id) => Math.max(0, Math.min(estado.meta, Number(toques[id] && toques[id].n) || 0));
  const llegada = (id) => {
    const t = toques[id];
    return t && typeof t.llegada === 'number' && t.n >= estado.meta ? t.llegada : null;
  };

  async function empezar() {
    soltar();
    await fijarEstado({
      juego: 'carrera',
      fase: 'corriendo',
      partida: estado.partida,
      inicio: Math.round(ahora() + CUENTA_MS),
      limite: CARRERA.segundosMaximo,
      meta: ajustes.meta,
      corredores: participanConectados().map((j) => j.id),
    });
    mostrar();
  }

  function mostrar() {
    soltar();
    armarPista();
    mostrarPantalla('carrera');
    refToques = sala.child(`toques/${estado.partida}`);
    refToques.on('value', (s) => {
      toques = s.val() || {};
      pintarPista();
      revisarFin();
    });
    timer = setInterval(paso, 100);
    paso();
  }

  function armarPista() {
    pista.textContent = '';
    carriles = {};
    const ids = corredores();
    // Con pocos jugadores los carriles son altos; con muchos se achican para que entren todos
    pista.style.setProperty('--carril', `${Math.min(12, 78 / Math.max(1, ids.length)).toFixed(2)}vh`);
    ids.forEach((id) => {
      const j = Object.assign({ id }, jugadores[id]);
      const carril = crear('div', 'carril');
      carril.style.setProperty('--color', colorDe(id));
      const recta = crear('div', 'carril-recta');
      const cara = avatarDe(j);
      const medalla = crear('span', 'carril-medalla');
      recta.append(cara, medalla);
      carril.append(crear('span', 'carril-nombre', comoSeLlama(j)), recta);
      pista.appendChild(carril);
      carriles[id] = { carril, cara, medalla };
    });
  }

  function pintarPista() {
    const enMeta = Object.keys(carriles).filter((id) => llegada(id) !== null).sort((a, b) => llegada(a) - llegada(b));
    Object.keys(carriles).forEach((id) => {
      const avance = cantidad(id) / estado.meta;
      carriles[id].cara.style.left = `calc((100% - var(--carril) * 0.84) * ${avance.toFixed(4)})`;
      const puesto = enMeta.indexOf(id) + 1;
      carriles[id].carril.classList.toggle('carril--llego', puesto > 0);
      carriles[id].medalla.textContent = puesto ? (MEDALLAS[puesto] || `${puesto}°`) : '';
    });
    if (enMeta.length > llegaron.length) sonido.tocar('correcto');
    llegaron = enMeta;
  }

  function paso() {
    const falta = estado.inicio - ahora();
    const numero = falta > 0 ? Math.min(3, Math.ceil(falta / 1000)) : (falta > -900 ? 0 : null);
    if (numero !== ultimaCuenta) {
      ultimaCuenta = numero;
      cuenta.hidden = numero === null;
      if (numero !== null) {
        cuenta.textContent = numero || '¡YA!';
        // Reinicia la animación del número
        cuenta.classList.remove('late');
        void cuenta.offsetWidth;
        cuenta.classList.add('late');
        sonido.tocar(numero ? 'pitido' : 'largada', numero);
      }
    }
    tiempo.textContent = `⏱ ${Math.max(0, Math.min(estado.limite, Math.ceil((finMs() - ahora()) / 1000)))}`;
    revisarFin();
  }

  /** Termina cuando llegaron todos los que siguen conectados o se acabó el tiempo. */
  let cierrePedido = '';
  function revisarFin() {
    const clave = claveDe(estado);
    if (estado.fase !== 'corriendo' || cierrePedido === clave) return;
    const pendientes = corredores().filter((id) => jugadores[id].conectado && llegada(id) === null);
    const todos = ahora() > estado.inicio && pendientes.length === 0;
    if (!todos && ahora() < finMs() + TOLERANCIA_MS) return;
    cierrePedido = clave;
    // Una pausa breve para que se vea la última llegada
    setTimeout(() => enFila(terminar, clave).then(() => {
      if (claveDe(estado) === clave) cierrePedido = ''; // falló: se vuelve a intentar
    }), todos ? 1200 : 0);
  }

  async function terminar() {
    toques = (await sala.child(`toques/${estado.partida}`).once('value')).val() || {};
    const orden = corredores().map((id) => ({ id, n: cantidad(id), llegada: llegada(id) }))
      .sort((a, b) => {
        if (a.llegada !== null && b.llegada !== null) return a.llegada - b.llegada;
        if (a.llegada !== null || b.llegada !== null) return a.llegada !== null ? -1 : 1;
        return b.n - a.n;
      });
    const total = orden.length;
    const conPuesto = conPuestos(orden, (c) => (c.llegada !== null ? `llegada ${c.llegada}` : c.n));
    await terminarJuego(conPuesto.map((c) => ({
      id: c.id,
      puesto: c.puesto,
      puntos: puntosPorPuesto(c, total),
      detalle: c.llegada !== null
        ? `${(Math.max(0, c.llegada - estado.inicio) / 1000).toFixed(1).replace('.', ',')} s`
        : `${c.n} de ${estado.meta} toques`,
    })));
  }

  /** El primero suma puntosPrimero, el último 1 y el resto, parejo en el medio. Sin toques: 0. */
  function puntosPorPuesto(c, total) {
    if (c.n === 0) return 0;
    if (total === 1) return CARRERA.puntosPrimero;
    const puntos = Math.round(CARRERA.puntosPrimero - ((c.puesto - 1) * (CARRERA.puntosPrimero - 1)) / (total - 1));
    // Con muchos corredores el redondeo igualaría al segundo con el primero
    return c.puesto === 1 ? puntos : Math.min(puntos, CARRERA.puntosPrimero - 1);
  }

  function soltar() {
    clearInterval(timer);
    timer = null;
    if (refToques) refToques.off();
    refToques = null;
    toques = {};
    llegaron = [];
    ultimaCuenta = null;
    cuenta.hidden = true;
  }

  return {
    alAbrir: () => ({}),
    empezar,
    mostrar,
    avanzar: async () => {}, // la carrera termina sola
    terminar,
    alCambiarJugadores: revisarFin,
    soltar,
  };
})();
