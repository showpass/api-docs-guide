import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { after, before, test } from "node:test";
import { createReceiver, verifySignature } from "./node-receiver.mjs";

const secret = "synthetic-secret";
const signature = (id) => createHmac("sha1", secret).update(String(id)).digest("hex");
let server;
let url;

before(async () => {
  server = createReceiver(secret);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${server.address().port}/`;
});
after(() => new Promise((resolve) => server.close(resolve)));

test("signature authenticates the root ID", () => {
  assert.equal(verifySignature("invoice-1", signature("invoice-1"), secret), true);
  assert.equal(verifySignature("invoice-2", signature("invoice-1"), secret), false);
  assert.equal(verifySignature("invoice-1", "bad", secret), false);
});

test("receiver rejects invalid signatures and acknowledges duplicates", async () => {
  const body = { id: "invoice-1", event_type: "invoice.purchase", webhook_event_uuid: "synthetic-uuid", data: {} };
  const send = (signedId) => fetch(url, {
    method: "POST", headers: { "content-type": "application/json", "x-showpass-signature": signature(signedId) },
    body: JSON.stringify(body),
  });
  assert.equal((await send("wrong-id")).status, 401);
  assert.equal((await send("invoice-1")).status, 204);
  assert.equal((await send("invoice-1")).status, 200);
});
