
const crypto = require("crypto");

const ALGORITHM = "aes-256-gcm";

function getEncryptionKey() {
  const key = process.env.FACE_ENCRYPTION_KEY;

  if (!key || !/^[0-9a-fA-F]{64}$/.test(key)) {
    throw new Error("Invalid FACE_ENCRYPTION_KEY in environment");
  }

  return Buffer.from(key, "hex");
}

function encryptEmbedding(embedding) {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(embedding), "utf8"),
    cipher.final()
  ]);

  return {
    encrypted_embedding: encrypted.toString("base64"),
    encryption_iv: iv.toString("base64"),
    encryption_tag: cipher.getAuthTag().toString("base64")
  };
}

function decryptEmbedding(record) {
  const key = getEncryptionKey();

  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(record.encryption_iv, "base64")
  );

  decipher.setAuthTag(
    Buffer.from(record.encryption_tag, "base64")
  );

  const decrypted = Buffer.concat([
    decipher.update(
      Buffer.from(record.encrypted_embedding, "base64")
    ),
    decipher.final()
  ]);

  return JSON.parse(decrypted.toString("utf8"));
}

module.exports = {
  encryptEmbedding,
  decryptEmbedding
};
