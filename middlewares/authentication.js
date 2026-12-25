import jwt from "jsonwebtoken";

export default function authentication(req, res, next) {
  const token = req.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  try {
    const { id, username } = jwt.verify(token, req.app.locals.secret, {
      algorithms: ["HS256"],
    });
    if (!id || !username) throw new Error("Missing identity");
    req.user = { id, username };
  } catch {
    return res.status(401).json({ message: "Please sign in again" });
  }
  next();
}
