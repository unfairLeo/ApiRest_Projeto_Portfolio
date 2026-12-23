import os
import unittest
from unittest.mock import patch

from fastapi import HTTPException

from main import Pergunta, responder


class LucrezaAuthenticationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.payload = Pergunta(pergunta="Como funciona a plataforma?")

    def test_chat_rejects_missing_authorization(self) -> None:
        with patch.dict(os.environ, {"LUCREZA_API_TOKEN": "test-token"}):
            with self.assertRaises(HTTPException) as error:
                responder(self.payload, authorization=None)

        self.assertEqual(error.exception.status_code, 401)

    def test_chat_rejects_invalid_authorization(self) -> None:
        with patch.dict(os.environ, {"LUCREZA_API_TOKEN": "test-token"}):
            with self.assertRaises(HTTPException) as error:
                responder(self.payload, authorization="Bearer wrong-token")

        self.assertEqual(error.exception.status_code, 401)

    def test_chat_fails_closed_when_token_is_not_configured(self) -> None:
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(HTTPException) as error:
                responder(self.payload, authorization="Bearer test-token")

        self.assertEqual(error.exception.status_code, 503)


if __name__ == "__main__":
    unittest.main()
