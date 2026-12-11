// Service Worker — Controle de Medição - M.A VIANA LOCAÇÕES
// CORREÇÃO (12): caminhos absolutos ('/index.html', '/sw.js', '/offline.html',
// '/icons/...') davam 404 no project site do GitHub Pages (o SW nunca registrava).
// Agora tudo é relativo ao escopo do aplicativo. Cache renomeado para
// 'medicao-ma-viana-v1' (era 'cartao-ponto-v2.0').
const CACHE_NAME = 'medicao-ma-viana-v4';
const urlsToCache = [
  './',
  './index.html',
  './offline.html',
  './style.css',
  './script.js',
  './config.js',
  './manifest.json',
  './images/icon-192.png',
  './images/icon-512.png',
  './images/icon-180.png',
  './images/icon-maskable-512.png',
  './images/gerar_icone.png',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
  // XLSX removida: a biblioteca era carregada no index.html mas nunca usada.
];

// Instalação do Service Worker
self.addEventListener('install', (event) => {
  console.log('Service Worker instalado');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Cache aberto');
        return cache.addAll(urlsToCache);
      })
      .catch((err) => console.log('Falha ao montar o cache:', err))
  );
  self.skipWaiting();
});

// Ativação do Service Worker
self.addEventListener('activate', (event) => {
  console.log('Service Worker ativado');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Cache antigo removido:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Interceptação de requisições
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Retorna do cache se disponível
        if (response) {
          return response;
        }

        // Se não estiver no cache, busca da rede
        return fetch(event.request)
          .then((response) => {
            // Verifica se a resposta é válida
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Clona a resposta para armazenar no cache
            const responseToCache = response.clone();

            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache);
              });

            return response;
          })
          .catch(() => {
            // Fallback para páginas offline (offline.html existe no pacote)
            if (event.request.destination === 'document') {
              return caches.match('./offline.html');
            }
          });
      })
  );
});

// Sincronização em background
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync') {
    console.log('Sincronização em background iniciada');
    event.waitUntil(doBackgroundSync());
  }
});

// Função de sincronização em background
function doBackgroundSync() {
  // Aqui você pode implementar sincronização de dados
  // Por exemplo, salvar dados offline no localStorage
  return Promise.resolve();
}

// Notificações push (ícones agora existem no pacote)
self.addEventListener('push', (event) => {
  console.log('Notificação push recebida');

  const options = {
    body: event.data ? event.data.text() : 'Novo lançamento de ponto disponível',
    icon: './images/icon-192.png',
    badge: './images/icon-192.png',
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      {
        action: 'explore',
        title: 'Abrir Sistema',
        icon: './images/icon-192.png'
      },
      {
        action: 'close',
        title: 'Fechar',
        icon: './images/icon-192.png'
      }
    ]
  };

  event.waitUntil(
                self.registration.showNotification('Controle de Medição', options)
  );
});

// Clique em notificação
self.addEventListener('notificationclick', (event) => {
  console.log('Notificação clicada');

  event.notification.close();

  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('./index.html')
    );
  }
});
