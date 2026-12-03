// No accounts. The browser keeps a random ID and sends it with every request.
// The "progress key" in Settings is this same ID, so it can be moved to another device.
const KEY = 'fc_device';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let fallback; // used only if localStorage is blocked

export function deviceId() {
  try {
    let id = localStorage.getItem(KEY);
    if (!UUID.test(id || '')) {
      id = crypto.randomUUID();
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return (fallback ??= crypto.randomUUID());
  }
}

export function restoreDevice(key) {
  if (!UUID.test(key)) return false;
  try { localStorage.setItem(KEY, key.toLowerCase()); return true; } catch { return false; }
}