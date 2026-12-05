# AGENTS.md — PictoCocina

Guía para trabajar en este repositorio con Codex. Responde, comenta el código y escribe los commits **en español**.

## 1. Qué es el proyecto

PictoCocina es un juego de cocina con pictogramas (CAA) asistido por IA para la **Asociación Educativa Kallpa**,
que trabaja con personas con discapacidad intelectual y sus familias para su inclusión activa. Curso 1ASI0404
Inteligencia Artificial, UPC, ciclo 2026-20, Grupo 4.

- Escenario: un puesto de comida del mercado (*qhatu* = mercado en quechua). Siempre hay un **cliente** que pide y un **vendedor** que prepara.
- **Modo solitario**:
  - **A · Yo pido**: el jugador elige ingredientes con libertad (a0 fijo) e ID3 identifica el plato. Tras [SÍ], Pica guía la preparación del mismo plato y después el jugador lo arma sin guía. Con [NO], vuelve a pedir.
  - **B · Yo cocino**: la IA clienta pide un plato del banco. El jugador junta los ingredientes según A*, prepara el pedido con guía y lo vuelve a armar sin guía.
  - Al juntar y preparar, las ayudas adaptativas se acumulan hasta acertar el paso.
- **Modo cooperativo · Con un amigo:** dos personas completan dos pedidos y rotan los roles entre ellos. El código de entrada son tres pictogramas de un banco de seis. Mientras ambas personas estén presentes, la IA guía y retroalimenta. Si una falta durante 60 s, la IA ocupa el asiento hasta que vuelva.

### Hitos
| Hito | Fecha | Entregable |
|---|---|---|
| 1 (sem. 7) | entregado | Diseño + PoC en consola (Experimento A) |
| **2 (sem. 12)** | **domingo 15/11/2026** | Informe técnico de modelado (entrenamiento, tasa de éxito, eficiencia de la guía, convergencia) + prototipo integrado: partida guiada paso a paso en el navegador |
| 3 (sem. 15) | ~30/11/2026 | App desplegada, video 3–5 min, repo documentado, informe final (ODS 10 y 4, ética) |

## 2. Restricciones no negociables (Kallpa, accesibilidad, ética)

- **Sin temporizadores, sin cuenta regresiva, sin pantalla de fracaso.** El error recibe una pista, nunca un castigo. A los 30 turnos se muestra la solución con amabilidad.
- Máximo **4 opciones** en pantalla en el nivel 1 y 6 en el nivel 2. Frases de hasta 3 pictogramas, de izquierda a derecha, siempre con voz (TTS en español).
- Contraste mínimo 4.5:1 en todo texto y en todo ícono que transmita información. Objetivos táctiles de al menos 96 px en el juego (nunca menos de 64 px). Hay que respetar `prefers-reduced-motion`.
- Las interacciones son **tocar**. Si existe arrastrar, debe haber siempre la alternativa tocar-tocar.
- **Sin video, cámara ni audio entre jugadores.** El canal de comunicación son los pictogramas (es la CAA que se estimula).
- **Privacidad:** no se guardan datos personales del jugador (solo alias y un pictograma avatar). Las métricas son anónimas (Ley 29733).
- Pictogramas de **ARASAAC (CC BY-NC-SA)**: la atribución va visible en la app y en el README.

## 3. Estado actual del repositorio

El repositorio incluye la app solitaria, sus pruebas y el entrenamiento reproducible.

El MVP del Hito 1 (código de referencia funcional y probado) está en **`docs/referencia_hito1/`**:
`catalogo.py`, `baseline.py` (ID3 + A*), `entorno.py`, `agente_q.py` (Q-Learning + regla fija), `jugador_simulado.py`, `experimento_a.py`.

- Es **referencia de lectura**: no se importa desde ahí ni se edita.
- Se porta a `codigo/ia_models/` como paquete (sección 5), **conservando la lógica, las fórmulas, los hiperparámetros y las recompensas**. Todo cambio de comportamiento se justifica en el commit.
- Criterio de aceptación del port: con las mismas semillas, `experimento_a` reproduce las métricas del MVP.

## 4. Arquitectura: monolito modular

```
Navegador (React+TS)  ⇄ WebSocket/REST ⇄  backend (FastAPI)  →  ia_models (Python puro)
```

