import type { ReactNode } from "react";

export type IconName =
  | "grid"
  | "users"
  | "book"
  | "grades"
  | "jury"
  | "claim"
  | "report"
  | "search"
  | "bell"
  | "chevron"
  | "plus"
  | "more"
  | "edit"
  | "eye"
  | "archive"
  | "download"
  | "arrow"
  | "check"
  | "clock"
  | "alert"
  | "file"
  | "upload"
  | "logout"
  | "school"
  | "refresh"
  | "trash"
  | "filter"
  | "printer";

export interface Student {
  id: string; // Matricule, e.g. "L3-24017"
  name: string;
  firstName: string;
  lastName: string;
  initials: string;
  class: string;
  filiere: string;
  departement: string;
  email: string;
  phone?: string;
  address?: string;
  active: boolean; // Soft delete flag
  color: string;
  birthDate: string;
}

export interface Subject {
  code: string;
  name: string;
  coeff: number;
  ects: number;
  teacher: string;
  teacherEmail?: string;
  classes?: string[];
  filiere?: string;
  departement?: string;
  hasTP: boolean;
  description?: string;
  syllabus?: string[];
}

export interface GradeItem {
  ds: number;
  tp: number | null;
  exam: number;
}

export type GradesMap = Record<string, Record<string, GradeItem>>;

export interface Claim {
  id: string;
  studentId: string;
  studentName: string;
  initials: string;
  subjectCode: string;
  subjectName: string;
  evalType: "Examen" | "DS" | "TP";
  currentScore: number;
  justification: string;
  attachmentName: string;
  status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED";
  time: string;
  tone: string;
  decisionNote?: string;
  decisionDate?: string;
}

export type View =
  | "dashboard"
  | "students"
  | "teachers"
  | "catalog"
  | "grades"
  | "jury"
  | "portal"
  | "claims"
  | "registrations"
  | "reports";

export interface Teacher {
  id: string;
  nom: string;
  email: string;
  departement: string;
  grade: string;
  isActive: boolean;
}

export interface RegistrationRequest {
  requestId: string;
  role: "Étudiant" | "Enseignant";
  nom: string;
  prenom: string;
  email: string;
  classe?: string;
  filiere?: string;
  departement?: string;
  specialite?: string;
  matricule?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  decisionNote?: string;
  reviewedAt?: string | null;
  createdAt?: string;
}

export type Role = "Étudiant" | "Enseignant" | "Administration";

export interface SubjectBreakdownItem {
  subject: Subject;
  grade: GradeItem;
  average: number;
  capitalized: boolean;
  earnedEcts: number;
}

export interface DeliberationResult {
  student: Student;
  subjectBreakdown: SubjectBreakdownItem[];
  gpa: number;
  totalEcts: number;
  status: "ADMIS" | "ADMIS PAR RACHAT" | "AJOURNÉ";
  mention: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  unread: boolean;
  type: "info" | "success" | "warning" | "claim";
}
