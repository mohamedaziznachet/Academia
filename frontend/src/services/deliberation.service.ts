import { ApiClient } from "./api.client";
import type { Student, Subject, GradeItem, DeliberationResult, SubjectBreakdownItem } from "../types";
import { gradeService } from "./grade.service";

export const deliberationService = {
  /**
   * Calcul en temps réel de la délibération LMD pour un étudiant
   */
  calculateStudentDeliberation(
    student: Student,
    subjects: Subject[],
    studentGrades: Record<string, GradeItem>
  ): DeliberationResult {
    let totalWeightedPoints = 0;
    let totalCoeffs = 0;
    let totalEcts = 0;

    const subjectBreakdown: SubjectBreakdownItem[] = subjects.map((subject) => {
      const grade = studentGrades[subject.code] ?? { ds: 0, tp: subject.hasTP ? 0 : null, exam: 0 };
      const average = gradeService.computeSubjectAverage(grade, subject.hasTP);
      const capitalized = average >= 10.0;
      const earnedEcts = capitalized ? subject.ects : 0;

      totalWeightedPoints += average * subject.coeff;
      totalCoeffs += subject.coeff;
      totalEcts += earnedEcts;

      return {
        subject,
        grade,
        average,
        capitalized,
        earnedEcts,
      };
    });

    const gpa = totalCoeffs > 0 ? Math.round((totalWeightedPoints / totalCoeffs) * 100) / 100 : 0;

    // Décision du jury LMD (Admis >= 10, Admis par rachat >= 9 avec >= 75% des ECTS)
    const maxEcts = subjects.reduce((sum, s) => sum + (s.ects || 0), 0);
    const rachatThreshold = maxEcts > 0 ? Math.ceil(maxEcts * 0.75) : 45;
    let status: DeliberationResult["status"] = "AJOURNÉ";
    if (gpa >= 10.0) {
      status = "ADMIS";
    } else if (gpa >= 9.0 && totalEcts >= rachatThreshold) {
      status = "ADMIS PAR RACHAT";
    } else {
      status = "AJOURNÉ";
    }

    // Mention LMD
    let mention = "Ajourné";
    if (status === "ADMIS PAR RACHAT") {
      mention = "Passable (Rachat)";
    } else if (gpa >= 16.0) {
      mention = "Très Bien";
    } else if (gpa >= 14.0) {
      mention = "Bien";
    } else if (gpa >= 12.0) {
      mention = "Assez Bien";
    } else if (gpa >= 10.0) {
      mention = "Passable";
    }

    return {
      student,
      subjectBreakdown,
      gpa,
      totalEcts,
      status,
      mention,
    };
  },

  /**
   * Calcul du classement de la promotion avec rangs et délibérations
   */
  calculateCohortDeliberations(
    students: Student[],
    subjects: Subject[],
    allGrades: Record<string, Record<string, GradeItem>>
  ): DeliberationResult[] {
    const activeStudents = students.filter((s) => s.active);
    const results = activeStudents.map((st) =>
      this.calculateStudentDeliberation(st, subjects, allGrades[st.id] ?? {})
    );

    // Tri décroissant selon la moyenne générale
    results.sort((a, b) => b.gpa - a.gpa);
    return results;
  },

  /**
   * Appel du service de délibération distant (REST ou SOAP Bridge)
   */
  async fetchRemoteDeliberation(matricule: string): Promise<any> {
    const res = await ApiClient.get(`/deliberations/etudiant/${matricule}`);
    return res.data;
  },
};
