# PictoCocina: estado de las animaciones (traspaso)

Este texto es para que otra persona (o tu Claude) pueda seguir el trabajo sin preguntar nada.
Puedes pegarlo tal cual como contexto. Última versión: `PictoCocina_dos_modos_v7.zip`.

## Qué es el proyecto

PictoCocina es un juego para niños con discapacidad motriz o condiciones especiales (Asociación Kallpa).
El niño elige cartas con pictogramas para pedir o preparar un plato. El objetivo de esta etapa es que cada
paso tenga animaciones que lo guíen visualmente. El estilo debe ser cartoon, igual que las tarjetas
(Noto Emoji de Google, licencia Apache 2.0). Nada realista.

- Frontend: `codigo/frontend` (React 19 + Vite + Tailwind 4 + zustand + `motion`).
- Backend: `codigo/backend` (FastAPI + WebSocket) e IA en `codigo/ia_models`. El orden de la partida está en
  `backend/app/game/session.py`; el entorno de la IA sabe "juntar ingredientes" (`ia_models/env/entorno.py`).
- Probar sin backend (Windows PowerShell):
  ```powershell
  cd codigo\frontend
  npm install
  npm run dev
  ```
  y abrir `http://localhost:5173/?mock=1`. El servidor simulado sigue el mismo orden que el real en los dos
  modos (Yo pido y Yo cocino) y usa el plato de `&plato=` para pedir, juntar y cocinar:
  `?mock=1&plato=desayuno`, `?mock=1&plato=arroz_con_pollo`, `?mock=1&plato=ensalada`,
  `?mock=1&plato=ensalada_frutas` o `?mock=1&plato=sandwich` (si no se pone, es el sándwich).
  Con `&final=solucion` termina mostrando la receta (sin victoria).
- Probar con backend: en `codigo\`, `$env:PYTHONPATH="."; uvicorn backend.app.main:app --port 8000`, y en
  otra terminal `npm run dev`. El servidor real elige el plato al azar.
- Ver cada plato paso a paso sin jugar: `http://localhost:5173/?galeria=1`, sección "Cada plato paso a
  paso": cada toque agrega el siguiente paso.

## Dos modos: Yo pido y Yo cocino (v7)

Se quitó el modo "Las dos": "Yo pido" ya incluye pedir y cocinar. **Siempre se cocina el plato que se pidió.**

| Modo | Orden de la partida |
|---|---|
| **Yo pido** | 1) Pide: toca libremente los ingredientes que quiere; la IA (ID3) deduce el plato. **Aquí no hay AYUDA ni pistas**, porque elige lo que quiere. 2) Confirma con SÍ/NO (con NO vuelve a pedir). 3) Pica le enseña a preparar ese plato paso a paso (con guía). 4) Lo prepara sin guía. |
| **Yo cocino** | 1) Una clienta pide un plato. 2) Junta los ingredientes en el orden que da la IA (A*, el orden en que los usa la receta). 3) Lo prepara con guía. 4) Lo prepara sin guía. |

- Las dos partidas tienen unas 12 respuestas si no hay errores.
- **Juntar en orden**: en el globo está la lista de la receta. Lo que toca buscar tiene un aro y late, y la voz
  lo nombra ("Primero, busca el pan", "Ahora busca el pollo", "Por último, busca el tomate"). En las cartas está
  solo ese ingrediente y tres que no son del plato, parecidos por color o categoría. Lo juntado queda con un ✓ y
  se pone en la mesa de madera.