Reglas:
1. **`ia_models` no importa FastAPI, Pydantic ni nada del backend.** El backend depende de `ia_models` y nunca al revés. El Experimento A y el entrenamiento deben correr sin servidor.
2. **El servidor es autoritativo.** El front solo envía intenciones (`tap`, `help`, `answer`). El backend ejecuta `entorno.paso()`, el agente decide la ayuda y se emite el resultado. El front nunca calcula aciertos.
3. **Un solo protocolo para solitario y cooperativo:** A y B son salas solitarias. C usa dos tokens, un turno autoritativo y contadores por jugador. Las salas vacías caducan en memoria.
4. **La tabla Q es de solo lectura en runtime** (se carga `datos/modelos/tabla_q.npy` al iniciar). No se aprende en vivo. Las transiciones se registran de forma anónima para reentrenar offline (ciclo CRISP-DM).
5. **Una sola unidad de despliegue:** FastAPI sirve el build de `frontend/dist`. Nada de microservicios, Redis ni colas. Las salas viven en memoria (un proceso).
6. Los escenarios (platos) y el catálogo viven en **JSON en `datos/`**, no en código, para que un educador pueda agregar platos.

## 5. Estructura objetivo

```
codigo/
  ia_models/
    __init__.py
    env/           catalogo.py (lee datos/*.json), entorno.py, jugador_simulado.py
    agent/         id3.py, astar.py (← baseline.py), q_learning.py, regla_fija.py (← agente_q.py)
    experimentos/  experimento_a.py, entrenamiento.py (curvas y métricas Hito 2)
    tests/
    vision/        CONGELADO: la visión es opcional y está fuera de alcance; no tocar
  backend/
    app/
      main.py        create_app(), routers, montaje de estáticos
      core/          config (pydantic-settings), logging
      api/           rest.py (catálogo, salas, métricas), ws.py (/ws/{sala})
      game/          session.py (GameSession), rooms.py (RoomManager), protocol.py (mensajes Pydantic)
      db/            (Hito 3) SQLite + SQLModel
    tests/
  frontend/          Vite + React + TypeScript + Tailwind
    src/features/    juego/, sala/, educador/
    src/components/  Pictograma, FrasePictos, BotonAyuda, BotonSiNo, Personaje
    src/lib/         protocol.ts, socket.ts (useGameSocket), tts.ts
    src/styles/      tokens.css (paleta y tipografía, sección 8)
  requirements.txt
datos/
  catalogo/      pictos.json + imágenes ARASAAC descargadas
  escenarios/    platos.json
  modelos/       tabla_q.npy, tabla_q.csv, curvas/*.png, metricas/*.csv
  tarjetas/      (visión, sin uso)
docs/
  referencia_hito1/   MVP del Hito 1 (solo lectura)
```

Python se ejecuta **desde `codigo/`** y los imports son de paquete: `from ia_models.env.catalogo import PLATOS`.

## 6. Comandos (desde `codigo/`)

```bash
# Python (Windows)
.venv\Scripts\activate          # Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt

# IA
python -m ia_models.experimentos.experimento_a
python -m ia_models.experimentos.entrenamiento
pytest ia_models/tests backend/tests

# Backend (expuesto en la red local para probar con tablets)
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000

# Frontend
cd frontend && npm install && npm run dev      # proxy /api y /ws → localhost:8000 en vite.config.ts
npm run build                                   # genera dist/ que sirve FastAPI
```

`requirements.txt` base: `fastapi`, `uvicorn[standard]`, `pydantic>=2`, `pydantic-settings`, `numpy`, `matplotlib`, `pytest`, `httpx`, `ruff`. Hay que mantenerlo actualizado.

## 7. Stack

- **Backend:** Python 3.11+, FastAPI, Uvicorn, Pydantic v2. Persistencia (Hito 3): SQLite + SQLModel.
- **Frontend:** Vite + React + TypeScript; **Tailwind CSS v4** (plugin `@tailwindcss/vite`, tokens en `@theme`); Zustand para el estado; Motion (Framer Motion) para las animaciones. **Sin motor de juego**: es por turnos y el DOM da accesibilidad.
- **Voz:** Web Speech API (`speechSynthesis`, voz `es-*`). Respaldo: MP3 pregenerados con gTTS en `frontend/public/audio/`.
- **Tipos:** escribir a mano `src/lib/protocol.ts`, reflejando `backend/app/game/protocol.py`. Hay que mantenerlos sincronizados.
- **Calidad:** ruff, oxlint, pytest.
- Antes de usar una API de librería de la que no estés seguro (Tailwind v4, FastAPI WebSockets, Motion), consulta su documentación vigente con **context7**.

