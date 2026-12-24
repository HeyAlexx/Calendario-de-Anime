# Anime Calendar — D1 optimizada, revisión aislada
**Base:** main `320ea389e81fd1395769809f062ccd732d4d465d` (cuatro ediciones de enero en tres idiomas). **No publicar sin aprobar la preview real.** El repositorio es público, Pages genera previews de todas las ramas: no subir una rama de trabajo sin controlar primero su preview.

## Arquitectura
- Pages `anime-calendar` continúa como alojamiento; no cambia proveedor, proyecto, dominio, CSS, JS, imágenes, filtros, horarios, carrusel, plantillas, URLs ni las tres variantes lingüísticas. Se conserva Por clasificar.
- D1 independiente de NLS. Tablas autoritativas `seasons`, `entries` (una ficha con ID inmutable, temporada, orden y payload completo) y `translations`. Se preservan todos los campos, títulos, fechas, portadas y fuentes.
- **No hacer SSR del catálogo completo por solicitud.** QA real del primer diseño SSR midió invierno 16 ms y horarios 11 ms, por encima de los 10 ms nominales de Workers Free, aunque ambas invocaciones concluyeron correctamente. La alternativa materializa HTML/XML completo por ruta y audiencia en D1. Cada página pública se responde con **una sola consulta indexada**, descompresión nativa y ETag. No se importa el renderizador ni el catálogo fuente al bundle público.
- `catalog_state` mantiene la revisión fuente y un puntero de generación publicada. `render_generations` y `rendered_pages` contienen documentos completos comprimidos en gzip/base64, hash SHA-256 del HTML/XML sin comprimir y status. Cada generación es inmutable al pasar a ready. Se materializan las 39 páginas originales y el sitemap, tanto para audiencia pública como para preview noindex: 80 documentos.
- Cambiar una ficha es editar su fila autoritativa (sin redeploy) y ejecutar el publicador privado. Las ediciones incrementan la revisión fuente y permanecen como cambios pendientes hasta completar una generación coherente; la anterior sigue sirviéndose íntegramente, no mezcla datos. El publicador renderiza desde D1, verifica todos los documentos y hash, reutiliza los iguales de la generación anterior y activa el puntero mediante compare-and-swap. Si otra edición ocurre mientras se prepara, cancela publicación; no sobreescribe la anterior. La ejecución no requiere reconstruir ni volver a desplegar el sitio. No hay API pública de escritura ni aplicación admin en esta etapa.
- Sin cache HTML desfasado: el read path lee directamente el puntero y documento en una sola consulta; `Cache-Control: no-cache, must-revalidate` + ETag permite 304 únicamente si coincide con la generación/documento real. Preview siempre noindex y no-store. Assets, CSS y JS quedan estáticos y fuera de Pages Functions. Flag apagado por defecto vuelve a HTML estático; flag activo sin D1/snapshot completo devuelve 503, no expone datos ni error SQL.
- Portadas nuevas de D1 pueden usar URL HTTPS original sin build; optimizar una portada local nueva o cambiar código editorial/estilos implica preparar un asset/deploy normal. Carrusel semanal curado y UI de edición son código editorial versionado. Si se mueve una ficha se conserva `entry_id`, se elige orden libre y se actualizan también fechas SEO de ambos destinos; el enlace anterior con fragmento viejo no redirige automáticamente.

## Inventario
| Temporada | Fichas |
|---|---:|
| Otoño 2026 | 1 |
| Invierno 2027 | 91 |
| Primavera 2027 | 53 |
| Verano 2027 | 16 |
| Otoño 2027 | 8 |
| Por clasificar 2027 | 73 |
| **Total** | **242** |

75 traducciones completas sin huérfanos. Banco fuente SQLite local ~252 KiB; una generación inicial de 80 documentos comprimidos ~1.09 MB de texto base64. La revisión anterior de 242 títulos está incluida. No se sobrescribió el checkout original ni el de trabajo anterior.

## Prueba local
Node 22 reciente o 24 (pruebas con `node:sqlite`).
```bash
node --test tests/*.test.mjs
node scripts/build.mjs --runtime
node scripts/seed-d1.mjs db/seed.generated.sql
node scripts/serve-d1-local.mjs dist 8031
```
Revisión en `http://127.0.0.1:8031/`, SQLite en memoria, sin cuenta Cloudflare. Generador seed usa escritura exclusiva para no sobrescribir una copia previa.
Resultados locales: pruebas originales y nuevas; todas las rutas públicas y preview/sitemap conservan HTML byte por byte, 3 idiomas, noindex, ETag, rechazo escritura, protección XSS y movimientos de anime. Se simula concurrentemente una edición durante el publish y la generación previa sigue publicada. Una sola consulta por visita. Ya se comprobó visualmente igualdad de diseño en Chrome 1440/768/390 px (archivos y HTML idénticos, sin desbordamientos y búsqueda funcional).

