import base64
import os

from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
from cryptography.fernet import Fernet


def _derive_key(password: str, salt: bytes, iterations: int = 390000) -> bytes:
    if isinstance(password, str):
        password_bytes = password.encode("utf-8")
    else:
        password_bytes = password

    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=iterations,
    )
    key = kdf.derive(password_bytes)
    return base64.urlsafe_b64encode(key)


def encrypt_message(password: str, plaintext: str) -> str:
    if not plaintext:
        raise ValueError("Plaintext is empty")

    salt = os.urandom(16)
    key = _derive_key(password, salt)
    f = Fernet(key)
    token = f.encrypt(plaintext.encode("utf-8"))
    # store salt + token together (base64 for transport)
    return base64.urlsafe_b64encode(salt + token).decode("utf-8")


def decrypt_message(password: str, encrypted_bundle: str) -> str:
    if not encrypted_bundle:
        raise ValueError("Encrypted text is empty")

    data = base64.urlsafe_b64decode(encrypted_bundle.encode("utf-8"))
    salt = data[:16]
    token = data[16:]
    key = _derive_key(password, salt)
    f = Fernet(key)
    plaintext = f.decrypt(token)
    return plaintext.decode("utf-8")
