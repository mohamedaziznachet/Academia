import { ApiClient } from "./api.client";
import type { Teacher } from "../types";

export const teacherService = {
  async getTeachers(params?: { departement?: string; search?: string; onlyActive?: boolean }): Promise<Teacher[]> {
    const query = new URLSearchParams();
    if (params?.departement && params.departement !== "all") query.set("departement", params.departement);
    if (params?.search) query.set("search", params.search);
    if (params?.onlyActive) query.set("onlyActive", "true");

    const qs = query.toString();
    const res = await ApiClient.get<Teacher[]>(`/enseignants${qs ? `?${qs}` : ""}`);
    if (res.success && Array.isArray(res.data)) {
      return res.data;
    }
    return [];
  },

  async createTeacher(payload: {
    nom: string;
    email: string;
    password?: string;
    departement?: string;
    grade?: string;
  }): Promise<{ success: boolean; data?: Teacher; error?: string }> {
    const res = await ApiClient.post<Teacher>("/enseignants", payload);
    if (res.success && res.data) {
      return { success: true, data: res.data };
    }
    return { success: false, error: res.error || "Impossible d'ajouter l'enseignant" };
  },

  async updateTeacher(
    id: string,
    updates: Partial<Teacher> & { password?: string }
  ): Promise<{ success: boolean; data?: Teacher; error?: string }> {
    const res = await ApiClient.put<Teacher>(`/enseignants/${id}`, updates);
    if (res.success && res.data) {
      return { success: true, data: res.data };
    }
    return { success: false, error: res.error || "Impossible de modifier l'enseignant" };
  },

  async toggleActive(id: string): Promise<{ success: boolean; data?: Teacher; error?: string }> {
    const res = await ApiClient.patch<Teacher>(`/enseignants/${id}/toggle`);
    if (res.success && res.data) {
      return { success: true, data: res.data };
    }
    return { success: false, error: res.error || "Impossible de changer le statut" };
  },

  async deleteTeacher(id: string): Promise<{ success: boolean; error?: string }> {
    const res = await ApiClient.delete(`/enseignants/${id}`);
    if (res.success) {
      return { success: true };
    }
    return { success: false, error: res.error || "Impossible de supprimer l'enseignant" };
  },
};
