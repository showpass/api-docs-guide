# Showpass Webhooks: Security

Organization webhook deliveries include an `X-SHOWPASS-SIGNATURE` header. Verify it before processing a delivery. The current signature authenticates the root `id` value, **not the complete JSON body**. It does not prove that other payload fields were unchanged. For sensitive actions, use the ID to retrieve and verify the relevant record through an authorized API before acting.

## How signature verification works

### On Showpass's side

1. **Secret key generation:** When you create a webhook endpoint, Showpass generates a unique Secret Key shared only with you
2. **Signature creation:** Before sending each webhook, Showpass generates an HMAC-SHA1 hash using:
   - The root `id` field from the payload, converted to a string
   - Your unique Secret Key
3. **Header inclusion:** The signature is sent in the `X-SHOWPASS-SIGNATURE` header

---

### On your server

When receiving a webhook request:

1. **Extract the payload ID** - Get the root `id` field from the JSON body, not `data.id` or `webhook_event_uuid`
2. **Retrieve the signature** - Read the `X-SHOWPASS-SIGNATURE` header value
3. **Generate your signature** - Use HMAC-SHA1 with the payload ID and your Secret Key
4. **Compare signatures** - Match your generated signature with the received one
5. **Accept or reject** - Reject invalid signatures, then validate the event type and payload before processing. Use `webhook_event_uuid` to identify duplicate deliveries when present.

Retries reuse the persisted event body but use the webhook's current destination URL and secret. If you rotate a secret, coordinate the receiver change before retrying an earlier event.

---

## Verification example (Node.js)

```javascript
const crypto = require('crypto');

function verifyShowpassSignature(payloadId, receivedSignature, secretKey) {
  if ((typeof payloadId !== 'string' && typeof payloadId !== 'number') ||
      typeof receivedSignature !== 'string' || !/^[0-9a-f]{40}$/i.test(receivedSignature) ||
      typeof secretKey !== 'string' || !secretKey) {
    return false;
  }
  // Generate signature using HMAC-SHA1
  const hmac = crypto.createHmac('sha1', secretKey);
  hmac.update(String(payloadId), 'utf8');
  const computedSignature = hmac.digest('hex');
  
  // Use constant-time comparison to prevent timing attacks
  return crypto.timingSafeEqual(
    Buffer.from(computedSignature, 'hex'),
    Buffer.from(receivedSignature, 'hex')
  );
}

// In your webhook endpoint handler
app.post('/webhook/showpass', (req, res) => {
  const payload = req.body;
  const receivedSignature = req.headers['x-showpass-signature'];
  const secretKey = process.env.SHOWPASS_WEBHOOK_SECRET;
  
  if (verifyShowpassSignature(payload?.id, receivedSignature, secretKey)) {
    // Validate event fields and reconcile sensitive state before acting.
    processWebhook(payload);
    res.status(200).send('OK');
  } else {
    // Signature invalid - reject the request
    console.error('Invalid webhook signature');
    res.status(401).send('Unauthorized');
  }
});
```

---

## Verification example (Python)

```python
import hmac
import hashlib

def verify_showpass_signature(payload_id, received_signature, secret_key):
    """Verify the webhook signature using HMAC-SHA1"""
    if not isinstance(payload_id, (str, int)) or not isinstance(received_signature, str):
        return False
    if not isinstance(secret_key, str) or not secret_key:
        return False
    if len(received_signature) != 40 or any(c not in '0123456789abcdefABCDEF' for c in received_signature):
        return False
    computed_signature = hmac.new(
        secret_key.encode('utf-8'),
        str(payload_id).encode('utf-8'),
        hashlib.sha1
    ).hexdigest()
    
    # Use constant-time comparison
    return hmac.compare_digest(computed_signature, received_signature)

# In your webhook handler
@app.route('/webhook/showpass', methods=['POST'])
def handle_webhook():
    payload = request.get_json(silent=True) or {}
    received_signature = request.headers.get('X-SHOWPASS-SIGNATURE')
    secret_key = os.environ['SHOWPASS_WEBHOOK_SECRET']
    
    if verify_showpass_signature(payload.get('id'), received_signature, secret_key):
        # Validate event fields and reconcile sensitive state before acting.
        process_webhook(payload)
        return 'OK', 200
    else:
        # Invalid signature - reject
        app.logger.error('Invalid webhook signature')
        return 'Unauthorized', 401
```

---

## Security best practices

### Secure key storage

- **Never hardcode** secret keys in your source code
- Use **environment variables** or secure secrets management
- Rotate keys periodically if exposed

### Constant-time comparison

Always use constant-time string comparison functions to prevent timing attacks:

- **Node.js:** `crypto.timingSafeEqual()`
- **Python:** `hmac.compare_digest()`
- **PHP:** `hash_equals()`

### Timestamp validation (optional but recommended)

The current signature does not include a timestamp. A locally recorded receipt time cannot prove when Showpass issued the event. Store processed `webhook_event_uuid` values to detect duplicate deliveries; use a business identifier as a fallback only after checking its event type and meaning.

If a future signed timestamp is added, it could support:

- Reject old webhook requests
- Prevent replay attacks
- Ensure requests are recent

### HTTPS only

- **Always use `https://`** for webhook endpoint URLs
- Ensure SSL/TLS certificates are valid and up-to-date
- This encrypts payload and headers during transit

### Log verification failures

Track and monitor signature verification failures:

```javascript
if (!isValidSignature) {
  logger.warn('Webhook signature verification failed', {
    ip: req.ip,
    timestamp: new Date().toISOString(),
    payloadId: payload.id
  });
  return res.status(401).send('Unauthorized');
}
```

---

## Key rotation

If your Secret Key is compromised:

1. **Generate a new key** in the Showpass dashboard
2. **Update your server** with the new key immediately
3. **Test thoroughly** before removing old key support (You can pause the old key first)
4. **Monitor logs** for any issues

> **Warning:** Regenerating a Secret Key invalidates the old one. Update your server configuration before the change takes effect.

---

## Common issues

### Signature mismatch

**Causes:**
- Wrong Secret Key on your server
- Incorrect HMAC algorithm (must be SHA1)
- Using wrong field for hashing (must be payload `id`)
- Character encoding issues

**Solutions:**
- Verify Secret Key matches Showpass dashboard
- Confirm HMAC-SHA1 implementation
- Check you're hashing the `id` field only
- Ensure UTF-8 encoding

### Missing signature header

**Causes:**
- Proxy or CDN stripping headers
- Testing with tools that don't include custom headers

**Solutions:**
- Check proxy/CDN configuration
- Use test webhook feature from Showpass dashboard
- Verify headers aren't being filtered

Signature verification checks the signed root ID. Validate the remaining fields and confirm sensitive state through an authorized API before taking irreversible action.

The manual `webhook.test` request includes the webhook secret in its JSON body. Deliver it only to an endpoint you control. Do not log or forward the raw test payload. Runnable local examples are available in the repository's `examples/webhooks` directory.
