import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import type {
  Student,
  Subject,
  GradesMap,
  Claim,
  RegistrationRequest,
  Teacher,
  Role,
  View,
  AppNotification,
} from "../types";
import {
  studentService,
  subjectService,
  gradeService,
  claimService,
  registrationService,
  teacherService,
  databaseService,
  authService,
  type UserSession,
} from "../services";

const EMPTY_STUDENT: Student = {
  id: "",
  name: "",
  firstName: "",
  lastName: "",
  initials: "",
  class: "",
  filiere: "",
  departement: "",
  email: "",
  active: true,
  color: "blue",
  birthDate: "",
};

interface AppContextType {
  theme: "light" | "dark";
  toggleTheme: () => void;
  loggedIn: boolean;
  role: Role;
  view: View;
  students: Student[];
  teachers: Teacher[];
  subjects: Subject[];
  grades: GradesMap;
  claims: Claim[];
  registrationRequests: RegistrationRequest[];
  notifications: AppNotification[];
  toastMessage: string | null;
  isDbConnected: boolean;
  isLoading: boolean;

  studentDrawer: boolean;
  subjectModal: boolean;
  claimModal: boolean;
  claimPreselectedSubject: string | undefined;
  transcriptStudentId: string | null;
  selectedStudentForDetailId: string | null;
  selectedSubjectForDetailCode: string | null;
  selectedPortalStudentId: string;
  isCommandPaletteOpen: boolean;

  portalStudent: Student;
  transcriptStudent: Student;
  selectedStudentForDetail: Student | null;
  selectedSubjectForDetail: Subject | null;
  pendingClaimsCount: number;
  pendingRegistrationsCount: number;
  unreadNotificationsCount: number;

