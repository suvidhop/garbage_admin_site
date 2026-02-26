// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database"; // CHANGED: Realtime Database

const firebaseConfig = {
  apiKey: "AIzaSyC9XfdAcp8VP6pzfPbDDrj56Abnv2Xts6Q",
  authDomain: "garbage-management-app-f2d24.firebaseapp.com",
  databaseURL: "https://garbage-management-app-f2d24-default-rtdb.asia-southeast1.firebasedatabase.app", // YOUR RTDB URL
  projectId: "garbage-management-app-f2d24",
  storageBucket: "garbage-management-app-f2d24.firebasestorage.app",
  messagingSenderId: "626796121228",
  appId: "1:626796121228:web:8741e535f322dea2cf3fa9",
  measurementId: "G-67L8JMXNEQ"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app); // Export Realtime DB instance