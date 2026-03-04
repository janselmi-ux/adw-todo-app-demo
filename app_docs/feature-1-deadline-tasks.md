# Feature: Añadir Fecha Límite a las Tareas

**ADW ID:** 0236bcdc
**Fecha:** 2026-03-04
**Especificacion:** .issues/1/plan.md

## Overview

Se añadió un campo `deadline` opcional a las tareas de la aplicación Todo List. Los usuarios pueden asignar una fecha límite al crear una tarea, y las tareas vencidas (deadline pasado y no completadas) se resaltan visualmente en rojo con negrita para facilitar la priorización.

## Que se Construyo

- Campo `deadline` (tipo `date`, nullable) en la base de datos para la tabla `tasks`
- Input de tipo `date` en el formulario de creación de tareas (`TaskForm`)
- Visualización condicional de la fecha límite junto a cada tarea (`TaskItem`)
- Indicador visual "overdue" (rojo, negrita) para tareas con deadline vencido y no completadas
- Estilos CSS para el input de fecha y la etiqueta de deadline
- Tests de backend (modelo y controlador) y frontend (TaskForm y TaskItem)

## Implementacion Tecnica

### Ficheros Modificados

- `backend/db/migrate/20260304000000_add_deadline_to_tasks.rb`: Nueva migración que añade columna `deadline :date` (nullable) a la tabla `tasks`
- `backend/app/models/task.rb`: Actualización del comentario de esquema para reflejar la nueva columna `deadline :date`
- `backend/app/controllers/api/tasks_controller.rb`: `:deadline` añadido a los strong params en `task_params`
- `backend/db/schema.rb`: Actualizado automáticamente por la migración
- `backend/test/fixtures/tasks.yml`: Fixture `one` actualizada con `deadline: "2026-12-31"`
- `backend/test/models/task_test.rb`: Tests unitarios para deadline (con/sin deadline, serialización como Date)
- `backend/test/controllers/api/tasks_controller_test.rb`: Tests de integración (crear con deadline, actualizar deadline, index incluye deadline)
- `frontend/src/services/api.js`: `createTask` actualizada para aceptar `{ title, deadline }` y enviar `deadline: deadline || null`
- `frontend/src/App.jsx`: `handleCreateTask` actualizado para desestructurar y pasar `{ title, deadline }`
- `frontend/src/components/TaskForm.jsx`: Nuevo estado `deadline`, input `type="date"`, limpieza tras submit
- `frontend/src/components/TaskItem.jsx`: Cálculo de `isOverdue`, renderizado condicional del span de deadline con clase CSS
- `frontend/src/index.css`: Nuevas clases `.task-input-date`, `.task-deadline` y `.task-deadline.overdue`
- `frontend/src/__tests__/TaskForm.test.jsx`: Tests para renderizado del input date, envío con/sin fecha, limpieza de inputs
- `frontend/src/__tests__/TaskItem.test.jsx`: Tests para visualización condicional de deadline y clase `overdue`

### Cambios Clave

1. **Migración de base de datos**: La columna `deadline` es de tipo `date` (no `datetime`) y nullable, preservando retrocompatibilidad con tareas existentes sin deadline.

2. **Strong params**: `:deadline` añadido al controlador para permitir su recepción y persistencia vía API.

3. **Lógica overdue en frontend**: Se calcula comparando strings ISO `YYYY-MM-DD` lexicográficamente (`task.deadline < todayStr`). Solo aplica si la tarea no está completada. Tareas con deadline igual a hoy NO se consideran vencidas.

4. **Nullificación de deadline vacío**: En `api.js`, se envía `deadline: deadline || null` para convertir cadena vacía en `null` y evitar errores de validación de tipo en el backend.

5. **Flujo de datos**: `TaskForm` → `onTaskCreated({ title, deadline })` → `App.handleCreateTask` → `createTask({ title, deadline })` → API REST → backend persiste y devuelve JSON con `deadline` incluido.

## Como Usar

1. Accede a la aplicación en el navegador.
2. En el formulario de nueva tarea, escribe el título en el campo de texto.
3. Opcionalmente, selecciona una fecha límite usando el input de fecha (calendario nativo del navegador).
4. Haz clic en **Añadir** para crear la tarea.
5. La tarea aparecerá en la lista con la fecha límite mostrada debajo del título (en gris).
6. Si la fecha límite ha pasado y la tarea no está completada, la fecha se mostrará en **rojo y negrita** indicando que está vencida.
7. Al marcar la tarea como completada, el indicador de vencimiento desaparece aunque el deadline haya pasado.

## Configuracion

No se requiere configuración adicional. El campo es nullable y no afecta tareas existentes. No se añaden nuevas gemas Ruby ni paquetes npm.

Para aplicar la migración en un entorno nuevo:

```bash
cd backend && bin/rails db:migrate
```

## Testing

```bash
# Backend
cd backend && bin/rails test

# Frontend
cd frontend && npm test -- --run
```

Tests cubiertos:
- **Modelo Task**: deadline opcional, persistencia como Date, sin impacto en validaciones existentes
- **Controlador**: crear con deadline, actualizar deadline, campo deadline presente en index
- **TaskForm**: renderiza input date, envía `{ title, deadline }`, limpia ambos inputs tras submit
- **TaskItem**: muestra deadline cuando existe, oculta cuando es null, aplica clase `overdue` correctamente, no aplica `overdue` en tareas completadas

## Notas

- El campo `deadline` es de tipo `date` (día únicamente, sin hora).
- La comparación lexicográfica de strings `YYYY-MM-DD` es correcta para determinar si una fecha es anterior a hoy.
- Tareas con `deadline === hoy` no se consideran vencidas (solo `deadline < hoy`).
- El drag & drop de reordenación no se ve afectado por este cambio.
