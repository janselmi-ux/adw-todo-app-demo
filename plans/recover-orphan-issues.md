# Feature: Recuperación de Issues Huérfanas

## Descripción de la Funcionalidad
Script de recuperación que detecta issues atascadas en estados intermedios del pipeline ADW (implementing, testing, reviewing, etc.) sin un proceso activo, diagnostica su estado real y las reincorpora al pipeline desde el punto correcto o las marca como error.

## Historia de Usuario
Como operador del sistema ADW
Quiero que las issues huérfanas se detecten y recuperen automáticamente
Para que el pipeline no requiera intervención manual cuando un agente falla a mitad de ejecución

## Planteamiento del Problema
Cuando el pipeline ADW falla a mitad de ejecución (ej: vitest se cuelga, el agente muere, timeout de red), las issues quedan en estados intermedios como `adw/implementing` sin ningún proceso activo. El cron las ignora porque ya tienen un label `adw/*` activo (línea 167-173 de trigger_cron). Esto requiere intervención manual para limpiar el estado y relanzar.

## Propuesta de Solución
Crear dos componentes:

1. **`Adw::Workflows::RecoverPipeline`** — Un workflow que retoma el pipeline desde el paso posterior al último completado, reutilizando los actores existentes.
2. **`adws/bin/recover_orphans`** — Un script ejecutable que detecta issues huérfanas via GitHub API, carga su tracker, y lanza `RecoverPipeline` para cada una.
3. **Integración en `trigger_cron`** — Invocar la detección de huérfanas periódicamente (cada 60s) como parte del ciclo de polling existente.

La clave es que el tracker.yaml ya persiste el estado (`status`, `branch_name`, `classification`, `adw_id`), así que podemos saber exactamente en qué fase se quedó cada issue y retomar desde ahí.

## Archivos Relevantes
Usa estos ficheros para implementar la funcionalidad:

- `adws/lib/adw/tracker.rb` — Sistema de persistencia de estado. Tiene `load()` para recuperar tracker desde YAML y `update()` para transicionar estados.
- `adws/lib/adw/workflows/full_pipeline.rb` — Pipeline completo. Referencia para saber la secuencia de actores.
- `adws/lib/adw/workflows/plan_build.rb` — Sub-workflow de planificación+implementación.
- `adws/bin/trigger_cron` — Cron que debe integrar la detección de huérfanas.
- `adws/bin/adw_full_pipeline` — Referencia para el patrón de script ejecutable.
- `adws/lib/adw/actors/checkout_branch.rb` — Actor para hacer checkout de la rama del feature.
- `adws/lib/adw/actors/fetch_issue.rb` — Actor para obtener datos de la issue.
- `adws/lib/adw/actors/pipeline_inputs.rb` — Mixin de inputs compartidos.
- `adws/lib/adw/actors/test_with_resolution.rb` — Actor de testing reutilizable.
- `adws/lib/adw/actors/review_code.rb` — Actor de revisión de código reutilizable.
- `adws/lib/adw` — Directorio base para módulos ADW.

### Ficheros Nuevos
- `adws/lib/adw/workflows/recover_pipeline.rb` — Workflow de recuperación con actores condicionales.
- `adws/bin/recover_orphans` — Script ejecutable para detección y recuperación.
- `adws/test/lib/adw/workflows/recover_pipeline_test.rb` — Tests del workflow de recuperación.

## Plan de Implementación

### Fase 1: Fundamentos
Crear el workflow `RecoverPipeline` que, dado un issue_number y un status de partida, ejecuta los actores del pipeline desde el punto correcto. La lógica es:
- Cargar tracker existente (`Tracker.load`)
- Hacer checkout de la rama (`CheckoutBranch`)
- Determinar desde qué actor continuar según el `status` del tracker
- Ejecutar los actores restantes en secuencia

### Fase 2: Implementación Principal
Crear el script `recover_orphans` que:
- Consulta GitHub por issues con labels `adw/*` intermedios
- Para cada una, verifica si hay un proceso activo (via PID o tiempo de inactividad del tracker)
- Si no hay proceso activo, verifica el estado de la rama (tiene commits vs main?)
- Lanza `RecoverPipeline` o marca como error según corresponda

### Fase 3: Integración
Integrar la detección en `trigger_cron` para que se ejecute periódicamente junto al polling normal de issues.

## Tareas Paso a Paso

### Paso 1: Crear el workflow RecoverPipeline
- Crear `adws/lib/adw/workflows/recover_pipeline.rb`
- El workflow acepta `issue_number`, `adw_id`, `logger` y `resume_from` (el status desde donde retomar)
- Internamente ejecuta una secuencia condicional de actores:
  ```ruby
  # Siempre: cargar tracker, fetch issue, checkout branch
  # Luego según resume_from:
  #   "implementing" (con cambios) → TestWithResolution, PublishTestResults, ReviewCode, ReviewIssue, GenerateDocs, CommitChanges, CreatePullRequest, MarkDone
  #   "testing"      → TestWithResolution, PublishTestResults, ReviewCode, ReviewIssue, GenerateDocs, CommitChanges, CreatePullRequest, MarkDone
  #   "reviewing"    → ReviewCode, ReviewIssue, GenerateDocs, CommitChanges, CreatePullRequest, MarkDone
  #   "committing"   → CommitChanges, CreatePullRequest, MarkDone
  #   "creating_pr"  → CreatePullRequest, MarkDone
  ```
- Usar el patrón de `play` dinámico o encadenar actores manualmente con `.result()` y pasando outputs como inputs
- El workflow debe generar un nuevo `adw_id` para el recovery (para no mezclar logs)
- Antes de ejecutar actores, actualizar el tracker comment con status "recovering" o similar indicación

