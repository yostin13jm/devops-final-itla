# Proyecto Final DevOps — Lista de tareas con pipeline CI/CD

![CI/CD](https://github.com/yostin13jm/devops-final-itla/actions/workflows/ci.yml/badge.svg)
![Monitoreo](https://github.com/yostin13jm/devops-final-itla/actions/workflows/monitor.yml/badge.svg)

**Curso:** Electiva 1: Introducción a DevOps — ITLA
**Autor:** Josteen Mayobanex del Orbe (2024-0270)
**Repositorio:** https://github.com/yostin13jm/devops-final-itla

## 1. Descripción
Aplicación web simple (lista de tareas) construida para demostrar un ciclo DevOps completo: control de versiones, integración continua, pruebas automatizadas, análisis estático, contenedores, publicación de imágenes, despliegue automatizado y monitoreo con alertas. Todo con herramientas gratuitas (GitHub, GitHub Actions, ghcr.io, Docker).

## 2. Arquitectura

```mermaid
flowchart LR
  Dev[Desarrollador] -->|git push / PR| GH[GitHub: repositorio]
  GH --> CI[GitHub Actions: CI/CD]
  CI --> L[ESLint + Jest<br/>cobertura mínima]
  L --> D[Docker build +<br/>prueba de humo]
  D -->|push a main| R[(ghcr.io<br/>imagen)]
  D -->|push a main| P[GitHub Pages<br/>frontend estático]
  R --> RUN[Contenedor<br/>Express + SQLite]
  RUN -->|/health /metrics<br/>logs JSON| MON[Monitoreo y alertas]
  MON -->|falla| ISSUE[Issue + correo de GitHub]
```

| Capa | Tecnología |
|---|---|
| Frontend | HTML, CSS y JavaScript (`public/index.html`) |
| Backend | Node.js 20 + Express (`src/app.js`) |
| Base de datos | SQLite con `better-sqlite3` (`src/db.js`) |
| Pruebas | Jest + Supertest (unitarias e integración) |
| Análisis estático | ESLint 9 (`eslint.config.js`) |
| Contenedor | Docker multi-etapa + `docker-compose.yml` |
| CI/CD | GitHub Actions (`.github/workflows/`) |
| Registro de imágenes | GitHub Container Registry (`ghcr.io`) |
| Monitoreo | `/health`, `/metrics`, `/metrics/prometheus`, logs JSON, `scripts/alerta.js`, workflow `monitor.yml` |

## 3. Inicio rápido
```bash
npm install
npm test            # pruebas + cobertura
npm run lint        # análisis estático
npm start           # http://localhost:3000
```
Con Docker: `docker compose up --build` (app + vigilante de alertas). Detalles en [docs/INSTALACION.md](docs/INSTALACION.md).

## 4. API
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/health` | Estado de la app y de la base de datos (200 / 503) |
| GET | `/metrics` | Métricas en JSON |
| GET | `/metrics/prometheus` | Métricas en texto tipo Prometheus |
| GET | `/api/tareas` | Lista tareas |
| POST | `/api/tareas` | Crea tarea (`{"titulo": "..."}`, máx. 120 caracteres) |
| PATCH | `/api/tareas/:id` | Alterna completada |
| DELETE | `/api/tareas/:id` | Elimina tarea |

## 5. Pruebas
- **Unitarias:** `tests/db.test.js` (repositorio SQLite), `tests/alerta.test.js` (lógica de alertas).
- **Integración:** `tests/app.test.js` (API HTTP + base de datos real, incluyendo persistencia en archivo y fallos simulados).
- **Estático:** ESLint en cada ejecución del pipeline.
- **Umbral de cobertura:** el pipeline falla si baja de 80 % (sentencias, líneas, funciones) o 65 % (ramas).

## 6. Pipeline (resumen)
1. `calidad-pruebas`: instala, ESLint, Jest con cobertura, auditoría de dependencias (informativa).
2. `imagen-docker`: construye la imagen, la prueba (`/health`, crear tarea, `/metrics`) y, en `main`, la publica en `ghcr.io` con etiquetas `latest` y el SHA del commit.
3. `deploy-pages`: publica el frontend estático en GitHub Pages (solo en `main`).
4. `Monitoreo` (programado cada 6 h): levanta la imagen publicada, revisa salud y métricas y abre un Issue si hay alerta.

Documentación completa: [docs/PIPELINE.md](docs/PIPELINE.md).

## 7. Documentación
- [Guía de instalación](docs/INSTALACION.md)
- [Documentación del pipeline](docs/PIPELINE.md)
- [Manual de operaciones](docs/MANUAL_OPERACIONES.md)
- [Guion de presentación, lecciones aprendidas y desafíos](docs/PRESENTACION.md)

## 8. Limitaciones conocidas
- El frontend en GitHub Pages es estático: la API solo funciona al ejecutar la app (local o con Docker).
- «Logs centralizados» se resuelve a nivel básico (JSON en stdout recolectado por Docker con rotación). Una pila como Loki/ELK sería el siguiente paso.
- No hay autenticación de usuarios (fuera del alcance del proyecto).
