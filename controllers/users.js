import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import User from "../models/user.js";

function session(res, user, status) {
  const { _id, email, username } = user;
  const token = jwt.sign({ id: String(_id), username }, res.app.locals.secret, {
    expiresIn: "1h",
  });
  res.status(status).json({ result: { _id, email, username }, token });
}

export async function login(req, res) {
  const { email, password } = req.body;
  if (typeof email !== "string" || typeof password !== "string")
    return res.status(400).json({ message: "Email and password required" });
  const user = await User.findOne({ email: email.trim() })
    .collation({ locale: "en", strength: 2 })
    .select("+password");
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ message: "Incorrect email or password" });
  session(res, user, 200);
}

export async function signup(req, res) {
  const { email, password, confirmPassword, username } = req.body;
  if (
    typeof email !== "string" ||
    !/^\S+@[^@\s]+\.[^@\s]+$/.test(email.trim()) ||
    typeof username !== "string" ||
    !username.trim() ||
    username.length > 40
  )
    return res.status(400).json({
      message: "Enter a valid email and a name of up to 40 characters",
    });
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72 ||
    password !== confirmPassword
  )
    return res.status(400).json({
      message:
        "Passwords must match and contain at least 8 characters (maximum 72 bytes)",
    });
  const user = await User.create({
    email: email.trim().toLowerCase(),
    username: username.trim(),
    password: await bcrypt.hash(password, 12),
  });
  session(res, user, 201);
}
