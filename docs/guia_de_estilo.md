# PictoCocina: guía de estilo

Interfaz pensada para jóvenes y adultos con discapacidad intelectual (Asociación Educativa Kallpa). Cada decisión responde a una de estas ideas: pocas cosas a la vez, objetivos táctiles grandes, respuesta inmediata y amable, nunca un "perdiste".

## 1. Flujo

1. **Inicio**: título, la cocinera Pica, dos modos (Yo pido y Yo cocino) y un solo botón grande, JUGAR. El primer toque también activa la voz del navegador.
2. **Cada ronda**: el personaje habla (globo con subtítulo y pictogramas + botón de altavoz), y se eligen entre 4 cartas. A la derecha o arriba, la mesa muestra cómo se arma el plato con cada elección acertada.
3. **Acierto**: el ingrediente sale volando de la carta en un arco suave hasta la mesa. En "Yo pido" se pone sobre una mesa de madera, uno al lado del otro, para que se vea todo lo elegido. En "Yo cocino" cada paso se prepara de verdad, con dibujos en el estilo Noto de las tarjetas (cuchillo, cuchara y mano también son Noto): el cuchillo baja golpe a golpe y los trozos saltan uno por uno al cuenco; el pan se rebana y el sándwich se arma capa por capa hasta que la mano lo aprieta; el arroz se sirve desde su tazón; al mezclar, la cuchara da vueltas y los trozos giran con ella. A veces el personaje felicita (no siempre, para que el elogio siga valiendo) y siempre al cerrar un momento. Con `prefers-reduced-motion` no hay vuelo ni utensilios: la mesa muestra directamente el resultado de cada paso.
4. **Error**: la carta se sacude suave, suena un tono bajo y se dice una frase amable ("Casi. Mira otra vez"). Nunca hay rojo de alarma ni pantallas de castigo.
5. **Ayuda**: botón AYUDA grande y siempre visible. El agente elige la ayuda (repetir, resaltar, reducir opciones, mostrar la respuesta o dar una pista de color/categoría). Las ayudas se suman y nunca se borran mientras no se acierte el paso: cada toque de AYUDA da una más fuerte (repetir < pista de color o categoría < resaltar < dejar dos < mostrar), la pista de color o categoría queda en su chip y la voz la recuerda ("Recuerda: es un cereal. Mira la que brilla."). Al tocar AYUDA no se repite la pregunta: se va directo a la ayuda nueva.
6. **Modo "yo pido"**: la cocinera deduce el plato con ID3 y lo muestra en grande: "¿Quieres un sándwich?" con SÍ / NO. Con SÍ se pasa a la cocina con ese mismo plato.
6b. **Juntar ingredientes** (en "Yo cocino"): en el globo está la lista de lo que lleva el plato, en el orden que da la IA; lo que toca buscar tiene un aro y late, y cada cosa juntada queda con un ✓ y se pone sobre la mesa de madera. Después empieza la preparación, primero con guía y luego sin guía.
6c. **Sin ayudas al pedir**: en "Yo pido" el niño elige libremente lo que quiere, así que ahí no hay botón AYUDA ni pistas. En todo lo demás AYUDA está siempre.
7. **Final**: confeti, tres estrellas, plato terminado y frase de felicitación. Si se acaban los turnos, se muestra la receta paso a paso con cariño.

8. **Mano guía**: la mano es el emoji Noto 👆 / 👇 (dorso de una mano derecha, tono medio claro), del mismo set que las tarjetas, así comparte estilo y su anatomía es correcta (pulgar al lado que toca, nudillos en arco, sin uña visible desde el dorso). Viaja hasta el botón o carta y lo "toca" despacio, con un aro amarillo en la punta del dedo; si el objetivo está abajo, llega desde arriba con 👇 (nunca se voltea como espejo). Aparece al entrar a la portada (modo → JUGAR), en la confirmación (SÍ y NO, las dos), cuando la ayuda resalta una carta, después de un error (señala AYUDA) y tras 7 s sin tocar nada (recorre las cartas y termina en AYUDA, sin delatar la correcta). Componente `ManoGuia`; los objetivos se marcan con `data-guia`. Con `prefers-reduced-motion` aparece quieta y solo cambia con fundidos.

## 2. Color

| Rol | Menta (por defecto) | Cálida (alternativa) | Por qué |
|---|---|---|---|
| Fondo | #F2FAF6 | #FFF5E6 | Claro y sin brillo; deja que los pictogramas sean lo más saturado de la pantalla. |
| Primario | #17756A | #C2410C | Contraste mayor a 4.5:1 con texto blanco. Verde azulado: calma, naturaleza, cocina fresca. |
| Acento (AYUDA, altavoz) | #F5A524 | #FFC93C | Cálido y llamativo: lo que se puede tocar para pedir ayuda destaca. |
| Éxito (SÍ, ✓) | #1E7F43 | igual | Verde reconocible; siempre acompañado de ✓ para no depender solo del color. |
| NO | #5E6F85 | igual | Gris azulado: "no" sin sentir alarma ni regaño. Siempre con ✗. |
| Texto | #1F2A33 | igual | Casi negro, no negro puro, para reducir el deslumbramiento. |

Colores como apoyo, nunca como único dato: cada estado combina color, icono y movimiento. La paleta Cálida existe porque la preferencia visual varía mucho entre usuarios y entornos de luz; se cambia desde el engranaje.

## 3. Pictogramas

Ingredientes y platos: Noto Emoji de Google (Apache 2.0), con volumen, sombra y color realista; un solo objeto reconocible por carta. Personajes e iconos: dibujo propio en SVG. Los ingredientes que se cortan tienen su variante cortada; los platos tienen su escena armada. Las cartas conservan además un chip ARASAAC pequeño para mantener la relación con el sistema de pictogramas que la asociación ya usa.

## 4. Tipografía

Nunito Black para títulos y botones (formas redondeadas, amigables); Andika para el texto corrido (diseñada para lectores en aprendizaje: letras distintas entre sí). Tamaño mínimo de lectura 16 px; botones de acción de 72 a 112 px de alto.

## 5. Voz y texto

Frases cortas, en segunda persona, con variaciones para no repetirse. La voz usa la Web Speech API del navegador (gratis, sin servidor): se ordenan las voces en español instaladas y se prefieren las neuronales. En Microsoft Edge suenan notablemente más naturales. Los sonidos son generados con WebAudio (sin archivos).

## 6. Accesibilidad

- Un toque por acción; sin arrastrar, sin doble clic.
- Zonas táctiles grandes; foco visible para teclado.
- `prefers-reduced-motion`: se apagan confeti, saltitos y brillos.
- Cada elemento visual con nombre accesible; subtítulos de todo lo que dice el personaje.

## 7. Distribución responsiva

- **Pantalla ancha (tablet horizontal / PC)**: tres columnas: personaje con globo, cuatro cartas al centro y la mesa a la derecha.
- **Vertical (tablet o teléfono)**: mesa arriba, personaje con globo, cuatro cartas en 2×2 y botones abajo.
- **Poca altura**: se reducen personaje y mesa para que todo quepa sin desplazarse.
