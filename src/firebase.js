const FIREBASE_VERSION = "10.12.5";

const firebaseConfig = {
  apiKey: "AIzaSyATFSu4jdIghYMbm1c5MFQlcV7xLtoyauQ",
  authDomain: "kdessert-2a040.firebaseapp.com",
  projectId: "kdessert-2a040",
  messagingSenderId: "1059656555473",
  appId: "1:1059656555473:web:e66d3e7922137d995cdef0",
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
