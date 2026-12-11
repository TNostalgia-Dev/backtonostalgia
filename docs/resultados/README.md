# Pantalla final (`/resultados`)

Catálogo visual de la pantalla final tras el cambio de OpenSpec `resultados-vivos`: cómo se monta, las 14 épocas con sus paletas y los estados especiales. Las reglas de diseño están en [DESIGN.md](../../DESIGN.md) ("Pantalla final" y "The Era Override Rule"), y los requisitos en el spec `time-travel-results`.

> Las capturas se hicieron el 11/12/2026 en la app de desarrollo, simulando la respuesta de resultados, en móvil (390 × 844). Los hechos son de ejemplo y llevan la ilustración de su categoría; con una foto real, la imagen ocupa el mismo hueco. Muestran la pantalla al abrir `/resultados` directamente.

## Cómo se monta

La pantalla final es un escenario, como `/jugar`: sin letrero, con "Inicio" y el sonido flotando arriba, y el cielo, sus estrellas y la autopista siempre a la vista.

- **Primera pantalla, a todo el alto:**
  - arriba, el nombre de la época, el año y "Has retrocedido N años";
  - en medio, el hecho del año en cristal; si falta alto, solo encoge su imagen;
  - abajo, el aviso del límite (si se alcanza), "Compartir", la cuenta atrás y "Tu partida ↓" en el borde.
- **Al hacer scroll:** la lista "Tu partida" y el pie de página.
- **Llegada desde `/jugar`:**
  1. Al empezar la frenada del último salto, el cielo, la autopista y el texto pasan a los colores de la época en 1 s.
  2. La pantalla final aparece con el año en el mismo sitio que en la llegada, en el centro.
  3. Con los datos, a los 300 ms el año sube a su sitio (600 ms).
  4. Al terminar, entran el hecho, lo de abajo y la lista con un fundido de 400 ms.
- **Al abrirla directamente o recargar:** un skeleton con su forma y después la pantalla ya montada, sin animaciones.
- **Con movimiento reducido:** la época se aplica de golpe y el año cambia de sitio sin animación.

## Las épocas

Cada década desde 1900 tiene su tema, y los años de 1800 a 1899 comparten el del siglo XIX. Todas son nocturnas: cada época declara solo su paleta (`[data-era]` en `<html>`, en `src/index.css`), y de ella salen los colores de la autopista (`--road-1`, `--road-2`) y del resplandor del cielo (`--glow-top`, `--glow-horizon`). El año usa `accent-2`; el texto, `ink`.

| Época       | Nombre    | Tema                           | Fondo     | Texto     | Acento    | Acento 2  |
| ----------- | --------- | ------------------------------ | --------- | --------- | --------- | --------- |
| `2020s`     | Años 2020 | Neón moderno                   | `#0f0f1a` | `#f2f2f7` | `#8b6cff` | `#00e0c6` |
| `2010s`     | Años 2010 | Diseño plano, de noche         | `#10141c` | `#f4f1ea` | `#ff5a5f` | `#19c2b0` |
| `2000s`     | Años 2000 | Web 2.0                        | `#0a1a33` | `#e8f1ff` | `#4fc3ff` | `#b4ff3c` |
| `1990s`     | Años 90   | Rosa y turquesa                | `#1b0b2e` | `#fff3fb` | `#ff3fa4` | `#2de2e6` |
| `1980s`     | Años 80   | Synthwave                      | `#12001f` | `#fdf0ff` | `#ff2a6d` | `#05d9e8` |
| `1970s`     | Años 70   | Naranja y mostaza              | `#2b1a0e` | `#fbe8c8` | `#f0892a` | `#d9b23a` |
| `1960s`     | Años 60   | Pop art, de noche              | `#1a1030` | `#fdf3e1` | `#ff4f5e` | `#ff9f1c` |
| `1950s`     | Años 50   | Cafetería americana, de noche  | `#0d1f24` | `#e8f6f3` | `#ff6b86` | `#4fd1e8` |
| `1940s`     | Años 40   | Caqui de posguerra             | `#2e2b1f` | `#ede4c8` | `#c8b45a` | `#d9604c` |
| `1930s`     | Años 30   | Art déco                       | `#101820` | `#f0e6d2` | `#d4af37` | `#4fbfae` |
| `1920s`     | Años 20   | Cine mudo: blanco, negro y oro | `#0b0b0b` | `#f5efe0` | `#c9a646` | `#e0e0e0` |
| `1910s`     | Años 10   | Sepia nocturno                 | `#1c150e` | `#ece3d0` | `#d98b6c` | `#a3b48a` |
| `1900s`     | Años 1900 | Placa antigua                  | `#1d160c` | `#f1e6cf` | `#e0a458` | `#9fb38a` |
| `1800-1899` | Siglo XIX | Farolas de gas                 | `#17130d` | `#e9dcc0` | `#f2b84b` | `#c9c1ad` |