## 8. Diseño visual

La [guía de estilo](docs/guia_de_estilo.md) documenta la interfaz de PictoCocina.
Los tokens están en `codigo/frontend/src/styles/tokens.css`.

- **Menta** usa fondo #F2FAF6, primario #17756A y acento #F5A524. **Cálida** usa fondo #FFF5E6, primario #C2410C y acento #FFC93C. Ambos temas usan #1E7F43 para aciertos y #5B4BC4 para el aviso amable de error.
- **Andika** para el texto y **Nunito** para los títulos. Las etiquetas de cartas van en mayúsculas y miden al menos 24 px.
- Las cartas tienen fondo claro y borde oscuro. Las ilustraciones Noto conservan el chip ARASAAC donde corresponde. El color se acompaña de texto, ícono, sonido o movimiento.
- En pantalla ancha, el personaje va a la izquierda, las cartas al centro y la mesa a la derecha. En vertical, la mesa va arriba.
- Los gestos y transiciones de la interfaz son cortos. Las escenas de cocina ilustran la acción aceptada. Con `prefers-reduced-motion` se elimina el vuelo y se muestra el resultado sin utensilios animados.

## 9. Protocolo WebSocket (`/ws/{sala}`)

La fuente de verdad es `backend/app/game/protocol.py` (espejo: `frontend/src/lib/protocol.ts`).
`Picto = {id, label, img}` · `Option = {id, label, pictos: Picto[]}`, con id `"pan"` | `"MEZCLAR"` | `"CORTAR:manzana"`.

Cliente → servidor:
```jsonc
{"type": "join", "seat_token": null, "alias": "Ana", "avatar": "manzana", "modo": "A"}  // A = Yo pido, B = Yo cocino, C = Con un amigo
{"type": "tap", "option_id": "pan", "ms": 3400}  // id, no índice: a3 cambia las opciones en vuelo
{"type": "help"}                                 // botón [AYUDA]: el agente elige la mejor ayuda a1–a5
{"type": "answer", "value": "SI"}                // confirmaciones [SÍ]/[NO]
```
Servidor → cliente(s):
```jsonc
{"type": "joined", "seat": "cliente|vendedor", "seat_token": "..."}
{"type": "round", "seat": "vendedor", "phase": 2, "turn": 0, "prompt": [Picto PONER, Picto PAN],
 "options": [Option...], "pistas": [], "hint": {"action": "a2", "kind": "resaltar", "target": "pan", "speech": "", "attribute": null}}
{"type": "feedback", "ok": true, "npc": [Picto SI], "option_id": "pan"}
{"type": "confirm", "prompt": [Picto QUIERO, Picto sandwich]}   // [¿QUIERES]+[SÁNDWICH]? al cerrar el Modo A
{"type": "role_swap", "seat": "vendedor", "order": [Picto QUIERO, Picto ensalada]}   // la IA clienta pide el plato del Modo B
{"type": "phase_change", "phase": 3}
{"type": "game_over", "victory": true, "summary": {"turnos", "ayudas", "errores", "plato", "solucion"}}
{"type": "error", "message": "..."}                             // mensaje inválido, nunca se muestra como fracaso
```
- Las acciones del agente a0–a5 viajan como datos en `hint` (a0 = `hint: null`). El front solo las dibuja: a1 = volver a decir el `prompt`, a2 = resaltar `target`, a3 = las `options` ya llegan filtradas, a4 = mostrar la respuesta `target`, a5 = decir `speech` (pista de atributo).
- `pistas` conserva las ayudas anteriores del paso. En A, `confirm` antecede la preparación del plato aceptado. En B, `role_swap` anuncia el plato de la clienta y el jugador empieza juntando ingredientes. El límite es de 30 turnos por tramo.
- `POST /api/salas` devuelve `sala` y los tres pictogramas de `codigo`; `GET /api/catalogo` incluye el banco `codigo_sala`.
- En C, el servidor emite `lobby` hasta reunir la pareja. `vista` sincroniza el asiento, turno, pedido, fase y piezas de la mesa. `round` y `confirm` llegan al asiento activo; `partner` muestra al otro asiento la jugada. `role_swap` rota los roles y `game_over.jugadores` resume los turnos, ayudas y errores por asiento.
- C encadena pedir → entender con ID3 → confirmar → juntar con A* → preparar con guía y sin guía. El paso de entender vive en el backend y sus pistas usan ID3. La tabla Q se reserva para la ayuda adaptativa del entorno de cocina.
- **Reconexión:** las tablets se suspenden. Al reconectar con `seat_token`, el servidor reenvía la interacción pendiente. En C también reconstruye la mesa y permite recuperar el asiento de la IA.

