import hashlib
import hmac
import unittest

from python_receiver import verify_signature


class SignatureTests(unittest.TestCase):
    def test_root_id_signature_and_invalid_inputs(self):
        secret = 'synthetic-secret'
        signature = hmac.new(secret.encode(), b'invoice-1', hashlib.sha1).hexdigest()
        self.assertTrue(verify_signature('invoice-1', signature, secret))
        self.assertFalse(verify_signature('invoice-2', signature, secret))
        self.assertFalse(verify_signature('invoice-1', 'bad', secret))


if __name__ == '__main__':
    unittest.main()
