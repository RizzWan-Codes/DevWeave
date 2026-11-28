export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export function getFirebaseWebConfig(): FirebaseWebConfig | null {
  const apiKey = process.env.FIREBASE_API_KEY ?? "";
  const authDomain = process.env.FIREBASE_AUTH_DOMAIN ?? "";
  const projectId = process.env.FIREBASE_PROJECT_ID ?? "";
  const storageBucket = process.env.FIREBASE_STORAGE_BUCKET ?? "";
  const messagingSenderId = process.env.FIREBASE_MESSAGING_SENDER_ID ?? "";
  const appId = process.env.FIREBASE_APP_ID ?? "";

  const isValid =
    apiKey.length > 10 &&
    !apiKey.includes("YOUR_FIREBASE_API_KEY") &&
    projectId.length > 0 &&
    !projectId.includes("YOUR_PROJECT_ID") &&
    appId.length > 5 &&
    !appId.includes("YOUR_FIREBASE_APP_ID");

  if (!isValid) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
  };
}

export function isFirebaseAdminConfigured(): boolean {
  const projectId = process.env.FIREBASE_PROJECT_ID ?? "";
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL ?? "";
  const privateKey = process.env.FIREBASE_PRIVATE_KEY ?? "";

  return (
    projectId.length > 0 &&
    !projectId.includes("YOUR_PROJECT_ID") &&
    clientEmail.includes("@") &&
    !clientEmail.includes("YOUR_PROJECT_ID") &&
    privateKey.includes("BEGIN PRIVATE KEY") &&
    !privateKey.includes("YOUR_PRIVATE_KEY_HERE")
  );
}
