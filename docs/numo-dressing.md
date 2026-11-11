# Vestidor NUMO

Se reutilizan `NumoCorner`, el PNG oficial a través de `Numo`, el catálogo `numoCosmetics`, la billetera/inventario y los servicios existentes. No hay migración ni reinicio de datos.

El encabezado y el destino lateral se llaman NUMO. MI JARDÍN usa Sprout de Lucide y conserva el destino `goals` al jardín pixel art. No se crean rutas nuevas.

El escenario combina degradados celestes, una cuadrícula tenue y líneas SVG estáticas. El personaje y los cosméticos forman una misma capa que flota tres píxeles para mantener su alineación. La plataforma es una elipse CSS con anillos turquesa; su iluminación de entrada ocurre una sola vez. Todo se adapta a 320–390 px y el contenido se centra con un límite de ancho en escritorio. El modo oscuro utiliza tokens locales nocturnos sin filtrar ni recolorear el asset oficial.

Las cuatro pestañas filtran el catálogo inmediatamente. Admiten mouse/tacto, flechas, Inicio/Fin y foco de teclado. Los artículos sin gráfico aprobado siguen bloqueados y solo muestran un icono conceptual, candado y Próximamente; no se ofrecen compras ni equipamiento ficticios.

La vista previa de un futuro artículo disponible es estado React temporal: combina los objetos guardados según `cosmeticConflicts`, sin llamar al almacenamiento. Cancelar o cambiar categoría restaura la apariencia guardada. Comprar y equipar requieren pulsaciones explícitas y utilizan las mismas operaciones existentes. Desequipar limpia la vista previa para que la pantalla refleje la apariencia realmente guardada. Se mantiene el historial y el inventario en desplegables secundarios.

La ayuda de NUMONEDAS es un botón con moneda y chevrón. Abre `AnimatedDialog`, con cierre por X, Escape o fondo, foco inicial, retención de Tab y devolución al botón. Solo muestra los cinco conceptos/importes y la nota de disponibilidad educativa solicitada. Las políticas históricas, de duplicación y de compras se conservan en los servicios y en su documentación; no se muestran sus antiguos párrafos en esta ayuda.

`prefers-reduced-motion` elimina flotación, iluminación animada y transición de categorías. Los efectos no usan WebGL, filtros dinámicos ni bucles JavaScript por fotograma.

Verificación: `node tests/verify-numo-dressing.mjs`. El escenario completo comprueba los nueve nodos con eventos nativos, laboratorio, navegación, vestidor, categorías, modal y conservación de datos. También monta un fixture técnico en memoria (fuera de la aplicación y de producción) para verificar vista previa y los contratos de compra/equipamiento sin escribir en la billetera real.
