import { DecryptedVault, EncryptedVaultFile } from '../types';

const DEVICE_KEY_STORAGE = 'novene_device_vault_key_v1';

interface StoredDeviceKey {
  salt: string;
  jwk: JsonWebKey;
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = window.atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number
): Promise<CryptoKey> {
  const normalized = passphrase.trim().toLowerCase();
  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(normalized),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    true,
    ['decrypt']
  );
}

async function decryptWithKey(vault: EncryptedVaultFile, key: CryptoKey): Promise<DecryptedVault> {
  const iv = base64ToBytes(vault.iv);
  const ciphertext = base64ToBytes(vault.data);

  const plainBuffer = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    key,
    toArrayBuffer(ciphertext)
  );

  const decoded = new TextDecoder().decode(plainBuffer);
  return JSON.parse(decoded) as DecryptedVault;
}

export async function unlockVaultWithPassphrase(
  vault: EncryptedVaultFile,
  passphrase: string,
  rememberDevice: boolean
): Promise<DecryptedVault> {
  const salt = base64ToBytes(vault.salt);
  const key = await deriveAesKey(passphrase, salt, vault.iterations);
  const decrypted = await decryptWithKey(vault, key);

  if (rememberDevice) {
    try {
      const jwk = await window.crypto.subtle.exportKey('jwk', key);
      const record: StoredDeviceKey = { salt: vault.salt, jwk };
      localStorage.setItem(DEVICE_KEY_STORAGE, JSON.stringify(record));
    } catch {
      // Ignore storage errors
    }
  } else {
    clearRememberedDeviceKey();
  }

  return decrypted;
}

export async function tryAutoUnlockVault(
  vault: EncryptedVaultFile
): Promise<DecryptedVault | null> {
  try {
    const raw = localStorage.getItem(DEVICE_KEY_STORAGE);
    if (!raw) return null;
    const stored = JSON.parse(raw) as StoredDeviceKey;
    if (!stored || stored.salt !== vault.salt || !stored.jwk) {
      clearRememberedDeviceKey();
      return null;
    }

    const key = await window.crypto.subtle.importKey(
      'jwk',
      stored.jwk,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );

    return await decryptWithKey(vault, key);
  } catch {
    clearRememberedDeviceKey();
    return null;
  }
}

export function clearRememberedDeviceKey(): void {
  try {
    localStorage.removeItem(DEVICE_KEY_STORAGE);
  } catch {
    // Ignore
  }
}
