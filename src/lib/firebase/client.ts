"use client";

import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import type { FirebaseWebConfig } from "./env";

export function getFirebaseClientAuth(config: FirebaseWebConfig): Auth {
  let app: FirebaseApp;
  if (getApps().length > 0) {
    app = getApps()[0];
  } else {
    app = initializeApp(config);
  }
  return getAuth(app);
}
