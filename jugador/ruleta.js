/* =========================================================
   JUEGOS DEL CUMPLE — Ruleta (celular)
   En su turno, el jugador pide el giro; la rueda y el sorteo son de la TV.
   ========================================================= */
'use strict';

JUEGOS_CELU.ruleta = (() => {
  const boton = porId('botonGirar');
  let timer = null;

  function render() {
    const mio = estado.turno === id;
    const quien = comoSeLlama(jugadores[estado.turno]);
    if (estado.fase === 'turno' && mio) {
      boton.disabled = false;
      mostrarVista('vRuleta');
      if (!timer) timer = setInterval(pintarReloj, 250);
      pintarReloj();
      unaVez(claveDe(estado), () => {
        sonido.tocar('entrada');
        vibrar([100, 60, 100]);
      });
      return;
    }
    salir();
    if (estado.fase === 'girando') {
      esperar('🎡', mio ? '¡Suerte!' : `Gira ${quien}`, 'La ruleta está girando en la tele.');
    } else if (estado.fase === 'resultado' && mio) {
      const puntos = estado.ultimo.puntos;
      esperar(puntos === 0 ? '😅' : '🎉', textoPuntos(puntos), puntos === 0 ? 'Esta vez no hubo suerte.' : '¡Buen giro!');
      unaVez(claveDe(estado), () => {
        sonido.tocar(puntos === 0 ? 'triste' : 'correcto');
        vibrar(puntos === 0 ? 200 : [40, 40, 80]);
      });
    } else {
      const lugar = (estado.cola || []).indexOf(id);
      const texto = lugar === 0 ? '¡Prepárate, sigues tú!'
        : lugar > 0 ? `Faltan ${lugar + 1} turnos para el tuyo.`
          : ((estado.vistos || []).indexOf(id) === -1 ? 'Entras al final de la fila.' : 'Ya giraste. Los resultados salen en la tele.');
      esperar('🎡', `Turno de ${quien}`, texto);
    }
  }

  function pintarReloj() {
    porId('ruletaReloj').textContent = `Quedan ${Math.max(0, Math.ceil((estado.vence - ahora()) / 1000))} segundos`;
  }

  boton.addEventListener('click', () => {
    if (!estado || estado.juego !== 'ruleta' || estado.fase !== 'turno' || estado.turno !== id) return;
    boton.disabled = true;
    vibrar(40);
    sala.child('pedidoGiro').set({ id, giro: estado.giro }).catch(() => {
      boton.disabled = false;
      avisoBreve('No se pudo girar. Toca de nuevo.');
    });
  });

  function salir() {
    clearInterval(timer);
    timer = null;
  }

  return { render, salir };
})();
