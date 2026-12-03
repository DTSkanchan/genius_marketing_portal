import express, { type Express } from "express";
import cookieParser from "cookie-parser";
import { randomUUID } from "node:crypto";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { AdminFault } from "./admin/protocol";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "The requested endpoint was not found.", code: "NOT_FOUND", fields: {} });
});
app.use(((err, req, res, _next) => {
  const requestId = err instanceof AdminFault && err.requestId ? err.requestId : String(res.getHeader("X-Request-Id") ?? randomUUID());
  res.set("X-Request-Id", requestId);
  res.set("Cache-Control", "private, no-store");
  if (err instanceof AdminFault) {
    if (err.retryAfter) res.set("Retry-After", err.retryAfter);
    res.status(err.status).json({ error: err.message, code: err.code, fields: err.fields });
    return;
  }
  const malformed = err instanceof SyntaxError && "body" in err;
  req.log.error({ requestId, malformed }, "Gateway request failed");
  res.status(malformed ? 400 : 500).json({
    error: malformed ? "Malformed JSON body." : "The service is temporarily unavailable. Please try again.",
    code: malformed ? "VALIDATION" : "SERVER_ERROR", fields: {},
  });
}) as express.ErrorRequestHandler);

export default app;
