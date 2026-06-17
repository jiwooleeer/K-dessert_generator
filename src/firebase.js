const FIREBASE_VERSION = "10.12.5";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let firebasePromise = null;

async function importFirebaseModule(name) {
  return import(/* @vite-ignore */ `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/${name}`);
}

export async function getFirebaseServices() {
  if (firebasePromise) return firebasePromise;

  firebasePromise = Promise.all([
    importFirebaseModule("firebase-app.js"),
    importFirebaseModule("firebase-firestore.js"),
  ]).then(([appModule, firestoreModule]) => {
    const app = appModule.initializeApp(firebaseConfig);

    return {
      app,
      db: firestoreModule.getFirestore(app),
      firestore: firestoreModule,
    };
  });

  return firebasePromise;
}
