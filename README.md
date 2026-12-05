# PictoCocina

Juego de cocina con pictogramas (CAA; antes PictoQhatu) asistido por IA, para la Asociación Educativa Kallpa. Curso 1ASI0404 Inteligencia Artificial, UPC, 2026-20, Grupo 4.

## Modos de juego

Siempre se cocina el plato que se pidió.

- **Yo pido**: el jugador es el cliente y toca libremente los ingredientes que quiere (aquí no hay ayudas); el agente (ID3) deduce el plato y pregunta "¿quieres…?". Con SÍ, la cocinera Pica le enseña a preparar ese plato paso a paso y luego lo prepara sin guía.
- **Yo cocino**: una clienta pide un plato. El jugador junta sus ingredientes en el orden que da la IA (A*, el orden de la receta), luego lo prepara paso a paso con guía y al final sin guía.

- **Con un amigo**: una persona crea la sala y comparte tres pictogramas. La otra toca esos pictogramas en orden para unirse. Una persona pide y confirma, la otra interpreta y cocina. Intercambian los roles en el segundo pedido. La IA da pistas y puede ocupar de forma temporal un asiento desconectado.

En la preparación y al juntar, el botón AYUDA está siempre disponible; las ayudas suben de nivel y se suman.

El diseño y su justificación están en `docs/guia_de_estilo.md`. Hay dos colores (Menta y Cálida) en el engranaje. Para ver todas las ilustraciones: `/?galeria=1`.

Consejos: la voz es la del navegador (gratis); en Microsoft Edge suena más natural. En Render gratuito el servidor se duerme: abrir la página unos minutos antes de presentar.

## Cómo ejecutarlo

Desde `codigo/`:

```bash
python -m venv .venv
.venv\Scripts\activate            # Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt

cd frontend && npm ci && npm run build && cd ..
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```

El backend sirve el juego (`frontend/dist`), los pictogramas y el WebSocket en un solo proceso: se abre `http://localhost:8000`, o la IP de la PC desde una tablet en la misma red.

Para desarrollar la interfaz: `npm run dev` en `frontend/` (el proxy de Vite manda `/ws` y `/pictos` al puerto 8000). Con `?mock=1` el juego corre sin backend (`&plato=desayuno` u otro plato para preparar ese plato).

Para ensayar el cooperativo en una sola pestaña, abre `/?mock=1&coop=1`.

Pruebas: `pytest` y `ruff check .` desde `codigo/`; `npm run build` y `npm run lint` desde `codigo/frontend/`.

## Despliegue

El juego está publicado en Render: **https://pictoqhatu.onrender.com**. Funciona en celular, tablet y laptop; el WebSocket usa `wss://` porque la página se sirve por HTTPS.

Es un Web Service de Python que se despliega desde la rama `main`:

| Campo | Valor |
|---|---|
| Root Directory | `codigo` |
| Build Command | `cd frontend && npm ci && npm run build && cd .. && pip install -r requirements.txt` |
| Start Command | `uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT` |
| Variable de entorno | `PYTHON_VERSION` (la versión de Python del proyecto) |

- El plan Free se suspende tras un rato sin visitas. La primera carga después de eso puede tardar alrededor de un minuto, y como las salas viven en memoria, una partida que estaba abierta empieza de nuevo.
- Con Root Directory `codigo`, Render redespliega por su cuenta solo cuando cambia algo dentro de `codigo/`. Si solo cambia `datos/` (por ejemplo, una tabla Q nueva), hay que lanzar un "Manual Deploy" desde el panel.

## Limitaciones conocidas

- **Las salas viven en memoria y no sobreviven a un reinicio del servidor.** Si el servidor se reinicia a mitad de una partida, la pestaña se reconecta sola y empieza una partida nueva desde el inicio.
- Cada asiento se juega desde una sola pestaña. Si se abre en otra (mismo `seat_token`), la nueva toma la partida y la anterior muestra "Sigues jugando en otra pestaña".
- El pictograma de `arroz_con_pollo` es una paella con pollo (ARASAAC 27945): ARASAAC no tiene el plato peruano.
- La interfaz está pensada para tablets; también se adapta a teléfono y PC.
- El pictograma de PREPARAR (ARASAAC 6190, dos manos con flechas) es abstracto. Hay que validarlo con Kallpa; la alternativa a probar es 38707 ("servir").

## Pendiente para el Hito 3

- **Bloqueo en la propia sala.** Si la conexión se corta justo después de que el servidor crea la sala y antes de que llegue `joined`, el cliente no guarda su `seat_token`. Al reconectar, el servidor lo trata como otro jugador y muestra "Esta sala ya tiene un jugador". El jugador tiene que empezar una partida nueva.

## Créditos

Ilustraciones de ingredientes y platos: Noto Emoji (Google), licencia Apache 2.0, en `codigo/frontend/src/assets/noto`. Personajes e iconos de interfaz: dibujo propio en SVG.

Pictogramas: Sergio Palao. Origen: ARASAAC (arasaac.org). Licencia: CC BY-NC-SA. Propiedad: Gobierno de Aragón (España).
