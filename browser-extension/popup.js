const $ = (id) => document.getElementById(id);
let pageBrief = null;
$("inspect").addEventListener("click", async () => {
  $("status").textContent = "Requesting access to the active tab…";
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab?.id) throw new Error("No active tab is available.");
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        title: document.title || "",
        url: location.href,
        description: document.querySelector('meta[name="description"]')?.content || "",
        selection: String(window.getSelection() || "").slice(0, 5000),
        text: (document.body?.innerText || "").slice(0, 12000),
        capturedAt: new Date().toISOString()
      })
    });
    pageBrief = result.result;
    $("title").textContent = pageBrief.title || "Untitled page";
    $("url").textContent = pageBrief.url;
    $("url").href = pageBrief.url;
    $("selection").textContent = pageBrief.selection ? "Selected text: " + pageBrief.selection : pageBrief.description;
    $("copy").disabled = false;
    $("status").textContent = "Page inspected locally. Nothing has been sent to Vectra.";
  } catch (error) {
    $("status").textContent = error?.message || "Could not inspect this page. Browser-internal pages are not accessible.";
  }
});
$("copy").addEventListener("click", async () => {
  if (!pageBrief) return;
  const payload = JSON.stringify({ source: "Vectra Browser Bridge", ...pageBrief }, null, 2);
  await navigator.clipboard.writeText(payload);
  $("status").textContent = "Page brief copied. Paste it into Alex when you choose.";
});
