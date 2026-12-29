
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey:  "AIzaSyA8l6Ityudee0uAOT0HBPGKEqdPTjZhLDg",
  authDomain: "ai-world-plus.firebaseapp.com",
  projectId: "ai-world-plus",
  storageBucket: "ai-world-plus.firebasestorage.app",
  messagingSenderId: "493324713180",
  appId: "1:493324713180:web:66ce49926e6667a0e5c819"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
