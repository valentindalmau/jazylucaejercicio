# 🚦 Verificador de Semáforos

Página web local para resolver y **autocorregir** el problema de los semáforos, al estilo
de programación competitiva. Acepta soluciones en **Python**, **JavaScript** y **TypeScript**
y las valida con 100 pruebas aleatorias contra una solución de referencia.

## Cómo levantarlo

Solo necesitás **Node.js ≥ 22.6** (para ejecutar TypeScript nativamente). No hay que instalar
nada (`npm install` no es necesario: el servidor usa solo módulos integrados).

```bash
node server.js
```

Luego abrí http://localhost:3000

- Para probar soluciones en **Python** necesitás tener `python` (o `python3`) en el PATH.
- **JavaScript** y **TypeScript** funcionan con el mismo Node.

En la página: elegí lenguaje, pegá tu solución (o "Cargar ejemplo correcto"), y "▶ Verificar".

## El problema

Una avenida tiene `n` semáforos. El semáforo `i` está a distancia `d_i` del anterior
(el primero, del punto de partida). Antes del instante `I_i` está en rojo; desde `I_i`
alterna `V_i` segundos en verde y `R_i` en rojo, indefinidamente.

Dos vehículos parten en `t = 0`:

- **Ideal**: tarda 0 s en desplazarse entre semáforos, pero respeta las luces.
- **C**: viaja a velocidad constante `s` y solo se detiene en rojo.

Hay que hallar el **ínfimo** `s` para el que **algún** semáforo es cruzado por ambos
vehículos **exactamente en el mismo instante**. Si es imposible para toda `s` finita, `-1`.

## Formato de E/S

La solución recibe **todos los casos en una corrida** (lee de `stdin`, escribe en `stdout`):

```
T                      (cantidad de casos)
por cada caso:
  n
  d_1 I_1 V_1 R_1
  ...
  d_n I_n V_n R_n
```

Salida: `T` líneas, cada una con el ínfimo `s` (con decimales) o `-1`.
Se acepta error absoluto/relativo ≤ `1e-6`.

## Idea de la solución (de referencia)

Sea `g_i(a)` el primer instante `≥ a` en que el semáforo `i` está en verde.

- **Vehículo ideal**: `T_i = g_i(T_{i-1})`, con `T_0 = 0` (viaja en 0 s). Decimos que el
  ideal "esperó" en `i` si `T_i > T_{i-1}` (llegó en rojo / antes de `I_i`).
- **Vehículo C** a velocidad `s`: `C_i(s) = g_i(C_{i-1}(s) + d_i/s)`, con `C_0 = 0`.

Como `C` nunca llega antes que el ideal, `C_i(s) ≥ T_i` para todo `s`, y `C_i(s) → T_i`
cuando `s → ∞`. Además `C_i(s)` es **no creciente** en `s`.

**Clave:** `C` cruza el semáforo `i` exactamente en `T_i` ⟺ el ideal esperó en `i`
**y** `C` llega a `i` no más tarde que `T_i`, es decir `A_i(s) = C_{i-1}(s) + d_i/s ≤ T_i`.
(Si el ideal no esperó, `T_i = T_{i-1}` y `C` siempre llega estrictamente más tarde: nunca
coincide.) La condición `A_i(s) ≤ T_i` automáticamente cae en el rojo correcto porque
`A_i(s) ≥ T_{i-1} ≥ T_i - R_i`.

Cada predicado `A_i(s) ≤ T_i` es **monótono** en `s` (se vuelve verdadero a partir de cierto
umbral), así que la propiedad global "algún semáforo coincide" también lo es. Se hace
**búsqueda binaria** en `s` para encontrar el ínfimo. Si ningún semáforo es "esperado" por
el ideal, la respuesta es `-1`.

Esta referencia se validó contra un simulador de fuerza bruta independiente (que simula
ambos vehículos y barre `s`) en miles de casos, y con un port independiente en Python.

## Archivos

```
server.js              Servidor HTTP (sin dependencias) + ejecución de soluciones
judge.js               Solución de referencia + generador de pruebas + comparador
public/                Interfaz web (HTML/CSS/JS)
solutions/             Soluciones de ejemplo correctas (.py, .ts)
```
