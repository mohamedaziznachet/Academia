import { Router } from "express";
import authRoutes from "./authRoutes.js";
import studentRoutes from "./studentRoutes.js";
import subjectRoutes from "./subjectRoutes.js";
import deliberationRoutes from "./deliberationRoutes.js";
import teacherRoutes from "./teacherRoutes.js";

const apiRouter = Router();

/**
 * Routeur principal SOA (API REST /api/v1)
 * Chaque route correspond à un service métier indépendant à couplage faible :
 * - /auth          -> Service d'authentification & émission de jetons JWT (Stateless)
 * - /etudiants     -> Service de gestion des dossiers étudiants (CRUD + Soft Delete)
 * - /enseignants   -> Service de gestion du corps enseignant (CRUD)
 * - /matieres      -> Service du catalogue pédagogique (ECTS, coefficients, classes)
 * - /deliberations -> Service d'orchestration LMD (bilan étudiant & cohorte)
 *
 * Les services suivants sont exposés en SOAP/WSDL (/soap/*) :
 * - /soap/inscriptions -> Service des demandes d'inscription
 * - /soap/reclamations -> Service de contestation sur notes
 * - /soap/notes        -> Service d'évaluation et de saisie des notes
 * - /soap/deliberation -> Service formel de délibération LMD
 */
apiRouter.use("/auth", authRoutes);
apiRouter.use("/etudiants", studentRoutes);
apiRouter.use("/enseignants", teacherRoutes);
apiRouter.use("/matieres", subjectRoutes);
apiRouter.use("/deliberations", deliberationRoutes);

export default apiRouter;
