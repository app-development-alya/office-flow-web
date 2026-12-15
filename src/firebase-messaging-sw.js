// firebase-messaging-sw.js
// Version: 1.2.0


import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-app.js";
import { getMessaging, onBackgroundMessage } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-messaging-sw.js";

// Initialize Firebase with the config fcm-service.ts passes in the URL (from environment.ts)
const firebaseApp = initializeApp(
    JSON.parse(new URL(self.location.href).searchParams.get("config") || "{}")
);


self.addEventListener('install', event => {
    self.skipWaiting(); // Force the waiting service worker to become active
  });
  
  self.addEventListener('activate', event => {
    event.waitUntil(self.clients.claim()); // Take control of all clients as soon as possible
  });

  
// Get Messaging instance
const messaging = getMessaging(firebaseApp);

// Handle background messages
onBackgroundMessage(messaging, (payload) => {
    const notificationTitle = payload.data?.["title"];
    const notificationAction = payload.data?.action
    const notificationOptions = {
        body: payload.data.body,
        icon: "./assets/branding/logo-icon.svg"
    };

    
    self.registration.showNotification(notificationTitle, notificationOptions, notificationAction);

    self.clients.matchAll({ type: 'window' }).then((clients) => {
        clients.forEach(client => {
            client.postMessage({
                type: notificationAction, // e.g., "UPDATE_MESSAGE_COUNT"
                payload: payload.data
            });
        });
    });
});

self.addEventListener('notificationclick', function(event) {
    event.notification.close();

    if (event.action === 'home') {
        clients.openWindow(event.notification.data.url);
    } else {
        clients.openWindow(self.registration.scope);
    }
});
