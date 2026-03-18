// firebase.js

// ================= FIREBASE SDK =================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";

// ================= AUTH =================
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// ================= FIRESTORE =================
import {
  getFirestore,
  doc,
  collection,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
  where,
  increment,
  query,
  orderBy,
  startAt,
  endAt,
  limit,
  arrayUnion,
  arrayRemove,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ================= CONFIG =================
const firebaseConfig = {
  apiKey: "AIzaSyDBOEjP-NOEn7Eb5ZMXo1-222Kn_shlDj0",
  authDomain: "medilink-2026.firebaseapp.com",
  projectId: "medilink-2026",
  storageBucket: "medilink-2026.appspot.com",
  messagingSenderId: "106617233145",
  appId: "1:106617233145:web:74a4d07291b9d2b1e64c28",
  measurementId: "G-Z8P5E1CJGB"
};

// ================= INIT FIREBASE =================
export const app = initializeApp(firebaseConfig);
export const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const provider = new GoogleAuthProvider();
export const db = getFirestore(app);

// ================= 🔒 AUTH PERSISTENCE =================
setPersistence(auth, browserLocalPersistence)
  .then(() => {
    console.log("🔒 Auth persistence: LOCAL");
  })
  .catch(err => {
    console.error("❌ Error setting persistence:", err);
  });

// ================= LOGIN =================
export function loginWithGoogle() {
  return signInWithPopup(auth, provider)
    .then(result => {
      console.log("✅ Login exitoso:", result.user);
      return result.user;
    })
    .catch(error => {
      console.error("❌ Error de login:", error);
      throw error;
    });
}

// ================= LOGOUT =================
export function logout() {
  return signOut(auth);
}

// ================= AUTH LISTENER =================
export function listenAuth(callback) {
    return onAuthStateChanged(auth, (user) => {
        // Ejecutar el callback original
        callback(user);
        
        // 👇 AÑADIR INICIALIZACIÓN DE NOTIFICACIONES
        if (user) {
            console.log("🔔 Iniciando notificaciones en vivo...");
            
            // Pequeño retraso para asegurar que currentUser esté definido
            setTimeout(() => {
                if (window.setupNotificationListener) {
                    window.setupNotificationListener();
                }
                if (window.updateMessageBadges) {
                    window.updateMessageBadges();
                }
            }, 500);
        } else {
            if (window.cleanupNotificationListener) {
                window.cleanupNotificationListener();
            }
        }
    });
}

// ================= FIRESTORE EXPORTS =================
export {
  // CORE
  doc,
  collection,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
  where,
  increment,

  // SEARCH
  query,
  orderBy,
  startAt,
  endAt,
  limit,

  // EXTRAS
  arrayUnion,
  arrayRemove,
  onSnapshot
};




