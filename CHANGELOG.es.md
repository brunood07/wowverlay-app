# Changelog (Español)

Traducción de `CHANGELOG.md`. Cada versión empieza con `## <versión> - <fecha>`; una versión que falte aquí aparece en portugués.

## 0.1.3 - 2026-12-26

### Correcciones
- Seguridad reforzada: las ventanas de la app solo muestran sus propias páginas (sin abrir sitios ni ventanas extra) y siguen una política de contenido estricta.

## 0.1.2 - 2026-12-26

### Novedades
- **7 días de Pro gratis** la primera vez que entras con Discord, sin tarjeta. La tarjeta de la cuenta muestra hasta cuándo dura la prueba, y puedes suscribirte durante ella: el primer cobro llega cuando termine la prueba.

## 0.1.1 - 2026-12-26

### Novedades
- **Comparar intentos** (pestaña Comparar en el jefe): pone dos intentos lado a lado en la línea de tiempo y muestra **desde cuándo la vida del jefe empezó a separarse**, y qué cambió entre ellos: muertes, kicks, CDs, mecánicas y jugadores.
- **En qué fase se wipeó**: las intermisiones se deducen de la vida del jefe. Cada wipe indica la fase en que terminó, Intentos tiene un resumen por fase y la línea de tiempo sombrea las intermisiones.
- **Notas en el pull**: anota lo acordado para el siguiente ("cambiar el soak", "ansia en la F2"). La nota queda guardada en el pull y puede ir en **Compartir** y en el resumen de **Discord** ("Incluir la nota").
- **Poción y piedra de salud antes de morir** (pestaña Muertes): muestra quién murió sin usar poción de curación ni piedra de salud, en cualquier idioma del juego.
- **Disipaciones** (pestaña Mecánicas): cuántos debuffs disipables se quitaron, el tiempo medio hasta la disipación y quién disipó.
- **Ritmo de Míticas+** (primera pestaña de la mazmorra): el tiempo hasta cada jefe comparado con **tu mejor run de la misma mazmorra**, el tramo donde más tiempo se perdió y por qué (wipes y muertes en ese tramo).

### Mejoras
- Pestaña Jugadores: la columna **"Lo que más le golpeó"** muestra una mecánica por línea, más fácil de leer.
- **Sugerencias y errores** tiene ahora su propia pestaña en Configuración.
- Listas de opciones y botón de cerrar de Compartir con un aspecto más limpio.

Los análisis nuevos aparecen en los pulls grabados a partir de esta versión.

## 0.1.0 - 2026-12-25

### Novedades
- **WoWverlay Pro ya está disponible.** En **Configuración → Cuenta**, entra con Discord y suscríbete para recibir el **resumen automático en el canal de Discord** al final de cada pull y de cada run (texto e imagen, con la opción de enviar solo los kills). También puedes enviarlo al momento con el botón **Enviar a Discord** de Compartir.
- La tarjeta de la cuenta muestra **cuándo se renueva el Pro** o, si la renovación fue cancelada, hasta cuándo dura. Si el pago falla, avisa para actualizar la tarjeta.
- **Gestionar suscripción** abre el portal seguro de Stripe para cambiar la tarjeta o cancelar.
- **Exportar CSV/JSON** (Pro) en Compartir: una fila por jugador con daño, sanación, muertes, interrupciones y mecánicas evitables, lista para hojas de cálculo, o el informe completo en JSON.
- **Sugerencias y bugs** en Configuración: cuenta una idea o un problema desde la app, con o sin cuenta. En un bug puedes enviar también un diagnóstico (sin nombres de jugadores).
- Enlaces a los **Términos de uso** y a la **Política de privacidad** en la tarjeta de la cuenta.

### Correcciones
- **Borrar cuenta** cancela también la suscripción y avisa antes. Si la cancelación no se puede hacer al momento, la cuenta no se borra y la app explica el motivo.

Todo lo que ya existía sigue gratis, sin cuenta y sin límites.

## 0.0.9 - 2026-12-25

### Novedades
- La tarjeta de la cuenta muestra **cuándo se renueva el Pro** o, si la renovación fue cancelada, hasta cuándo dura. Si el pago falla, avisa para actualizar la tarjeta.

## 0.0.8 - 2026-12-25

### Novedades
- **WoWverlay Pro disponible**: entra con Discord en **Configuración → Cuenta** y suscríbete para recibir el resumen automático en el canal de Discord.

### Cambios
- El plan Hermandad salió de la pantalla de suscripción hasta que tenga sus propias funciones.

## 0.0.7 - 2026-12-26

### Novedades
- Tarjeta **WoWverlay Pro (próximamente)** en la Configuración, con los planes previstos y la lista de espera en el sitio. Todo lo que existe hoy sigue siendo gratis.
- Preparación para **WoWverlay Pro**: entrar con Discord, suscribirse y el **resumen automático en el canal de Discord**. Aparece en la Configuración en cuanto el servicio abra; hasta entonces, nada cambia.

### Detrás de escena
- Las actualizaciones automáticas ahora vienen de un repositorio público solo de versiones. Para ti no cambia nada: la app sigue actualizándose sola.

## 0.0.6 - 2026-12-25

### Correcciones
- Espaciado revisado en todo el informe: el texto de introducción, las opciones, los gráficos, las tablas y los títulos de sección de cada pestaña ya no quedan pegados.
- Tarjetas de gráficos y de la Configuración con espacio entre el título, la explicación y el contenido.
- Etiquetas dentro de las tablas separadas del texto ("mejor" en la pestaña Intentos) y entre sí (mecánicas principales en la pestaña Jugadores).
- En las runs de mazmorra, el gráfico de la pestaña Jefes tiene título propio y solo aparece cuando hubo wipe.