### Paso 2: Crear el script recover_orphans
- Crear `adws/bin/recover_orphans` siguiendo el patrón de `adws/bin/adw_full_pipeline`
- Lógica principal:
  1. Obtener todas las issues abiertas con labels `adw/*` (excluyendo `adw/done` y `adw/error`)
  2. Para cada issue:
     a. Cargar `Tracker.load(issue_number)`
     b. Si no hay tracker → marcar como error (estado inconsistente)
     c. Si hay tracker, verificar si la rama tiene cambios: `git log main..{branch} --oneline`
     d. Determinar `resume_from` basado en `tracker[:status]`
     e. Si status es `implementing` y NO hay cambios → marcar como error
     f. Si status es `implementing` y SÍ hay cambios → resume_from = "implementing" (empieza en testing)
     g. Si status es `testing`, `reviewing`, etc. → resume_from = ese status
  3. Lanzar `RecoverPipeline` con Process.spawn (mismo patrón que trigger_cron)
- El script debe ser idempotente: si ya hay un proceso de recovery corriendo para una issue, no lanzar otro

### Paso 3: Añadir detección de proceso activo
- Para evitar recuperar issues que todavía están siendo procesadas (solo lentas, no muertas):
  - Usar el timestamp de última modificación de `tracker.yaml` como indicador
  - Si `tracker.yaml` fue modificado hace menos de 5 minutos → considerar proceso aún activo, no recuperar
  - Si fue modificado hace más de 5 minutos → considerar huérfana
- Esto es simple y no requiere PID tracking

### Paso 4: Integrar en trigger_cron
- Añadir un método `check_orphaned_issues` en `TriggerCron`
- Añadir un counter o timestamp para ejecutar la detección cada 60 segundos (no en cada ciclo de 20s)
- El método debe:
  1. Buscar issues con labels intermedios via la misma API que ya usa
  2. Filtrar por tiempo de inactividad del tracker (>5 min sin update)
  3. Llamar a `trigger_recovery(issue_number)` que spawne el script `recover_orphans` con el issue_number como argumento
- Alternativa más simple: ejecutar `recover_orphans` como script independiente que procese todas las huérfanas de una vez

### Paso 5: Crear tests
- Test del workflow `RecoverPipeline`:
  - Test que verifica la selección correcta de actores según `resume_from`
  - Test que verifica el manejo de error cuando no hay tracker
  - Test que verifica el checkout de la rama correcta
- Test del módulo de detección:
  - Test que verifica la detección de issues huérfanas por tiempo de inactividad
  - Test que verifica que issues activas no se recuperan
  - Test que verifica el diagnóstico correcto (con/sin cambios en rama)

### Paso 6: Validar
- Ejecutar los comandos de validación para asegurar que no hay regresiones.

## Estrategia de Testing

### Tests Unitarios
- `RecoverPipeline` workflow: verificar que la secuencia de actores se construye correctamente para cada `resume_from`
- Detección de huérfanas: verificar lógica de timeout (>5 min de inactividad)
- Diagnóstico de rama: verificar detección de cambios vs main

### Tests de Integración
- Simular una issue huérfana (crear tracker.yaml con status "implementing" y timestamp viejo) y verificar que el recovery la detecta y lanza el pipeline correcto

### Casos Límite
- Issue con tracker pero sin rama (rama fue borrada) → marcar como error
- Issue con status "classifying" o "planning" (fases tempranas) → marcar como error (no se puede resumir sin plan)
- Múltiples issues huérfanas simultáneas → procesar secuencialmente para evitar conflictos git
- Tracker.yaml corrupto o con datos faltantes → marcar como error con mensaje descriptivo
- Issue huérfana que fue cerrada manualmente en GitHub → ignorar (solo procesar issues abiertas)

## Criterios de Aceptación
1. Las issues en `adw/implementing` con cambios en la rama se recuperan automáticamente y continúan desde testing
2. Las issues en `adw/implementing` sin cambios en la rama se marcan como `adw/error`
3. Las issues en `adw/testing` o `adw/reviewing` se reintentan desde ese paso
4. Las issues en fases tempranas (`classifying`, `planning`) se marcan como error
5. Las issues con procesos aún activos (tracker modificado <5 min) no se tocan
6. El tracker comment se actualiza para reflejar la recuperación
7. Los logs de recovery se guardan en `.issues/{n}/logs/{adw_id}/recovery/`
8. El cron integra la detección sin afectar el polling normal de issues nuevas

## Comandos de Validación
- `cd backend && bin/rails test` - Ejecuta los tests del backend para validar que no hay regresiones
- `cd frontend && npm test -- --run` - Ejecuta los tests del frontend para validar que no hay regresiones
- `cd adws && bundle exec ruby -e "require 'bundler/setup'; require_relative 'lib/adw'; puts 'ADW loads OK'"` - Verifica que el módulo ADW carga correctamente
- `cd adws && bundle exec ruby -Itest test/lib/adw/workflows/recover_pipeline_test.rb` - Ejecuta los tests del workflow de recuperación

## Notas
- El timeout de 5 minutos para considerar una issue huérfana es configurable. En producción podría necesitar ajuste según la duración típica de los agentes.
- Los status `reviewing_issue`, `documenting` son non-blocking en el pipeline original, así que si una issue se queda ahí, probablemente falló en el actor siguiente. El recovery debería continuar desde el actor que sigue al non-blocking.
- No se necesitan gemas nuevas. Todo se construye con los componentes existentes de ADW.
