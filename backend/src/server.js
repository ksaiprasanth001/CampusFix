import { env } from './config/env.js';
import { createApp } from './app.js';

const { app, database, isSupabase } = createApp(env);

const server = app.listen(env.port, () => {
  console.log(`CampusFix backend running at http://localhost:${env.port}`);
  console.log(
    isSupabase
      ? `Connected to Supabase (${env.supabaseUrl})`
      : `SQLite database ready at ${env.dbPath}`
  );
});

function shutdown() {
  console.log('\nShutting down CampusFix backend...');
  server.close(() => {
    database?.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);