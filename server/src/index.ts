import { createApp } from "./app.js";
import { config } from "./config.js";
import { openDatabase } from "./db/index.js";

const db = openDatabase(config.DATABASE_PATH);
const app = createApp(db);

const server = app.listen(config.PORT, () => {
  console.log(`TaskFlow API listening on http://localhost:${config.PORT}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
