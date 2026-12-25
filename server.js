import express from "express";
import cors from "cors";
import stories from "./routes/stories.js";
import users from "./routes/users.js";

export function createApp(secret, origin) {
  if (!secret || secret.length < 32)
    throw new Error("Set JWT_SECRET to at least 32 random characters");
  const app = express();
  app.disable("x-powered-by");
  app.locals.secret = secret;
  const allowedOrigin = origin?.trim().replace(/\/+$/, "") || "*";
  app.use(cors({ origin: allowedOrigin }));
  app.use((req, res, next) => {
    // Session responses and mutable feeds must not be cached by proxies.
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use("/user", express.json({ limit: "16kb" }), users);
  app.use("/stories", express.json({ limit: "8mb" }), stories);
  app.use((req, res) => res.status(404).json({ message: "Route not found" }));
  app.use((err, req, res, next) => {
    if (err.code === 11000)
      return res.status(409).json({ message: "Email already registered" });
    if (err.type === "entity.too.large")
      return res.status(413).json({ message: "Upload too large" });
    if (err.status === 400 || err.name === "ValidationError")
      return res.status(400).json({ message: "Invalid request" });
    console.error(req.method, req.path, err.name);
    res.status(500).json({ message: "Unable to complete request" });
  });
  return app;
}
