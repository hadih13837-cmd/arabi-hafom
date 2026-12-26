// ============================================================
// service-worker.js — نسخه v181
// بهینه‌سازی سرعت لود عکس‌ها و کلیپ‌ها + رفع دانلود مجدد
// ============================================================

const CACHE_NAME = 'arabi-hafom-v181';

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

    
// ۲. تصاویر، فایل‌ها و منابع خارجی
// ابتدا از حافظه بخوان؛ در صورت نبود، از اینترنت دریافت و ذخیره کن
if (
    url.includes('imgurl.ir') ||
    url.includes('githubusercontent.com') ||
    /\.(png|jpg|jpeg|gif|webp|svg|pdf|mp4|webm|ogg|mp3|woff|woff2|ttf)$/i.test(new URL(url).pathname)
) {
    // درخواست‌های Range ویدئو فعلاً از مسیر عادی شبکه عبور می‌کنند
    if (event.request.headers.has('range')) {
        event.respondWith(fetch(event.request));
        return;
    }

    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);

        // ابتدا نسخه ذخیره‌شده را بررسی کن
        const cachedResponse = await cache.match(event.request);

        if (cachedResponse) {
            return cachedResponse;
        }

        // اگر ذخیره نشده بود، از سرور دریافت کن
        const response = await fetch(event.request);

        // پاسخ‌های عادی و Opaque قابل ذخیره هستند
        if (
            response &&
            (response.status === 200 || response.type === 'opaque')
        ) {
            try {
                await cache.put(event.request, response.clone());
            } catch (error) {
                console.warn('خطا در ذخیره فایل:', url, error);
            }
        }

        return response;

    })().catch(error => {
        console.warn('خطا در دریافت فایل:', url, error);
        return new Response('', { status: 503 });
    }));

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