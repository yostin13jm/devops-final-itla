// Pruebas unitarias de la lógica de alertas.
const { evaluar } = require('../scripts/alerta');

describe('evaluar alertas', () => {
  test('sin problemas no genera alertas', () => {
    expect(evaluar({ healthOk: true, metricas: { errores: 0 } })).toEqual([]);
  });

  test('alerta si /health falla', () => {
    expect(evaluar({ healthOk: false, metricas: { errores: 0 } })).toHaveLength(1);
  });

  test('alerta si los errores superan el umbral', () => {
    const a = evaluar({ healthOk: true, metricas: { errores: 3 } }, { erroresMax: 2 });
    expect(a[0]).toMatch(/3/);
  });

  test('no alerta si los errores están dentro del umbral', () => {
    expect(evaluar({ healthOk: true, metricas: { errores: 2 } }, { erroresMax: 2 })).toEqual([]);
  });
});
