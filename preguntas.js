/* =========================================================
   JUEGOS DEL CUMPLE — preguntas de la trivia

   Dos niveles de 50 preguntas cada uno: "simple" e "intermedio".
   En cada nivel: 20 de cultura general, 10 de bordado y tejido,
   10 de Taylor Swift y 10 de galgos.

   El maestro elige el nivel y la cantidad. En cada partida se sortean al azar,
   manteniendo la proporción entre temas, y no se repiten hasta que salieron todas.

   ✏️ Para editar una pregunta:
   - id:       número único (sirve para no repetir preguntas entre partidas).
   - nivel:    'simple' o 'intermedio'.
   - tema:     uno de TEMAS (se ve en la tele).
   - opciones: de 2 a 4 respuestas. El orden define el color y la forma:
               1ª triángulo rojo · 2ª rombo azul · 3ª círculo amarillo · 4ª cuadrado verde.
   - correcta: posición de la respuesta correcta, contando desde 0.
   - tiempo:   (opcional) segundos para responder; si no está, el del nivel (NIVELES en config.js).

   Este archivo es público en la web: las respuestas se pueden leer.
   ========================================================= */
'use strict';

const TEMAS = {
  general: 'Cultura general',
  bordado: 'Bordado y tejido',
  taylor: 'Taylor Swift',
  galgos: 'Galgos',
};

