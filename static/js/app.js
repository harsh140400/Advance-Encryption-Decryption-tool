const plaintextEl = document.getElementById("plaintext");
const passwordEl = document.getElementById("password");
const encryptedEl = document.getElementById("encrypted");
const passwordDecEl = document.getElementById("password-dec");
const btnEncrypt = document.getElementById("btn-encrypt");
const btnDecrypt = document.getElementById("btn-decrypt");
const btnCopy = document.getElementById("btn-copy");
const strengthBar = document.getElementById("strength-bar");
const strengthLabel = document.getElementById("strength-label");
const logEl = document.getElementById("log");
const matrixCanvas = document.getElementById("matrix");
const liveVisualCheck = document.getElementById("live-visual");

function addLog(message, type = "info") {
    const entry = document.createElement("div");
    entry.className = "log-entry";
    const now = new Date();
    const time = now.toLocaleTimeString();
    const spanTime = document.createElement("span");
    spanTime.className = "time";
    spanTime.textContent = `[${time}]`;

    const spanTag = document.createElement("span");
    spanTag.className = "tag";
    spanTag.textContent = type === "error" ? "[!] " : "[OK] ";

    const spanMsg = document.createElement("span");
    if (type === "error") spanMsg.className = "error";
    spanMsg.textContent = message;

    entry.appendChild(spanTime);
    entry.appendChild(spanTag);
    entry.appendChild(spanMsg);

    logEl.appendChild(entry);
    logEl.scrollTop = logEl.scrollHeight;
}

function estimateStrength(password) {
    let score = 0;
    if (!password) return { score: 0, label: "No input" };
    if (password.length >= 12) score += 1;
    if (password.length >= 16) score += 1;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    const percentage = (score / 5) * 100;
    let label = "Weak";
    if (score >= 4) label = "Strong";
    else if (score === 3) label = "Medium";

    return { score: percentage, label };
}

function updateStrengthMeter(value) {
    const { score, label } = estimateStrength(value);
    strengthBar.style.width = `${score}%`;
    strengthLabel.textContent = `${label} (${Math.round(score)}%)`;
}

passwordEl.addEventListener("input", (e) => {
    updateStrengthMeter(e.target.value);
});

btnEncrypt.addEventListener("click", async() => {
    const plaintext = plaintextEl.value.trim();
    const password = passwordEl.value;

    if (!plaintext || !password) {
        addLog("Encrypt: missing plaintext or password", "error");
        alert("Please enter both plaintext and password.");
        return;
    }

    try {
        addLog("Encrypt: sending data to server");
        const res = await fetch("/api/encrypt", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ plaintext, password })
        });

        const data = await res.json();
        if (!res.ok) {
            addLog(`Encrypt error: ${data.error || "Unknown error"}`, "error");
            alert(data.error || "Encryption failed");
            return;
        }

        encryptedEl.value = data.encrypted;
        passwordDecEl.value = password;
        addLog("Encrypt: ciphertext received successfully");
        triggerMatrixBurst();
    } catch (err) {
        addLog("Encrypt: network error", "error");
        alert("Network error during encryption.");
    }
});

btnDecrypt.addEventListener("click", async() => {
    const encrypted = encryptedEl.value.trim();
    const password = passwordDecEl.value;

    if (!encrypted || !password) {
        addLog("Decrypt: missing ciphertext or password", "error");
        alert("Please enter both ciphertext and password.");
        return;
    }

    try {
        addLog("Decrypt: sending data to server");
        const res = await fetch("/api/decrypt", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ encrypted, password })
        });

        const data = await res.json();
        if (!res.ok) {
            addLog(`Decrypt error: ${data.error || "Unknown error"}`, "error");
            alert(data.error || "Decryption failed. Check password or ciphertext.");
            return;
        }

        plaintextEl.value = data.decrypted;
        passwordEl.value = password;
        updateStrengthMeter(password);
        addLog("Decrypt: plaintext recovered successfully");
        triggerMatrixBurst();
    } catch (err) {
        addLog("Decrypt: network error", "error");
        alert("Network error during decryption.");
    }
});

btnCopy.addEventListener("click", async() => {
    if (!encryptedEl.value.trim()) {
        alert("No ciphertext to copy.");
        return;
    }
    try {
        await navigator.clipboard.writeText(encryptedEl.value.trim());
        addLog("Ciphertext copied to clipboard");
    } catch {
        addLog("Copy: clipboard access denied", "error");
        alert("Clipboard access denied.");
    }
});

/* Matrix-style animation */
let matrixCtx = matrixCanvas.getContext("2d");
let width, height, columns, drops;
let animationId = null;

function initMatrix() {
    width = matrixCanvas.clientWidth;
    height = matrixCanvas.clientHeight;
    matrixCanvas.width = width;
    matrixCanvas.height = height;

    const fontSize = 12;
    columns = Math.floor(width / fontSize);
    drops = Array(columns).fill(1);
}

function drawMatrix() {
    if (!liveVisualCheck.checked) return;
    matrixCtx.fillStyle = "rgba(0, 0, 0, 0.15)";
    matrixCtx.fillRect(0, 0, width, height);

    const chars = "01ABCDEF";
    matrixCtx.fillStyle = "#00e2ff";
    matrixCtx.font = "12px monospace";

    for (let i = 0; i < drops.length; i++) {
        const text = chars.charAt(Math.floor(Math.random() * chars.length));
        const x = i * 12;
        const y = drops[i] * 12;
        matrixCtx.fillText(text, x, y);

        if (y > height && Math.random() > 0.95) {
            drops[i] = 0;
        }
        drops[i]++;
    }
}

function loopMatrix() {
    drawMatrix();
    animationId = requestAnimationFrame(loopMatrix);
}

function triggerMatrixBurst() {
    if (!liveVisualCheck.checked) return;
    for (let i = 0; i < drops.length; i++) {
        if (Math.random() > 0.7) drops[i] = 0;
    }
}

/* Init */
window.addEventListener("resize", () => {
    initMatrix();
});

initMatrix();
loopMatrix();
addLog("UI initialized; waiting for user input");
updateStrengthMeter("");