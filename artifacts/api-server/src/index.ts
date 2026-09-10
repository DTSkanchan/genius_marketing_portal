import app from "./app";
import { logger } from "./lib/logger";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const host = "0.0.0.0";

app.listen(port, host, (err) => {
  if (err) {
    logger.error({ err, host, port }, "Error listening");
    process.exit(1);
  }

  logger.info({ host, port }, "Server listening");
});