## Preparación y aprobación (no ejecutar en sitio live)
1. Crear base **QA aislada** y aplicar `db/migrations/0001_catalog.sql`, importar seed generado desde el commit exacto en base vacía y verificar íntegramente con JSON. Aplicar `0002_track_lastmodified.sql` después del seed para preservar las fechas históricas. Aplicar `0003_materialized.sql` después; crea revisión inicial, generación/snapshots e integridad. Verificar 242 fichas/75 traducciones/6 temporadas, datos completos y `PRAGMA foreign_key_check`.
2. Crear snapshot con `node scripts/build.mjs --runtime` una sola vez para preparar recursos/configuración del renderizador. Publicador privado requiere token estrictamente limitado a D1 en la cuenta destino, **nunca poner el token en el repo**. Configurar por variables privadas `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`. Comando explícito:
   ```bash
   node scripts/materialize-d1.mjs --database-id <id-de-D1-QA> --database-name anime-calendar-d1-qa-320ea38 --publish
   ```
   Verifica nombre e ID de base, usa API D1, guarda generación completa, verifica todos los bytes y activa puntero solo si revisión/puntero no cambiaron. El administrador puede ejecutar este comando tras cambios al catálogo, sin volver a hacer build ni deploy, usando la configuración de render aprobada. En actualizaciones repetir solo el materializador, no volver a importar el seed.
3. Bindear únicamente base QA a Preview como `ANIME_DB` y poner `ANIME_D1_ENABLED=1` solo en Preview. El build existente detecta `CF_PAGES=1` y genera configuración de runtime, config edge pequeña y `_routes.json`. Controlar acceso a preview antes de habilitarla. Verificar Node actual, resolución 390/768/escritorio, miniaturas, búsqueda, carrusel, idiomas, SEO/noindex, URL/404, assets, headers y CPU real en frío. **El sitio live permanece estático hasta que el usuario apruebe esta etapa.**
4. Revisar el informe de telemetría real de Cloudflare QA; el gate de Workers interno prueba D1 y render, no reemplaza el acceso real de entrada Pages si una política lo bloquea. No activar si excede el límite Free o falla seguridad.
5. Luego de aprobación explícita, crear D1 producción independiente (no NLS ni QA), repetir migración completa y validación, generar primera snapshot, vincular y activar flag solamente al desplegar commit revisado. Si main avanzó, rebasar y volver a probar sin perder datos nuevos.
6. Smoke tests HTTPS y métricas en producción, sin activar plan pagado. Para rollback de código no borrar D1; si la base ya recibió ediciones, exportar y preservar datos antes de servir el fallback estático. Volver a una generación anterior requiere restaurar su fuente y preparar snapshot consistente nueva (no apuntar arbitrariamente a una revisión antigua).

## Ediciones y mantenimiento
- En el panel D1 autorizado, editar tablas fuente por SQL preparado. Antes de publicar, consultar `SELECT source_revision,published_revision,published_generation FROM catalog_state WHERE id=1`: si fuente > publicada hay cambios pendientes. El público ve únicamente generación previa coherente.
- Validar nueva edición y ejecutar materializador. Si falla, la anterior sigue intacta; repetir desde la revisión fuente actual. Para edición automática futura, llamar esta operación después de cada lote de noticias o estrenos confirmado. No usar un endpoint público de escritura.
- D1 retiene generaciones para recuperación. Mantener la actual y al menos una anterior; revisar almacenamiento periódicamente. Se pueden retirar solo candidatas o snapshots antiguos no activos: marcar `status='retired'` en generación anterior no activa, y luego eliminar **sus documentos renderizados** y su fila de generación, sin tocar las tablas fuente. Los triggers impiden cambiar una generación ready o retirar la actual. Verificar ID exacto antes de limpiar. No se limpia automáticamente ningún registro fuente.
- Cambios de plantilla/assets/estilo requieren actualización coordinada del renderer/config y assets por despliegue de código, además de preparar snapshot compatible. Los cambios puramente de contenido no requieren despliegue.

[Precio de D1 Free](https://developers.cloudflare.com/d1/platform/pricing/): 5 millones filas leídas/día, 100.000 escritas/día, 5 GB total, 10 bases por cuenta. [Workers Free](https://developers.cloudflare.com/workers/platform/limits/): 100.000 solicitudes/día y 10 ms CPU nominales; assets excluidos de las funciones. La respuesta materializada consulta una fila por ruta+puntero; verificar filas leídas/CPU real, no garantizar por estimación. No se ha activado facturación ni suscripciones.
