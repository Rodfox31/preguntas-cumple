# 🎉 Juegos del Cumple

Tres juegos para una fiesta, con la tele como pantalla y hasta 30 celulares como controles: **Trivia**, **Carrera de toques** y **Ruleta**. Los puntos de los tres se suman en un ranking general. Corre entero en el navegador (GitHub Pages) y usa Firebase Realtime Database para sincronizar.

| Pantalla | Dirección | Para qué |
|---|---|---|
| **TV** | `rodfox31.github.io/preguntas-cumple` | Ranking, juegos disponibles, QR y los juegos |
| **Jugadores** | la abre el QR (`player.html`) | Perfil, puntos y controles |
| **Maestro** | `rodfox31.github.io/preguntas-cumple/maestro.html` | Abrir juegos y manejar la tele |

## Cómo se usa

1. Abrir la dirección en la tele y apretar **OK** una vez: activa el sonido y la pantalla completa.
2. Abrir `maestro.html` en el celular de quien organiza. No pide usuario ni clave: entra siempre directo. Conviene guardarla en la pantalla de inicio.
3. Cada invitado escanea el QR, pone nombre y apodo, y sube una foto o elige un avatar.
4. El maestro **abre** un juego, los jugadores tocan **Entrar** y el maestro toca **Empezar**.
5. Al terminar: podio → tabla → ranking con los puntos sumados.
6. Después de los tres juegos, el maestro toca **Mostrar resultado final**.

## Los juegos

| Juego | Cómo se juega | Puntos por partida |
|---|---|---|
| 🧠 **Trivia** | Preguntas en la tele, respuestas con 4 botones de colores. Más rápido, más puntos | Los puntos de la partida ÷ 1.000, con dos decimales (como máximo, 1 por pregunta: 50 con 50 preguntas) |
| 🏁 **Carrera** | Todos tocan a la vez; el avatar avanza hasta la meta | 10 para el primero, bajando hasta 1 para el último. Sin toques, 0 |
| 🎡 **Ruleta** | Por turnos sorteados; cada uno gira desde su celular | Lo que salga, de 0 a 10 por giro |

Si un juego se repite, los puntos se acumulan.

- **Trivia:** los puntos dependen del acierto y de la velocidad. Una respuesta correcta da de 1.000 (al instante) a 500 (en el último segundo); una incorrecta o sin responder, 0. Se ajusta con `ESCALA_TRIVIA`, en `config.js`. Hay dos niveles, **simple** e **intermedio** (difícil), con 50 preguntas cada uno: 20 de cultura general, 10 de bordado y tejido, 10 de Taylor Swift y 10 de galgos. Cada partida mantiene esa proporción y no repite preguntas hasta que salieron todas.
- **Carrera:** termina cuando llegan todos o a los 40 segundos.
- **Ruleta:** hay 30 segundos para girar. Quien no gira vuelve al final de la fila una vez.
- **Quien llega tarde** a un juego empezado entra en la pregunta siguiente (trivia) o al final de la fila (ruleta). La carrera hay que esperarla.

## Qué puede hacer el maestro

- Abrir un juego, avanzar, saltar un turno o girar por alguien.
- **Terminar y sumar** (corta ahora con los puntos conseguidos) o **Cerrar sin sumar**.
- Elegir el nivel de la trivia (también con la sala ya abierta, antes de empezar), cantidad de preguntas, largo de la carrera y giros por jugador, o marcar un juego como no disponible.
- Sumar o restar puntos y quitar jugadores.
- Mostrar un mensaje en la tele, cambiar el título, lanzar confeti y silenciar.
- **Puntos a cero** (los jugadores siguen adentro) o **Borrar todo** (para otra fiesta).

La tele es la que ejecuta los juegos: tiene que estar abierta para que el maestro pueda manejarlos.

### Control remoto y teclado de la TV

| Tecla | Acción |
|---|---|
| Flechas y `OK` | En el ranking: elegir y abrir un juego |
| `OK` / espacio / `→` | En un juego: avanzar |
| `N` (o la tecla roja) | Cerrar el juego (pide confirmación) |
| `F` / `M` | Pantalla completa / silenciar |

## Personalizar

- **`config.js`**: título, textos de cada juego, avatares, valores iniciales, puntos de la carrera y tajadas de la ruleta.
- **`preguntas.js`**: las preguntas. Cada una tiene nivel, tema, opciones y la posición de la correcta. El tiempo por nivel está en `NIVELES`, en `config.js`.
- Si cambia el código, hay que subir el número `?v=…` en `index.html`, `player.html` y `maestro.html` para que los navegadores no usen archivos viejos.

Firebase ya está configurado. Para usar otro proyecto, ver [guia_firebase.md](guia_firebase.md).

## Detalles

- **Si se recarga la TV, un celular o el maestro**, vuelve a donde estaba.
- **Una sola TV manda.** Si se abre la página en otra, pregunta antes de tomar el control.
- **Las fotos** se recortan y achican en el celular y se guardan en la misma base. **Borrar todo** las elimina.
- **No hay seguridad fuerte:** quien conozca la dirección del maestro puede usarla, y las preguntas y respuestas están en un archivo público.

## Cómo está organizado

```
config.js · preguntas.js · comun.js   configuración y código compartido (los datos de Firebase se explican en comun.js)
index.html      tv/nucleo.js · trivia.js · carrera.js · ruleta.js · tv.js
player.html     jugador/nucleo.js · trivia.js · carrera.js · ruleta.js · jugador.js
maestro.html    maestro/maestro.js
```

Cada juego es un módulo independiente con las mismas funciones (ver `tv/nucleo.js`).

## Probar sin Firebase (para programar)

Con el [emulador oficial](https://firebase.google.com/docs/emulator-suite) corriendo en `127.0.0.1:9000` con las reglas de `database.rules.json`, agregar `?emulador=127.0.0.1:9000` a la dirección de la TV y del maestro. El QR lo pasa también a los celulares.
