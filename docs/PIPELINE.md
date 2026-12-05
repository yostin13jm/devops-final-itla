# Documentación del pipeline

Archivo: `.github/workflows/ci.yml`. Se ejecuta en cada `push` y `pull request` hacia `main`.

```mermaid
flowchart LR
  A[calidad-pruebas] --> B[imagen-docker]
  A --> C[deploy-pages]
  B --> C
```

## Etapa 1 — `calidad-pruebas`
| Paso | Qué hace | Por qué |
|---|---|---|
| `npm install` | Instala dependencias | Entorno reproducible en un runner limpio |
| `npm run lint` | ESLint (`eqeqeq`, `no-var`, `prefer-const`, `no-unused-vars`, reglas recomendadas) | Análisis estático: detecta errores antes de ejecutar |
| `npm test` | Jest: unitarias + integración, con cobertura | Si una prueba falla o la cobertura baja del umbral, el pipeline se pone en rojo y se detiene |
| `npm audit` | Revisa vulnerabilidades conocidas | Informativo (`continue-on-error`) para no bloquear por avisos ajenos al código |
| Artefacto `cobertura` | Guarda el reporte | Evidencia descargable |

## Etapa 2 — `imagen-docker`
1. Construye la imagen (Dockerfile multi-etapa, usuario no root, `HEALTHCHECK`).
2. **Prueba de humo:** arranca el contenedor y verifica `/health`, creación de una tarea y `/metrics`.
3. Solo en `push` a `main`: inicia sesión en `ghcr.io` con `GITHUB_TOKEN` (permiso `packages: write`) y publica `ghcr.io/<usuario>/<repo>:latest` y `:<sha>`.

La etiqueta con el SHA permite volver a una versión exacta (rollback).

## Etapa 3 — `deploy-pages`
Publica `public/` en GitHub Pages (solo `main`, después de que pruebas e imagen pasaron). Es el despliegue automatizado del frontend.

## Workflow de monitoreo — `monitor.yml`
Programado cada 6 horas y manual (`workflow_dispatch`): levanta `ghcr.io/<usuario>/<repo>:latest`, genera tráfico y ejecuta `node scripts/alerta.js --una-vez`. Si hay alerta (health caído o errores 5xx > umbral) el paso falla y se abre un Issue automático; GitHub también notifica por correo al propietario.

## Permisos (mínimo privilegio)
Por defecto `contents: read`. Cada job añade solo lo que necesita (`packages: write`, `pages: write` + `id-token: write`, `issues: write`).

## Demostrar el ciclo rojo → verde
1. En una rama, rompe una prueba a propósito (por ejemplo, cambia `toBe(201)` por `toBe(200)` en `tests/app.test.js`).
2. Abre un Pull Request: el pipeline queda en **rojo** y no llega a Docker ni a Pages.
3. Corrige la prueba, haz push: el pipeline pasa a **verde**.
