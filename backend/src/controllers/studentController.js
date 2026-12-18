import { studentService } from "../services/student.service.js";

export async function getStudents(req, res) {
  try {
    const { onlyActive, departement, classe, filiere, search } = req.query;
    const students = await studentService.getAllStudents({
      onlyActive: onlyActive !== "false",
      departement,
      classe,
      filiere,
      search,
    });
    return res.status(200).json(students);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || "Erreur serveur" });
  }
}

export async function getStudentById(req, res) {
  try {
    const student = await studentService.getStudentById(req.params.id);
    return res.status(200).json(student);
  } catch (err) {
    return res.status(err.status || 404).json({ error: err.message || "Étudiant introuvable" });
  }
}

export async function createStudent(req, res) {
  try {
    const student = await studentService.createStudent(req.body);
    return res.status(201).json(student);
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message || "Données invalides" });
  }
}

export async function updateStudent(req, res) {
  try {
    const updated = await studentService.updateStudent(req.params.id, req.body);
    return res.status(200).json(updated);
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message || "Impossible de mettre à jour l'étudiant" });
  }
}

export async function softDeleteStudent(req, res) {
  try {
    const archived = await studentService.softDeleteStudent(req.params.id);
    return res.status(200).json({
      message: `L'étudiant ${archived.matricule} a été archivé avec succès (Soft Delete)`,
      student: archived,
    });
  } catch (err) {
    return res.status(err.status || 404).json({ error: err.message || "Étudiant introuvable" });
  }
}

export async function restoreStudent(req, res) {
  try {
    const restored = await studentService.restoreStudent(req.params.id);
    return res.status(200).json({
      message: `L'étudiant ${restored.matricule} a été réactivé avec succès`,
      student: restored,
    });
  } catch (err) {
    return res.status(err.status || 404).json({ error: err.message || "Étudiant introuvable" });
  }
}
