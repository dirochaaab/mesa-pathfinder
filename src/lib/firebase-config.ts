// Configuração do app Web "Mesa Pathfinder" no projeto Firebase meu-casamento-ce01b.
// Onde conferir: Console do Firebase → Configurações do projeto → Seus apps → app da Web.
// Esses valores são públicos por design; quem protege os dados são as regras do Firestore
// (arquivo firestore.rules).
export const firebaseConfig = {
  apiKey: "AIzaSyD_osuru4Kxle5ZjcpGMTzeiL-Pugnt9d8",
  authDomain: "meu-casamento-ce01b.firebaseapp.com",
  projectId: "meu-casamento-ce01b",
  storageBucket: "meu-casamento-ce01b.firebasestorage.app",
  messagingSenderId: "263404684418",
  appId: "1:263404684418:web:bf4b9a6871475d61a6209b",
};

export const firebaseConfigurado = !Object.values(firebaseConfig).some((v) => v.startsWith("COLE_AQUI"));
