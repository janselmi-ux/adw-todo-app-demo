# Feature: Botón de Edición Inline para Tareas

**ADW ID:** /home/janselmi/code/adw-todo-app-demo/trees/issue-5/.issues/5/plan.md
**Fecha:** 2026-03-05
**Especificación:** /home/janselmi/code/adw-todo-app-demo/trees/issue-5/.issues/5/plan.md

## Overview

Se añadió un botón "Editar" a cada tarea de la lista que permite modificar el título y la fecha límite directamente en la lista (edición inline), sin navegar a otra vista. El usuario puede guardar los cambios enviándolos al backend via PATCH, o cancelar para restaurar los valores originales.

## Qué se Construyó

- Botón "Editar" visible en cada tarea en modo visualización
- Modo edición inline con inputs para título y deadline prellenados con los valores actuales
- Botones "Guardar" y "Cancelar" que reemplazan a "Editar" y "Eliminar" durante la edición
- Validación que impide guardar con título vacío
- Integración con el endpoint existente `PATCH /api/tasks/:id` del backend
- Estilos CSS para el modo edición (highlight visual, inputs, botones de acción)
- Tests unitarios y de integración para la funcionalidad completa

## Implementación Técnica

### Ficheros Modificados

- `frontend/src/App.jsx`: Añadido handler `handleEditTask(id, updates)` que llama a `updateTask` del servicio API y actualiza el estado local; se pasa `onEdit={handleEditTask}` a `TaskList`
- `frontend/src/components/TaskItem.jsx`: Añadidos estados locales `isEditing`, `editTitle`, `editDeadline`; lógica de `handleEdit`, `handleSave`, `handleCancel`; renderizado condicional entre modo visualización y modo edición
- `frontend/src/components/TaskList.jsx`: Propagación de la prop `onEdit` desde `TaskList` hacia cada `TaskItem`
- `frontend/src/index.css`: Estilos para `.task-item.editing`, `.task-edit-input`, `.task-edit-date`, `.btn-edit`, `.btn-save`, `.btn-cancel`
- `frontend/src/__tests__/TaskItem.test.jsx`: Tests para botón editar, modo edición, guardar, cancelar y validación de título vacío
- `frontend/src/__tests__/TaskList.test.jsx`: Actualización de renders existentes para incluir la nueva prop `onEdit`
- `frontend/src/__tests__/App.test.jsx`: Tests de integración para el flujo completo de edición

### Cambios Clave

- **Estado local en TaskItem**: Se gestiona el modo edición con tres estados (`isEditing`, `editTitle`, `editDeadline`) usando `useState`, siguiendo el patrón de componentes controlados de React.
- **Renderizado condicional**: Cuando `isEditing` es `true`, el componente retorna una vista completamente diferente con inputs editables en lugar del texto estático.
- **Propagación de callbacks**: Se sigue el patrón existente del proyecto — el estado vive en `App.jsx`, los callbacks se propagan hacia abajo via props a través de `TaskList` hasta `TaskItem`.
- **Sin cambios en backend ni en el servicio API**: El endpoint `PATCH /api/tasks/:id` y la función `updateTask` del servicio ya soportaban los campos `title` y `deadline`, por lo que no se requirieron cambios allí.
- **Feedback visual**: El modo edición aplica `background-color: #fff8e1` y `border-color: #f0c040` para indicar visualmente que la tarea está siendo editada.

## Cómo Usar

1. Localiza cualquier tarea en la lista.
2. Pulsa el botón azul **"Editar"** que aparece junto al botón "Eliminar".
3. El título de la tarea se convierte en un campo de texto editable y el deadline en un selector de fecha, ambos prellenados con los valores actuales.
4. Modifica el título y/o la fecha límite según necesites.
5. Pulsa **"Guardar"** para confirmar los cambios — se enviarán al backend y la UI se actualizará.
6. Pulsa **"Cancelar"** para descartar los cambios y volver al modo visualización sin modificar nada.

**Nota:** No es posible guardar una tarea con el título vacío — el botón "Guardar" no realizará ninguna acción si el campo de título está en blanco.

## Configuración

No requiere configuración adicional. La funcionalidad usa el endpoint ya existente del backend:

- `PATCH /api/tasks/:id` — acepta `title` (string) y `deadline` (string ISO o `null`)

## Testing

```bash
# Tests del frontend (unitarios e integración)
cd frontend && npm test

# Tests del backend (validar que no hay regresiones)
cd backend && bin/rails test
```

Los tests cubren:
- Renderizado del botón "Editar"
- Activación del modo edición con valores prellenados
- Aparición de botones "Guardar" y "Cancelar" durante la edición
- Llamada a `onEdit` con los valores correctos al guardar
- Prevención de guardado con título vacío
- Restauración del modo visualización al cancelar
- Flujo de integración completo en `App.test.jsx`

## Notas

- El backend soportaba la edición desde el inicio (`PATCH /api/tasks/:id` con `task_params` que incluye `title` y `deadline`), por lo que no se realizaron cambios en el backend.
- El drag-and-drop existente sigue funcionando — el `drag-handle` se mantiene disponible incluso en modo edición.
- Si el usuario elimina el deadline durante la edición, se envía `deadline: null` al backend, limpiando la fecha límite de la tarea.