## 10. Del simulador al juego interactivo

El MVP es *pull*: `agente.elegir → entorno.nueva_ronda → jugador_simulado.responder → entorno.paso`.
En `GameSession` esto se divide en:
1. `start_round()`: el agente elige `a` con el estado reducido, `nueva_ronda(a)` arma la pantalla y se emite `round`.
2. `submit(option, ms)`: `entorno.paso(ronda, a, option, ms/1000)`, se emite `feedback` y luego `start_round()` o `game_over`.

Las recetas vienen del catálogo. La fase de juntar usa la representación de estado de la fase 1; el entrenamiento no recorre esa variante.

## 11. Cómo trabajar con Codex: skills y agentes

**Skills instaladas que se deben usar** (si un nombre no coincide, revisa `/plugin` y usa la equivalente):
| Situación | Skill / herramienta |
|---|---|
| Antes de una funcionalidad nueva o ambigua | Superpowers: *brainstorming* → *writing-plans* |
| Ejecutar un plan con tareas independientes | Superpowers: *subagent-driven-development* / *dispatching-parallel-agents* |
| Lógica de `ia_models` y `game/` | Superpowers: *test-driven-development* |
| Un bug | Superpowers: *systematic-debugging* |
| Antes de decir "listo" | Superpowers: *verification-before-completion* (correr tests y comandos de verdad) |
| Cualquier pantalla o componente | Primero leer `docs/diseno/` (diseño hecho en Codex Design). Luego **ui-ux-pro-max** para la estructura UX y la accesibilidad + **frontend-design** para los detalles estéticos que el diseño no cubra, siempre respetando la sección 8 |
| Documentación de librerías | **context7** |
| Revisar antes de mergear | **code-review** |
| Redactar el informe, el README y las descripciones de PR | **humanizer** sobre el borrador. Los mensajes de commit no la necesitan: basta la regla de estilo de la sección 13 |


**Uso de subagentes para paralelizar:**
1. **Primero el contrato, luego el paralelismo.** Ningún trabajo en paralelo hasta que existan `backend/app/game/protocol.py` y `frontend/src/lib/protocol.ts` acordados.
2. Con el contrato fijado, se pueden lanzar en paralelo tres agentes con **frontera de carpetas estricta**:
   - Agente IA: solo `codigo/ia_models/` y `datos/modelos/`.
   - Agente backend: solo `codigo/backend/`.
   - Agente frontend: solo `codigo/frontend/` (y `datos/catalogo/` para los pictogramas).
   Dos agentes nunca editan el mismo archivo. Si una tarea cruza fronteras, se vuelve secuencial.
3. Para trabajo largo en paralelo se usan **git worktrees** (una rama por agente) y luego se mergea con revisión.
4. Para búsquedas amplias o leer `docs/referencia_hito1/` sin llenar el contexto se usa el agente **Explore**.
5. El agente principal integra: corre todos los tests y una partida de punta a punta antes de cerrar.

## 12. Estado del Hito 3

- [x] Port del MVP, Experimento A y entrenamiento con reporte de métricas.
- [x] Dos modos solitarios, WebSocket, catálogo ARASAAC y síntesis de voz.
- [x] Integración de la v7 con escenas animadas y recetas compartidas desde JSON.
- [x] Modo cooperativo con código pictográfico, rotación, reconexión y suplencia temporal de la IA.
- [ ] Pruebas con Kallpa y publicación de los cambios en Render.

## 13. Git: ramas, commits y pull requests

### Ramas
- `main`: siempre estable y demostrable. Solo recibe merges desde `develop` al cerrar un hito, y se etiqueta (`hito-2`, `hito-3`).
- `develop`: integración. Todo el trabajo entra aquí por pull request.
- Ramas de trabajo **cortas** (1–2 días como máximo) creadas desde `develop`: `tipo/área-descripción-corta` en minúsculas y con guiones.
  Ejemplos: `feat/ia-portar-entorno`, `feat/frontend-pantalla-juego`, `fix/backend-reconexion-ws`, `docs/informe-modelado`.
