const test = require("node:test");
const assert = require("node:assert/strict");
const { app } = require("./server");

test("Express app is initialized", () => {
  assert.equal(typeof app, "function");
});
