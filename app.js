import { imageStore } from "./images.js";
import User from "./models/user.js";
import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./server.js";

const { MONGO_URI, JWT_SECRET, CLIENT_ORIGIN, PORT = 5001 } = process.env;
if (!MONGO_URI) throw new Error("MONGO_URI is required");
const app = createApp(JWT_SECRET, CLIENT_ORIGIN);
app.locals.images = imageStore(process.env);
try {
  await mongoose.connect(MONGO_URI);
  await User.init();
  app.listen(PORT, () => console.info("Instaverse listening on port", PORT));
} catch {
  console.error(
    "MongoDB startup failed. Check connectivity and the unique email index.",
  );
  await mongoose.disconnect();
  process.exitCode = 1;
}
