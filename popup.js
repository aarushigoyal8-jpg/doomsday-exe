const DEFAULTS = { shield: true, loki: true, cursor: true, counter: true, seen: false };
const $ = (id) => document.getElementById(id);
const sendToTab = (msg) => chrome.tabs.query({ active: true, currentWindow: true }, ([t]) => t && chrome.tabs.sendMessage(t.id, msg).catch(() => {}));

chrome.storage.sync.get(DEFAULTS, (s) => {
  ["shield", "loki", "cursor", "counter"].forEach((k) => {
    $(k).checked = k === "shield" ? s.shield && !s.seen : s[k];
    $(k).addEventListener("change", () => chrome.storage.sync.set(k === "shield" ? { shield: $(k).checked, seen: false } : { [k]: $(k).checked }));
  });
  if (s.seen) $("seen").textContent = "Turn the shield back on";
  $("seen").addEventListener("click", () => {
    const seen = !s.seen; s.seen = seen;
    chrome.storage.sync.set({ seen });
    $("shield").checked = !seen;
    $("seen").textContent = seen ? "Turn the shield back on" : "I've seen Doomsday. Release my feed.";
    sendToTab({ type: "say", text: seen ? "Fine. You survived. Your feed is yours again." : "Back on guard, mortal." });
  });
});
chrome.runtime.sendMessage({ type: "world" });
chrome.storage.local.get({ total: 0, todayCount: 0, day: "", worldTotal: 0 }, (s) => {
  if (s.worldTotal) { document.getElementById("worldrow").style.display = "block"; document.getElementById("world").textContent = s.worldTotal.toLocaleString(); }
  const t = new Date().toISOString().slice(0, 10);
  $("today").textContent = s.day === t ? s.todayCount : 0;
  $("total").textContent = s.total;
});
$("mischief").addEventListener("click", () => {
  chrome.windows.getCurrent((w) => chrome.runtime.sendMessage({ type: "shuffle", windowId: w.id }));
  sendToTab({ type: "say", text: "Oops. Did I do that?" });
});