<table>
  <tr>
    <td align="center"><img src="img/epoca-2020s-movil.webp" alt="Años 2020 en móvil" width="160"><br><sub>Años 2020 · 2023</sub></td>
    <td align="center"><img src="img/epoca-2010s-movil.webp" alt="Años 2010 en móvil" width="160"><br><sub>Años 2010 · 2015</sub></td>
    <td align="center"><img src="img/epoca-2000s-movil.webp" alt="Años 2000 en móvil" width="160"><br><sub>Años 2000 · 2005</sub></td>
    <td align="center"><img src="img/epoca-1990s-movil.webp" alt="Años 90 en móvil" width="160"><br><sub>Años 90 · 1995</sub></td>
    <td align="center"><img src="img/epoca-1980s-movil.webp" alt="Años 80 en móvil" width="160"><br><sub>Años 80 · 1985</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="img/epoca-1970s-movil.webp" alt="Años 70 en móvil" width="160"><br><sub>Años 70 · 1975</sub></td>
    <td align="center"><img src="img/epoca-1960s-movil.webp" alt="Años 60 en móvil" width="160"><br><sub>Años 60 · 1965</sub></td>
    <td align="center"><img src="img/epoca-1950s-movil.webp" alt="Años 50 en móvil" width="160"><br><sub>Años 50 · 1955</sub></td>
    <td align="center"><img src="img/epoca-1940s-movil.webp" alt="Años 40 en móvil" width="160"><br><sub>Años 40 · 1945</sub></td>
    <td align="center"><img src="img/epoca-1930s-movil.webp" alt="Años 30 en móvil" width="160"><br><sub>Años 30 · 1935</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="img/epoca-1920s-movil.webp" alt="Años 20 en móvil" width="160"><br><sub>Años 20 · 1925</sub></td>
    <td align="center"><img src="img/epoca-1910s-movil.webp" alt="Años 10 en móvil" width="160"><br><sub>Años 10 · 1915</sub></td>
    <td align="center"><img src="img/epoca-1900s-movil.webp" alt="Años 1900 en móvil" width="160"><br><sub>Años 1900 · 1905</sub></td>
    <td align="center"><img src="img/epoca-1800-1899-movil.webp" alt="Siglo XIX en móvil" width="160"><br><sub>Siglo XIX · 1850</sub></td>
  </tr>
</table>

## Estados especiales

| Estado                  | Qué cambia                                                          |
| ----------------------- | ------------------------------------------------------------------- |
| Sin hecho para el año   | El año se queda en el centro y lo de abajo va debajo.               |
| Límite del viaje (1800) | Aviso "¡Has llegado al límite del viaje!" sobre "Compartir".        |
| 0 puntos                | "Te has quedado en el presente." en lugar de los años retrocedidos. |
| Cargando                | Skeleton con la forma de la pantalla ya montada.                    |

<table>
  <tr>
    <td align="center"><img src="img/sin-hecho-movil.webp" alt="Sin hecho en móvil" width="160"><br><sub>Sin hecho</sub></td>
    <td align="center"><img src="img/limite-1800-movil.webp" alt="Límite de 1800 en móvil" width="160"><br><sub>Límite de 1800</sub></td>
    <td align="center"><img src="img/cero-puntos-movil.webp" alt="0 puntos en móvil" width="160"><br><sub>0 puntos</sub></td>
    <td align="center"><img src="img/skeleton-movil.webp" alt="Skeleton en móvil" width="160"><br><sub>Cargando</sub></td>
  </tr>
</table>

## La lista "Tu partida"

Debajo de la primera pantalla, en cristal: el total en la cabecera; por pregunta, el enunciado y sus puntos; por respuesta, la estrella de su rareza (la misma del revelado y de las estadísticas, que no cambia con la época), el nivel, los puntos y el % de jugadores que la dieron. Una pregunta sin respuestas dice cuál era la Reliquia. Cierra una nota sobre el %, que es provisional mientras el día siga abierto.

<table>
  <tr>
    <td align="center"><img src="img/lista-scroll-movil.webp" alt="Lista en móvil" width="160"><br><sub>Lista</sub></td>
    <td align="center"><img src="img/lista-completa-movil.webp" alt="Página completa en móvil" width="160"><br><sub>Página completa</sub></td>
  </tr>
</table>

## Verla en la app

Solo se ve la pantalla de la partida propia, con la época del año al que se llegó. Para probar otras épocas sobre ella, en la consola del navegador:

```js
document.documentElement.dataset.era = '1950s';
```

Cambian los colores del escenario y del texto; el nombre de la época y el año siguen siendo los de la partida.
