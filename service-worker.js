// ============================================================
// service-worker.js — نسخه v181
// بهینه‌سازی سرعت لود عکس‌ها و کلیپ‌ها + رفع دانلود مجدد
// ============================================================

const CACHE_NAME = 'arabi-hafom-v183';

// فایل‌های اصلی برنامه که باید همیشه در دسترس باشن
const urlsToCache = [
    './',
    './index.html',
    './clips.html',
    './jozve.html',
    './weekly-challenge.html',
    './teacher.html',
    './maintenance.html',
    './maintenance.json',
    './manifest.json',
    './icon-192.png',
    './icon-512.png',

    './css/style.css',
    './css/teacher.css',

    './js/config.js',
    './js/utils.js',
    './js/supabase-config.js',
    './js/api.js',
    './js/avatars.js',
    './js/navigation.js',
    './js/notifications.js',
    './js/medals.js',
    './js/lessons.js',
    './js/quiz.js',
    './js/reports.js',
    './js/rankings.js',
    './js/settings.js',
    './js/app.js',
    './js/teacher.js',

    './lessons/index.json',
    './lessons/lesson1.json',
    './lessons/lesson2.json',
    './lessons/lesson3.json',
    './lessons/lesson4.json',
    './lessons/lesson5.json',
    './lessons/lesson6.json',
    './lessons/lesson7.json',
    './lessons/lesson8.json',
    './lessons/lesson9.json',
    './lessons/lesson10.json',
    './jozve/index.json',
    './stories.json',
    './challenges.json',
];

// نصب — فایل‌ها رو ذخیره کن و فوراً فعال شو
self.addEventListener('install', event => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return Promise.all(
                urlsToCache.map(url => cache.add(url).catch(err => console.warn('خطا در کش:', url)))
            );
        })
    );
});

// فعال‌سازی — کش‌های قدیمی رو پاک کن
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(names => {
            return Promise.all(
                names.map(name => {
                    if (name !== CACHE_NAME) {
                        console.log('🗑️ پاک کردن کش قدیمی:', name);
                        return caches.delete(name);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// مدیریت fetch
self.addEventListener('fetch', event => {
    // فقط درخواست‌های GET رو مدیریت کن
    if (event.request.method !== 'GET') return;

    const url = event.request.url;

    // ۱. Supabase و WebSocketها: همیشه آنلاین (چون داده‌ها باید آپدیت باشن)
    if (url.includes('supabase.co') || url.includes('realtime') || url.includes('ws')) {
        event.respondWith(fetch(event.request).catch(() => new Response('', { status: 503 })));
        return;
    }

    // ۲. تصاویر و ویدیوها (CDN): اول از کش، اگر نبود از اینترنت
    // این کار باعث میشه عکس‌ها و کلیپ‌ها بار دوم فوری لود بشن
    if (url.includes('imgurl.ir') || url.includes('cdn.imgurl.ir') || url.includes('githubusercontent.com') || url.match(/\.(png|jpg|jpeg|gif|webp|svg|mp4|webm|ogg|mp3)$/i)) {
        event.respondWith(
            caches.match(event.request).then(cachedResponse => {
                if (cachedResponse) {
                    return cachedResponse;
                }
                return fetch(event.request).then(response => {
                    if (response && response.status === 200) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then(c => c.put(event.request, clone).catch(() => {}));
                    }
                    return response;
                }).catch(() => new Response('', { status: 503 }));
            })
        );
        return;
    }

    // ۳. فایل‌های داده‌ای: اول از اینترنت (برای دریافت سریع آپدیت‌ها)، اگر اینترنت قطع بود از کش
    if (url.includes('maintenance.json') || url.includes('/lessons/') || url.includes('/jozve/') || url.includes('stories.json') || url.includes('challenges.json') || url.includes('/challenges/')) {
        event.respondWith(
            fetch(event.request, { cache: 'no-store' })
                .then(response => {
                    if (response && response.status === 200) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then(c => c.put(event.request, clone).catch(() => {}));
                    }
                    return response;
                })
                .catch(() => caches.match(event.request))
        );
        return;
    }

    // ۴. بقیه فایل‌ها (HTML, JS, CSS): اول از اینترنت، اگر اینترنت قطع بود از کش
    event.respondWith(
        fetch(event.request)
            .then(response => {
                if (response && response.status === 200) {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then(c => c.put(event.request, clone).catch(() => {}));
                }
                return response;
            })
            .catch(() => caches.match(event.request))
    );
});

// پیام‌ها (برای اجرای دستورات از سمت برنامه)
self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
    if (event.data && event.data.type === 'CLEAR_CACHE') {
        caches.keys().then(names => {
            names.forEach(name => caches.delete(name));
        });
    }
});