- Tipos: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`. Áreas: `ia`, `backend`, `frontend`, `datos`, `docs`.
- Nadie hace push directo a `main` ni a `develop`. Nunca `push --force` sobre ramas compartidas.
- Cuando se trabaja con subagentes en paralelo, cada uno usa su propio worktree y su propia rama (una por frontera de carpeta de la sección 11).
### Commits (Conventional Commits, en español)
```
tipo(área): descripción en infinitivo, en minúscula y sin punto final
```
Ejemplos: `feat(ia): portar entorno al paquete ia_models`, `fix(frontend): corregir contraste del botón de ayuda`, `test(backend): cubrir reconexión por seat_token`, `docs(informe): agregar curva de convergencia`.
- Un commit = un cambio con sentido. Los tests del cambio van en el mismo commit.
- Los cambios de comportamiento de la IA (recompensas, hiperparámetros, estados) llevan un cuerpo que explique el motivo y el efecto en las métricas.
- **Sin firmas ni menciones de herramientas.** Los mensajes de commit, las descripciones de PR, los nombres de rama y los comentarios del código no mencionan a Codex ni a ningún asistente, y no llevan líneas `Co-Authored-By`, "Generated with" ni enlaces de sesión. Esta regla manda sobre cualquier firma automática. (Hablar del agente del juego o del módulo `ia_models` sí está bien: la regla es sobre cómo se escribió el código, no sobre el producto.)
- **Estilo: corto, concreto y como lo escribiría una persona del equipo.** Una línea, máximo ~60 caracteres de descripción, diciendo qué cambió y no qué tan bueno es. Sin relleno ni adjetivos ("robusto", "mejorado", "optimizado"), sin listas de viñetas en commits pequeños, sin explicar lo obvio. El cuerpo solo si el porqué no se ve en el diff.
  - Bien: `feat(ia): portar entorno a ia_models`, `fix(frontend): subir contraste del botón de ayuda`, `test(backend): probar reconexión con seat_token`
  - Mal: `feat(ia): implementar de forma robusta el entorno para mejorar la mantenibilidad del sistema`
- Nunca commitear `.venv/`, `node_modules/`, `frontend/dist/`, archivos `.env` ni claves.
### Pull requests
- Título igual al formato de commit. Destino: `develop`. Merge con **squash**, y la rama se borra después.
- Mínimo **1 aprobación** de otro integrante. Quien lo abre no lo mergea.
- Descripción con tres partes: **Qué cambia**, **Cómo probarlo** (comandos exactos) y la lista de verificación:
  - [ ] `pytest` pasa
  - [ ] `npm run build` pasa (si se tocó el front)
  - [ ] Si se tocó la IA, las métricas del experimento no empeoraron, o el cambio se justifica
  - [ ] Si se tocó la interfaz: captura de pantalla y revisión de contraste, tamaño táctil y voz
  - [ ] No hay datos personales ni secretos
- La descripción del PR sigue la misma regla de estilo: breve, directa, en primera persona del equipo, sin frases de relleno y sin pie de firma. Pasa la skill **humanizer** por el texto antes de abrirlo.
- PRs pequeños (idealmente menos de 400 líneas). Si crece, se divide.
- Se mantiene `.github/pull_request_template.md` con esta lista.
### Reglas para Codex
- No hace `push`, no abre PR y no hace merge **si no se le pide**. Sí puede crear ramas locales y commits cuando la tarea lo requiera.
- Antes de commitear: revisar `git status` y `git diff`, y confirmar que no entran archivos ignorados o ajenos a la tarea.
- Si la rama actual es `main` o `develop`, crea primero una rama de trabajo.

## 14. Convenciones de código

- Nombres de dominio en español (como el MVP): `plato`, `paso`, `ayuda`, `jugador`.
- Funciones pequeñas con docstring corta. Las fórmulas (entropía, ganancia, regla de Q) se citan en el docstring.
- Todo lo aleatorio recibe un `random.Random(semilla)` inyectado: los resultados deben ser reproducibles para el informe.
- No subir `.venv/`, `node_modules/` ni `frontend/dist/`. **Sí** subir `datos/modelos/tabla_q.npy`.
- Antes de dar por terminada una tarea: `pytest`, `npm run build` si se tocó el front y, si se tocó la IA, volver a correr el experimento y comparar métricas.
