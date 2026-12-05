#!/usr/bin/env node
// Alerta simple: consulta /health y /metrics y avisa si algo anda mal.
//   node scripts/alerta.js             -> vigila de forma continua
//   node scripts/alerta.js --una-vez   -> una sola revisión (exit 1 si hay alerta; útil en CI)
// Variables: URL (http://localhost:3000), ERRORES_MAX (0), INTERVALO_S (10), WEBHOOK_URL (opcional: Slack/Discord)

function evaluar({ healthOk, metricas }, { erroresMax = 0 } = {}) {
  const alertas = [];
  if (!healthOk) alertas.push('El endpoint /health no responde correctamente');
  if (metricas && metricas.errores > erroresMax) {
    alertas.push(`Errores 5xx (${metricas.errores}) superan el umbral (${erroresMax})`);
  }
  return alertas;
}

async function revisar(base, config) {
  let healthOk = false;
  let metricas = null;
  try {
    healthOk = (await fetch(`${base}/health`)).ok;
    metricas = await (await fetch(`${base}/metrics`)).json();
  } catch (err) {
    return [`No se pudo contactar la aplicación: ${err.message}`];
  }
  return evaluar({ healthOk, metricas }, config);
}

async function notificar(webhook, alertas) {
  if (!webhook) return;
  const texto = `ALERTA DevOps: ${alertas.join(' | ')}`;
  try {
    await fetch(webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: texto, content: texto }) });
  } catch (err) {
    console.error(JSON.stringify({ nivel: 'error', mensaje: `Webhook falló: ${err.message}` }));
  }
}

async function main() {
  const base = process.env.URL || 'http://localhost:3000';
  const config = { erroresMax: Number(process.env.ERRORES_MAX || 0) };
  const unaVez = process.argv.includes('--una-vez');
  const intervalo = Number(process.env.INTERVALO_S || 10) * 1000;

  for (;;) {
    const alertas = await revisar(base, config);
    if (alertas.length) {
      console.log(JSON.stringify({ ts: new Date().toISOString(), nivel: 'ALERTA', alertas }));
      await notificar(process.env.WEBHOOK_URL, alertas);
      if (unaVez) process.exit(1);
    } else {
      console.log(JSON.stringify({ ts: new Date().toISOString(), nivel: 'ok', mensaje: 'Sin alertas' }));
    }
    if (unaVez) return;
    await new Promise((r) => setTimeout(r, intervalo));
  }
}

if (require.main === module) main();

module.exports = { evaluar };
