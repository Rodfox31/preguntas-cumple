/* =========================================================
   JUEGOS DEL CUMPLE — Carrera de toques (celular)
   Cuenta los toques acá y manda el total unas 5 veces por segundo.
   Al llegar a la meta manda también la hora del servidor.
   ========================================================= */
'use strict';

JUEGOS_CELU.carrera = (() => {
  const ENVIO_MS = 200;
  const boton = porId('botonTocar');

  let partida = null;     // carrera que se está contando
  let toques = 0;
  let enviados = 0;
  let listo = false;      // ya se leyó lo que había guardado (por si recargó la página)
  let timer = null;

  const miRef = () => sala.child(`toques/${partida}/${id}`);
  const corriendo = () => listo && ahora() >= estado.inicio && ahora() <= estado.inicio + estado.limite * 1000;

  function render() {
    if ((estado.corredores || []).indexOf(id) === -1) {
      salir();
      esperar('🏁', 'La carrera ya empezó', 'Esta se mira por la tele. Podrás correr en la próxima.');
      return;
    }
    if (partida !== estado.partida) {
      partida = estado.partida;
      toques = 0;
      enviados = 0;
      listo = false;
      const esta = partida;
      miRef().once('value').then((s) => {
        if (esta !== partida) return;
        const previo = s.val();
        toques = enviados = (previo && previo.n) || 0;
        listo = true;
        pintar();
      }).catch(() => { listo = true; });
    }
    porId('carreraMeta').textContent = estado.meta;
    mostrarVista('vCarrera');
    if (!timer) timer = setInterval(paso, ENVIO_MS);
    pintar();
  }

  function paso() {
    if (!estado || estado.juego !== 'carrera' || estado.fase !== 'corriendo') return;
    enviar();
    pintar();
  }

  function enviar() {
    if (toques === enviados) return;
    enviados = toques;
    const datos = { n: toques };
    if (toques >= estado.meta) datos.llegada = MARCA_SERVIDOR();
    sinErrores(miRef().set(datos));
  }

  function pintar() {
    porId('carreraToques').textContent = toques;
    porId('carreraBarra').style.width = `${(toques / estado.meta) * 100}%`;
    const falta = Math.ceil((estado.inicio - ahora()) / 1000);
    const llego = toques >= estado.meta;
    boton.textContent = llego ? '¡Llegaste! 🎉' : (falta > 0 ? String(Math.min(3, falta)) : (corriendo() ? '¡TOCA!' : 'Fin'));
    boton.classList.toggle('j-tocar--activo', corriendo() && !llego);
  }

  /** pointerdown (y no click) para contar cada dedo sin demora. */
  function tocar(e) {
    e.preventDefault();
    if (vistaActual !== 'vCarrera' || !corriendo() || toques >= estado.meta) return;
    toques++;
    vibrar(8);
    if (toques >= estado.meta) {
      enviar(); // la llegada se manda en el acto
      sonido.tocar('correcto');
      vibrar([60, 40, 120]);
    }
    pintar();
  }
  boton.addEventListener('pointerdown', tocar);
  // Sin menú al mantener apretado ni zoom por tocar rápido
  porId('vCarrera').addEventListener('contextmenu', (e) => e.preventDefault());
  porId('vCarrera').addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

  function salir() {
    clearInterval(timer);
    timer = null;
  }

  return { render, salir };
})();
