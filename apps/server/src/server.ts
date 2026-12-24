import { createApp } from './app.ts';
import { env } from './config/env.ts';

createApp().listen(env.port, (error) => {
  if (error) {
    console.error(`Unable to start the API on port ${env.port}: ${error.message}`);
    process.exit(1);
  }
  console.log(`Vibely API listening on http://localhost:${env.port}`);
});
