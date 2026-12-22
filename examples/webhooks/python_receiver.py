"""Local synthetic Showpass webhook receiver with no external dependencies."""

import hashlib
import hmac
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MAX_BODY_BYTES = 1024 * 1024


def verify_signature(payload_id, signature, secret):
    if not isinstance(payload_id, (str, int)) or not isinstance(signature, str):
        return False
    if not isinstance(secret, str) or not secret:
        return False
    if len(signature) != 40 or any(char not in '0123456789abcdefABCDEF' for char in signature):
        return False
    expected = hmac.new(secret.encode('utf-8'), str(payload_id).encode('utf-8'), hashlib.sha1).hexdigest()
    return hmac.compare_digest(expected, signature)


def create_receiver(secret, address=('127.0.0.1', 8000)):
    if not secret:
        raise ValueError('SHOWPASS_WEBHOOK_SECRET is required')
    seen = set()

    class Receiver(BaseHTTPRequestHandler):
        def do_POST(self):
            try:
                size = int(self.headers.get('Content-Length', '0'))
                if size > MAX_BODY_BYTES:
                    self.send_response(413)
                    self.end_headers()
                    return
                body = json.loads(self.rfile.read(size))
            except (ValueError, UnicodeDecodeError):
                self.send_response(400)
                self.end_headers()
                return
            if not isinstance(body, dict) or not verify_signature(
                body.get('id'), self.headers.get('X-SHOWPASS-SIGNATURE'), secret
            ):
                self.send_response(401)
                self.end_headers()
                return

            # This in-memory set is only a localhost demonstration. Use durable storage in production.
            event_id = body.get('webhook_event_uuid')
            if isinstance(event_id, str) and event_id in seen:
                self.send_response(200)
                self.end_headers()
                self.wfile.write(b'duplicate')
                return
            if isinstance(event_id, str):
                seen.add(event_id)
            # Acknowledge only. The signed ID does not authenticate the other JSON fields.
            self.send_response(204)
            self.end_headers()

        def log_message(self, format, *args):
            pass

    return ThreadingHTTPServer(address, Receiver)


if __name__ == '__main__':
    with create_receiver(os.environ.get('SHOWPASS_WEBHOOK_SECRET')) as server:
        print('Synthetic receiver listening on 127.0.0.1:8000', flush=True)
        server.serve_forever()
