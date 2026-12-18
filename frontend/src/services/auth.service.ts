import { ApiClient } from "./api.client";
import type { Role } from "../types";

export interface UserSession {
  email: string;
  nom: string;
  role: Role;
  matricule?: string | null;
}

const SESSION_KEY = "academia_user_session";

export const authService = {
  /**
   * Authentification utilisateur via l'API REST backend
   */
  async login(
    email: string,
    password: string
  ): Promise<{ success: boolean; user?: UserSession; error?: string }> {
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPassword = (password || "").trim();

    if (!cleanEmail || !cleanPassword) {
      return {
        success: false,
        error: "Veuillez renseigner votre adresse e-mail et votre mot de passe",
      };
    }

    const res = await ApiClient.post<{ token: string; user: UserSession }>("/auth/login", {
      email: cleanEmail,
      password: cleanPassword,
    });

    if (res.success && res.data?.token && res.data?.user) {
      ApiClient.setToken(res.data.token);
      this.saveSession(res.data.user);
      return { success: true, user: res.data.user };
    }

    return {
      success: false,
      error: res.error || "Identifiants invalides (email ou mot de passe incorrect)",
    };
  },

  /**
   * Inscription directe (Sign Up) d'un étudiant
   */
  async signupStudent(payload: {
    nom: string;
    prenom: string;
    email: string;
    password: string;
    classe: string;
  }): Promise<{ success: boolean; user?: UserSession; error?: string }> {
    const res = await ApiClient.post<{ token: string; user: UserSession }>("/auth/signup", payload);

    if (res.success && res.data?.token && res.data?.user) {
      ApiClient.setToken(res.data.token);
      this.saveSession(res.data.user);
      return { success: true, user: res.data.user };
    }

    return {
      success: false,
      error: res.error || "Impossible de créer le compte étudiant",
    };
  },

  /**
   * Déconnexion
   */
  logout(): void {
    ApiClient.clearToken();
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem("academia_logged_in");
  },

  /**
   * Vérifie si un token et une session active sont stockés
   */
  isAuthenticated(): boolean {
    return Boolean(ApiClient.getToken() && localStorage.getItem(SESSION_KEY));
  },

  /**
   * Récupère la session actuellement active
   */
  getCurrentUser(): UserSession {
    const saved = localStorage.getItem(SESSION_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return {
      email: "",
      nom: "Utilisateur",
      role: "Administration",
    };
  },

  /**
   * Sauvegarde la session
   */
  saveSession(session: UserSession): void {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  },
};
