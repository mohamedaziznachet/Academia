import { ApiClient } from "./api.client";
import type { Subject } from "../types";

export const subjectService = {
  /**
   * Récupère la liste des matières du catalogue pédagogique
   */
  async getSubjects(): Promise<Subject[]> {
    const res = await ApiClient.get<Subject[]>("/matieres");
    if (res.success && Array.isArray(res.data)) {
      return res.data;
    }
    return [];
  },

  /**
   * Crée une nouvelle matière avec coefficients et quota ECTS
   */
  async createSubject(subject: Record<string, any>): Promise<{ success: boolean; data?: Subject; error?: string; statusCode?: number }> {
    const res = await ApiClient.post<Subject>("/matieres", subject);
    if (res.success && res.data) {
      return { success: true, data: res.data, statusCode: res.statusCode };
    }
    return {
      success: false,
      error: res.error || "Impossible d'ajouter la matière",
      statusCode: res.statusCode,
    };
  },

  /**
   * Met à jour une matière existante
   */
  async updateSubject(
    code: string,
    updates: Record<string, any>
  ): Promise<{ success: boolean; data?: Subject; error?: string; statusCode?: number }> {
    const res = await ApiClient.put<Subject>(`/matieres/${code}`, updates);
    if (res.success && res.data) {
      return { success: true, data: res.data, statusCode: res.statusCode };
    }
    return {
      success: false,
      error: res.error || "Impossible de modifier la matière",
      statusCode: res.statusCode,
    };
  },
};
