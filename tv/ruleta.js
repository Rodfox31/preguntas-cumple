/* =========================================================
   JUEGOS DEL CUMPLE — Ruleta (pantalla de la TV)

   Fases: sala → turno → girando → resultado → turno → … → podio → tabla
   La fila de turnos se sortea al empezar. En su turno, el jugador gira desde
   el celular (pedidoGiro); también puede girar el maestro o la tele con OK.
   La rueda y el giro vienen del proyecto ruleta-cumple.
   ========================================================= */
'use strict';

JUEGOS_TV.ruleta = (() => {
  const GIRO = { duracionMin: 4500, duracionMax: 6000, vueltasMin: 5, vueltasMax: 7 };
  const FUENTE_NUMEROS = '"Luckiest Guy", "Arial Black", sans-serif';

  const rueda = porId('rueda');
  const marco = porId('marco');
  const flecha = porId('flecha');
  const tirada = porId('tirada');

  let refPedido = null;
  let timer = null;            // reloj del turno o de la tarjeta de resultado
  let rotacion = 0;            // grados, sentido horario
  let animacion = null;
  let indiceActual = 0;
  let anguloFlecha = 0;
  let ultimoFrame = 0;
  let bucleActivo = false;

  const normalizar = (grados) => ((grados % 360) + 360) % 360;
  const aRad = (grados) => (grados * Math.PI) / 180;

  /* ---------- Turnos ---------- */

  const existe = (id) => !!jugadores[id] && !!participantes[id];

  async function empezar() {
    const ids = mezclar(participanConectados().map((j) => j.id));
    let cola = [];
    for (let i = 0; i < ajustes.giros; i++) cola = cola.concat(ids);
    estado = Object.assign({}, estado, { cola, giros: ajustes.giros, giro: 0, puntos: {}, saltos: {}, vistos: ids });
    await siguienteTurno();
  }

  async function siguienteTurno(cambios) {
    const base = Object.assign({}, estado, cambios);
    // Quien entró con el juego empezado va al final de la fila
    const vistos = (base.vistos || []).slice();
    const nuevos = participanConectados().map((j) => j.id).filter((id) => vistos.indexOf(id) === -1);
    let cola = (base.cola || []).filter(existe);
    for (let i = 0; i < base.giros; i++) cola = cola.concat(nuevos);
    if (!cola.length) {
      estado = base;
      await terminar();
      return;
    }
    // El primero de la fila que esté conectado
    const lugar = cola.findIndex((id) => jugadores[id].conectado);
    const turno = cola.splice(Math.max(0, lugar), 1)[0];
    await fijarEstado({
      juego: 'ruleta',
      fase: 'turno',
      partida: base.partida,
      giros: base.giros,
      giro: base.giro + 1,
      turno,
      vence: Math.round(ahora() + RULETA.segundosTurno * 1000),
      cola,
      vistos: vistos.concat(nuevos),
      puntos: base.puntos || {},
      saltos: base.saltos || {},
    }, { pedidoGiro: null });
    mostrar();
    sonido.tocar('pregunta');
  }

  /** Pierde el turno: la primera vez vuelve al final de la fila; la segunda queda afuera. */
  async function saltar() {
    if (estado.fase !== 'turno') return;
    const saltos = Object.assign({}, estado.saltos);
    saltos[estado.turno] = (saltos[estado.turno] || 0) + 1;
    const cola = (estado.cola || []).slice();
    if (saltos[estado.turno] < 2) cola.push(estado.turno);
    await siguienteTurno({ saltos, cola });
  }

  async function avanzar() {
    if (estado.fase === 'turno') await girar();
    else if (estado.fase === 'resultado') await siguienteTurno();
  }

  async function terminar() {
    const puntos = estado.puntos || {};
    const lista = Object.keys(puntos).filter(existe).map((id) => ({ id, puntos: puntos[id] }))
      .sort((a, b) => b.puntos - a.puntos || comoSeLlama(jugadores[a.id]).localeCompare(comoSeLlama(jugadores[b.id])));
    await terminarJuego(conPuestos(lista, (f) => f.puntos));
  }

  /* ---------- Pantalla ---------- */

  function mostrar() {
    soltar();
    // Si la página se recargó en medio de un giro, ese turno se repite
    if (estado.fase === 'girando') estado = Object.assign({}, estado, { fase: 'turno' });
    mostrarPantalla('ruleta');
    crearFocos();
    if (rueda.width !== anchoDibujado || !anchoDibujado) dibujarRueda();
    pintarPanel();
    if (estado.fase === 'resultado') {
      mostrarTirada();
      const clave = claveDe(estado);
      timer = setTimeout(() => enFila(() => siguienteTurno(), clave), RULETA.segundosResultado * 1000);
      return;
    }
    const clave = claveDe(estado);
    timer = setInterval(() => {
      pintarReloj();
      if (ahora() < estado.vence) return;
      clearInterval(timer);
      enFila(saltar, clave);
    }, 250);
    refPedido = sala.child('pedidoGiro');
    refPedido.on('value', (s) => {
      const pedido = s.val();
      if (pedido && pedido.id === estado.turno && pedido.giro === estado.giro) enFila(girar, clave);
    });
  }

  function pintarReloj() {
    const e = document.querySelector('.turno-reloj');
    if (e) e.textContent = estado.fase === 'turno' ? `⏱ ${Math.max(0, Math.ceil((estado.vence - ahora()) / 1000))}` : '¡Suerte!';
  }

  function pintarPanel() {
    const panel = porId('turno');
    panel.textContent = '';
    const j = Object.assign({ id: estado.turno }, jugadores[estado.turno]);
    const textos = crear('div', 'turno-textos');
    textos.append(crear('span', 'turno-etiqueta', 'Turno de'), crear('strong', 'turno-nombre', comoSeLlama(j)), crear('span', 'turno-reloj'));
    panel.append(avatarDe(j), textos);
    pintarReloj();

    const siguen = (estado.cola || []).filter(existe);
    const nombres = siguen.slice(0, 3).map((id) => comoSeLlama(jugadores[id])).join(', ');
    porId('ruletaCola').textContent = siguen.length
      ? `Siguen: ${nombres}${siguen.length > 3 ? ` y ${siguen.length - 3} más` : ''}`
      : 'Último giro';

    const tabla = porId('ruletaTabla');
    tabla.textContent = '';
    const puntos = estado.puntos || {};
    Object.keys(puntos).filter(existe).sort((a, b) => puntos[b] - puntos[a]).slice(0, 7).forEach((id, i) => {
      const fila = crear('li', 'tabla-fila');
      const quien = Object.assign({ id }, jugadores[id]);
      fila.append(crear('span', 'tabla-puesto', String(i + 1)), avatarDe(quien), crear('span', 'tabla-nombre', comoSeLlama(quien)), crear('span', 'tabla-puntos', String(puntos[id])));
      tabla.appendChild(fila);
    });
  }

  function mostrarTirada() {
    const u = estado.ultimo;
    const sector = SECTORES.find((s) => s.puntos === u.puntos) || SECTORES[0];
    porId('tiradaQuien').textContent = comoSeLlama(jugadores[u.id]);
    porId('tiradaNumero').textContent = u.puntos;
    porId('tiradaUnidad').textContent = u.puntos === 1 ? 'PUNTO' : 'PUNTOS';
    porId('tiradaTexto').textContent = sector.descripcion;
    porId('tiradaTarjeta').style.setProperty('--color', sector.color);
    marco.classList.add('festejo');
    tirada.hidden = false;
  }

  function soltar() {
    clearTimeout(timer);
    clearInterval(timer);
    timer = null;
    if (refPedido) refPedido.off();
    refPedido = null;
    animacion = null;
    tirada.hidden = true;
    marco.classList.remove('girando', 'festejo');
  }

  /* ---------- Rueda ---------- */

  function distribuir(sectores) {
    // Cada copia de un número tiene una posición ideal pareja alrededor de la rueda;
    // el desfase (proporción áurea) evita que todos los números arranquen juntos.
    const fichas = [];
    sectores.forEach((s, i) => {
      const desfase = (i * 0.618034) % 1;
      for (let k = 0; k < s.cantidad; k++) fichas.push({ s, pos: (k + desfase) / s.cantidad });
    });
    fichas.sort((a, b) => a.pos - b.pos || a.s.puntos - b.s.puntos);
    const orden = fichas.map((f) => f.s);

    // Si quedaron dos iguales pegados, se intercambia uno con otra tajada que no genere otro choque
    const n = orden.length;
    const id = (i) => orden[((i % n) + n) % n].puntos;
    for (let i = 0; i < n; i++) {
      const sig = (i + 1) % n;
      if (id(i) !== id(sig)) continue;
      for (let j = 2; j < n; j++) {
        const k = (i + j) % n;
        if (id(k) === id(i) || id(k) === id(sig + 1) || id(sig) === id(k - 1) || id(sig) === id(k + 1)) continue;
        [orden[sig], orden[k]] = [orden[k], orden[sig]];
        break;
      }
    }
    return orden;
  }

  const TAJADAS = (() => {
    const orden = distribuir(SECTORES);
    const ancho = 360 / orden.length;
    return orden.map((s, i) => Object.assign({}, s, { inicio: i * ancho, ancho }));
  })();

  /** Tajada que queda bajo la flecha con la rueda rotada `grados`. */
  const indiceBajoFlecha = (grados) => Math.min(TAJADAS.length - 1, Math.floor(normalizar(-grados) / TAJADAS[0].ancho));

  let anchoDibujado = 0;

  function dibujarRueda() {
    const lado = rueda.clientWidth;
    if (!lado) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    rueda.width = Math.round(lado * dpr);
    rueda.height = Math.round(lado * dpr);
    anchoDibujado = rueda.width;

    const ctx = rueda.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, lado, lado);

    const c = lado / 2;
    const r = lado / 2;

    // Tajadas
    for (const t of TAJADAS) {
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, r, aRad(t.inicio - 90), aRad(t.inicio + t.ancho - 90));
      ctx.closePath();
      ctx.fillStyle = t.color;
      ctx.fill();
    }

    // Volumen: brillo en el centro y sombra hacia el borde
    const luz = ctx.createRadialGradient(c, c, 0, c, c, r);
    luz.addColorStop(0, 'rgba(255,255,255,0.28)');
    luz.addColorStop(0.45, 'rgba(255,255,255,0.05)');
    luz.addColorStop(0.8, 'rgba(0,0,0,0)');
    luz.addColorStop(1, 'rgba(0,0,0,0.32)');
    ctx.fillStyle = luz;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fill();

    // Líneas divisorias
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = Math.max(2, r * 0.01);
    for (const t of TAJADAS) {
      const a = aRad(t.inicio - 90);
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
      ctx.stroke();
    }

    // Números
    for (const t of TAJADAS) dibujarTexto(ctx, c, r, t);

    // Clavijas en cada división (son las que "golpean" la flecha)
    for (const t of TAJADAS) {
      const a = aRad(t.inicio - 90);
      const px = c + Math.cos(a) * r * 0.955;
      const py = c + Math.sin(a) * r * 0.955;
      const radio = r * 0.02;
      const brillo = ctx.createRadialGradient(px - radio * 0.4, py - radio * 0.4, 0, px, py, radio);
      brillo.addColorStop(0, '#ffffff');
      brillo.addColorStop(0.4, '#ffe08a');
      brillo.addColorStop(1, '#b86e00');
      ctx.fillStyle = brillo;
      ctx.beginPath();
      ctx.arc(px, py, radio, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** Número derecho (se lee bien cuando la tajada pasa por la flecha), lo más grande que entre. */
  function dibujarTexto(ctx, c, r, t) {
    ctx.font = `100px ${FUENTE_NUMEROS}`;
    const k = ctx.measureText(String(t.puntos)).width / 100; // ancho del texto por cada px de fuente
    const s = Math.sin(aRad(Math.min(t.ancho, 150) / 2));
    const radio = r * 0.76;
    // El ancho del número tiene que entrar en la tajada a la altura de su borde interno
    const f = Math.min(r * 0.2, (2 * s * radio) / (1.1 * k + 0.72 * s));

    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(aRad(t.inicio + t.ancho / 2));
    ctx.translate(0, -radio);
    ctx.font = `${f}px ${FUENTE_NUMEROS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = f * 0.14;
    ctx.strokeStyle = 'rgba(30,0,60,0.6)';
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = f * 0.12;
    ctx.shadowOffsetY = f * 0.04;
    // Luckiest Guy apoya las cifras un poco bajas: se compensa con un pequeño corrimiento
    ctx.strokeText(String(t.puntos), 0, f * 0.06);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(t.puntos), 0, f * 0.06);
    ctx.restore();
  }

  /** Lamparitas alrededor del marco. */
  function crearFocos() {
    const focos = porId('focos');
    if (focos.childElementCount) return;
    for (let i = 0; i < 28; i++) {
      const a = aRad((360 / 28) * i - 90);
      const foco = crear('span', 'foco');
      foco.style.left = `${50 + Math.cos(a) * 46.6}%`;
      foco.style.top = `${50 + Math.sin(a) * 46.6}%`;
      focos.appendChild(foco);
    }
  }

  /* ---------- Giro: aceleración corta y frenado largo ---------- */

  // Perfil de velocidad: sube lineal hasta ACELERACION (fracción del tiempo)
  // y después cae como (1 - u)^FRENADO. La posición es su integral normalizada.
  const ACELERACION = 0.1;
  const FRENADO = 2.6;
  const AREA = ACELERACION / 2 + (1 - ACELERACION) / (FRENADO + 1);

  function progreso(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    if (t < ACELERACION) return (t * t) / (2 * ACELERACION) / AREA;
    const u = (t - ACELERACION) / (1 - ACELERACION);
    return (ACELERACION / 2 + ((1 - ACELERACION) / (FRENADO + 1)) * (1 - Math.pow(1 - u, FRENADO + 1))) / AREA;
  }

  /** Sortea una tajada, avisa a los celulares y hace girar la rueda. */
  async function girar() {
    if (estado.fase !== 'turno') return;
    soltar();
    await fijarEstado(Object.assign({}, estado, { fase: 'girando' }), { pedidoGiro: null });
    pintarReloj();

    const elegida = TAJADAS[Math.floor(aleatorio() * TAJADAS.length)];
    const margen = elegida.ancho * 0.15; // lejos de los bordes, para que no haya dudas
    const destino = elegida.inicio + margen + aleatorio() * (elegida.ancho - 2 * margen);
    const vueltas = GIRO.vueltasMin + Math.floor(aleatorio() * (GIRO.vueltasMax - GIRO.vueltasMin + 1));
    const giro = {
      desde: rotacion,
      hasta: rotacion + vueltas * 360 + normalizar(-destino - rotacion),
      inicio: performance.now(),
      duracion: GIRO.duracionMin + aleatorio() * (GIRO.duracionMax - GIRO.duracionMin),
      clave: claveDe(estado),
    };
    animacion = giro;
    marco.classList.add('girando');
    arrancarBucle();
    // Respaldo: si la página no se está dibujando (minimizada), igual termina a tiempo
    setTimeout(() => { if (animacion === giro) frenar(); }, giro.duracion + 250);
  }

  function arrancarBucle() {
    if (bucleActivo) return;
    bucleActivo = true;
    ultimoFrame = performance.now();
    requestAnimationFrame(cuadro);
  }

  function cuadro(t) {
    const dt = Math.min(50, t - ultimoFrame);
    ultimoFrame = t;
    if (animacion) {
      const avance = (t - animacion.inicio) / animacion.duracion;
      rotacion = animacion.desde + (animacion.hasta - animacion.desde) * progreso(avance);
      rueda.style.transform = `rotate(${rotacion}deg)`;
      const indice = indiceBajoFlecha(rotacion);
      if (indice !== indiceActual) {
        indiceActual = indice;
        sonido.tocar('clavija');
        anguloFlecha = -20; // la clavija empuja la flecha
      }
      if (avance >= 1) frenar();
    }
    // La flecha vuelve a su lugar como un resorte
    anguloFlecha *= Math.exp(-dt / 70);
    flecha.style.transform = `rotate(${anguloFlecha}deg)`;
    if (animacion || Math.abs(anguloFlecha) > 0.05) requestAnimationFrame(cuadro);
    else {
      bucleActivo = false;
      flecha.style.transform = '';
    }
  }

  function frenar() {
    const { hasta, clave } = animacion;
    animacion = null;
    rotacion = normalizar(hasta);
    rueda.style.transform = `rotate(${rotacion}deg)`;
    // El resultado se lee del ángulo final: siempre coincide con la flecha
    const sector = TAJADAS[indiceBajoFlecha(rotacion)];
    enFila(async () => {
      const puntos = Object.assign({}, estado.puntos);
      puntos[estado.turno] = (puntos[estado.turno] || 0) + sector.puntos;
      await fijarEstado(Object.assign({}, estado, {
        fase: 'resultado',
        puntos,
        ultimo: { id: estado.turno, puntos: sector.puntos },
      }));
      mostrar();
      if (sector.festejo === 'triste') sonido.tocar('triste');
      else {
        sonido.tocar(sector.festejo === 'jackpot' ? 'fanfarria' : 'correcto');
        confeti.lanzar();
      }
    }, clave);
  }

  return {
    alAbrir: () => ({}),
    empezar,
    mostrar,
    avanzar,
    saltar,
    terminar,
    alCambiarJugadores: () => {},
    alRedimensionar: () => { dibujarRueda(); },
    soltar,
  };
})();
