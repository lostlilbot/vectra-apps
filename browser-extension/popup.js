const $ = (id) => document.getElementById(id);
const EDGE = "https://xsastfkohggssiuxixgf.supabase.co/functions/v1/browser-bridge";
let pageBrief = null;
let bridgeToken = null;
chrome.storage.local.get(["vectraBridgeToken"], data => {
  bridgeToken = data.vectraBridgeToken || null;
  $("inspect").disabled = !bridgeToken;
  $("status").textContent = bridgeToken ? "Connected to your Vectra account." : "Pair this extension with your Vectra account using a one-time code.";
});
$("connect").addEventListener("click", async () => {
  const code = $("pairCode").value.replace(/\D/g, "");
  if (code.length !== 8) { $("status").textContent = "Enter the 8-digit code shown in your Vectra workspace."; return; }
  $("status").textContent = "Connecting securely…";
  try {
    const response = await fetch(EDGE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "redeem", code }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Pairing failed.");
    bridgeToken = data.token;
    await chrome.storage.local.set({ vectraBridgeToken: bridgeToken });
    $("inspect").disabled = false;
    $("status").textContent = "Connected. This browser is now linked to your Vectra account.";
    $("pairCode").value = "";
  } catch (error) { $("status").textContent = error.message || "Could not connect."; }
});
$("inspect").addEventListener("click", async () => {
  $("status").textContent = "Inspecting the active page locally…";
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab?.id) throw new Error("No active tab is available.");
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        title: document.title || "", url: (() => {
          const safe = new URL(location.href);
          safe.hash = "";
          for (const key of [...safe.searchParams.keys()]) {
            if (/(token|auth|code|key|secret|session|password|signature|sig|jwt|credential)/i.test(key)) safe.searchParams.delete(key);
          }
          return safe.toString();
        })(),
        description: document.querySelector('meta[name="description"]')?.content || "",
        selection: String(window.getSelection() || "").slice(0, 5000),
        text: (document.body?.innerText || "").slice(0, 12000),
        capturedAt: new Date().toISOString()
      })
    });
    pageBrief = result.result;
    $("title").textContent = pageBrief.title || "Untitled page";
    $("url").textContent = pageBrief.url; $("url").href = pageBrief.url;
    $("selection").textContent = pageBrief.selection ? "Selected text: " + pageBrief.selection : pageBrief.description;
    $("copy").disabled = false; $("share").disabled = false;
    $("status").textContent = "Page inspected locally. Choose whether to share it with Alex.";
  } catch (error) { $("status").textContent = error?.message || "Could not inspect this page. Browser-internal pages are not accessible."; }
});
$("copy").addEventListener("click", async () => {
  if (!pageBrief) return;
  await navigator.clipboard.writeText(JSON.stringify({ source: "Vectra Browser Bridge", ...pageBrief }, null, 2));
  $("status").textContent = "Page brief copied.";
});
$("share").addEventListener("click", async () => {
  if (!pageBrief || !bridgeToken) return;
  $("status").textContent = "Sharing the page brief with your private Vectra workspace…";
  try {
    const response = await fetch(EDGE, { method: "POST", headers: { "Content-Type": "application/json", "x-vectra-bridge": bridgeToken }, body: JSON.stringify({ action: "capture", page: pageBrief }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not share page.");
    $("status").textContent = "Saved to your Vectra workspace. It is not yet connected to Alex automatically.";
  } catch (error) { $("status").textContent = error.message || "Could not share page."; }
});
