import mongoose from "mongoose";
const schema = new mongoose.Schema({
  username: { type: String, required: true },
  email: { type: String, required: true },
  password: { type: String, required: true, select: false },
});
schema.index(
  { email: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);
export default mongoose.model("User", schema);
