/* Mở Sổ tay nhanh: trang chính lấy bản mới nếu mạng nhanh, các file khác lấy ngay bản đã lưu và tải bản mới ở nền.
 * Mất mạng vẫn mở được. Các file có ?v= nên đổi phiên bản là tải file mới ngay. */
var CACHE = 'so-tay-v5';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).catch(function () {}));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    // Cùng tên miền với Toán Thầy Minh (bộ nhớ đệm dùng chung) → chỉ xóa bản cũ của Sổ tay
    return Promise.all(keys.filter(function (k) { return k.indexOf('so-tay-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  var key = req.mode === 'navigate' ? './' : req;
  if (req.mode === 'navigate') {
    // Trang chính: có mạng thì lấy bản mới ngay (bản cập nhật hiện từ lần mở đầu tiên);
    // mạng chậm quá 3 giây hoặc mất mạng thì mở bản đã lưu trên máy.
    e.respondWith(caches.open(CACHE).then(function (c) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) c.put(key, res.clone());
        return res;
      });
      var slow = new Promise(function (resolve) { setTimeout(resolve, 3000); }).then(function () { return c.match(key); });
      return Promise.race([net.catch(function () { return c.match(key); }), slow.then(function (hit) { return hit || net; })])
        .then(function (res) { return res || net; });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) c.put(key, res.clone());
        return res;
      });
      if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
      return net;
    });
  }));
});
