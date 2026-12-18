import { ApiClient } from "./api.client";

const DB_STORAGE_KEYS = {
  STUDENTS: "academia_db_students",
  SUBJECTS: "academia_db_subjects",
  GRADES: "academia_db_grades",
  CLAIMS: "academia_db_claims",
};

export interface DatabaseState {
  isBackendConnected: boolean;
  isMongoConnected: boolean;
  dbName: string;
  host: string;
  lastChecked: string;
}

export const databaseService = {
  /**
   * Vérifie la connectivité en temps réel avec le serveur Node et la base MongoDB
   */
  async checkConnection(): Promise<DatabaseState> {
    const health = await ApiClient.checkBackendHealth();
    return {
      isBackendConnected: health.isOnline,
      isMongoConnected: health.dbConnected,
      dbName: "academia_lmd",
      host: "127.0.0.1:27017",
      lastChecked: new Date().toLocaleTimeString(),
    };
  },

  /**
   * Sauvegarde l'état local dans le stockage persistant
   */
  persistLocalData<T>(key: keyof typeof DB_STORAGE_KEYS, data: T): void {
    try {
      localStorage.setItem(DB_STORAGE_KEYS[key], JSON.stringify(data));
    } catch (e) {
      console.warn("Erreur de sauvegarde locale:", e);
    }
  },

  /**
   * Récupère les données persistées locales
   */
  loadLocalData<T>(key: keyof typeof DB_STORAGE_KEYS): T | null {
    try {
      const item = localStorage.getItem(DB_STORAGE_KEYS[key]);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  },

  /**
   * Réinitialise les données locales
   */
  clearLocalData(): void {
    Object.values(DB_STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
  },
};