## 0.0.5 - 2026-12-25

### Novedades
- **Gráficos en el informe**, para leer la información de un vistazo:
  - **Progreso en los intentos** (pestaña Intentos): la vida del jefe al final de cada intento, con el mejor wipe destacado y el kill marcado; haz clic en una barra para abrir el pull.
  - **Progreso de la noche** (noche de banda): cada pull en el orden de la noche, agrupado por jefe.
  - **Quién recibió qué** (pestaña Mecánicas): mapa de calor de jugadores × mecánicas evitables.
  - **Causas de muerte** (pestaña Muertes): los golpes finales más comunes.
  - **Vida antes de morir**: al abrir una muerte, un gráfico de la vida del jugador en los últimos 10 s, con cada golpe y sanación.
  - Barras dentro de las tablas: jugadores alcanzados por mecánica, golpes evitables por jugador e interrumpidos × pasaron en cada hechizo.
- Todos los gráficos tienen tooltip al pasar el ratón.

### Visual
- Un aspecto más moderno: fuente Inter, tarjetas con relieve sutil, esquinas más redondeadas, pestañas y selectores tipo píldora, el elemento activo destacado en la barra lateral, encabezado de las tablas fijo al desplazarse y números más grandes en los bloques de resumen.

## 0.0.4 - 2026-12-24

### Novedades
- **Idiomas**: la app ahora está en portugués (Brasil), inglés y español. En el primer inicio usa el idioma de Windows; puedes cambiarlo en Configuración › Apariencia. Los nombres de habilidades, jefes y jugadores siguen como WoW los escribe en el log.
- Botón **Compartir** en cada pull de jefe, noche de banda y run de mazmorra, para pegar en Discord:
  - **Copiar imagen**: una tarjeta con el resultado, el veredicto, la línea de tiempo y las muertes (o la secuencia de jefes de la noche/run).
  - **Copiar texto**: un resumen en Markdown de Discord, dentro del límite de 2000 caracteres.
  - **Guardar PNG** para conservarlo o enviarlo por otro medio.
- Opción **Ocultar nombres**, que cambia a los jugadores por rol y número (Tanque 1, Sanador 2, DPS 3), y opción de incluir o no la preparación (sin frasco/comida).
- Vista previa del texto y la imagen antes de copiar. No se envía nada por internet: todo va al portapapeles o a un archivo.

### Visual
- Barra de título propia en las ventanas de Configuración e Informe, en el color del tema (los botones de Windows mantienen Snap Layouts).
- El widget **Resumen del pull** destaca la vida del jefe y muestra el "¿por qué hicimos wipe?" en hasta 3 frases; la comparación con el mejor intento ya no cuenta el kill (antes aparecía "mejor 0%").
- Widgets del overlay con más contraste sobre el juego (fondo más opaco, sombra y texto secundario más claro).
- Informe: encabezado con el título y el botón Compartir en la misma línea y los números en una sola fila; pestañas que se desplazan en ventanas estrechas en lugar de partir el texto; jefes con un solo intento con el mismo formato que los demás.
- Configuración: botones del mismo tamaño y el diagnóstico del log plegado cuando todo está bien.

## 0.0.3 - 2026-12-24

### Novedades
- **¿Por qué hicimos wipe?**: arriba de cada pull, un resumen de lo que decidió el intento (cuándo se vino abajo el pull, la 1.ª muerte, la mecánica más letal, muertes sin defensivo, kicks perdidos y comparación con el mejor intento).
- **Línea de tiempo del pull**: vida del jefe durante el combate, con muertes, lust, CDs de banda y resurrecciones en combate marcadas, y la curva del mejor intento debajo para comparar.
- Pestaña **Preparación** en cada pull: especialización, nivel de objeto, frasco, comida y runa de cada jugador, quién cambió talentos y qué beneficios de banda faltaban.
- Atajo **Ctrl+Shift+H** para mostrar u ocultar el overlay.
- Opción **Iniciar con Windows**, que abre directamente en la bandeja.
- El informe siempre abre en el pull (o run) más reciente y salta solo al siguiente cuando termina; la opción "Seguir el más reciente" desapareció.
- Limpieza de combat logs antiguos: muestra el tamaño de la carpeta Logs y mueve a la Papelera los archivos con más de 7, 14, 30 o 90 días, al momento o al abrir la app.

## 0.0.2 - 2026-12-24

### Novedades
- Actualización automática: la app busca versiones nuevas, las descarga en segundo plano y las instala al cerrarla o con el botón **Reiniciar y actualizar**.
- Pestaña **Actualizaciones** en la Configuración, con el estado de la actualización y las novedades de cada versión.
- Aviso en la bandeja cuando una actualización está lista para instalar.
- Activar y desactivar el overlay desde el menú de la bandeja o con el botón **Overlay activo** en la Configuración. Desactivado, el log se sigue leyendo y los informes siguen funcionando.

## 0.0.1 - 2026-12-23

### Primera versión
- Informe de pulls de jefe: muertes con resumen, mecánicas, lanzamientos enemigos, intentos y vista por jugador.
- Análisis de mazmorras y bandas enteras, con la secuencia de jefes, el trash, el daño y la sanación por jugador.
- Overlay con el resumen del pull y los eventos del combate (pull, lust, CDs de banda, resurrecciones en combate).
- Addon **WoWverlay Logger**, que vuelve a activar `/combatlog` al entrar en instancias.
- Colores de clase y configuración separada en pestañas.
