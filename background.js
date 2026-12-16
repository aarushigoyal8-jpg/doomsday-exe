// DOOMSDAY.exe background: counts stolen spoilers, shows them on the badge,
// and adds anonymous +1s to the worldwide counter.

// Set after the demo site is deployed, e.g. "https://doomsday-exe.vercel.app/api/count". Empty = worldwide counter off.
const WORLD_API = "https://crosselastic.com/doomsday/api/count";

const today = () => new Date().toISOString().slice(0, 10);

// Updates are chained so several spoilers blocked at once never overwrite each other.
let chain = Promise.resolve();
function bump() {
  chain = chain.then(async () => {
    const s = await chrome.storage.local.get({ total: 0, day: today(), todayCount: 0, pendingWorld: 0 });
    if (s.day !== today()) { s.day = today(); s.todayCount = 0; }
    s.total += 1; s.todayCount += 1; s.pendingWorld += 1;
    await chrome.storage.local.set(s);
    await chrome.action.setBadgeBackgroundColor({ color: "#1f7a2a" });
    await chrome.action.setBadgeText({ text: s.todayCount > 99 ? "99+" : String(s.todayCount) });
    scheduleFlush();
  }).catch(() => {});
}

// Send the pending count a few seconds later, in one request (max 5 at a time).
let flushTimer = null;
function scheduleFlush() {
  if (!WORLD_API) return;
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flush, 4000);
}
async function flush() {
  if (!WORLD_API) return;
  chain = chain.then(async () => {
    const { pendingWorld = 0 } = await chrome.storage.local.get({ pendingWorld: 0 });
    if (!pendingWorld) return;
    const n = Math.min(5, pendingWorld);
    const r = await fetch(WORLD_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ n }) });
    if (!r.ok && r.status !== 429) return;
    const j = await r.json();
    const left = r.ok ? pendingWorld - n : pendingWorld;
    await chrome.storage.local.set({ pendingWorld: left, worldTotal: j.total || 0 });
    if (left > 0) scheduleFlush();
  }).catch(() => {});
}
async function refreshWorld() {
  if (!WORLD_API) return;
  try {
    const j = await (await fetch(WORLD_API)).json();
    if (j.total) await chrome.storage.local.set({ worldTotal: j.total });
  } catch (e) {}
}

chrome.runtime.onMessage.addListener((m) => {
  if (m.type === "blocked") bump();
  if (m.type === "shuffle") shuffleTabs(m.windowId);
  if (m.type === "world") { refreshWorld(); flush(); }
});
chrome.runtime.onStartup.addListener(() => { refreshWorld(); flush(); });

// Mischief: shuffle the tabs in a window, then put them back.
async function shuffleTabs(windowId) {
  const tabs = await chrome.tabs.query({ windowId, pinned: false });
  if (tabs.length < 3) return;
  const original = tabs.map((t) => t.id);
  const mixed = [...original].sort(() => Math.random() - 0.5);
  const offset = tabs[0].index;
  for (let i = 0; i < mixed.length; i++) await chrome.tabs.move(mixed[i], { index: offset + i }).catch(() => {});
  setTimeout(async () => {
    for (let i = 0; i < original.length; i++) await chrome.tabs.move(original[i], { index: offset + i }).catch(() => {});
  }, 2600);
}

chrome.runtime.onInstalled.addListener((d) => {
  if (d.reason === "install") chrome.storage.local.set({ total: 0, day: today(), todayCount: 0, pendingWorld: 0 });
  refreshWorld();
});
