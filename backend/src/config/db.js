import mongoose from "mongoose";

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/academia_lmd";

let isConnected = false;

/**
 * Gestionnaire de connexion robuste à la base de données MongoDB SIGA LMD
 */
export async function connectDatabase() {
  try {
    const conn = await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 3000,
      connectTimeoutMS: 5000,
    });

    isConnected = true;
    console.log(`✅ [Database] Connecté avec succès à MongoDB : ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    isConnected = false;
    console.warn(`⚠️ [Database] Impossible de se connecter à MongoDB (${err.message})`);
    console.warn(`ℹ️ [Database] Le serveur continue en mode résilient (Fallback Mock / Cache Mémoire)`);
    return null;
  }
}

// Événements de cycle de vie Mongoose
mongoose.connection.on("connected", () => {
  isConnected = true;
  console.log("📡 [Database] Connexion MongoDB établie.");
});

mongoose.connection.on("error", (err) => {
  isConnected = false;
  console.error("❌ [Database] Erreur de connexion MongoDB :", err.message);
});

mongoose.connection.on("disconnected", () => {
  isConnected = false;
  console.warn("🔌 [Database] MongoDB déconnecté.");
});

/**
 * Indique si MongoDB est actuellement connecté
 */
export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Vérifie que MongoDB est connecté ou lève une erreur 503
 */
export function requireDb() {
  if (!isDbConnected()) {
    throw {
      status: 503,
      message: "Base de données MongoDB non connectée. Veuillez démarrer MongoDB.",
    };
  }
}

/**
 * Retourne l'état actuel de la base de données
 */
export function getDbStatus() {
  const states = ["Déconnecté", "Connecté", "En cours de connexion", "En cours de déconnexion"];
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    state: states[readyState] || "Inconnu",
    uri: MONGO_URI.replace(/\/\/.*@/, "//***:***@"), // Masquage sécurisé des identifiants
    dbName: mongoose.connection.name || "academia_lmd",
    host: mongoose.connection.host || "127.0.0.1",
  };
}

/**
 * Fermeture propre de la base de données lors de l'arrêt du processus
 */
export async function closeDatabase() {
  if (isConnected) {
    await mongoose.connection.close();
    console.log("🛑 [Database] Connexion fermée proprement.");
  }
}
