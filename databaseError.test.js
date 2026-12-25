import test from "node:test";
import assert from "node:assert/strict";
import { databaseError } from "./databaseError.js";

test("duplicate index diagnostics redact account data", () => {
  const output = databaseError("index", {
    code: 11000,
    message: "private@example.org",
  });
  assert.match(output, /index failed .*11000.*Duplicate emails/);
  assert.doesNotMatch(output, /private/);
});

test("nested DNS errors take priority over generic server selection failures", () => {
  const error = {
    name: "MongooseServerSelectionError",
    reason: {
      servers: new Map([["host", { error: { cause: { code: "ENOTFOUND" } } }]]),
    },
  };
  assert.match(databaseError("connection", error), /ENOTFOUND/);
});

test("unknown errors never log a URI or arbitrary strings", () => {
  assert.doesNotMatch(
    databaseError("connection", {
      name: "private",
      message: "mongodb://private",
      code: "private",
    }),
    /private/,
  );
});
