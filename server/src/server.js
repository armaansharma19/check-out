import "dotenv/config";
import app from "./app.js";
import { closePool } from "./db.js";

const port = Number(process.env.PORT ?? 4000);

const server = app.listen(port, () => {
  console.log(`Check-Out API listening on port ${port}`);
});

function shutdown(signal) {
  console.log(`Received ${signal}; shutting down gracefully.`);

  server.close(async (error) => {
    try {
      await closePool();
    } catch (dbError) {
      console.error("Error closing database pool:", dbError.message);
      process.exitCode = 1;
    }

    if (error) {
      console.error("Error while closing the server:", error);
      process.exitCode = 1;
    }
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
