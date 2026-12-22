import assert from "node:assert/strict";
import { findFailures } from "../dist/failure-log.js";

const result = (content, isError = false) => ({ isError, content: [{ type: "text", text: typeof content === "string" ? content : JSON.stringify(content) }] });
const operations = [{ command: "create-frame", args: {} }, { command: "set-text", args: { id: "1:2" } }];
const results = [{ isError: false, content: {} }, { isError: true, content: "Node not found" }];
const failedStep = [{ tool: "batch", step: 1, command: "set-text", error: "Node not found", args: { id: "1:2" } }];

assert.deepEqual(findFailures("move-node", {}, result({ id: "1:2" })), []);
assert.deepEqual(findFailures("move-node", { id: "9" }, result("Node not found", true)), [{ tool: "move-node", error: "Node not found", args: { id: "9" } }]);
assert.equal(findFailures("move-node", {}, result({ error: "Task timed out after 1 ms" }, true))[0].error, "Task timed out after 1 ms");
// stopOnError: false reports success even though a step failed
assert.deepEqual(findFailures("batch", { operations }, result({ count: 2, results })), failedStep);
assert.deepEqual(findFailures("batch", { operations }, result({ failedAt: 1, results }, true)), failedStep);
// a batch that never reached the plugin has no steps
assert.equal(findFailures("batch", { operations }, result("No Figma plugin is connected.", true))[0].error, "No Figma plugin is connected.");
console.log("failure-log: ok");
