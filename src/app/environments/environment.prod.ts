export const environment = {
  production: false,
  apiUrl: "https://your-backend.example.com",
  encryptionKey: "annoyedchimp",
  // Your own Firebase project, for push notifications. Leave apiKey blank to turn them off.
  firebaseConfig: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: "",
    vapidKey: "",
  },
};
