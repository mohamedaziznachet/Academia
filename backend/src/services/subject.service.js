import { Subject } from "../models/Subject.js";
import { requireDb } from "../config/db.js";

/**
 * SERVICE SOA : Catalogue Pédagogique (Matières & ECTS)
 * Responsabilité unique : gérer les unités d'enseignement (coefficients, crédits ECTS, TP)
 * et assurer le filtrage par département, filière, classe (étudiant) ou enseignant.
 */
export const subjectService = {
  /**
   * Récupère le catalogue pédagogique depuis MongoDB avec filtres optionnels
   */
  async getAllSubjects({ departement, filiere, classe, teacherEmail, teacherName } = {}) {
    requireDb();
    const subjects = await Subject.find().sort({ code: 1 });

    return subjects.filter((sub) => {
      if (departement && departement !== "all" && sub.departement !== departement) {
        return false;
      }
      if (filiere && filiere !== "all" && sub.filiere !== filiere) {
        return false;
      }
      if (classe && Array.isArray(sub.classes) && sub.classes.length > 0 && !sub.classes.includes(classe)) {
        return false;
      }
      if (teacherEmail || teacherName) {
        const matchEmail =
          teacherEmail &&
          sub.enseignantEmail &&
          sub.enseignantEmail.toLowerCase() === teacherEmail.toLowerCase();
        const matchName =
          teacherName &&
          sub.enseignantResponsable &&
          sub.enseignantResponsable.toLowerCase() === teacherName.toLowerCase();
        if (!matchEmail && !matchName) return false;
      }
      return true;
    });
  },

  /**
   * Récupère une matière par son code depuis MongoDB
   */
  async getSubjectByCode(code) {
    requireDb();
    const cleanCode = code.trim().toUpperCase();
    const sub = await Subject.findOne({ code: cleanCode });
    if (!sub) throw { status: 404, message: `Matière introuvable avec le code : ${cleanCode}` };
    return sub;
  },

  /**
   * Ajoute une nouvelle matière au catalogue dans MongoDB
   */
  async createSubject(subjectData) {
    const {
      code,
      intitule,
      coefficient,
      ects,
      enseignantResponsable,
      enseignantEmail,
      classes,
      filiere,
      departement,
      hasTP,
      semestre,
      description,
    } = subjectData;

    if (!code || !intitule || coefficient === undefined || ects === undefined || !enseignantResponsable) {
      throw {
        status: 400,
        message: "Champs requis : code, intitulé, coefficient, ects et enseignant responsable",
      };
    }

    requireDb();
    const cleanCode = code.trim().toUpperCase();
    const existing = await Subject.findOne({ code: cleanCode });
    if (existing) {
      throw { status: 409, message: `Une matière portant le code ${cleanCode} existe déjà` };
    }

    const resolvedDepartement =
      departement ||
      (Array.isArray(classes) && classes.includes("L2-ISI-IOT") && !classes.includes("L2-GLSI")
        ? "Département Systèmes Embarqués & IoT"
        : "Département Informatique");

    return Subject.create({
      code: cleanCode,
      intitule: intitule.trim(),
      coefficient: Number(coefficient),
      ects: Number(ects),
      enseignantResponsable: enseignantResponsable.trim(),
      enseignantEmail: enseignantEmail ? String(enseignantEmail).trim().toLowerCase() : "",
      classes: Array.isArray(classes) ? classes : [],
      filiere: filiere || "Informatique",
      departement: resolvedDepartement,
      hasTP: Boolean(hasTP),
      semestre: semestre || 1,
      description: description || "",
    });
  },

  /**
   * Met à jour une matière existante dans MongoDB
   */
  async updateSubject(code, updates) {
    requireDb();
    const cleanCode = code.trim().toUpperCase();
    const allowed = {};
    if (updates.intitule !== undefined) allowed.intitule = String(updates.intitule).trim();
    if (updates.coefficient !== undefined) allowed.coefficient = Number(updates.coefficient);
    if (updates.ects !== undefined) allowed.ects = Number(updates.ects);
    if (updates.enseignantResponsable !== undefined) {
      allowed.enseignantResponsable = String(updates.enseignantResponsable).trim();
    }
    if (updates.enseignantEmail !== undefined) {
      allowed.enseignantEmail = String(updates.enseignantEmail).trim().toLowerCase();
    }
    if (Array.isArray(updates.classes)) allowed.classes = updates.classes;
    if (updates.filiere !== undefined) allowed.filiere = String(updates.filiere).trim();
    if (updates.departement !== undefined) allowed.departement = String(updates.departement).trim();
    if (updates.hasTP !== undefined) allowed.hasTP = Boolean(updates.hasTP);
    if (updates.description !== undefined) allowed.description = String(updates.description);

    const updated = await Subject.findOneAndUpdate({ code: cleanCode }, allowed, {
      new: true,
      runValidators: true,
    });
    if (!updated) throw { status: 404, message: `Matière introuvable : ${cleanCode}` };
    return updated;
  },
};