  currentUser: UserSession;
  login: (
    email: string,
    password: string,
    explicitRole?: Role
  ) => Promise<{ success: boolean; error?: string }>;
  signupStudent: (payload: {
    nom: string;
    prenom: string;
    email: string;
    password: string;
    classe: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  setLoggedIn: (b: boolean) => void;
  setRole: (r: Role) => void;
  setView: (v: View) => void;
  enterWorkspace: (r: Role) => void;
  showToast: (msg: string) => void;
  refreshData: () => Promise<void>;

  toggleActiveStudent: (id: string) => Promise<void>;
  addStudent: (st: Student) => Promise<void>;
  updateStudentDetails: (st: Student) => void;
  addSubject: (sub: Subject) => Promise<void>;
  updateSubjectDetails: (sub: Subject) => void;
  updateGrade: (
    studentId: string,
    subjectCode: string,
    field: "ds" | "tp" | "exam",
    value: number
  ) => Promise<void>;
  addClaim: (cl: Claim) => Promise<boolean>;
  resolveClaim: (
    claimId: string,
    action: "accept" | "reject" | "review",
    newScore?: number,
    justification?: string
  ) => Promise<void>;
  resolveRegistration: (
    requestId: string,
    status: "APPROVED" | "REJECTED",
    decisionNote?: string
  ) => Promise<void>;
  addTeacher: (payload: {
    nom: string;
    email: string;
    password?: string;
    departement?: string;
    grade?: string;
  }) => Promise<boolean>;
  updateTeacher: (id: string, updates: Partial<Teacher> & { password?: string }) => Promise<boolean>;
  toggleActiveTeacher: (id: string) => Promise<void>;
  deleteTeacher: (id: string) => Promise<void>;

  setStudentDrawer: (b: boolean) => void;
  setSubjectModal: (b: boolean) => void;
  openClaimModal: (subCode?: string) => void;
  closeClaimModal: () => void;
  openTranscript: (studentId?: string) => void;
  closeTranscript: () => void;
  openStudentDetail: (id: string) => void;
  closeStudentDetail: () => void;
  openSubjectDetail: (code: string) => void;
  closeSubjectDetail: () => void;
  setSelectedPortalStudentId: (id: string) => void;
  toggleCommandPalette: (open?: boolean) => void;
  markNotificationsAsRead: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  // Thème Light / Dark
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem("academia_theme");
    return saved === "dark" ? "dark" : "light";
  });

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      localStorage.setItem("academia_theme", next);
      return next;
    });
  };

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  const [currentUser, setCurrentUser] = useState<UserSession>(() => authService.getCurrentUser());
  const [loggedIn, setLoggedInState] = useState<boolean>(() => {
    return authService.isAuthenticated() && localStorage.getItem("academia_logged_in") !== "false";
  });
  const [role, setRole] = useState<Role>(() => {
    const saved = authService.getCurrentUser();
    return saved?.role || "Administration";
  });
  const [view, setViewInternal] = useState<View>(() => {
    const saved = authService.getCurrentUser();
    return saved?.role === "Étudiant" ? "portal" : "dashboard";
  });

  const setView = (newView: View) => {
    if (
      role === "Étudiant" &&
      newView !== "portal" &&
      newView !== "claims" &&
      newView !== "catalog"
    ) {
      setViewInternal("portal");
      return;
    }
    if (
      role === "Enseignant" &&
      (newView === "jury" || newView === "reports" || newView === "portal")
    ) {
      setViewInternal("dashboard");
      return;
    }
    if (role === "Administration" && newView === "portal") {
      setViewInternal("dashboard");
      return;
    }
    setViewInternal(newView);
  };

  const setLoggedIn = (b: boolean) => {
    localStorage.setItem("academia_logged_in", b ? "true" : "false");
    setLoggedInState(b);
  };

  // Données dynamiques chargées depuis le backend
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [grades, setGrades] = useState<GradesMap>({});
  const [claims, setClaims] = useState<Claim[]>([]);
  const [registrationRequests, setRegistrationRequests] = useState<RegistrationRequest[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const [isDbConnected, setIsDbConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Modales & Navigation
  const [studentDrawer, setStudentDrawer] = useState(false);
  const [subjectModal, setSubjectModal] = useState(false);
  const [claimModal, setClaimModal] = useState(false);
  const [claimPreselectedSubject, setClaimPreselectedSubject] = useState<string | undefined>();
  const [transcriptStudentId, setTranscriptStudentId] = useState<string | null>(null);
  const [selectedStudentForDetailId, setSelectedStudentForDetailId] = useState<string | null>(null);
  const [selectedSubjectForDetailCode, setSelectedSubjectForDetailCode] = useState<string | null>(null);
  const [selectedPortalStudentId, setSelectedPortalStudentId] = useState<string>("24-INF-001");
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 4000);
  };

  /**
   * Chargement des données réelles depuis le backend MongoDB
   */
  const refreshData = async (overrideRole?: Role) => {
    setIsLoading(true);
    try {
      const effectiveRole = overrideRole || authService.getCurrentUser().role || role;
      const status = await databaseService.checkConnection();
      setIsDbConnected(status.isMongoConnected);

      if (status.isBackendConnected) {
        // 1. Étudiants
        const dbStudents = await studentService.getStudents({ onlyActive: false });
        const colors = ["blue", "amber", "violet", "emerald", "rose", "cyan", "indigo"];
        const mappedStudents: Student[] = dbStudents.map((st: any, idx) => {
          const prenom = st.prenom || st.firstName || "";
          const nom = st.nom || st.lastName || "";
          return {
            id: st.matricule || st.id,
            name: `${prenom} ${nom}`.trim() || st.name,
            firstName: prenom,
            lastName: nom,
            initials: `${prenom[0] || ""}${nom[0] || ""}`.toUpperCase(),
            class: st.classe || st.class || "L2-ISI-IOT",
            filiere: st.filiere || "Informatique",
            departement: st.departement || "Département Informatique",
            email: st.email,
            phone: st.phone || "+216 71 888 000",
            address: st.address || "Tunis, Tunisie",
            active: st.is_active !== false && st.active !== false,
            color: colors[idx % colors.length],
            birthDate: st.dateNaissance
              ? new Date(st.dateNaissance).toISOString().split("T")[0]
              : "2003-01-01",
          };
        });
        setStudents(mappedStudents);

        // 2. Matières
        const dbSubjects = await subjectService.getSubjects();
        const mappedSubjects: Subject[] = dbSubjects.map((sub: any) => ({
          code: sub.code,
          name: sub.intitule || sub.name,
          coeff: sub.coefficient || sub.coeff || 2.0,
          ects: sub.ects || 5,
          teacher: sub.enseignantResponsable || sub.teacher || "Enseignant",
          teacherEmail: sub.enseignantEmail || "",
          classes: Array.isArray(sub.classes) ? sub.classes : [],
          filiere: sub.filiere || "Informatique",
          departement: sub.departement || "Département Informatique",
          hasTP: sub.hasTP !== false,
          description: sub.description || "",
          syllabus: sub.syllabus || [
            `Module d'enseignement académique ${sub.code}`,
            "Évaluations formatives (DS), pratiques (TP) et sommatives (Examen)",
          ],
        }));
        setSubjects(mappedSubjects);

        // 3. Notes
        const rawGrades = await gradeService.getGrades();
        const newGradesMap: GradesMap = {};
        rawGrades.forEach((g: any) => {
          const sMat = g.studentMatricule;
          const subCode = g.subjectCode;
          if (!newGradesMap[sMat]) newGradesMap[sMat] = {};
          if (!newGradesMap[sMat][subCode]) {
            newGradesMap[sMat][subCode] = { ds: 0, tp: null, exam: 0 };
          }
          if (g.evalType === "DS") newGradesMap[sMat][subCode].ds = g.valeur;
          if (g.evalType === "TP") newGradesMap[sMat][subCode].tp = g.valeur;
          if (g.evalType === "Examen") newGradesMap[sMat][subCode].exam = g.valeur;
        });
        setGrades(newGradesMap);

        // 4. Réclamations
        const dbClaims = await claimService.getClaims();
        const mappedClaims: Claim[] = dbClaims.map((cl: any) => {
          const nameParts = (cl.studentName || "").split(" ");
          const initials = `${nameParts[0]?.[0] || ""}${nameParts[1]?.[0] || ""}`.toUpperCase();
          const matchedSubject = mappedSubjects.find((s) => s.code === cl.subjectCode);
          return {
            id: cl.claimId || cl._id || cl.id,
            studentId: cl.studentMatricule || cl.studentId,
            studentName: cl.studentName,
            initials: initials || "ET",
            subjectCode: cl.subjectCode,
            subjectName: matchedSubject?.name || cl.subjectCode,
            evalType: cl.evalType,
            currentScore: cl.currentScore,
            justification: cl.justification,
            attachmentName: cl.pieceJointe || cl.attachmentName || "copie.pdf",
            status: cl.status,
            time: cl.createdAt ? new Date(cl.createdAt).toLocaleDateString("fr-FR") : "Récemment",
            tone: cl.status === "APPROVED" ? "green" : cl.status === "REJECTED" ? "red" : "amber",
            decisionNote: cl.decisionNote,
          };
        });
        setClaims(mappedClaims);

        // 5 & 6. Demandes d'inscription & Enseignants (Administration uniquement)
        if (effectiveRole === "Administration") {
          const [dbRegistrations, dbTeachers] = await Promise.all([
            registrationService.getRequests(),
            teacherService.getTeachers(),
          ]);
          setRegistrationRequests(dbRegistrations);
          setTeachers(dbTeachers);
        } else {
          setRegistrationRequests([]);
          setTeachers([]);
        }
      }
    } catch (err) {
      console.warn("Erreur de synchronisation backend:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (loggedIn) {
      refreshData();
    }
  }, [loggedIn]);

  /**
   * Archivage / Restauration logique (Soft Delete)
   */
  const toggleActiveStudent = async (id: string) => {
    const student = students.find((s) => s.id === id);
    if (!student) return;

    const nextActive = !student.active;
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, active: nextActive } : s))
    );

    showToast(
      nextActive
        ? `Dossier de ${student.name} restauré.`
        : `Dossier de ${student.name} archivé (Soft Delete).`
    );

    try {
      if (nextActive) {
        await studentService.restoreStudent(id);
      } else {
        await studentService.softDeleteStudent(id);
      }
    } catch {
      // Optimistic update maintained
    }
  };

  /**
   * Création d'étudiant avec persistance backend
   */
  const addStudent = async (newStudent: Student) => {
    const res = await studentService.createStudent({
      matricule: newStudent.id,
      nom: newStudent.lastName,
      prenom: newStudent.firstName,
      email: newStudent.email,
      classe: newStudent.class,
      filiere: newStudent.filiere,
      departement: newStudent.departement,
      dateNaissance: newStudent.birthDate ? new Date(newStudent.birthDate) : new Date("2003-01-01"),
    } as any);

    if (!res.success && res.error && !res.error.includes("joindre le serveur")) {
      showToast(`Erreur : ${res.error}`);
      return;
    }

    setStudents((prev) => [newStudent, ...prev]);
    setStudentDrawer(false);
    showToast(`Étudiant ${newStudent.name} (${newStudent.id}) créé avec succès !`);
  };

  const updateStudentDetails = async (updatedStudent: Student) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === updatedStudent.id ? updatedStudent : s))
    );
    const res = await studentService.updateStudent(updatedStudent.id, {
      nom: updatedStudent.lastName,
      prenom: updatedStudent.firstName,
      email: updatedStudent.email,
      classe: updatedStudent.class,
      filiere: updatedStudent.filiere,
      departement: updatedStudent.departement,
    });
    if (!res.success && res.statusCode !== 0) {
      showToast(`Erreur mise à jour : ${res.error}`);
      return;
    }
    showToast(`Dossier de ${updatedStudent.name} mis à jour avec succès.`);
  };

  /**
   * Ajout de matière au catalogue
   */
  const addSubject = async (newSubject: Subject) => {
    const res = await subjectService.createSubject({
      code: newSubject.code,
      intitule: newSubject.name,
      coefficient: newSubject.coeff,
      ects: newSubject.ects,
      enseignantResponsable: newSubject.teacher,
      enseignantEmail: newSubject.teacherEmail,
      classes: newSubject.classes,
      filiere: newSubject.filiere,
      departement: newSubject.departement,
      hasTP: newSubject.hasTP,
      description: newSubject.description,
    });

    if (!res.success && res.statusCode !== 0) {
      showToast(`Erreur : ${res.error}`);
      return;
    }

    setSubjects((prev) => [...prev, newSubject]);
    setSubjectModal(false);
    showToast(`Matière ${newSubject.code} (${newSubject.name}) ajoutée au catalogue !`);
  };

  const updateSubjectDetails = async (updatedSubject: Subject) => {
    setSubjects((prev) =>
      prev.map((s) => (s.code === updatedSubject.code ? updatedSubject : s))
    );
    const res = await subjectService.updateSubject(updatedSubject.code, {
      intitule: updatedSubject.name,
      coefficient: updatedSubject.coeff,
      ects: updatedSubject.ects,
      enseignantResponsable: updatedSubject.teacher,
      enseignantEmail: updatedSubject.teacherEmail,
      hasTP: updatedSubject.hasTP,
      description: updatedSubject.description,
    });
    if (!res.success && res.statusCode !== 0) {
      showToast(`Erreur mise à jour : ${res.error}`);
      return;
    }
    showToast(`Matière ${updatedSubject.code} modifiée avec succès.`);
  };

  /**
   * Saisie / modification de note avec persistance MongoDB
   */
  const updateGrade = async (
    studentId: string,
    subjectCode: string,
    field: "ds" | "tp" | "exam",
    value: number
  ) => {
    setGrades((prev) => {
      const studentMap = prev[studentId] || {};
      const currentGrade = studentMap[subjectCode] || { ds: 0, tp: null, exam: 0 };
      return {
        ...prev,
        [studentId]: {
          ...studentMap,
          [subjectCode]: {
            ...currentGrade,
            [field]: value,
          },
        },
      };
    });

    if (isNaN(value) || value < 0 || value > 20) {
      return;
    }

    const evalTypeMap: Record<string, "DS" | "TP" | "Examen"> = {
      ds: "DS",
      tp: "TP",
      exam: "Examen",
    };

    const res = await gradeService.recordGrade(
      studentId,
      subjectCode,
      evalTypeMap[field],
      value,
      currentUser?.email || "enseignant@academia.tn"
    );
    if (!res.success && res.error && !res.error.includes("joindre le serveur")) {
      showToast(`Erreur note : ${res.error}`);
    }
  };

  /**
   * Déposer une contestation / réclamation
   */
  const addClaim = async (newClaim: Claim): Promise<boolean> => {
    const res = await claimService.createClaim({
      claimId: newClaim.id,
      studentMatricule: newClaim.studentId,
      studentName: newClaim.studentName,
      subjectCode: newClaim.subjectCode,
      evalType: newClaim.evalType,
      currentScore: newClaim.currentScore,
      justification: newClaim.justification,
      pieceJointe: newClaim.attachmentName,
    });

    if (!res.success && res.statusCode !== 0) {
      showToast(`Erreur : ${res.error}`);
      return false;
    }

    const syncedClaim: Claim = {
      ...newClaim,
      id: res.data?.claimId || newClaim.id,
    };

    setClaims((prev) => [syncedClaim, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: "Nouvelle réclamation déposée",
        message: `${syncedClaim.studentName} conteste sa note de ${syncedClaim.subjectCode}.`,
        time: "À l'instant",
        unread: true,
        type: "claim",
      },
      ...prev,
    ]);
    setClaimModal(false);
    showToast(`Réclamation ${syncedClaim.id} enregistrée.`);
    return true;
  };

  /**
   * Résoudre une réclamation (Approuvée / Rejetée) avec mise à jour automatique de la note
   */
  const resolveClaim = async (
    claimId: string,
    action: "accept" | "reject" | "review",
    newScore?: number,
    justification?: string
  ) => {
    const claim = claims.find((c) => c.id === claimId);
    if (!claim) return;

    if (action === "accept" && newScore !== undefined && (isNaN(newScore) || newScore < 0 || newScore > 20)) {
      showToast("Erreur : la note rectifiée doit être comprise entre 0.00 et 20.00.");
      return;
    }

    const nextStatus =
      action === "accept" ? "APPROVED" : action === "reject" ? "REJECTED" : "UNDER_REVIEW";
    const decisionNote =
      justification ||
      (action === "accept"
        ? "Contestation validée par la commission"
        : action === "reject"
          ? "Réclamation rejetée après examen"
          : `Dossier pris en charge par ${currentUser?.nom || "l'enseignant"}`);

    const res = await claimService.resolveClaim(
      claimId,
      nextStatus,
      decisionNote,
      newScore
    );

    if (!res.success && res.error && !res.error.includes("joindre le serveur")) {
      showToast(`Erreur traitement réclamation : ${res.error}`);
      return;
    }

    setClaims((prev) =>
      prev.map((c) =>
        c.id === claimId
          ? {
              ...c,
              status: nextStatus,
              tone: action === "accept" ? "green" : action === "reject" ? "red" : "amber",
              decisionNote,
              decisionDate: new Date().toLocaleDateString("fr-FR"),
            }
          : c
      )
    );

    // Si acceptée et note fournie, mise à jour de la note dans le state local (le backend l'a déjà persistée)
    if (action === "accept" && newScore !== undefined) {
      const fieldMap: Record<string, "ds" | "tp" | "exam"> = {
        DS: "ds",
        TP: "tp",
        Examen: "exam",
      };
      const field = fieldMap[claim.evalType];
      if (field) {
        setGrades((prev) => {
          const studentMap = prev[claim.studentId] || {};
          const currentGrade = studentMap[claim.subjectCode] || { ds: 0, tp: null, exam: 0 };
          return {
            ...prev,
            [claim.studentId]: {
              ...studentMap,
              [claim.subjectCode]: {
                ...currentGrade,
                [field]: newScore,
              },
            },
          };
        });
      }
    }

    showToast(
      action === "accept"
        ? `Réclamation approuvée ! Note rectifiée à ${newScore}/20 · Recalcul LMD effectué.`
        : action === "reject"
          ? `Réclamation rejetée avec motif transmis à l'étudiant.`
          : `Réclamation passée en cours d'instruction.`
    );
  };

  /**
   * Validation ou rejet d'une demande d'inscription (Administration)
   */
  const resolveRegistration = async (
    requestId: string,
    status: "APPROVED" | "REJECTED",
    decisionNote?: string
  ) => {
    const res = await registrationService.resolveRequest(requestId, status, decisionNote);
    if (!res.success || !res.data) {
      showToast(`Erreur : ${res.error || "Impossible de traiter la demande"}`);
      return;
    }

    setRegistrationRequests((prev) =>
      prev.map((r) => (r.requestId === requestId ? res.data! : r))
    );

    if (status === "APPROVED") {
      await refreshData();
      showToast(`Inscription approuvée : compte créé pour ${res.data.prenom} ${res.data.nom}.`);
    } else {
      showToast(`Demande ${requestId} rejetée.`);
    }
  };

  /**
   * Gestion des enseignants (Administration)
   */
  const addTeacher = async (payload: {
    nom: string;
    email: string;
    password?: string;
    departement?: string;
    grade?: string;
  }): Promise<boolean> => {
    const res = await teacherService.createTeacher(payload);
    if (!res.success || !res.data) {
      showToast(`Erreur : ${res.error || "Impossible d'ajouter l'enseignant"}`);
      return false;
    }
    setTeachers((prev) => [...prev, res.data!].sort((a, b) => a.nom.localeCompare(b.nom)));
    showToast(`Enseignant ${res.data.nom} ajouté avec succès.`);
    return true;
  };

  const updateTeacher = async (
    id: string,
    updates: Partial<Teacher> & { password?: string }
  ): Promise<boolean> => {
    const res = await teacherService.updateTeacher(id, updates);
    if (!res.success || !res.data) {
      showToast(`Erreur : ${res.error || "Impossible de modifier l'enseignant"}`);
      return false;
    }
    setTeachers((prev) => prev.map((t) => (t.id === id ? res.data! : t)));
    await refreshData();
    showToast(`Fiche de ${res.data.nom} mise à jour.`);
    return true;
  };

  const toggleActiveTeacher = async (id: string) => {
    const res = await teacherService.toggleActive(id);
    if (!res.success || !res.data) {
      showToast(`Erreur : ${res.error || "Impossible de modifier le statut"}`);
      return;
    }
    setTeachers((prev) => prev.map((t) => (t.id === id ? res.data! : t)));
    showToast(
      res.data.isActive
        ? `Compte de ${res.data.nom} réactivé.`
        : `Compte de ${res.data.nom} archivé.`
    );
  };

  const deleteTeacher = async (id: string) => {
    const target = teachers.find((t) => t.id === id);
    const res = await teacherService.deleteTeacher(id);
    if (!res.success) {
      showToast(`Erreur : ${res.error || "Impossible de supprimer l'enseignant"}`);
      return;
    }
    setTeachers((prev) => prev.filter((t) => t.id !== id));
    showToast(`Enseignant ${target?.nom || ""} supprimé définitivement.`);
  };

  const openClaimModal = (subCode?: string) => {
    setClaimPreselectedSubject(subCode);
    setClaimModal(true);
  };
  const closeClaimModal = () => {
    setClaimModal(false);
    setClaimPreselectedSubject(undefined);
  };

  const openTranscript = (studentId?: string) => {
    setTranscriptStudentId(studentId || selectedPortalStudentId);
  };
  const closeTranscript = () => setTranscriptStudentId(null);

  const openStudentDetail = (id: string) => setSelectedStudentForDetailId(id);
  const closeStudentDetail = () => setSelectedStudentForDetailId(null);

  const openSubjectDetail = (code: string) => setSelectedSubjectForDetailCode(code);
  const closeSubjectDetail = () => setSelectedSubjectForDetailCode(null);

  const toggleCommandPalette = (open?: boolean) => {
    setIsCommandPaletteOpen((current) => (open !== undefined ? open : !current));
  };

  const markNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const enterWorkspace = (newRole: Role) => {
    setRole(newRole);
    setLoggedIn(true);
    if (newRole === "Étudiant") {
      setViewInternal("portal");
    } else {
      setViewInternal("dashboard");
    }
    showToast(`Bascule vers le profil : ${newRole}`);
  };

  const login = async (
    email: string,
    password: string,
    explicitRole?: Role
  ): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const res = await authService.login(email, password);
      if (res.success && res.user) {
        const userRole = res.user.role || explicitRole || "Administration";
        setCurrentUser(res.user);
        setRole(userRole);
        setLoggedIn(true);

        if (res.user.matricule) {
          setSelectedPortalStudentId(res.user.matricule);
        }

        if (userRole === "Étudiant") {
          setViewInternal("portal");
        } else {
          setViewInternal("dashboard");
        }

        await refreshData(userRole);
        showToast(`Connecté : Bienvenue ${res.user.nom}`);
        return { success: true };
      }
      return {
        success: false,
        error: res.error || "Email ou mot de passe incorrect",
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || "Erreur lors de l'authentification",
      };
    } finally {
      setIsLoading(false);
    }
  };

  const signupStudent = async (payload: {
    nom: string;
    prenom: string;
    email: string;
    password: string;
    classe: string;
  }): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const res = await authService.signupStudent(payload);
      if (res.success && res.user) {
        setCurrentUser(res.user);
        setRole("Étudiant");
        setLoggedIn(true);
        if (res.user.matricule) {
          setSelectedPortalStudentId(res.user.matricule);
        }
        setViewInternal("portal");
        await refreshData();
        showToast(`Compte créé ! Bienvenue ${res.user.nom}`);
        return { success: true };
      }
      return {
        success: false,
        error: res.error || "Impossible de créer le compte étudiant",
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || "Erreur lors de l'inscription",
      };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    authService.logout();
    setLoggedIn(false);
    setStudents([]);
    setTeachers([]);
    setSubjects([]);
    setGrades({});
    setClaims([]);
    setRegistrationRequests([]);
    setNotifications([]);
    showToast("Déconnexion réussie");
  };

  const portalStudent = useMemo(() => {
    return (
      students.find((s) => s.id === selectedPortalStudentId) ||
      students[0] ||
      EMPTY_STUDENT
    );
  }, [students, selectedPortalStudentId]);

  const scopedSubjects = useMemo(() => {
    if (role === "Étudiant") {
      if (!portalStudent.class) return subjects;
      return subjects.filter(
        (sub) => !sub.classes || sub.classes.length === 0 || sub.classes.includes(portalStudent.class)
      );
    }
    if (role === "Enseignant") {
      const email = (currentUser?.email || "").toLowerCase();
      const nom = (currentUser?.nom || "").toLowerCase();
      return subjects.filter((sub) => {
        const matchEmail = email && sub.teacherEmail && sub.teacherEmail.toLowerCase() === email;
        const matchName = nom && sub.teacher && sub.teacher.toLowerCase() === nom;
        return Boolean(matchEmail || matchName);
      });
    }
    return subjects;
  }, [subjects, role, portalStudent.class, currentUser?.email, currentUser?.nom]);

  const transcriptStudent = useMemo(() => {
    return (
      students.find((s) => s.id === transcriptStudentId) ||
      portalStudent
    );
  }, [students, transcriptStudentId, portalStudent]);

  const selectedStudentForDetail = useMemo(() => {
    if (!selectedStudentForDetailId) return null;
    return students.find((s) => s.id === selectedStudentForDetailId) || null;
  }, [students, selectedStudentForDetailId]);

  const selectedSubjectForDetail = useMemo(() => {
    if (!selectedSubjectForDetailCode) return null;
    return subjects.find((s) => s.code === selectedSubjectForDetailCode) || null;
  }, [subjects, selectedSubjectForDetailCode]);

  const pendingClaimsCount = useMemo(() => {
    const isOpen = (s: Claim["status"]) => s === "PENDING" || s === "UNDER_REVIEW";
    if (role === "Étudiant") {
      return claims.filter((c) => c.studentId === portalStudent.id && isOpen(c.status)).length;
    }
    if (role === "Enseignant") {
      const taughtCodes = new Set(scopedSubjects.map((s) => s.code));
      return claims.filter((c) => taughtCodes.has(c.subjectCode) && isOpen(c.status)).length;
    }
    return claims.filter((c) => isOpen(c.status)).length;
  }, [claims, role, portalStudent.id, scopedSubjects]);

  const pendingRegistrationsCount = useMemo(() => {
    return registrationRequests.filter((r) => r.status === "PENDING").length;
  }, [registrationRequests]);

  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter((n) => n.unread).length;
  }, [notifications]);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        loggedIn,
        currentUser,
        login,
        signupStudent,
        logout,
        role,
        view,
        students,
        teachers,
        subjects: scopedSubjects,
        grades,
        claims,
        registrationRequests,
        notifications,
        toastMessage,
        isDbConnected,
        isLoading,

        studentDrawer,
        subjectModal,
        claimModal,
        claimPreselectedSubject,
        transcriptStudentId,
        selectedStudentForDetailId,
        selectedSubjectForDetailCode,
        selectedPortalStudentId,
        isCommandPaletteOpen,

        portalStudent,
        transcriptStudent,
        selectedStudentForDetail,
        selectedSubjectForDetail,
        pendingClaimsCount,
        pendingRegistrationsCount,
        unreadNotificationsCount,

        setLoggedIn,
        setRole,
        setView,
        enterWorkspace,
        showToast,
        refreshData,

        toggleActiveStudent,
        addStudent,
        updateStudentDetails,
        addSubject,
        updateSubjectDetails,
        updateGrade,
        addClaim,
        resolveClaim,
        resolveRegistration,
        addTeacher,
        updateTeacher,
        toggleActiveTeacher,
        deleteTeacher,

        setStudentDrawer,
        setSubjectModal,
        openClaimModal,
        closeClaimModal,
        openTranscript,
        closeTranscript,
        openStudentDetail,
        closeStudentDetail,
        openSubjectDetail,
        closeSubjectDetail,
        setSelectedPortalStudentId,
        toggleCommandPalette,
        markNotificationsAsRead,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
