import type { GradeItem, GradesMap, Student, Subject, DeliberationResult } from "../types";

/**
 * Computes the final grade for a subject based on whether TP is included.
 * - With TP: 70% Exam + 20% DS + 10% TP
 * - Without TP: 80% Exam + 20% DS
 */
export function computeSubjectGrade(grade: GradeItem, hasTP: boolean): number {
  if (hasTP) {
    const tpScore = grade.tp ?? 0;
    const res = grade.exam * 0.7 + grade.ds * 0.2 + tpScore * 0.1;
    return Number(res.toFixed(2));
  }
  const res = grade.exam * 0.8 + grade.ds * 0.2;
  return Number(res.toFixed(2));
}

/**
 * Calculates official LMD deliberation for a student:
 * - Subject averages and ECTS capitalisation (>= 10.00/20)
 * - Weighted general average (GPA)
 * - LMD progression status (ADMIS, ADMIS PAR RACHAT, AJOURNÉ)
 * - Academic honors (Mention)
 */
export function computeDeliberationForStudent(
  student: Student,
  subjects: Subject[],
  gradesMap: GradesMap,
): DeliberationResult {
  const studentGrades = gradesMap[student.id] || {};
  const enrolledSubjects = student.class
    ? subjects.filter(
        (sub) => !sub.classes || sub.classes.length === 0 || sub.classes.includes(student.class)
      )
    : subjects;

  let totalWeighted = 0;
  let totalCoeff = 0;
  let totalEcts = 0;

  const subjectBreakdown = enrolledSubjects.map((sub) => {
    const g = studentGrades[sub.code] || { ds: 0, tp: sub.hasTP ? 0 : null, exam: 0 };
    const avg = computeSubjectGrade(g, sub.hasTP);
    const capitalized = avg >= 10.0;
    const earnedEcts = capitalized ? sub.ects : 0;

    totalWeighted += avg * sub.coeff;
    totalCoeff += sub.coeff;
    totalEcts += earnedEcts;

    return {
      subject: sub,
      grade: g,
      average: avg,
      capitalized,
      earnedEcts,
    };
  });

  const gpa = totalCoeff > 0 ? Number((totalWeighted / totalCoeff).toFixed(2)) : 0;
  const maxEcts = enrolledSubjects.reduce((sum, s) => sum + (s.ects || 0), 0);
  const rachatThreshold = maxEcts > 0 ? Math.ceil(maxEcts * 0.75) : 45;

  let status: "ADMIS" | "ADMIS PAR RACHAT" | "AJOURNÉ";
  if (gpa >= 10.0) {
    status = "ADMIS";
  } else if (gpa >= 9.0 && totalEcts >= rachatThreshold) {
    status = "ADMIS PAR RACHAT";
  } else {
    status = "AJOURNÉ";
  }

  let mention = "Ajourné";
  if (status === "ADMIS PAR RACHAT") mention = "Passable (Rachat)";
  else if (gpa >= 16.0) mention = "Très Bien";
  else if (gpa >= 14.0) mention = "Bien";
  else if (gpa >= 12.0) mention = "Assez Bien";
  else if (gpa >= 10.0) mention = "Passable";

  return {
    student,
    subjectBreakdown,
    gpa,
    totalEcts,
    status,
    mention,
  };
}

/**
 * Calculates deliberations for an entire cohort and sorts by ranking (GPA desc)
 */
export function computeCohortDeliberations(
  students: Student[],
  subjects: Subject[],
  gradesMap: GradesMap
): DeliberationResult[] {
  const activeStudents = students.filter((s) => s.active);
  const list = activeStudents.map((st) => computeDeliberationForStudent(st, subjects, gradesMap));
  return list.sort((a, b) => b.gpa - a.gpa);
}

