const CACHE_NAME = 'stock-pro-v18-final';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  'https://cdn.jsdelivr.net/npm/chart.js',
  'https://fonts.googleapis.com/css2?family=Prompt:wght@300;400;600;800&display=swap'
];

// 1. ติดตั้ง Service Worker และเก็บไฟล์ลง Cache ทันที
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Caching system assets...');
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
});

// 2. จัดการการดึงข้อมูล (Fetch Strategy)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // กรณีข้อมูลจาก Google Sheets (API): ห้ามใช้ Cache เด็ดขาด ต้องดึงจากเน็ตเท่านั้น
  if (url.hostname.includes('script.google.com') || url.hostname.includes('script.googleusercontent.com')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // กรณีไฟล์ระบบ (HTML, CSS, Fonts): ใช้กลยุทธ์ Stale-while-revalidate
  // คือโหลดจาก Cache ทันทีเพื่อให้แอปเปิดไว แล้วแอบอัปเดตไฟล์ใหม่ในพื้นหลัง
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, networkResponse.clone());
          });
        }
        return networkResponse;
      });
      return cachedResponse || fetchPromise;
    })
  );
});

// 3. ล้าง Cache เก่าเมื่อมีการอัปเดตเวอร์ชันใหม่
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});