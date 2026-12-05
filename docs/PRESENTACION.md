# Guion de presentación (demo en vivo)

> Las secciones «Lecciones aprendidas» y «Desafíos y soluciones» son **sugerencias**: reemplázalas con lo que realmente vivió tu equipo.

## Estructura sugerida (10–12 min)
1. **Contexto y objetivo** (1 min): qué app es y qué se quería automatizar.
2. **Arquitectura** (2 min): diagrama del README.
3. **Demo en vivo** (5 min):
   1. Mostrar la app corriendo (`docker compose up`) y crear/completar/eliminar una tarea.
   2. Hacer un cambio pequeño en una rama y abrir un Pull Request.
   3. Provocar una prueba fallida → pipeline **rojo**; corregir → **verde**.
   4. Mostrar la imagen publicada en **Packages** (ghcr.io) y la página en GitHub Pages.
   5. Mostrar `/metrics`, los logs JSON y disparar una alerta (`docker compose stop app` → `docker compose logs monitor`).
4. **Lecciones aprendidas y desafíos** (2 min).
5. **Preguntas** (resto).

## Preguntas que pueden hacerles (prepara respuesta)
- ¿Qué diferencia hay entre prueba unitaria y de integración en su proyecto? (`db.test.js` vs `app.test.js`)
- ¿Qué pasa si falla una prueba? (el pipeline se detiene; no se construye ni publica nada)
- ¿Por qué la prueba de humo del contenedor? (la imagen puede construir bien y aun así no arrancar)
- ¿Cómo harían rollback? (imagen etiquetada por SHA)
- ¿Cómo mejorarían el monitoreo? (Prometheus + Grafana, Loki para logs, alertas por correo/Slack)

## Lecciones aprendidas (ejemplos a adaptar)
- Automatizar desde el principio evita errores manuales de «en mi máquina funciona».
- Una prueba fallida a tiempo es más barata que un error en producción.
- Versionar la imagen con el SHA del commit hace los despliegues trazables.
- Documentar mientras se construye ahorra tiempo al final.

## Desafíos y soluciones (ejemplos a adaptar)
| Desafío | Solución |
|---|---|
| Permisos al publicar en ghcr.io | Declarar `packages: write` en el job y usar `GITHUB_TOKEN` |
| ghcr.io exige nombres en minúsculas | Convertir el nombre del repositorio en el pipeline |
| Persistencia de SQLite en el contenedor | Volumen Docker montado en `/data` |
| Dependencia nativa (`better-sqlite3`) en Alpine | Compilación en una etapa de build separada (Dockerfile multi-etapa) |

## Lista de verificación antes de entregar
- [ ] Repositorio **público** y enlace correcto en el README
- [ ] Nombres y matrículas de los integrantes en el README
- [ ] Workflow *CI/CD* en verde en `main`
- [ ] Imagen visible en Packages y Pages activo
- [ ] Workflow *Monitoreo* ejecutado al menos una vez
- [x] Enlaces del README y docs apuntan a yostin13jm/devops-final-itla
- [ ] Diapositivas listas y demo ensayada
