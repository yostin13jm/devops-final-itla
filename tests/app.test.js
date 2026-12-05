// Pruebas de integración: API HTTP (Express) + base de datos SQLite real (en memoria o en archivo).
const request = require('supertest');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const { abrirBase } = require('../src/db');

describe('API de tareas', () => {
  let app;
  beforeEach(() => { app = createApp(); });

  test('GET /health responde ok', async () => {
    const r = await request(app).get('/health');
    expect(r.status).toBe(200);
    expect(r.body.estado).toBe('ok');
  });

  test('GET /health devuelve 503 si la base de datos falla', async () => {
    const repo = { ...abrirBase(':memory:'), ping() { throw new Error('db caída'); } };
    const r = await request(createApp({ repo })).get('/health');
    expect(r.status).toBe(503);
    expect(r.body.estado).toBe('error');
  });

  test('POST /api/tareas crea una tarea', async () => {
    const r = await request(app).post('/api/tareas').send({ titulo: 'Configurar pipeline' });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ id: 1, titulo: 'Configurar pipeline', completada: false });
  });

  test('POST /api/tareas sin título devuelve 400', async () => {
    const r = await request(app).post('/api/tareas').send({});
    expect(r.status).toBe(400);
  });

  test('POST /api/tareas con título que no es texto devuelve 400', async () => {
    const r = await request(app).post('/api/tareas').send({ titulo: 123 });
    expect(r.status).toBe(400);
  });

  test('POST /api/tareas con título demasiado largo devuelve 400', async () => {
    const r = await request(app).post('/api/tareas').send({ titulo: 'x'.repeat(121) });
    expect(r.status).toBe(400);
    expect(r.body.error).toMatch(/120/);
  });

  test('POST con JSON malformado devuelve 400', async () => {
    const r = await request(app).post('/api/tareas').set('Content-Type', 'application/json').send('{no es json');
    expect(r.status).toBe(400);
  });

  test('GET /api/tareas lista las tareas creadas', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Una' });
    await request(app).post('/api/tareas').send({ titulo: 'Otra' });
    const r = await request(app).get('/api/tareas');
    expect(r.body.map(t => t.titulo)).toEqual(['Una', 'Otra']);
  });

  test('PATCH /api/tareas/:id alterna completada', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Escribir pruebas' });
    const r = await request(app).patch('/api/tareas/1');
    expect(r.body.completada).toBe(true);
    const r2 = await request(app).patch('/api/tareas/1');
    expect(r2.body.completada).toBe(false);
  });

  test('PATCH de una tarea inexistente devuelve 404', async () => {
    const r = await request(app).patch('/api/tareas/99');
    expect(r.status).toBe(404);
  });

  test('PATCH con id inválido devuelve 400', async () => {
    const r = await request(app).patch('/api/tareas/abc');
    expect(r.status).toBe(400);
  });

  test('DELETE /api/tareas/:id elimina la tarea', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Borrar' });
    const r = await request(app).delete('/api/tareas/1');
    expect(r.status).toBe(204);
    expect((await request(app).get('/api/tareas')).body).toEqual([]);
  });

  test('DELETE de una tarea inexistente devuelve 404', async () => {
    expect((await request(app).delete('/api/tareas/99')).status).toBe(404);
  });

  test('DELETE con id inválido devuelve 400', async () => {
    expect((await request(app).delete('/api/tareas/xyz')).status).toBe(400);
  });

  test('GET /metrics cuenta solicitudes y tareas', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Medir' });
    const r = await request(app).get('/metrics');
    expect(r.body.tareas).toBe(1);
    expect(r.body.solicitudes).toBeGreaterThanOrEqual(2);
    expect(r.body.errores).toBe(0);
  });

  test('GET /metrics/prometheus expone métricas en texto', async () => {
    const r = await request(app).get('/metrics/prometheus');
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toMatch(/text\/plain/);
    expect(r.text).toContain('tareas_solicitudes_total');
    expect(r.text).toContain('tareas_errores_total 0');
  });

  test('un fallo interno devuelve 500 y suma a la métrica de errores', async () => {
    const repo = { ...abrirBase(':memory:'), listar() { throw new Error('boom'); } };
    const appRota = createApp({ repo });
    const r = await request(appRota).get('/api/tareas');
    expect(r.status).toBe(500);
    expect(r.body.error).toBe('Error interno');
    const m = await request(appRota).get('/metrics');
    expect(m.body.errores).toBe(1);
  });
});

describe('Persistencia en archivo', () => {
  test('los datos sobreviven a un reinicio de la aplicación', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tareas-'));
    const dbPath = path.join(dir, 'tareas.db');
    await request(createApp({ dbPath })).post('/api/tareas').send({ titulo: 'Persistente' });
    const reiniciada = createApp({ dbPath });
    const r = await request(reiniciada).get('/api/tareas');
    expect(r.body).toHaveLength(1);
    expect(r.body[0].titulo).toBe('Persistente');
  });
});
