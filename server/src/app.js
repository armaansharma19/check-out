import cors from "cors";
import express from "express";
import helmet from "helmet";
import { getPool } from "./db.js";
import authRoutes from "./routes/auth.routes.js";
import employeeRoutes from "./routes/employee.routes.js";
const app = express();

const allowedOrigin = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: allowedOrigin === "*" ? true : allowedOrigin,
  }),
);
app.use(express.json({ limit: "100kb" }));
app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);

app.get("/api/health", (_request, response) => {
  response.status(200).json({
    status: "ok",
    service: "check-out-api",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/health/db", async (_request, response) => {
  try {
    await getPool().query("SELECT 1");

    response.status(200).json({
      status: "ok",
      database: "connected",
    });
  } catch (error) {
    console.error("Database health check failed:", error.message);

    response.status(503).json({
      status: "error",
      database: "unavailable",
    });
  }
});

app.use((_request, response) => {
  response.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "The requested resource was not found.",
    },
  });
});

app.use((error, _request, response, _next) => {
  console.error("Unhandled API error:", error);
  const status = Number.isInteger(error.status) ? error.status : 500;

  response.status(status).json({
    error: {
      code: status === 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_ERROR",
      message:
        status === 500
          ? "An unexpected error occurred."
          : error.message,
    },
  });
});

export default app;
