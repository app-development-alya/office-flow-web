// firebase-messaging-sw.js
// Version: 1.2.0


import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-app.js";
import { getMessaging, onBackgroundMessage } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-messaging-sw.js";

// Initialize Firebase
const firebaseApp = initializeApp({
    apiKey: "AIzaSyBOTaLb_Fdeb92BzNnynn1OXMnMTS9pxao",
    authDomain: "alya-backend.firebaseapp.com",
    projectId: "alya-backend",
    storageBucket: "alya-backend.appspot.com",
    messagingSenderId: "890049816412",
    appId: "1:890049816412:web:8e09907c1571d008e94399",
    vapidKey: "BDYBci7jr6JOiRhUHOkwMF9u0PY_otYhzmpGYumWFq5TdPOjmF8d2tN4-RZ7y96LfyUwLjzKWqrkBL_6adpDfZM"
});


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
        icon: "./images/logo.png"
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
        clients.openWindow('https://alya-admin-panel.de.r.appspot.com/');
    }
});
