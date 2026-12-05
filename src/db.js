// Capa de persistencia: SQLite (better-sqlite3). Todas las consultas están preparadas y parametrizadas.
const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

function aTarea(fila) {
  return { id: fila.id, titulo: fila.titulo, completada: Boolean(fila.completada) };
}

function abrirBase(ruta = ':memory:') {
  if (ruta !== ':memory:') fs.mkdirSync(path.dirname(ruta), { recursive: true });
  const db = new Database(ruta);
  db.exec(`CREATE TABLE IF NOT EXISTS tareas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL,
    completada INTEGER NOT NULL DEFAULT 0,
    creada TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);

  const q = {
    listar: db.prepare('SELECT id, titulo, completada FROM tareas ORDER BY id'),
    porId: db.prepare('SELECT id, titulo, completada FROM tareas WHERE id = ?'),
    crear: db.prepare('INSERT INTO tareas (titulo) VALUES (?)'),
    alternar: db.prepare('UPDATE tareas SET completada = 1 - completada WHERE id = ?'),
    eliminar: db.prepare('DELETE FROM tareas WHERE id = ?'),
    contar: db.prepare('SELECT COUNT(*) AS total FROM tareas')
  };

  return {
    listar: () => q.listar.all().map(aTarea),
    crear(titulo) {
      const info = q.crear.run(titulo);
      return aTarea(q.porId.get(info.lastInsertRowid));
    },
    alternar(id) {
      if (q.alternar.run(id).changes === 0) return null;
      return aTarea(q.porId.get(id));
    },
    eliminar: (id) => q.eliminar.run(id).changes > 0,
    contar: () => q.contar.get().total,
    ping() {
      q.contar.get();
      return true;
    },
    cerrar: () => db.close()
  };
}

module.exports = { abrirBase };
