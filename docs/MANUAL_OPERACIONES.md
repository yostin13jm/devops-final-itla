# Manual de operaciones

## 1. Componentes en ejecución
| Componente | Puerto / ubicación | Datos |
|---|---|---|
| Aplicación (contenedor `app`) | 3000 | SQLite en volumen `datos` → `/data/tareas.db` |
| Vigilante (`monitor`) | — | Solo lee `/health` y `/metrics` |

## 2. Arranque, parada y reinicio
```bash
docker compose up -d --build     # arrancar
docker compose ps                # estado (la app muestra "healthy" cuando /health responde)
docker compose restart app       # reiniciar
docker compose down              # detener (conserva datos)
```

## 3. Monitoreo
**Salud:** `GET /health` → `200 {"estado":"ok"}`; `503` si la base de datos falla.

**Métricas (`GET /metrics`):**
| Campo | Significado |
|---|---|
| `solicitudes` | Solicitudes HTTP recibidas desde el arranque |
| `errores` | Respuestas 5xx |
| `tareas` | Filas en la tabla |
| `latenciaPromedioMs` | Latencia promedio |
| `segundosActivo` | Tiempo desde el arranque |

`GET /metrics/prometheus` expone lo mismo en texto tipo Prometheus (`tareas_errores_total`, etc.).

**Logs:** una línea JSON por solicitud en stdout, p. ej. `{"ts":"...","nivel":"info","metodo":"GET","ruta":"/api/tareas","estado":200,"ms":2}`. Docker los recolecta (driver `json-file`, 3 archivos de 10 MB).
```bash
docker compose logs -f app
docker compose logs app | grep '"nivel":"error"'
```

## 4. Alertas
| Alerta | Condición | Dónde se dispara |
|---|---|---|
| Aplicación caída / `/health` falla | Sin respuesta o estado ≠ 200 | `monitor` (compose) y workflow `Monitoreo` |
| Errores 5xx | `errores` > `ERRORES_MAX` (0 por defecto) | Igual |

- `monitor` imprime una línea con `"nivel":"ALERTA"` y, si se define `WEBHOOK_URL`, envía el mensaje a Slack/Discord.
- El workflow `Monitoreo` abre un Issue y GitHub envía correo.

**Probar una alerta:** detén la app (`docker compose stop app`) y observa `docker compose logs monitor`.

## 5. Respaldo y restauración de la base
```bash
# Respaldo
docker compose cp app:/data/tareas.db ./respaldo-tareas.db
# Restauración
docker compose stop app
docker compose cp ./respaldo-tareas.db app:/data/tareas.db
docker compose start app
```

## 6. Despliegue de una versión y rollback
- **Despliegue:** merge/push a `main` → el pipeline publica `:latest` y `:<sha>`.
- **Rollback:** ejecutar una versión anterior: `docker run -p 3000:3000 -v datos:/data ghcr.io/yostin13jm/devops-final-itla:<sha-anterior>`.

## 7. Resolución de problemas
| Síntoma | Causa probable | Acción |
|---|---|---|
| Pipeline rojo en *calidad-pruebas* | Prueba fallida, error de lint o cobertura baja | Abrir el log del paso, corregir y volver a hacer push |
| `push` a ghcr.io falla con 403 | Faltan permisos de paquetes | Verificar `packages: write` en el job y que Settings → Actions → Workflow permissions permita escritura |
| Monitoreo falla al hacer `docker run` de la imagen | Aún no existe `:latest` (primer push a `main` pendiente) o el paquete no es accesible | Esperar a que termine el pipeline de `main` |
| `/health` devuelve 503 | Archivo de base de datos inaccesible | Revisar permisos del volumen `/data` y los logs |
| La página de GitHub Pages no muestra datos | Es estática (sin API) | Usar la app local o en Docker |
