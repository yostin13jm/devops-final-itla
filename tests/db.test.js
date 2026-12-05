// Pruebas unitarias de la capa de datos.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { abrirBase } = require('../src/db');

describe('Repositorio SQLite', () => {
  let repo;
  beforeEach(() => { repo = abrirBase(':memory:'); });
  afterEach(() => { repo.cerrar(); });

  test('crear y listar', () => {
    const t = repo.crear('Hola');
    expect(t).toEqual({ id: 1, titulo: 'Hola', completada: false });
    expect(repo.listar()).toEqual([t]);
  });

  test('alternar cambia el estado y devuelve null si no existe', () => {
    repo.crear('A');
    expect(repo.alternar(1).completada).toBe(true);
    expect(repo.alternar(1).completada).toBe(false);
    expect(repo.alternar(42)).toBeNull();
  });

  test('eliminar devuelve true/false según exista', () => {
    repo.crear('A');
    expect(repo.eliminar(1)).toBe(true);
    expect(repo.eliminar(1)).toBe(false);
  });

  test('contar y ping', () => {
    repo.crear('A');
    repo.crear('B');
    expect(repo.contar()).toBe(2);
    expect(repo.ping()).toBe(true);
  });

  test('crea el directorio de la base si no existe', () => {
    const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'db-')), 'sub', 'carpeta');
    const r = abrirBase(path.join(dir, 'x.db'));
    r.crear('ok');
    expect(fs.existsSync(path.join(dir, 'x.db'))).toBe(true);
    r.cerrar();
  });
});
