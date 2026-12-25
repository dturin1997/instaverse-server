import test from "node:test";
import assert from "node:assert/strict";
import { imageStore, saveWithImage } from "./images.js";
const image = "data:image/png;base64,AAAA";
test("only objects under the configured prefix are removed", async () => {
  const commands = [];
  const store = imageStore(
    { S3_BUCKET: "test", IMAGE_BASE_URL: "https://images.example.com" },
    { send: async (command) => commands.push(command.input) },
  );
  const url = await store.upload(image);
  assert.equal(commands[0].ContentType, "image/png");
  assert.equal(commands[0].Body.length, 3);
  await store.remove(image);
  await store.remove("https://images.example.com/other/file");
  await store.remove(url);
  assert.equal(commands.length, 2);
  assert.equal(commands[1].Key, commands[0].Key);
});
test("failed writes and lost update races discard new uploads", async () => {
  const removed = [];
  const store = {
    upload: async () => "new",
    remove: async (url) => removed.push(url),
  };
  await assert.rejects(
    saveWithImage(
      store,
      { image },
      async () => {
        throw new Error("write failed");
      },
      "old",
    ),
  );
  await saveWithImage(store, { image }, async () => null, "old");
  await saveWithImage(store, { image }, async (data) => data, "old");
  assert.deepEqual(removed, ["new", "new", "old"]);
});
