import { app, BrowserWindow, ipcMain, safeStorage, shell } from "electron";
import { join } from "node:path";
import { createChatGPT, type ChatGPTClient, type SessionState } from "@siwc/local";

const APP_NAME = "Vectra Apps";
const APP_ID = "vectra-apps";
const USAGE_URL = "https://chatgpt.com/settings/usage";
let client: ChatGPTClient;
let window: BrowserWindow;
let busy = false;

function encryptionAvailable(): boolean {
  if (!app.isReady() || !safeStorage.isEncryptionAvailable()) return false;
  if (process.platform !== "linux") return true;
  return ["gnome_libsecret", "kwallet", "kwallet5", "kwallet6"].includes(safeStorage.getSelectedStorageBackend());
}
const credentialEncryption = {
  id: "electron-safe-storage-v1",
  isAvailable: encryptionAvailable,
  encrypt(value: string): Uint8Array {
    if (!encryptionAvailable()) throw new Error("Secure OS credential storage is unavailable.");
    return safeStorage.encryptString(value);
  },
  decrypt(value: Uint8Array): string {
    if (!encryptionAvailable()) throw new Error("Secure OS credential storage is unavailable.");
    return safeStorage.decryptString(Buffer.from(value));
  }
};
function safeState(state: SessionState) {
  return {
    status: state.status, sharing: state.sharing,
    ...(state.profileLabel ? { profileLabel: state.profileLabel } : {}),
    ...(state.identity ? { identity: state.identity } : {}),
    ...(state.error ? { error: state.error.message } : {})
  };
}
async function state() {
  const current = await client.getSession();
  return { ...safeState(current), profiles: (await client.listProfiles()).map(p => ({
    id:p.id,label:p.label,status:p.status,sharing:p.sharing,identity:p.identity
  })) };
}
function sendState() { void state().then(value => window?.webContents.send("siwc:state", value)); }
function assertSecureStorage() {
  if (!encryptionAvailable()) throw new Error("Vectra SIWC is paused: secure OS credential storage is unavailable. No plaintext fallback is permitted.");
}
function validateText(value: unknown, max: number): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error("Invalid text input.");
}
app.whenReady().then(async () => {
  assertSecureStorage();
  client = createChatGPT({
    appName: APP_NAME, appId: APP_ID, redirectPort: 0,
    storageDir: join(app.getPath("userData"), "chatgpt"),
    credentialEncryption,
    openBrowser: async (url: string) => {
      const target = new URL(url);
      if (target.origin !== "https://auth.openai.com") throw new Error("Unexpected sign-in destination.");
      await shell.openExternal(target.href);
    }
  });
  window = new BrowserWindow({
    width: 760, height: 820, minWidth: 360, minHeight: 620,
    webPreferences: { preload: join(import.meta.dirname, "preload.cjs"), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  await window.loadFile(join(import.meta.dirname, "index.html"));
  client.subscribe(() => sendState());
  sendState();
});
ipcMain.handle("siwc:state", async () => state());
ipcMain.handle("siwc:signin", async () => {
  if (busy) throw new Error("Another account operation is in progress.");
  assertSecureStorage(); busy = true;
  try { await client.signIn(); return await state(); }
  finally { busy = false; sendState(); }
});
ipcMain.handle("siwc:disconnect", async () => {
  if (busy) throw new Error("Another account operation is in progress.");
  busy = true; try { await client.disconnect(); return await state(); } finally { busy = false; sendState(); }
});
ipcMain.handle("siwc:select-profile", async (_event, id: unknown) => {
  validateText(id, 100); const profiles = await client.listProfiles();
  if (!profiles.some(p => p.id === id)) throw new Error("Unknown account profile.");
  const result = await client.selectProfile(id); sendState(); return safeState(result);
});
ipcMain.handle("siwc:models", async () => {
  const current = await client.getSession();
  if (current.status !== "connected" || !current.sharing) return [];
  return client.listModels();
});
ipcMain.handle("siwc:respond", async (_event, payload: unknown) => {
  if (busy) throw new Error("A request is already running.");
  if (!payload || typeof payload !== "object") throw new Error("Invalid request.");
  const { prompt, model } = payload as {prompt?:unknown;model?:unknown};
  validateText(prompt, 50000); validateText(model, 200);
  const current = await client.getSession();
  if (current.status !== "connected" || !current.sharing) throw new Error("Connect ChatGPT and explicitly enable plan usage before asking Alex.");
  busy = true;
  try {
    const result = await client.streamResponse({
      model, input: prompt,
      instructions: "You are Alex, the assistant inside Vectra Apps. Be useful, accurate, concise, and transparent about actions. Vectra Apps is free forever and noncommercial. Never claim external actions unless actually performed and verified.",
      signal: AbortSignal.timeout(180000)
    });
    return result.text;
  } finally { busy = false; }
});
ipcMain.handle("siwc:usage", async () => { await shell.openExternal(USAGE_URL); });
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
