import { SoapClient, getElementsByLocalName, xmlElementToRecord } from "./soap.client";
import type { GradeItem } from "../types";

const ENDPOINT = "/soap/notes";
const NAMESPACE = "http://univ.edu/services/notes";

export interface FlatGradeRecord {
  studentMatricule: string;
  subjectCode: string;
  evalType: "DS" | "Examen" | "TP";
  valeur: number;
}

export const gradeService = {
  /**
   * Récupère les notes brutes depuis le backend SOAP
   */
  async getGrades(params?: { etudiantId?: string; matiereCode?: string }): Promise<FlatGradeRecord[]> {
    const res = await SoapClient.call(ENDPOINT, NAMESPACE, "GetGrades", {
      studentMatricule: params?.etudiantId,
      subjectCode: params?.matiereCode,
    });
    if (!res.ok || !res.responseEl) return [];

    return getElementsByLocalName(res.responseEl, "grades")
      .map((el) => xmlElementToRecord(el, ["valeur"]) as FlatGradeRecord)
      .filter(Boolean);
  },

  /**
   * Enregistre une note avec vérification stricte [0, 20] via SOAP
   */
  async recordGrade(
    studentMatricule: string,
    subjectCode: string,
    evalType: "DS" | "Examen" | "TP",
    valeur: number,
    enseignantEmail?: string
  ): Promise<{ success: boolean; data?: any; error?: string }> {
    if (valeur < 0 || valeur > 20) {
      return {
        success: false,
        error: "Règle de validation LMD violée : la note doit être comprise entre 0.00 et 20.00",
      };
    }

    const res = await SoapClient.call(ENDPOINT, NAMESPACE, "RecordGrade", {
      studentMatricule,
      subjectCode,
      evalType,
      valeur,
      enseignantEmail,
    });
    if (!res.ok || !res.responseEl) {
      return { success: false, error: res.error || "Échec d'enregistrement de la note" };
    }

    const parsed = xmlElementToRecord(res.responseEl);
    const gradeEl = getElementsByLocalName(res.responseEl, "grade")[0] || null;
    const grade = xmlElementToRecord(gradeEl, ["valeur"]);

    if (parsed?.success && grade) {
      return { success: true, data: grade };
    }
    return {
      success: false,
      error: parsed?.error || "Échec d'enregistrement de la note",
    };
  },

  /**
   * Calcul de la moyenne d'une matière selon la règle officielle LMD
   * - Avec TP : 70% Examen + 20% DS + 10% TP
   * - Sans TP : 80% Examen + 20% DS
   */
  computeSubjectAverage(grade: GradeItem, hasTP = true): number {
    const exam = Number(grade.exam) || 0;
    const ds = Number(grade.ds) || 0;
    const tp = grade.tp !== null ? Number(grade.tp) : 0;

    let avg = 0;
    if (hasTP && grade.tp !== null) {
      avg = 0.7 * exam + 0.2 * ds + 0.1 * tp;
    } else {
      avg = 0.8 * exam + 0.2 * ds;
    }
    return Math.round(avg * 100) / 100;
  },

  /**
   * Calcul des métriques statistiques pour une cohorte ou matière
   */
  calculateClassStats(grades: number[]): {
    average: number;
    min: number;
    max: number;
    passRate: number;
  } {
    if (!grades || grades.length === 0) {
      return { average: 0, min: 0, max: 0, passRate: 0 };
    }

    const sum = grades.reduce((acc, curr) => acc + curr, 0);
    const average = Math.round((sum / grades.length) * 100) / 100;
    const min = Math.min(...grades);
    const max = Math.max(...grades);
    const passed = grades.filter((g) => g >= 10).length;
    const passRate = Math.round((passed / grades.length) * 100);

    return { average, min, max, passRate };
  },
};
