import { Router } from "express";

export default function healthRoutes({ databaseReady }) {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "first-ring-support-api",
      database: databaseReady() ? "connected" : "disconnected",
      timestamp: new Date().toISOString(),
    });
  });

  router.get("/ready", (_req, res) => {
    if (!databaseReady()) {
      res.status(503).json({
        status: "not_ready",
        service: "first-ring-support-api",
        database: "disconnected",
        timestamp: new Date().toISOString(),
      });
      return;
    }

    res.json({
      status: "ready",
      service: "first-ring-support-api",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
