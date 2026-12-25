import { databaseError } from "./databaseError.js";
import { imageStore } from "./images.js";
import User from "./models/user.js";
import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./server.js";

const { MONGO_URI, JWT_SECRET, CLIENT_ORIGIN, PORT = 5001 } = process.env;
if (!MONGO_URI) throw new Error("MONGO_URI is required");
const app = createApp(JWT_SECRET, CLIENT_ORIGIN);
app.locals.images = imageStore(process.env);
let stage = "connection";
try {
  await mongoose.connect(MONGO_URI);
  stage = "users collection and email index initialization";
  await User.init();
} catch (error) {
  console.error(databaseError(stage, error));
  await mongoose.disconnect();
  process.exitCode = 1;
}

if (!process.exitCode) {
  app.listen(PORT, () => console.info("Instaverse listening on port", PORT));
}
