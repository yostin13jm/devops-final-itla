# Guía de instalación

## Requisitos
- Git, cuenta de GitHub (repositorio **público**)
- Node.js 20 o superior
- Docker Desktop (opcional, para el contenedor)

## Opción A: ejecución local
```bash
git clone https://github.com/yostin13jm/devops-final-itla.git
cd TU_REPO
npm install
npm test
npm start            # http://localhost:3000
```
La base de datos se crea sola en `data/tareas.db`. Para cambiar la ruta: `DB_PATH=/otra/ruta.db npm start`.

## Opción B: Docker
```bash
docker build -t tareas-devops .
docker run -p 3000:3000 -v datos:/data tareas-devops
```

## Opción C: Docker Compose (app + alertas)
```bash
docker compose up --build
docker compose logs -f
```
Detener: `docker compose down` (agrega `-v` para borrar también la base de datos).

## Opción D: usar la imagen publicada en ghcr.io
```bash
docker run -p 3000:3000 -v datos:/data ghcr.io/yostin13jm/devops-final-itla:latest
```
(Si el paquete es privado: `docker login ghcr.io` con un token con permiso `read:packages`.)

## Primera configuración en GitHub
1. Crear repositorio público y subir el código (`git init`, `git add .`, `git commit`, `git remote add origin ...`, `git push -u origin main`).
2. **Settings → Pages → Source: GitHub Actions**.
3. Pestaña **Actions**: verificar que el workflow *CI/CD* termina en verde.
4. Tras el primer push a `main`, el paquete aparece en **Packages** del repositorio. Opcional: en la configuración del paquete, cambiar la visibilidad a *Public* para que cualquiera pueda hacer `docker pull`.
5. Ejecutar manualmente el workflow *Monitoreo* (**Actions → Monitoreo → Run workflow**) para validar las alertas.

## Verificación
```bash
curl http://localhost:3000/health
curl -X POST -H "Content-Type: application/json" -d '{"titulo":"Probar"}' http://localhost:3000/api/tareas
curl http://localhost:3000/metrics
```
