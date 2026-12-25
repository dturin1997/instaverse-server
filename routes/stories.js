import { asyncHandler } from "../middlewares/asyncHandler.js";
import { Router } from "express";
import {
  getStories,
  createStory,
  updateStory,
  deleteStory,
  likeStory,
} from "../controllers/stories.js";
import authentication from "../middlewares/authentication.js";

const router = Router();
router.param("id", (req, res, next, id) =>
  /^[a-f0-9]{24}$/i.test(id)
    ? next()
    : res.status(400).json({ message: "Invalid story ID" }),
);

router.get("/", asyncHandler(getStories));
router.post("/", authentication, asyncHandler(createStory));
router.patch("/:id", authentication, asyncHandler(updateStory));
router.delete("/:id", authentication, asyncHandler(deleteStory));
router.patch("/:id/likeStory", authentication, asyncHandler(likeStory));

export default router;
