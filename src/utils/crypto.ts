// Web Crypto API helpers for password-based encryption using AES-GCM and PBKDF2

// Helper to convert Uint8Array to Hex string
function bufToHex(buffer: Uint8Array): string {
  return Array.from(buffer)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// Helper to convert Hex string to Uint8Array
function hexToBuf(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substring(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

// Derive a CryptoKey from password using PBKDF2
async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const passwordBuffer = enc.encode(password);
  
  // Import password as a raw key
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );
  
  // Derive AES-GCM key from PBKDF2 base key
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as any,
      iterations: 100000,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt a string using a password
 */
export async function encrypt(plaintext: string, password: string): Promise<string> {
  const enc = new TextEncoder();
  const plaintextBuffer = enc.encode(plaintext);
  
  // Generate random salt and initialization vector (IV)
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  
  const key = await deriveKey(password, salt);
  
  // Encrypt the plaintext buffer
  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv as any
    },
    key,
    plaintextBuffer
  );
  
  const ciphertext = new Uint8Array(ciphertextBuffer);
  
  // Return composite payload: salt_hex:iv_hex:ciphertext_hex
  return `${bufToHex(salt)}:${bufToHex(iv)}:${bufToHex(ciphertext)}`;
}

/**
 * Decrypt a composite hex payload using a password
 */
export async function decrypt(encryptedPayload: string, password: string): Promise<string> {
  const parts = encryptedPayload.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload format');
  }
  
  const salt = hexToBuf(parts[0]);
  const iv = hexToBuf(parts[1]);
  const ciphertext = hexToBuf(parts[2]);
  
  const key = await deriveKey(password, salt);
  
  try {
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv as any
      },
      key,
      ciphertext as any
    );
    
    const dec = new TextDecoder();
    return dec.decode(decryptedBuffer);
  } catch (e) {
    throw new Error('Decryption failed. Please check your Master Password.');
  }
}
