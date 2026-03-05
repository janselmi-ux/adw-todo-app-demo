# Feature: Fondo Rojo Chillón

**ADW ID:** /home/janselmi/code/adw-todo-app-demo/trees/issue-4/.issues/4/plan.md
**Fecha:** 2026-03-05
**Especificacion:** N/A

## Overview

Se cambió el color de fondo de la aplicación de gris claro (`#f5f5f5`) a rojo puro chillón (`#ff0000`). Este cambio es puramente visual y busca darle a la interfaz un aspecto más impactante y distintivo. El contenido principal sigue siendo legible al tener su propio fondo blanco.

## Que se Construyo

- Cambio del color de fondo del `body` en los estilos globales CSS de gris neutro a rojo chillón (`#ff0000`)

## Implementacion Tecnica

### Ficheros Modificados

- `frontend/src/index.css`: Cambio de `background-color: #f5f5f5` a `background-color: #ff0000` en el selector `body`

### Cambios Clave

- Se modificó una única propiedad CSS en `body`: `background-color` pasa de `#f5f5f5` (gris claro) a `#ff0000` (rojo puro)
- El elemento `.app` mantiene su propio `background-color: white`, por lo que el contenido de la aplicación no queda afectado visualmente
- No se requirieron cambios en componentes, lógica ni dependencias; el cambio aplica globalmente a través de la hoja de estilos importada en `main.jsx`

## Como Usar

1. No se requiere ninguna acción por parte del usuario: el fondo rojo se aplica automáticamente al cargar la aplicación
2. El contenido principal (tarjetas de tareas, formularios, etc.) sigue mostrándose con fondo blanco dentro del contenedor `.app`

## Configuracion

No se requiere configuración adicional. El cambio es estático en el CSS.

## Testing

- Ejecutar `cd frontend && npm test` para verificar que los tests existentes de React siguen pasando sin regresiones
- Verificar visualmente que el fondo es rojo chillón y que el contenido dentro de `.app` sigue siendo legible con fondo blanco

## Notas

- `#ff0000` es rojo puro (RGB 255, 0, 0), el rojo más saturado posible
- El contenedor `.app` tiene `background-color: white`, `border-radius: 8px` y `box-shadow`, por lo que flota visualmente sobre el fondo rojo sin problemas de contraste ni legibilidad
- No se añadieron dependencias nuevas (ni gemas de Rails ni paquetes npm)
