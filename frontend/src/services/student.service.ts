import { ApiClient } from "./api.client";
import type { Student } from "../types";

export const studentService = {
  /**
   * Récupère la liste des étudiants via l'API REST
   */
  async getStudents(params?: { onlyActive?: boolean; classe?: string; search?: string }): Promise<Student[]> {
    const query = new URLSearchParams();
    if (params?.onlyActive !== undefined) query.set("onlyActive", String(params.onlyActive));
    if (params?.classe && params.classe !== "all") query.set("classe", params.classe);
    if (params?.search) query.set("search", params.search);

    const res = await ApiClient.get<Student[]>(`/etudiants?${query.toString()}`);
    if (res.success && Array.isArray(res.data)) {
      return res.data;
    }
    return [];
  },

  /**
   * Crée un étudiant avec vérification d'unicité (409 Conflict)
   */
  async createStudent(student: Partial<Student>): Promise<{ success: boolean; data?: Student; error?: string }> {
    const res = await ApiClient.post<Student>("/etudiants", student);
    if (res.success && res.data) {
      return { success: true, data: res.data };
    }
    return {
      success: false,
      error: res.error || "Impossible de créer l'étudiant",
    };
  },

  /**
   * Met à jour les informations d'un étudiant
   */
  async updateStudent(
    idOrMatricule: string,
    updates: Record<string, any>
  ): Promise<{ success: boolean; data?: Student; error?: string; statusCode?: number }> {
    const res = await ApiClient.put<Student>(`/etudiants/${idOrMatricule}`, updates);
    if (res.success && res.data) {
      return { success: true, data: res.data, statusCode: res.statusCode };
    }
    return {
      success: false,
      error: res.error || "Impossible de mettre à jour l'étudiant",
      statusCode: res.statusCode,
    };
  },

  /**
   * Archivage logique (Soft Delete selon Livrable UML L2)
   */
  async softDeleteStudent(idOrMatricule: string): Promise<boolean> {
    const res = await ApiClient.delete(`/etudiants/${idOrMatricule}`);
    return res.success;
  },

  /**
   * Réactivation d'un étudiant archivé
   */
  async restoreStudent(idOrMatricule: string): Promise<boolean> {
    const res = await ApiClient.patch(`/etudiants/${idOrMatricule}/restore`);
    return res.success;
  },
};
