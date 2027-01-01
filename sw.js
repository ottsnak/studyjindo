// 인강 진도판 — 오프라인에서도 앱 화면이 뜨게 해 주는 파일
// 앱을 고쳐서 다시 올릴 때는 아래 버전 숫자를 하나 올려 주세요.
const VERSION = 'jindo-v56';
const SHELL = ['./', './index.html', './manifest.json', './quiz.json?v=10', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Firebase 데이터 통신은 건드리지 않음
  if (url.hostname.endsWith('googleapis.com') && url.hostname !== 'fonts.googleapis.com') return;

  // 앱 화면: 인터넷 먼저, 안 되면 저장해 둔 화면
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 아이콘·글꼴·Firebase 프로그램 파일: 저장본을 먼저 쓰고 뒤에서 새로 받아 둠
  const sameOrigin = url.origin === self.location.origin;
  const cdn = ['www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname);
  if (!sameOrigin && !cdn) return;
  e.respondWith(
    caches.open(VERSION).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(res => {
        if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
