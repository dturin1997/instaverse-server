import { asyncHandler } from "../middlewares/asyncHandler.js";
import { Router } from "express";
import { login, signup } from "../controllers/users.js";

const router = Router();

router.post("/login", asyncHandler(login));
router.post("/signup", asyncHandler(signup));

export default router;
