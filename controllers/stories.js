import { saveWithImage } from "../images.js";
import Story from "../models/storyContent.js";

function fields(body, creating) {
  const data = {};
  for (const [key, max] of [
    ["caption", 2200],
    ["tags", 300],
  ]) {
    if (body[key] === undefined) continue;
    if (typeof body[key] !== "string" || body[key].length > max) return null;
    data[key] = body[key].trim();
  }
  if ((creating || "caption" in data) && !data.caption) return null;
  if (creating || body.image !== undefined) {
    if (
      typeof body.image !== "string" ||
      body.image.length > 7000000 ||
      !/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+=*$/i.test(
        body.image,
      )
    )
      return null;
    data.image = body.image;
  }
  return Object.keys(data).length ? data : null;
}

function respond(res, story) {
  if (!story) return res.status(404).json({ message: "Story unavailable" });
  res.json(story);
}
export async function getStories(req, res) {
  const { before, limit } = req.query;
  if (
    (before !== undefined &&
      (typeof before !== "string" || !/^[a-f0-9]{24}$/i.test(before))) ||
    (limit !== undefined &&
      (typeof limit !== "string" || !/^([1-9]|1[0-9]|20)$/.test(limit)))
  ) {
    return res.status(400).json({ message: "Invalid page parameters" });
  }
  const size = Number(limit || 12);
  const filter = before ? { _id: { $lt: before } } : {};
  const rows = await Story.find(filter)
    .sort({ _id: -1 })
    .limit(size + 1)
    .lean();
  const items = rows.slice(0, size);
  if (!before && !limit) return res.json(items);
  res.json({ items, nextCursor: rows.length > size ? items.at(-1)._id : null });
}
export async function createStory(req, res) {
  const data = fields(req.body, true);
  if (!data)
    return res.status(400).json({ message: "Invalid caption, tags or image" });
  const story = await saveWithImage(req.app.locals.images, data, (values) =>
    Story.create({
      ...values,
      userId: req.user.id,
      username: req.user.username,
    }),
  );
  res.status(201).json(story);
}
function owned(req) {
  return { _id: req.params.id, userId: req.user.id };
}
export async function updateStory(req, res) {
  const data = fields(req.body, false);
  if (!data)
    return res.status(400).json({ message: "Invalid caption, tags or image" });
  const store = req.app.locals.images;
  const filter = owned(req);
  if (store && data.image) {
    const current = await Story.findOne(filter).select("image").lean();
    if (!current) return respond(res, null);
    // A concurrent replacement must not delete another request's image.
    filter.image = current.image;
  }
  const saved = await saveWithImage(
    store,
    data,
    (values) =>
      Story.findOneAndUpdate(
        filter,
        { $set: values },
        { new: true, runValidators: true },
      ),
    filter.image,
  );
  respond(res, saved);
}
export async function deleteStory(req, res) {
  const story = await Story.findOneAndDelete(owned(req));
  if (!story) return respond(res, null);
  await req.app.locals.images?.remove(story.image);
  res.status(204).end();
}
export async function likeStory(req, res) {
  // Toggle in one database operation so concurrent likes cannot overwrite each other.
  const likes = { $ifNull: ["$likes", []] };
  const { id } = req.user;
  const toggle = {
    $cond: [
      { $in: [id, likes] },
      { $setDifference: [likes, [id]] },
      { $concatArrays: [likes, [id]] },
    ],
  };
  respond(
    res,
    await Story.findByIdAndUpdate(
      req.params.id,
      [{ $set: { likes: toggle } }],
      { new: true },
    ),
  );
}
