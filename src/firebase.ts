// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { enableIndexedDbPersistence, getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDvwNbcgzgjgnxSVyyU2VagRSHuB1K9v4g",
  authDomain: "taller-mecanico-core.firebaseapp.com",
  projectId: "taller-mecanico-core",
  storageBucket: "taller-mecanico-core.firebasestorage.app",
  messagingSenderId: "861696871657",
  appId: "1:861696871657:web:8aff294a577aa65db6f478"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Exportamos la conexión a la base de datos para usarla en nuestros componentes
export const db = getFirestore(app);

// NUEVO: ACTIVAR MODO OFFLINE
enableIndexedDbPersistence(db).catch((err) => {
  if (err.code == 'failed-precondition') {
    console.log("Múltiples pestañas abiertas, persistencia offline falló.");
  } else if (err.code == 'unimplemented') {
    console.log("El navegador no soporta persistencia offline.");
  }
});
