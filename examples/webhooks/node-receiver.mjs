import { createHmac, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

const MAX_BODY_BYTES = 1024 * 1024;

export function verifySignature(id, signature, secret) {
  if ((typeof id !== "string" && typeof id !== "number") ||
      typeof signature !== "string" || !/^[0-9a-f]{40}$/i.test(signature) ||
      typeof secret !== "string" || !secret) {
    return false;
  }
  const expected = createHmac("sha1", secret).update(String(id), "utf8").digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

export function createReceiver(secret, seen = new Set()) {
  if (!secret) throw new Error("SHOWPASS_WEBHOOK_SECRET is required");
  return createServer(async (request, response) => {
    if (request.method !== "POST") {
      response.writeHead(405).end();
      return;
    }

    let body;
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of request) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) {
          response.writeHead(413).end();
          return;
        }
        chunks.push(chunk);
      }
      body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      response.writeHead(400).end();
      return;
    }

    if (!body || typeof body !== "object" || Array.isArray(body) ||
        !verifySignature(body.id, request.headers["x-showpass-signature"], secret)) {
      response.writeHead(401).end();
      return;
    }

    // This in-memory set is only a localhost demonstration. Use durable storage in production.
    const eventId = body.webhook_event_uuid;
    if (typeof eventId === "string" && seen.has(eventId)) {
      response.writeHead(200).end("duplicate");
      return;
    }
    if (typeof eventId === "string") seen.add(eventId);
    // Acknowledge only. The signed ID does not authenticate the other JSON fields.
    response.writeHead(204).end();
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const server = createReceiver(process.env.SHOWPASS_WEBHOOK_SECRET);
  server.listen(8000, "127.0.0.1", () => {
    process.stdout.write("Synthetic receiver listening on 127.0.0.1:8000\n");
  });
}
