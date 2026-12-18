import mongoose from "mongoose";
import { Student } from "../models/Student.js";
import { requireDb } from "../config/db.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildStudentLookupQuery(idOrMatricule) {
  const clean = String(idOrMatricule || "").trim();
  const conditions = [{ matricule: clean.toUpperCase() }];
  if (mongoose.Types.ObjectId.isValid(clean)) {
    conditions.push({ _id: clean });
  }
  return { $or: conditions };
}

/**
 * SERVICE SOA : Gestion des Étudiants
 * Responsabilité unique : CRUD des dossiers étudiants par département/filière/classe
 * avec contrôle d'unicité (matricule, email) et archivage logique (Soft Delete : is_active).
 */
export const studentService = {
  /**
   * Récupère la liste des étudiants avec filtres optionnels depuis MongoDB
   */
  async getAllStudents({ onlyActive = true, departement, classe, filiere, search }) {
    requireDb();
    const query = {};
    if (onlyActive) query.is_active = true;
    if (departement && departement !== "all") query.departement = departement;
    if (classe && classe !== "all") query.classe = classe;
    if (filiere && filiere !== "all") query.filiere = filiere;
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");
      query.$or = [{ nom: regex }, { prenom: regex }, { matricule: regex }, { email: regex }];
    }

    return Student.find(query).sort({ nom: 1, prenom: 1 });
  },

  /**
   * Récupère un étudiant par son matricule ou ID depuis MongoDB
   */
  async getStudentById(idOrMatricule) {
    requireDb();
    const student = await Student.findOne(buildStudentLookupQuery(idOrMatricule));
    if (!student) {
      throw { status: 404, message: `Étudiant introuvable pour le matricule : ${idOrMatricule}` };
    }
    return student;
  },

  /**
   * Crée un nouvel étudiant dans MongoDB avec vérification d'unicité
   */
  async createStudent(studentData) {
    const { matricule, nom, prenom, email, classe, filiere, departement, dateNaissance } = studentData;

    if (!matricule || !nom || !prenom || !email || !classe) {
      throw { status: 400, message: "Les champs matricule, nom, prénom, email et classe sont obligatoires" };
    }

    requireDb();
    const cleanMatricule = matricule.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();

    const existing = await Student.findOne({
      $or: [{ matricule: cleanMatricule }, { email: cleanEmail }],
    });
    if (existing) {
      throw {
        status: 409,
        message: `Conflit d'intégrité : un étudiant avec le matricule ${cleanMatricule} ou l'email ${cleanEmail} existe déjà`,
      };
    }

    const resolvedDepartement =
      departement ||
      (classe.trim() === "L2-ISI-IOT"
        ? "Département Systèmes Embarqués & IoT"
        : "Département Informatique");

    return Student.create({
      matricule: cleanMatricule,
      nom: nom.trim(),
      prenom: prenom.trim(),
      email: cleanEmail,
      classe: classe.trim(),
      filiere: filiere || "Informatique",
      departement: resolvedDepartement,
      dateNaissance: dateNaissance || new Date("2003-01-01"),
      is_active: true,
    });
  },

  /**
   * Met à jour les informations d'un étudiant dans MongoDB
   */
  async updateStudent(idOrMatricule, updates) {
    requireDb();
    const allowed = {};
    if (updates.nom !== undefined) allowed.nom = String(updates.nom).trim();
    if (updates.prenom !== undefined) allowed.prenom = String(updates.prenom).trim();
    if (updates.email !== undefined) allowed.email = String(updates.email).trim().toLowerCase();
    if (updates.classe !== undefined) allowed.classe = String(updates.classe).trim();
    if (updates.filiere !== undefined) allowed.filiere = String(updates.filiere).trim();
    if (updates.departement !== undefined) allowed.departement = String(updates.departement).trim();

    const updated = await Student.findOneAndUpdate(
      buildStudentLookupQuery(idOrMatricule),
      allowed,
      { new: true, runValidators: true }
    );
    if (!updated) throw { status: 404, message: "Étudiant introuvable" };
    return updated;
  },

  /**
   * Archivage logique (Soft Delete) dans MongoDB
   */
  async softDeleteStudent(idOrMatricule) {
    requireDb();
    const updated = await Student.findOneAndUpdate(
      buildStudentLookupQuery(idOrMatricule),
      { is_active: false },
      { new: true }
    );
    if (!updated) throw { status: 404, message: "Étudiant introuvable" };
    return updated;
  },

  /**
   * Restauration d'un étudiant archivé dans MongoDB
   */
  async restoreStudent(idOrMatricule) {
    requireDb();
    const updated = await Student.findOneAndUpdate(
      buildStudentLookupQuery(idOrMatricule),
      { is_active: true },
      { new: true }
    );
    if (!updated) throw { status: 404, message: "Étudiant introuvable" };
    return updated;
  },
};