- **AYUDA** está disponible al juntar, en la preparación con guía y en la preparación sin guía. Las ayudas suben
  de nivel y se suman (ver v6). "Sin guía" no quiere decir sin ayuda: la voz lo recuerda ("Si lo necesitas, toca
  AYUDA").
- Quién habla: en "Yo cocino" habla la clienta (pide y guía). En "Yo pido" el niño fue el cliente, así que en la
  cocina lo guía Pica.
- IA:
  - ID3 deduce el plato al pedir.
  - A* ordena los ingredientes para juntar (`orden_ingredientes`) y da el paso que sigue sin guía.
  - Q-learning elige la ayuda al juntar y al preparar; al pedir no se usa (siempre a0, sin ayuda). La tabla Q no
    cambió.
- En el código:
  - `session.py`: `MODOS = {"A": [PEDIR, PREPARAR], "B": [COCINAR]}`. `help()` responde con un error si se
    llama al pedir.
  - `entorno.py`: `_ronda_reunir` muestra solo el ingrediente que toca.
  - En el front: el botón AYUDA se esconde al pedir (`pidiendo` en `PantallaJuego.tsx`) y `ListaPictos` marca el
    que toca.
  - El protocolo acepta `modo` "A" o "B". Un "AB" guardado en el navegador de antes pasa a "Yo pido".
- Otros detalles: el encabezado dice "Yo pido", "Yo junto", "Yo cocino" o "Sin guía", y el cartel de la fase sin
  guía dice "¡Ahora sin guía!".

## Pistas que se suman (v6, ya incluido)

Antes, si el niño se equivocaba, el juego le daba una pista de color o categoría ("es un cereal"), pero al tocar
AYUDA se repetía la pregunta del inicio y la pista desaparecía. Ahora:

- **Cada toque de AYUDA da una ayuda más fuerte** que todas las ya dadas en ese turno, en este orden: repetir <
  pista de color o categoría < resaltar la carta < dejar solo dos cartas < mostrar la respuesta. Cuando ya se
  mostró la respuesta, AYUDA la vuelve a mostrar.
- **Las ayudas se suman, no se reemplazan.** El chip "Pista: CEREAL" sigue a la vista, la carta que brilla sigue
  brillando y, si quedaron dos cartas, siguen siendo dos. La voz recuerda la pista anterior junto con la nueva:
  "Recuerda: es un cereal. Te doy una ayudita: mira la que brilla."
- **Tras un error, las ayudas del paso siguen** en el turno siguiente (salvo "repetir", que no se ve). Se apagan
  cuando el niño acierta y pasa al paso siguiente.
- Al tocar AYUDA ya no se repite la pregunta del inicio: se dice directo la ayuda nueva.
- **Q-learning sigue decidiendo**: entre las ayudas más fuertes que las ya dadas, elige la de mayor valor Q en el
  estado actual. Si la pista de color o categoría no distingue la respuesta en ese tablero, se salta. Sin tabla Q
  (regla fija), sube de un escalón por vez. Cada toque de AYUDA cuenta en el estado (`h`, ayudas en el paso) y en
  el resumen para el educador.
- El entrenamiento no cambia (las ayudas no se acumulan al entrenar), y el test de regresión confirma que la
  tabla Q sale idéntica.
- Dónde está:
  - `session.py`: `help()`, `_ayudas_mas_fuertes` y `FUERZA`; `self.previas` (ayudas activas en la ronda) y
    `self.pistas` (las que pasan al turno siguiente).
  - `entorno.py`: `nueva_ronda(accion, previas)` y `_aplicar_ayuda`.
  - El protocolo agrega `pistas` al mensaje `round`: son las ayudas anteriores que siguen activas.
  - En el front, `ayudasActivas`, `cartaSenalada` y `fraseRecordar`.
- El servidor simulado (`?mock=1`) hace lo mismo y da pistas de color y categoría correctas para cada
  ingrediente (antes siempre decía "es una verdura").

## Regla principal: el texto manda

Cada paso dice una acción y la animación hace exactamente esa acción, nada más. Desde v4 hay una regla más:
**si para preparar algo hay que cortarlo, el paso dice CORTAR.** Solo se PONE lo que se usa entero o ya viene
cocido (pollo del arroz, arroz, huevo frito, leche, la hoja de lechuga del sándwich).

| Texto del paso | Qué vuela de la carta a la mesa | Qué pasa en la mesa |
|---|---|---|
| **PONER X** | X listo para servir (la hoja de lechuga, el pollo, la sartén con el huevo frito, la jarrita de leche) | Se pone en su lugar. **Nunca aparece el cuchillo.** |
| **CORTAR X** | X entero | El cuchillo lo corta en la tabla y los trozos van a su lugar (cuenco, pila del sándwich, plato). |
| **MEZCLAR** | La cuchara | La cuchara da vueltas y todo lo de adentro se mueve. |

## Recetas actuales (v4)

| Plato | Pasos |
|---|---|
| Sándwich | CORTAR pan, CORTAR pollo, PONER lechuga, CORTAR tomate |
| Ensalada | CORTAR lechuga, CORTAR tomate, CORTAR zanahoria, CORTAR palta |
| Arroz con pollo | PONER arroz, PONER pollo, CORTAR zanahoria, MEZCLAR |
| Desayuno | CORTAR pan, CORTAR queso, PONER huevo, PONER leche |
| Ensalada de frutas | CORTAR manzana, CORTAR plátano, CORTAR naranja, MEZCLAR (sin cambios) |

Las recetas están en `datos/escenarios/platos.json`. El backend, la galería y el servidor simulado leen ese archivo.

## Versión anterior (v4), ya incluida: recetas con sentido y sin sobreposiciones

1. **Sándwich rehecho, visto de costado.** Antes se veía en 3/4 y las rebanadas se descuadraban y el pollo
   se asomaba por encima de la lechuga. Ahora es una pila vista de lado, con capas del mismo ancho que se
   apilan una encima de otra y nunca se cruzan:
   - CORTAR pan: llega una barra, el cuchillo saca dos rebanadas; una se acuesta como base y la otra
     queda de pie a la izquierda, esperando para tapar.
   - CORTAR pollo: se corta en la tabla y tres trozos saltan sobre el pan.
   - PONER lechuga: se le saca una hoja a la lechuga y queda como una capa ondulada sobre el pollo.
   - CORTAR tomate: se corta, las rodajas caen sobre la lechuga y la rebanada guardada vuela a tapar;
     una mano aprieta el sándwich.
   El orden pan, pollo, lechuga, tomate, pan hace que cada capa tape bien a la anterior.
2. **Todas las recetas dicen CORTAR cuando se corta** (tabla de arriba). En la ensalada la palta ahora se
   corta; en el desayuno se cortan el pan y el queso en la tabla y luego van al platito.
3. **Sin sobreposiciones en ningún plato:**
   - Arroz con pollo: los daditos de zanahoria caen en una zona libre del arroz y se dibujan después del
     pollo (antes quedaban debajo). La tablita de cortar está a la derecha, lejos del plato.
   - Desayuno: tabla, platito del pan, plato del huevo y vaso están en fila sin tocarse; la sartén se
     inclina hacia la izquierda para no tapar el vaso; las dos rebanadas no se pisan.
   - Mesa del pedido (modo "Yo pido"): el tamaño de cada cosa se ajusta a cuántas hay, para que no se
     encimen.
   - Pantalla final y portadas: el plato terminado se muestra sin la tabla de picar, centrado.
   - El cartel "Pedido: arroz con pollo" ya no se corta con "..."; si es largo, la letra se achica.
4. **IA (backend):** en la fase 3 el juego agrega cartas distractoras. Antes podía salir "CORTAR LECHE".
   Ahora cada ingrediente tiene su acción natural en `datos/catalogo/pictos.json` (campo `"accion"`) y el
   distractor la usa (`ACCION_NATURAL` en `ia_models/env/catalogo.py`, usado en `entorno.py`).
   El test de regresión contra el MVP del Hito 1 (`tests/test_regresion_mvp.py`) vuelve a poner las
   recetas viejas mientras corre, así sigue comparando lo mismo. **47 de 47 tests pasan.** Se volvió a
   entrenar con los datos nuevos y la tabla Q da igual a `tabla_q_2000.npy`, así que el modelo guardado
   sigue sirviendo.

## Versión v3, ya incluida

- PONER nunca muestra el cuchillo; desayuno sin huevo en copa (sartén Noto 🍳 que sirve el huevo frito;
  jarrita que sirve la leche en el vaso).
- Una sola frase de victoria por partida, que se dice entera; pantalla final quieta.
- Textos revisados: concordancia de género, frases sin género para niños y niñas, "Te lo digo otra vez"
  repite la misma pregunta, "1 ayuda" en singular.

## Qué ya estaba hecho (versiones anteriores)

1. **Mano guía** (`src/components/ManoGuia.tsx`): dedo Noto 👆/👇 que señala qué tocar.
2. **Cartas al ritmo de la voz**: la voz nombra cada carta y esa carta se enciende.
3. **Ingrediente volando** (`src/components/Vuelo.tsx`): al acertar, el dibujo sale de la carta en un arco
   hasta su lugar en la mesa.
4. **Mesa del pedido** (modo "Yo pido"): mesa de madera donde cada cosa elegida queda a la vista.
5. **Preparación de cada plato** (modo "Yo cocino") en `src/arte/cocina/escenas.tsx`.
6. **Reducir movimiento**: con `prefers-reduced-motion` no hay vuelos ni utensilios; la mesa muestra
   directamente cómo queda cada paso. Ninguna animación parpadea rápido.
7. Después de cada acierto el juego espera a que termine la animación (unos 1 a 3 s). Se ajusta con
   `VELOCIDAD` en `src/arte/cocina/base.tsx` (1 = normal; 0.8 = 20 % más rápido).

## Dónde está cada cosa

| Archivo | Qué hace |
|---|---|
| `src/arte/cocina/formas.tsx` | Cómo vuela lo que se PONE ya listo (sartén con huevo, jarrita). Guarda formas viejas de PONER (láminas de palta, daditos) por si una receta vuelve a usarlas. |
| `src/arte/cocina/escenas.tsx` | Una escena por plato, con su plan de tiempos (`PLAN_*`), posiciones y duración. También `RECETAS` (los pasos de cada plato). |
| `src/arte/cocina/base.tsx` | Piezas de movimiento: `Mueve`, `arco`, `Picar` (cuchillo), `Tiras`, `useEtapa`, utensilios Noto. |
| `src/arte/cocina/piezas.tsx` | Trozos dibujados en estilo Noto: `HuevoFrito`, `Jarra` y, nuevas en v4, las capas del sándwich de costado (`PanLado`, `PolloLado`, `LechugaLado`, `TomateLado`, alturas en `ALTO_CAPA`). |
| `src/assets/noto/sarten.svg` | Sartén Noto 🍳 sin el huevo (el huevo se dibuja aparte para que pueda resbalar). |
| `src/arte/Mesa.tsx` | Elige la escena, los destellos del final y adónde vuela cada pieza. Prop `quieta` para la pantalla final. |
| `src/lib/dialogo.ts` | Todas las frases. `DONDE_PONER` dice adónde va cada cosa según el plato. |
| `src/features/juego/PantallaFinal.tsx` | Pantalla de victoria (una sola frase por partida). |
| `src/features/juego/PantallaJuego.tsx` | Lanza el vuelo, alarga la pausa según la animación y guarda la pregunta de cada turno. |
| `src/lib/mockServidor.ts` | Servidor simulado: todos los platos (`&plato=`) y los dos modos, con el mismo orden que el real. |
| `backend/app/game/session.py` | Orden de la partida: tramos `PEDIR`, `PREPARAR` y `COCINAR` por modo (`MODOS`), y la escalera de ayudas. |
| `ia_models/env/entorno.py` | Entorno de la IA. `para_plato` y `_ronda_reunir` (juntar ingredientes), `orden_ingredientes` (A*). |
| `src/components/PictoMini.tsx` | `ListaPictos`: la lista de ingredientes con ✓ que se ve al juntar. |
| `src/arte/cortes.tsx` | Cómo se ve cada ingrediente cortado (v4 agrega pan, pollo, queso y palta). |
| `datos/escenarios/platos.json` | Recetas del backend. |
| `datos/catalogo/pictos.json` | Pictogramas; cada ingrediente tiene su `"accion"` natural (CORTAR o PONER). |

## Cómo agregar o cambiar un plato

1. Agrega la receta en `datos/escenarios/platos.json` y su pictograma en `datos/catalogo/pictos.json`. La mesa usa un plato genérico mientras no haya escena propia.
2. En `escenas.tsx`, crea un `EscenaCocina` con `Dibujo`, `destino` (dónde aterriza lo que vuela; con
   `forma` si el paso es PONER) y `duracion`. Regístralo en `ESCENAS_COCINA`.
3. Respeta la regla: si el paso dice PONER, que no aparezca el cuchillo; si dice CORTAR, que se corte; y si
   hay que cortar algo para prepararlo, el paso debe decir CORTAR. Revisa que ninguna pieza tape a otra.
4. Si el ingrediente es nuevo, ponle su `"accion"` en `datos/catalogo/pictos.json`.
5. Si el paso es nuevo, agrega su frase en `DONDE_PONER` de `dialogo.ts`.

## Lo que falta o se puede mejorar

- **Probar con niños y con la asociación**: ritmo de las animaciones y si se entiende cada acción.
- **Voz**: se probó con una voz simulada en el navegador sin sonido. Conviene escuchar en Edge (voz
  "Dalia Natural") que ninguna frase suene rara.
- **Backend real**: se jugaron los dos modos completos con el servidor real, y en cada uno se cocinó el plato
  pedido. Con el servidor simulado se jugaron "Yo pido" (sándwich) y "Yo cocino" (arroz con pollo), sin errores
  en la página.
- **Informe**: el PDF del informe todavía describe las recetas del Hito 1 y el orden viejo de los modos. Hay que
  actualizar la tabla de recetas y la de modos (ahora son dos) con las de arriba.
- **Progreso al pedir**: los cuatro puntos del encabezado no saben todavía cuántos ingredientes tendrá el plato.
  El arroz con pollo y la ensalada de frutas llevan tres, así que se confirma con tres puntos marcados.
- **Arroz con pollo**: el tazón de arroz casi no se nota al inclinarse; se podría usar un cucharón.
- Detalles menores: la pila del sándwich está un poco a la izquierda del centro de la tabla; en la galería
  (`?galeria=1`) varias escenas comparten ids de recorte SVG (no se nota, pero conviene darles ids únicos).
- Avisos del linter (`npm run lint`): solo advertencias de estilo, ningún error. `npm run build` compila.
- Tests de la IA (en `codigo\`): `$env:PYTHONPATH="."; python -m pytest` (52 pasan, IA y backend).
