export const environment = {
  production: false,
  apiUrl: "http://localhost:3000",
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
