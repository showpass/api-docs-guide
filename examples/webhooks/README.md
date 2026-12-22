# Local webhook receivers

These dependency free examples illustrate the current organization webhook signature. They listen only on `127.0.0.1:8000` and acknowledge synthetic requests. They do not perform business actions.

Run either example with a synthetic secret:

```sh
SHOWPASS_WEBHOOK_SECRET=local-example-secret node examples/webhooks/node-receiver.mjs
SHOWPASS_WEBHOOK_SECRET=local-example-secret python3 examples/webhooks/python_receiver.py
```

In another terminal, create a signed synthetic invoice event:

```sh
python3 - <<'PY'
import hashlib, hmac, json, urllib.request
secret = b'local-example-secret'
payload = {'id': 'synthetic-transaction', 'event_type': 'invoice.purchase',
           'webhook_event_uuid': '00000000-0000-4000-8000-000000000001', 'data': {}}
signature = hmac.new(secret, payload['id'].encode(), hashlib.sha1).hexdigest()
request = urllib.request.Request('http://127.0.0.1:8000/',
    data=json.dumps(payload).encode(),
    headers={'Content-Type': 'application/json', 'X-SHOWPASS-SIGNATURE': signature})
print(urllib.request.urlopen(request).status)
PY
```

The examples reject missing or invalid signatures and keep an in memory set of event UUIDs for duplicate handling. Production receivers need durable idempotency storage, a trusted processing queue, input validation, and API reconciliation before sensitive actions. The signature covers only the root `id`; it does not authenticate the other JSON fields. The manual test request includes the webhook secret in its body, so never send it to an untrusted endpoint or log its raw payload.
