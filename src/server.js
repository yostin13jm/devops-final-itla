const path = require('path');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'tareas.db');

const server = createApp({ dbPath }).listen(PORT, () => {
  console.log(JSON.stringify({ ts: new Date().toISOString(), nivel: 'info', mensaje: `Servidor escuchando en http://localhost:${PORT}`, db: dbPath }));
});

// Apagado ordenado cuando Docker envía SIGTERM.
process.on('SIGTERM', () => server.close(() => process.exit(0)));