const PREGUNTAS = [
  // =========================================================
  // NIVEL SIMPLE
  // =========================================================

  // ---------- Cultura general ----------
  {
    id: 101, nivel: 'simple', tema: 'general',
    pregunta: '¿Cuál es el planeta más cercano al Sol?',
    opciones: ['Mercurio', 'Júpiter', 'Marte', 'Venus'],
    correcta: 0,
  },
  {
    id: 102, nivel: 'simple', tema: 'general',
    pregunta: '¿Quién pintó La Gioconda, también llamada Mona Lisa?',
    opciones: ['Vincent van Gogh', 'Pablo Picasso', 'Leonardo da Vinci', 'Salvador Dalí'],
    correcta: 2,
  },
  {
    id: 103, nivel: 'simple', tema: 'general',
    pregunta: '¿Cuál es el océano más grande del mundo?',
    opciones: ['Índico', 'Ártico', 'Atlántico', 'Pacífico'],
    correcta: 3,
  },
  {
    id: 104, nivel: 'simple', tema: 'general',
    pregunta: '¿En qué continente está Egipto?',
    opciones: ['Asia', 'África', 'Oceanía', 'Europa'],
    correcta: 1,
  },
  {
    id: 105, nivel: 'simple', tema: 'general',
    pregunta: '¿Cuántas patas tiene una araña?',
    opciones: ['6', '12', '8', '10'],
    correcta: 2,
  },
  {
    id: 106, nivel: 'simple', tema: 'general',
    pregunta: '¿Qué gas absorben las plantas para hacer la fotosíntesis?',
    opciones: ['Oxígeno', 'Dióxido de carbono', 'Hidrógeno', 'Helio'],
    correcta: 1,
  },
  {
    id: 107, nivel: 'simple', tema: 'general',
    pregunta: '¿Quién escribió Romeo y Julieta?',
    opciones: ['Julio Verne', 'Miguel de Cervantes', 'William Shakespeare', 'Agatha Christie'],
    correcta: 2,
  },
  {
    id: 108, nivel: 'simple', tema: 'general',
    pregunta: '¿En qué país está Machu Picchu?',
    opciones: ['México', 'Bolivia', 'Perú', 'Chile'],
    correcta: 2,
  },
  {
    id: 109, nivel: 'simple', tema: 'general',
    pregunta: '¿Qué idioma se habla en Brasil?',
    opciones: ['Portugués', 'Francés', 'Italiano', 'Español'],
    correcta: 0,
  },
  {
    id: 110, nivel: 'simple', tema: 'general',
    pregunta: '¿Cada cuántos años se celebran los Juegos Olímpicos de verano?',
    opciones: ['5 años', '3 años', '2 años', '4 años'],
    correcta: 3,
  },
  {
    id: 111, nivel: 'simple', tema: 'general',
    pregunta: '¿Qué barco se hundió en 1912 tras chocar con un iceberg?',
    opciones: ['Queen Mary', 'Titanic', 'Lusitania', 'Santa María'],
    correcta: 1,
  },
  {
    id: 112, nivel: 'simple', tema: 'general',
    pregunta: '¿Cuál es el animal terrestre más grande?',
    opciones: ['El rinoceronte blanco', 'El hipopótamo', 'La jirafa', 'El elefante africano'],
    correcta: 3,
  },
  {
    id: 113, nivel: 'simple', tema: 'general',
    pregunta: '¿Qué superhéroe es en realidad Bruce Wayne?',
    opciones: ['Batman', 'Superman', 'Iron Man', 'Spider-Man'],
    correcta: 0,
  },
  {
    id: 114, nivel: 'simple', tema: 'general',
    pregunta: '¿Cómo se llama el colegio de magia de Harry Potter?',
    opciones: ['Hogsmeade', 'Mordor', 'Narnia', 'Hogwarts'],
    correcta: 3,
  },
  {
    id: 115, nivel: 'simple', tema: 'general',
    pregunta: '¿Quién fue la primera persona en pisar la Luna?',
    opciones: ['Neil Armstrong', 'Yuri Gagarin', 'Michael Collins', 'Buzz Aldrin'],
    correcta: 0,
  },
  {
    id: 116, nivel: 'simple', tema: 'general',
    pregunta: '¿De qué país es originario el sushi?',
    opciones: ['China', 'Tailandia', 'Corea del Sur', 'Japón'],
    correcta: 3,
  },
  {
    id: 117, nivel: 'simple', tema: 'general',
    pregunta: '¿Qué dos colores se mezclan para obtener verde?',
    opciones: ['Azul y amarillo', 'Blanco y azul', 'Rojo y amarillo', 'Rojo y azul'],
    correcta: 0,
  },
  {
    id: 118, nivel: 'simple', tema: 'general',
    pregunta: '¿Cuántos jugadores por equipo hay en la cancha al empezar un partido de fútbol?',
    opciones: ['9', '11', '12', '10'],
    correcta: 1,
  },
  {
    id: 119, nivel: 'simple', tema: 'general',
    pregunta: '¿En qué ciudad está la Torre Eiffel?',
    opciones: ['Bruselas', 'Roma', 'París', 'Londres'],
    correcta: 2,
  },
  {
    id: 120, nivel: 'simple', tema: 'general',
    pregunta: '¿Cuál es el río más caudaloso del mundo?',
    opciones: ['Amazonas', 'Danubio', 'Nilo', 'Misisipi'],
    correcta: 0,
  },

  // ---------- Bordado y tejido ----------
  {
    id: 121, nivel: 'simple', tema: 'bordado',
    pregunta: '¿Con qué herramienta se teje al crochet?',
    opciones: ['Dos agujas largas', 'Un gancho', 'Un bastidor', 'Un huso'],
    correcta: 1,
  },
  {
    id: 122, nivel: 'simple', tema: 'bordado',
    pregunta: '¿De qué animal se obtiene la lana merino?',
    opciones: ['De la llama', 'Del conejo', 'De la cabra', 'De la oveja'],
    correcta: 3,
  },
  {
    id: 123, nivel: 'simple', tema: 'bordado',
    pregunta: '¿Para qué sirve el bastidor al bordar?',
    opciones: ['Para medir la tela', 'Para mantener la tela tensa', 'Para enhebrar la aguja', 'Para cortar el hilo'],
    correcta: 1,
  },
  {
    id: 124, nivel: 'simple', tema: 'bordado',
    pregunta: '¿Qué forma tienen las puntadas del punto de cruz?',
    opciones: ['Un círculo', 'Una X', 'Una estrella', 'Un triángulo'],
    correcta: 1,
  },
  {
    id: 125, nivel: 'simple', tema: 'bordado',
    pregunta: '¿Cómo se llaman los muñequitos tejidos al crochet de origen japonés?',
    opciones: ['Amigurumis', 'Bonsáis', 'Origamis', 'Ikebanas'],
    correcta: 0,
  },
  {
    id: 126, nivel: 'simple', tema: 'bordado',
    pregunta: '¿Qué animal produce la seda?',
    opciones: ['La araña de jardín', 'El gusano de seda', 'La oveja', 'La abeja'],
    correcta: 1,
  },
  {
    id: 127, nivel: 'simple', tema: 'bordado',
    pregunta: '¿Cuáles son los dos puntos básicos del tejido con dos agujas?',
    opciones: ['Cruz y cadena', 'Largo y corto', 'Alto y bajo', 'Derecho y revés'],
    correcta: 3,
  },
  {
    id: 128, nivel: 'simple', tema: 'bordado',
    pregunta: '¿Para qué se usa un dedal?',
    opciones: ['Para enrollar el hilo', 'Para contar puntos', 'Para marcar la tela', 'Para proteger el dedo al coser'],
    correcta: 3,
  },
  {
    id: 129, nivel: 'simple', tema: 'bordado',
    pregunta: '¿Qué animal de los Andes da una fibra muy usada para tejer?',
    opciones: ['El puma', 'El ñandú', 'La alpaca', 'El cóndor'],
    correcta: 2,
  },
  {
    id: 130, nivel: 'simple', tema: 'bordado',
    pregunta: '¿Cómo se llama la bola de lana lista para tejer?',
    opciones: ['Bobina', 'Ovillo', 'Dobladillo', 'Telar'],
    correcta: 1,
  },

  // ---------- Taylor Swift ----------
  {
    id: 131, nivel: 'simple', tema: 'taylor',
    pregunta: '¿En qué país nació Taylor Swift?',
    opciones: ['Canadá', 'Reino Unido', 'Estados Unidos', 'Australia'],
    correcta: 2,
  },
  {
    id: 132, nivel: 'simple', tema: 'taylor',
    pregunta: '¿Cuál es el número de la suerte de Taylor Swift?',
    opciones: ['13', '7', '22', '5'],
    correcta: 0,
  },
  {
    id: 133, nivel: 'simple', tema: 'taylor',
    pregunta: '¿Cómo se llaman los fans de Taylor Swift?',
    opciones: ['Swifties', 'Directioners', 'Taylors', 'Beliebers'],
    correcta: 0,
  },
  {
    id: 134, nivel: 'simple', tema: 'taylor',
    pregunta: '¿Qué intercambiaban los fans en los conciertos del Eras Tour?',
    opciones: ['Anillos', 'Fotos firmadas', 'Gorras', 'Pulseras de la amistad'],
    correcta: 3,
  },
  {
    id: 135, nivel: 'simple', tema: 'taylor',
    pregunta: '¿Cómo se llamó la gira con la que Taylor Swift recorrió el mundo en 2023 y 2024?',
    opciones: ['The 1989 World Tour', 'Reputation Tour', 'The Eras Tour', 'Red Tour'],
    correcta: 2,
  },
  {
    id: 136, nivel: 'simple', tema: 'taylor',
    pregunta: '¿Qué mascotas tiene Taylor Swift?',
    opciones: ['Conejos', 'Loros', 'Gatos', 'Perros'],
    correcta: 2,
  },
  {
    id: 137, nivel: 'simple', tema: 'taylor',
    pregunta: '¿Qué disco de Taylor Swift tiene como título el año en que nació?',
    opciones: ['1984', '1989', '1991', '2001'],
    correcta: 1,
  },
  {
    id: 138, nivel: 'simple', tema: 'taylor',
    pregunta: '¿Con qué género musical empezó su carrera Taylor Swift?',
    opciones: ['Rock', 'Jazz', 'Reguetón', 'Country'],
    correcta: 3,
  },
  {
    id: 139, nivel: 'simple', tema: 'taylor',
    pregunta: '¿Con qué jugador de fútbol americano se casó Taylor Swift en 2026?',
    opciones: ['Jason Kelce', 'Travis Kelce', 'Tom Brady', 'Patrick Mahomes'],
    correcta: 1,
  },
  {
    id: 140, nivel: 'simple', tema: 'taylor',
    pregunta: '¿Qué color da título al disco que Taylor Swift publicó en 2012?',
    opciones: ['Verde (Green)', 'Rojo (Red)', 'Violeta (Purple)', 'Azul (Blue)'],
    correcta: 1,
  },

  // ---------- Galgos ----------
  {
    id: 141, nivel: 'simple', tema: 'galgos',
    pregunta: '¿Por qué cualidad son famosos los galgos?',
    opciones: ['Por su ladrido fuerte', 'Por su gran peso', 'Por su velocidad', 'Por su pelo largo'],
    correcta: 2,
  },
  {
    id: 142, nivel: 'simple', tema: 'galgos',
    pregunta: '¿Qué velocidad puede alcanzar un galgo, aproximadamente?',
    opciones: ['70 km/h', '30 km/h', '120 km/h', '45 km/h'],
    correcta: 0,
  },
  {
    id: 143, nivel: 'simple', tema: 'galgos',
    pregunta: '¿Cómo se dice galgo en inglés?',
    opciones: ['Foxhound', 'Sheepdog', 'Bulldog', 'Greyhound'],
    correcta: 3,
  },
  {
    id: 144, nivel: 'simple', tema: 'galgos',
    pregunta: '¿Qué sentido usan principalmente los galgos para perseguir a su presa?',
    opciones: ['La vista', 'El tacto', 'El olfato', 'El gusto'],
    correcta: 0,
  },
  {
    id: 145, nivel: 'simple', tema: 'galgos',
    pregunta: '¿Cómo es el pelo de un galgo inglés?',
    opciones: ['Duro como alambre', 'Corto y suave', 'Largo y lacio', 'Largo y rizado'],
    correcta: 1,
  },
  {
    id: 146, nivel: 'simple', tema: 'galgos',
    pregunta: '¿Por qué conviene ponerle abrigo a un galgo en invierno?',
    opciones: ['Porque nace sin pelo', 'Para que corra menos', 'Para que no ladre', 'Tiene poca grasa y pelo corto'],
    correcta: 3,
  },
  {
    id: 147, nivel: 'simple', tema: 'galgos',
    pregunta: '¿Qué animal perseguían tradicionalmente los galgos en la caza?',
    opciones: ['El oso', 'El erizo', 'La liebre', 'El pato'],
    correcta: 2,
  },
  {
    id: 148, nivel: 'simple', tema: 'galgos',
    pregunta: '¿De qué raza es el perro de Los Simpson?',
    opciones: ['Galgo', 'Beagle', 'Labrador', 'Dálmata'],
    correcta: 0,
  },
  {
    id: 149, nivel: 'simple', tema: 'galgos',
    pregunta: '¿Cómo suele ser un galgo dentro de casa?',
    opciones: ['Agresivo', 'Muy ladrador', 'Tranquilo y dormilón', 'Inquieto todo el día'],
    correcta: 2,
  },
  {
    id: 150, nivel: 'simple', tema: 'galgos',
    pregunta: '¿Cómo es el cuerpo de un galgo?',
    opciones: ['Delgado y de patas largas', 'Robusto y de patas cortas', 'Bajo y alargado', 'Redondo y muy peludo'],
    correcta: 0,
  },

  // =========================================================
  // NIVEL INTERMEDIO
  // =========================================================

  // ---------- Cultura general ----------
  {
    id: 201, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Cuál es la capital de Australia?',
    opciones: ['Sídney', 'Melbourne', 'Canberra', 'Perth'],
    correcta: 2,
  },
  {
    id: 202, nivel: 'intermedio', tema: 'general',
    pregunta: '¿En qué año cayó el Muro de Berlín?',
    opciones: ['1985', '1987', '1989', '1991'],
    correcta: 2,
  },
  {
    id: 203, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Quién pintó Las meninas?',
    opciones: ['Diego Velázquez', 'El Greco', 'Bartolomé Murillo', 'Francisco de Goya'],
    correcta: 0,
  },
  {
    id: 204, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Qué elemento químico tiene el símbolo K?',
    opciones: ['Potasio', 'Calcio', 'Kriptón', 'Fósforo'],
    correcta: 0,
  },
  {
    id: 205, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Qué país tiene más husos horarios, contando sus territorios de ultramar?',
    opciones: ['Rusia', 'Reino Unido', 'Estados Unidos', 'Francia'],
    correcta: 3,
  },
  {
    id: 206, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Quién compuso Las cuatro estaciones?',
    opciones: ['Antonio Vivaldi', 'Johann Sebastian Bach', 'Giuseppe Verdi', 'Wolfgang Amadeus Mozart'],
    correcta: 0,
  },
  {
    id: 207, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Cuál es el hueso más pequeño del cuerpo humano?',
    opciones: ['El estribo', 'La rótula', 'El yunque', 'El martillo'],
    correcta: 0,
  },
  {
    id: 208, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Quién dirigió la película Psicosis, de 1960?',
    opciones: ['Orson Welles', 'Alfred Hitchcock', 'Billy Wilder', 'Stanley Kubrick'],
    correcta: 1,
  },
  {
    id: 209, nivel: 'intermedio', tema: 'general',
    pregunta: '¿En qué dos disciplinas ganó el Premio Nobel Marie Curie?',
    opciones: ['Química y Paz', 'Física y Medicina', 'Química y Medicina', 'Física y Química'],
    correcta: 3,
  },
  {
    id: 210, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Cuál es el lago más profundo del mundo?',
    opciones: ['Baikal', 'Titicaca', 'Tanganica', 'Superior'],
    correcta: 0,
  },
  {
    id: 211, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Quién escribió Frankenstein?',
    opciones: ['Bram Stoker', 'Mary Shelley', 'Edgar Allan Poe', 'Emily Brontë'],
    correcta: 1,
  },
  {
    id: 212, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Qué selección ganó el primer Mundial de fútbol, en 1930?',
    opciones: ['Brasil', 'Italia', 'Uruguay', 'Argentina'],
    correcta: 2,
  },
  {
    id: 213, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Qué ciudad actual se llamó antes Constantinopla?',
    opciones: ['Estambul', 'Atenas', 'El Cairo', 'Ankara'],
    correcta: 0,
  },
  {
    id: 214, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Quién publicó en 1543 que la Tierra gira alrededor del Sol?',
    opciones: ['Johannes Kepler', 'Nicolás Copérnico', 'Galileo Galilei', 'Isaac Newton'],
    correcta: 1,
  },
  {
    id: 215, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Cuál de estas películas ganó 11 premios Óscar?',
    opciones: ['Avatar', 'Forrest Gump', 'Gladiador', 'Titanic'],
    correcta: 3,
  },
  {
    id: 216, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Qué órgano del cuerpo produce la insulina?',
    opciones: ['El páncreas', 'El riñón', 'El hígado', 'El bazo'],
    correcta: 0,
  },
  {
    id: 217, nivel: 'intermedio', tema: 'general',
    pregunta: '¿En qué pueblo ficticio transcurre Cien años de soledad?',
    opciones: ['Vetusta', 'Santa María', 'Macondo', 'Comala'],
    correcta: 2,
  },
  {
    id: 218, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Qué río pasa por Viena, Bratislava, Budapest y Belgrado?',
    opciones: ['Elba', 'Danubio', 'Rin', 'Volga'],
    correcta: 1,
  },
  {
    id: 219, nivel: 'intermedio', tema: 'general',
    pregunta: '¿En qué disco de Queen está Bohemian Rhapsody?',
    opciones: ['The Game', 'News of the World', 'A Night at the Opera', 'Sheer Heart Attack'],
    correcta: 2,
  },
  {
    id: 220, nivel: 'intermedio', tema: 'general',
    pregunta: '¿Qué distancia exacta se corre en un maratón?',
    opciones: ['42,195 km', '43,125 km', '40,195 km', '41,250 km'],
    correcta: 0,
  },

  // ---------- Bordado y tejido ----------
  {
    id: 221, nivel: 'intermedio', tema: 'bordado',
    pregunta: 'El famoso Tapiz de Bayeux no es realmente un tapiz. ¿Qué es?',
    opciones: ['Una alfombra', 'Una pintura', 'Un encaje', 'Un bordado'],
    correcta: 3,
  },
  {
    id: 222, nivel: 'intermedio', tema: 'bordado',
    pregunta: '¿Qué punto de bordado forma una bolita en relieve, ideal para el centro de las flores?',
    opciones: ['Punto atrás', 'Nudo francés', 'Punto satén', 'Punto festón'],
    correcta: 1,
  },
  {
    id: 223, nivel: 'intermedio', tema: 'bordado',
    pregunta: '¿Cómo se llama el bordado japonés de puntadas simples, usado para reforzar telas?',
    opciones: ['Sashiko', 'Furoshiki', 'Shibori', 'Kintsugi'],
    correcta: 0,
  },
  {
    id: 224, nivel: 'intermedio', tema: 'bordado',
    pregunta: '¿De qué país es originario el bordado Hardanger?',
    opciones: ['Irlanda', 'Noruega', 'Portugal', 'Hungría'],
    correcta: 1,
  },
  {
    id: 225, nivel: 'intermedio', tema: 'bordado',
    pregunta: '¿De qué archipiélago proviene el tejido de colores Fair Isle?',
    opciones: ['Islas Shetland', 'Islas Baleares', 'Islas Feroe', 'Islas Canarias'],
    correcta: 0,
  },
  {
    id: 226, nivel: 'intermedio', tema: 'bordado',
    pregunta: '¿Para qué se usa el punto Kitchener en el tejido?',
    opciones: ['Para hacer flecos', 'Para unir dos bordes sin que se note', 'Para tejer ojales', 'Para agregar cuentas'],
    correcta: 1,
  },
  {
    id: 227, nivel: 'intermedio', tema: 'bordado',
    pregunta: '¿Cuántas hebras tiene el hilo de bordar mouliné clásico?',
    opciones: ['3', '12', '4', '6'],
    correcta: 3,
  },
  {
    id: 228, nivel: 'intermedio', tema: 'bordado',
    pregunta: '¿Cómo se llama la tela de trama cuadriculada típica del punto de cruz?',
    opciones: ['Gabardina', 'Tul', 'Organza', 'Aida'],
    correcta: 3,
  },
  {
    id: 229, nivel: 'intermedio', tema: 'bordado',
    pregunta: '¿De qué país es típico el encaje ñandutí?',
    opciones: ['Guatemala', 'Colombia', 'Paraguay', 'Ecuador'],
    correcta: 2,
  },
  {
    id: 230, nivel: 'intermedio', tema: 'bordado',
    pregunta: '¿De qué animal se obtiene la fibra mohair?',
    opciones: ['De la cabra de Angora', 'De la vicuña', 'Del conejo de Angora', 'Del camello'],
    correcta: 0,
  },

  // ---------- Taylor Swift ----------
  {
    id: 231, nivel: 'intermedio', tema: 'taylor',
    pregunta: '¿Por qué músico lleva Taylor Swift ese nombre?',
    opciones: ['Mick Taylor', 'Taylor Hawkins', 'Roger Taylor', 'James Taylor'],
    correcta: 3,
  },
  {
    id: 232, nivel: 'intermedio', tema: 'taylor',
    pregunta: '¿Cuál fue el primer disco que Taylor Swift volvió a grabar como Taylor\'s Version?',
    opciones: ['Speak Now', 'Red', 'Fearless', '1989'],
    correcta: 2,
  },
  {
    id: 233, nivel: 'intermedio', tema: 'taylor',
    pregunta: '¿Qué canción de Taylor Swift es la más larga en llegar al n.º 1 del Billboard Hot 100?',
    opciones: ['Dear John', 'All Too Well', 'Anti-Hero', 'Cardigan'],
    correcta: 1,
  },
  {
    id: 234, nivel: 'intermedio', tema: 'taylor',
    pregunta: '¿Qué lugar de la lista suele reservar Taylor Swift para la canción más emotiva del disco?',
    opciones: ['La número 5', 'La última', 'La número 13', 'La número 1'],
    correcta: 0,
  },
  {
    id: 235, nivel: 'intermedio', tema: 'taylor',
    pregunta: '¿Con qué seudónimo firmó Taylor Swift la canción This Is What You Came For?',
    opciones: ['Rebekah Harkness', 'Max Lindgren', 'Nils Sjöberg', 'William Bowery'],
    correcta: 2,
  },
  {
    id: 236, nivel: 'intermedio', tema: 'taylor',
    pregunta: '¿En qué estado de Estados Unidos nació Taylor Swift?',
    opciones: ['Tennessee', 'Texas', 'Pensilvania', 'Nueva York'],
    correcta: 2,
  },
  {
    id: 237, nivel: 'intermedio', tema: 'taylor',
    pregunta: '¿Cuál de estos NO es el nombre de un gato de Taylor Swift?',
    opciones: ['Olivia Benson', 'Meredith Grey', 'Benjamin Button', 'Rachel Green'],
    correcta: 3,
  },
  {
    id: 238, nivel: 'intermedio', tema: 'taylor',
    pregunta: '¿Con qué disco ganó Taylor Swift su cuarto Grammy al Álbum del Año?',
    opciones: ['1989', 'Lover', 'Folklore', 'Midnights'],
    correcta: 3,
  },
  {
    id: 239, nivel: 'intermedio', tema: 'taylor',
    pregunta: '¿Qué integrante de The National coprodujo el disco Folklore?',
    opciones: ['Justin Vernon', 'Aaron Dessner', 'Matt Berninger', 'Bryan Devendorf'],
    correcta: 1,
  },
  {
    id: 240, nivel: 'intermedio', tema: 'taylor',
    pregunta: '¿En qué ciudad terminó The Eras Tour, en diciembre de 2024?',
    opciones: ['Vancouver', 'Los Ángeles', 'Londres', 'Toronto'],
    correcta: 0,
  },

  // ---------- Galgos ----------
  {
    id: 241, nivel: 'intermedio', tema: 'galgos',
    pregunta: 'Al galopar, ¿cuántas veces por zancada queda un galgo con las cuatro patas en el aire?',
    opciones: ['Ninguna', '3', '2', '1'],
    correcta: 2,
  },
  {
    id: 242, nivel: 'intermedio', tema: 'galgos',
    pregunta: '¿Qué lebrel de pelo largo es originario de Rusia?',
    opciones: ['Whippet', 'Borzoi', 'Saluki', 'Sloughi'],
    correcta: 1,
  },
  {
    id: 243, nivel: 'intermedio', tema: 'galgos',
    pregunta: '¿Qué raza se conoce también como galgo persa?',
    opciones: ['Azawakh', 'Saluki', 'Podenco', 'Borzoi'],
    correcta: 1,
  },
  {
    id: 244, nivel: 'intermedio', tema: 'galgos',
    pregunta: '¿En qué año se aprobó en Argentina la ley que prohíbe las carreras de perros?',
    opciones: ['2012', '2020', '2008', '2016'],
    correcta: 3,
  },
  {
    id: 245, nivel: 'intermedio', tema: 'galgos',
    pregunta: '¿A qué anestésicos son especialmente sensibles los galgos?',
    opciones: ['A los antibióticos', 'A los corticoides', 'A los antihistamínicos', 'A los barbitúricos'],
    correcta: 3,
  },
  {
    id: 246, nivel: 'intermedio', tema: 'galgos',
    pregunta: '¿Qué tiene la sangre de un galgo en mayor proporción que la de otras razas?',
    opciones: ['Plaquetas', 'Proteínas', 'Glóbulos rojos', 'Glóbulos blancos'],
    correcta: 2,
  },
  {
    id: 247, nivel: 'intermedio', tema: 'galgos',
    pregunta: '¿Qué collar se recomienda para galgos, porque su cuello es más ancho que su cabeza?',
    opciones: ['De estrangulamiento', 'De púas', 'Martingala', 'Isabelino'],
    correcta: 2,
  },
  {
    id: 248, nivel: 'intermedio', tema: 'galgos',
    pregunta: '¿En qué grupo clasifica a los lebreles la Federación Cinológica Internacional?',
    opciones: ['Grupo 5', 'Grupo 1', 'Grupo 8', 'Grupo 10'],
    correcta: 3,
  },
  {
    id: 249, nivel: 'intermedio', tema: 'galgos',
    pregunta: '¿Qué novela menciona un «galgo corredor» en su primera frase?',
    opciones: ['Platero y yo', 'Don Quijote de la Mancha', 'El Lazarillo de Tormes', 'La Celestina'],
    correcta: 1,
  },
  {
    id: 250, nivel: 'intermedio', tema: 'galgos',
    pregunta: '¿Qué lebrel africano criaban tradicionalmente los tuareg?',
    opciones: ['Basenji', 'Azawakh', 'Afgano', 'Deerhound'],
    correcta: 1,
  },
];
