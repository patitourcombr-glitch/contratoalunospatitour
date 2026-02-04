
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyATlNGSFZXQJZ90FiJAJsTMR0m8yzMfitw",
  authDomain: "contrato-alunos---patitour.firebaseapp.com",
  projectId: "contrato-alunos---patitour",
  storageBucket: "contrato-alunos---patitour.firebasestorage.app",
  messagingSenderId: "700360604741",
  appId: "1:700360604741:web:4a7710e375dea13ede372c",
  measurementId: "G-Y40SHB39GH"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
