from flask import Flask, render_template, request, jsonify
from crypto_utils import encrypt_message, decrypt_message

app = Flask(__name__)


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/encrypt", methods=["POST"])
def api_encrypt():
    data = request.get_json() or {}
    plaintext = data.get("plaintext", "")
    password = data.get("password", "")

    if not plaintext or not password:
        return jsonify({"error": "Plaintext and password are required."}), 400

    try:
        encrypted = encrypt_message(password, plaintext)
        return jsonify({"encrypted": encrypted})
    except Exception as e:
        return jsonify({"error": f"Encryption failed: {str(e)}"}), 500


@app.route("/api/decrypt", methods=["POST"])
def api_decrypt():
    data = request.get_json() or {}
    encrypted = data.get("encrypted", "")
    password = data.get("password", "")

    if not encrypted or not password:
        return jsonify({"error": "Encrypted text and password are required."}), 400

    try:
        decrypted = decrypt_message(password, encrypted)
        return jsonify({"decrypted": decrypted})
    except Exception as e:
        # Avoid leaking crypto internals, show generic error
        return jsonify({"error": "Decryption failed. Check password or ciphertext."}), 400


if __name__ == "__main__":
    app.run(debug=True)
