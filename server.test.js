import { once } from "node:events";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { createApp } from "./server.js";
import Story from "./models/storyContent.js";
import User from "./models/user.js";

const secret = "local-test-secret".repeat(3);
const id = "123456789012345678901234";
const token = jwt.sign({ id, username: "Sam" }, secret);
let server;
before(async () => {
  server = createApp(secret, "https://instaverse.djturin.dev/").listen(
    0,
    "127.0.0.1",
  );
  await once(server, "listening");
});
after(() => server.close());
function send(path, body, method = "POST", authorization = token) {
  return fetch("http://127.0.0.1:" + server.address().port + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + authorization,
    },
    body: JSON.stringify(body),
  });
}
test("startup requires a signing secret", () =>
  assert.throws(() => createApp(), /JWT_SECRET/));
test("unauthorized requests terminate with 401", async () => {
  assert.equal((await send("/stories", {}, "POST", "")).status, 401);
});
test("rejects malformed photo and invalid ID", async () => {
  assert.equal(
    (await send("/stories", { caption: "test", image: "text" })).status,
    400,
  );
  assert.equal((await send("/stories/bad", {}, "PATCH")).status, 400);
});
test("edits only target owned stories and cannot rewrite likes", async (t) => {
  let call;
  t.mock.method(Story, "findOneAndUpdate", async (...args) => {
    call = args;
    return null;
  });
  assert.equal(
    (
      await send(
        "/stories/" + id,
        { caption: " New ", likes: ["other"] },
        "PATCH",
      )
    ).status,
    404,
  );
  assert.deepEqual(call[0], { _id: id, userId: id });
  assert.deepEqual(call[1], { $set: { caption: "New" } });
});
test("delete requires ownership", async (t) => {
  t.mock.method(Story, "findOneAndDelete", async (filter) => {
    assert.deepEqual(filter, { _id: id, userId: id });
    return null;
  });
  assert.equal((await send("/stories/" + id, undefined, "DELETE")).status, 404);
});
test("creation uses authenticated identity and waits for storage", async (t) => {
  t.mock.method(Story, "create", async (data) => ({ ...data, _id: id }));
  const response = await send("/stories", {
    caption: "Hello",
    image: "data:image/png;base64,AAAA",
    username: "Other",
    userId: "fake",
    likes: ["fake"],
  });
  assert.equal(response.status, 201);
  const result = await response.json();
  assert.equal(result.username, "Sam");
  assert.equal(result.userId, id);
  assert.equal(result.likes, undefined);
  assert.equal(result._id, id);
});
test("registration response excludes the password hash", async (t) => {
  t.mock.method(User, "create", async (data) => ({ ...data, _id: id }));
  const password = "passphrase";
  const response = await send("/user/signup", {
    username: "Sam",
    email: "sam@example.com",
    password,
    confirmPassword: password,
  });
  assert.equal(response.status, 201);
  const data = await response.json();
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(data.result.password, undefined);
  assert.equal(jwt.verify(data.token, secret).id, id);
});
test("pagination bounds the query and returns the last visible ID", async (t) => {
  const rows = [
    { _id: "123456789012345678901233" },
    { _id: "123456789012345678901232" },
  ];
  t.mock.method(Story, "find", (filter) => {
    assert.deepEqual(filter, { _id: { $lt: id } });
    return {
      sort(order) {
        assert.deepEqual(order, { _id: -1 });
        return this;
      },
      limit(size) {
        assert.equal(size, 2);
        return this;
      },
      lean() {
        return rows;
      },
    };
  });
  const response = await send(
    "/stories?limit=1&before=" + id,
    undefined,
    "GET",
  );
  assert.deepEqual(await response.json(), {
    items: [rows[0]],
    nextCursor: rows[0]._id,
  });
});
test("invalid cursors and oversized pages are rejected", async () => {
  for (const query of ["limit=21", "before=invalid"])
    assert.equal(
      (await send("/stories?" + query, undefined, "GET")).status,
      400,
    );
});

test("signup preflight accepts the configured site even with a trailing slash", async () => {
  const origin = "https://instaverse.djturin.dev";
  const response = await fetch(
    "http://127.0.0.1:" + server.address().port + "/user/signup",
    {
      method: "OPTIONS",
      headers: {
        origin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      },
    },
  );
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), origin);
  assert.match(response.headers.get("access-control-allow-methods"), /POST/);
});
