import {
  studentService,
  subjectService,
  gradeService,
  claimService,
  authService,
} from "./index";
import type { Student, Subject } from "../types";

/**
 * Façade API rétrocompatible déléguant aux services modulaires
 */
export const api = {
  // 1. Authentification
  login(email: string, password: string) {
    return authService.login(email, password);
  },

  // 2. Étudiants
  getStudents(params?: { onlyActive?: boolean; classe?: string; search?: string }) {
    return studentService.getStudents(params);
  },

  createStudent(student: Partial<Student>) {
    return studentService.createStudent(student);
  },

  softDeleteStudent(id: string) {
    return studentService.softDeleteStudent(id);
  },

  restoreStudent(id: string) {
    return studentService.restoreStudent(id);
  },

  // 3. Matières
  getSubjects() {
    return subjectService.getSubjects();
  },

  createSubject(subject: Partial<Subject>) {
    return subjectService.createSubject(subject);
  },

  // 4. Notes
  getGrades(etudiantId?: string, matiereCode?: string) {
    return gradeService.getGrades({ etudiantId, matiereCode });
  },

  recordGrade(etudiantId: string, matiereCode: string, typeEpreuve: "DS" | "Examen" | "TP", valeur: number) {
    return gradeService.recordGrade(etudiantId, matiereCode, typeEpreuve, valeur);
  },

  // 5. Réclamations
  getClaims(status?: string) {
    return claimService.getClaims(status);
  },

  createClaim(claimData: {
    etudiantId: string;
    matiereCode: string;
    evalType: "DS" | "Examen" | "TP";
    justification: string;
    pieceJointe?: string;
  }) {
    return claimService.createClaim({
      studentMatricule: claimData.etudiantId,
      subjectCode: claimData.matiereCode,
      evalType: claimData.evalType,
      currentScore: 0,
      justification: claimData.justification,
      pieceJointe: claimData.pieceJointe,
    });
  },

  resolveClaim(id: string, decision: "APPROVED" | "REJECTED", decisionNote: string, rectifiedScore?: number) {
    return claimService.resolveClaim(id, decision, decisionNote, rectifiedScore);
  },
};
