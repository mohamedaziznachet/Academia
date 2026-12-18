import { teacherService } from "../services/teacher.service.js";

export async function getTeachers(req, res) {
  try {
    const { departement, search, onlyActive } = req.query;
    const teachers = await teacherService.getAllTeachers({
      departement,
      search,
      onlyActive: onlyActive === "true",
    });
    return res.status(200).json(teachers);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || "Erreur serveur" });
  }
}

export async function createTeacher(req, res) {
  try {
    const teacher = await teacherService.createTeacher(req.body);
    return res.status(201).json(teacher);
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message || "Données invalides" });
  }
}

export async function updateTeacher(req, res) {
  try {
    const updated = await teacherService.updateTeacher(req.params.id, req.body);
    return res.status(200).json(updated);
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message || "Impossible de modifier l'enseignant" });
  }
}

export async function toggleTeacherActive(req, res) {
  try {
    const updated = await teacherService.toggleActive(req.params.id);
    return res.status(200).json(updated);
  } catch (err) {
    return res.status(err.status || 404).json({ error: err.message || "Enseignant introuvable" });
  }
}

export async function deleteTeacher(req, res) {
  try {
    const deleted = await teacherService.deleteTeacher(req.params.id);
    return res.status(200).json({ message: `Enseignant ${deleted.nom} supprimé`, teacher: deleted });
  } catch (err) {
    return res.status(err.status || 404).json({ error: err.message || "Enseignant introuvable" });
  }
}
