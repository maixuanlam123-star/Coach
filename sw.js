// Poker Coach: cho phép cài lên màn hình chính và dùng khi không có mạng
const CACHE = "poker-coach-202612082030";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("poker-coach-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // trang chính: lấy bản mới khi có mạng, mất mạng thì dùng bản đã lưu
  if (req.mode === "navigate") {
    // A23: chỉ lưu khi tải thành công (r.ok) — lỗi 404/500 không được ghi đè bản app đã lưu để dùng khi mất mạng
    e.respondWith(fetch(req).then(r => { if (r && r.ok && r.type === "basic") { const c = r.clone(); caches.open(CACHE).then(x => x.put("./index.html", c)); return r; } return caches.match("./index.html").then(h => h || r); }).catch(() => caches.match("./index.html")));
    return;
  }
  // phông chữ và file tĩnh: dùng bản đã lưu, đồng thời cập nhật ngầm
  if (url.origin === location.origin || url.host.endsWith("fonts.googleapis.com") || url.host.endsWith("fonts.gstatic.com")) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});
