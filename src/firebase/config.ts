import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getFirestore } from 'firebase/firestore';

// Configuración de Firebase proporcionada por el usuario
export const firebaseConfig = {
  apiKey: "AIzaSyAo-iNO1vXU0bxeTWYoM9EYf8CKlhtQRF4",
  authDomain: "bomba-a376b.firebaseapp.com",
  projectId: "bomba-a376b",
  databaseURL: "https://bomba-a376b-default-rtdb.firebaseio.com",
  storageBucket: "bomba-a376b.firebasestorage.app",
  messagingSenderId: "123657570339",
  appId: "1:123657570339:web:90cb059bc64cf3818b4996",
  measurementId: "G-PJ4YX53YYD"
};

// Inicializa Firebase solamente una vez para evitar advertencias de recreación
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Exporta las instancias de Firebase Authentication, Realtime Database y Cloud Firestore
export const auth = getAuth(app);
export const rtdb = getDatabase(app);
export const firestore = getFirestore(app);
