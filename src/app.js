// Aplicación web: lista de tareas (Express + SQLite) con endpoints de salud y métricas.
const express = require('express');
const path = require('path');
const { abrirBase } = require('./db');

const MAX_TITULO = 120;

// Log estructurado en JSON hacia stdout (base de los logs centralizados).
function log(nivel, datos) {
  if (process.env.NODE_ENV === 'test') return;
  console.log(JSON.stringify({ ts: new Date().toISOString(), nivel, ...datos }));
}

function createApp(opciones = {}) {
  const repo = opciones.repo || abrirBase(opciones.dbPath || ':memory:');
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  const metricas = { solicitudes: 0, errores: 0, msTotal: 0, inicio: Date.now() };

  // Middleware de observabilidad: cuenta solicitudes, errores 5xx y latencia; escribe un log por solicitud.
  app.use((req, res, next) => {
    metricas.solicitudes++;
    const t0 = Date.now();
    res.on('finish', () => {
      const ms = Date.now() - t0;
      metricas.msTotal += ms;
      if (res.statusCode >= 500) metricas.errores++;
      log(res.statusCode >= 500 ? 'error' : 'info', { metodo: req.method, ruta: req.path, estado: res.statusCode, ms });
    });
    next();
  });

  function instantanea() {
    return {
      solicitudes: metricas.solicitudes,
      errores: metricas.errores,
      tareas: repo.contar(),
      segundosActivo: Math.round((Date.now() - metricas.inicio) / 1000),
      latenciaPromedioMs: metricas.solicitudes ? Math.round(metricas.msTotal / metricas.solicitudes) : 0
    };
  }

  app.get('/health', (req, res) => {
    try {
      repo.ping();
      res.json({ estado: 'ok' });
    } catch (err) {
      log('error', { mensaje: 'Fallo la base de datos', detalle: err.message });
      res.status(503).json({ estado: 'error' });
    }
  });

  app.get('/metrics', (req, res) => res.json(instantanea()));

  // Mismas métricas en formato de texto tipo Prometheus.
  app.get('/metrics/prometheus', (req, res) => {
    const m = instantanea();
    const lineas = [
      '# HELP tareas_solicitudes_total Solicitudes HTTP recibidas', '# TYPE tareas_solicitudes_total counter', `tareas_solicitudes_total ${m.solicitudes}`,
      '# HELP tareas_errores_total Respuestas con estado 5xx', '# TYPE tareas_errores_total counter', `tareas_errores_total ${m.errores}`,
      '# HELP tareas_total Tareas almacenadas', '# TYPE tareas_total gauge', `tareas_total ${m.tareas}`,
      '# HELP tareas_latencia_promedio_ms Latencia promedio en ms', '# TYPE tareas_latencia_promedio_ms gauge', `tareas_latencia_promedio_ms ${m.latenciaPromedioMs}`,
      '# HELP tareas_segundos_activo Segundos desde el arranque', '# TYPE tareas_segundos_activo gauge', `tareas_segundos_activo ${m.segundosActivo}`
    ];
    res.type('text/plain').send(lineas.join('\n') + '\n');
  });

  app.get('/api/tareas', (req, res) => res.json(repo.listar()));

  app.post('/api/tareas', (req, res) => {
    const titulo = (req.body && typeof req.body.titulo === 'string') ? req.body.titulo.trim() : '';
    if (!titulo) return res.status(400).json({ error: 'El título es obligatorio' });
    if (titulo.length > MAX_TITULO) return res.status(400).json({ error: `El título no puede superar ${MAX_TITULO} caracteres` });
    res.status(201).json(repo.crear(titulo));
  });

  app.patch('/api/tareas/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id inválido' });
    const tarea = repo.alternar(id);
    if (!tarea) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.json(tarea);
  });

  app.delete('/api/tareas/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id inválido' });
    if (!repo.eliminar(id)) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.status(204).end();
  });

  // Manejo central de errores: 4xx del cliente (p. ej. JSON malformado) se respetan; el resto es 500.
  app.use((err, req, res, _next) => {
    const cliente = err.status >= 400 && err.status < 500;
    if (!cliente) log('error', { mensaje: err.message, ruta: req.path });
    res.status(cliente ? err.status : 500).json({ error: cliente ? 'Solicitud inválida' : 'Error interno' });
  });

  return app;
}

module.exports = { createApp };
