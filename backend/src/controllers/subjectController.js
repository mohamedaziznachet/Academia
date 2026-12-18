import { subjectService } from "../services/subject.service.js";
import { authService } from "../services/auth.service.js";
import { studentService } from "../services/student.service.js";

export async function getSubjects(req, res) {
  try {
    let { departement, filiere, classe, teacherEmail, teacherName } = req.query;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      try {
        const decoded = authService.verifyToken(authHeader.slice(7));
        if (decoded.role === "Étudiant" && decoded.matricule && !classe) {
          const student = await studentService.getStudentById(decoded.matricule);
          classe = student.classe;
        } else if (decoded.role === "Enseignant" && !teacherEmail && !teacherName) {
          teacherEmail = decoded.email;
          teacherName = decoded.nom;
        }
      } catch {
        // Ignore invalid/mock tokens in local mode and fall back to query filters
      }
    }

    const subjects = await subjectService.getAllSubjects({
      departement,
      filiere,
      classe,
      teacherEmail,
      teacherName,
    });
    return res.status(200).json(subjects);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || "Erreur serveur" });
  }
}

export async function getSubjectByCode(req, res) {
  try {
    const subject = await subjectService.getSubjectByCode(req.params.code);
    return res.status(200).json(subject);
  } catch (err) {
    return res.status(err.status || 404).json({ error: err.message || "Matière introuvable" });
  }
}

export async function createSubject(req, res) {
  try {
    const subject = await subjectService.createSubject(req.body);
    return res.status(201).json(subject);
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message || "Données invalides" });
  }
}

export async function updateSubject(req, res) {
  try {
    const subject = await subjectService.updateSubject(req.params.code, req.body);
    return res.status(200).json(subject);
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message || "Impossible de mettre à jour la matière" });
  }
}
