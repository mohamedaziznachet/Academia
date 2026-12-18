import mongoose from "mongoose";
import { User } from "../models/User.js";
import { Subject } from "../models/Subject.js";
import { requireDb } from "../config/db.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildTeacherLookup(idOrEmail) {
  const clean = String(idOrEmail || "").trim();
  if (mongoose.Types.ObjectId.isValid(clean)) {
    return { _id: clean, role: "Enseignant" };
  }
  return { email: clean.toLowerCase(), role: "Enseignant" };
}

/**
 * SERVICE SOA : Gestion du Corps Enseignant
 * Responsabilité unique : CRUD complet des professeurs (création, recherche par département,
 * mise à jour avec synchronisation sur le service Catalogue, archivage et suppression).
 */
export const teacherService = {
  /**
   * Récupère tous les enseignants depuis MongoDB avec filtres optionnels
   */
  async getAllTeachers({ departement, search, onlyActive = false } = {}) {
    requireDb();
    const query = { role: "Enseignant" };
    if (onlyActive) query.isActive = true;
    if (departement && departement !== "all") query.departement = departement;
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");
      query.$or = [{ nom: regex }, { email: regex }, { grade: regex }, { departement: regex }];
    }

    const teachers = await User.find(query).select("-password").sort({ nom: 1 });
    return teachers.map((t) => ({
      id: String(t._id),
      nom: t.nom,
      email: t.email,
      departement: t.departement || "Département Informatique",
      grade: t.grade || "Enseignant",
      isActive: t.isActive !== false,
    }));
  },

  /**
   * Crée un nouvel enseignant dans MongoDB
   */
  async createTeacher({ nom, email, password, departement, grade }) {
    if (!nom || !email) {
      throw { status: 400, message: "Les champs nom et email sont obligatoires" };
    }

    requireDb();
    const cleanEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      throw { status: 409, message: `Un utilisateur avec l'email ${cleanEmail} existe déjà` };
    }

    const created = await User.create({
      nom: nom.trim(),
      email: cleanEmail,
      password: password && String(password).length >= 3 ? String(password) : "prof",
      role: "Enseignant",
      departement: (departement || "Département Informatique").trim(),
      grade: (grade || "Maître assistant").trim(),
      isActive: true,
    });

    return {
      id: String(created._id),
      nom: created.nom,
      email: created.email,
      departement: created.departement,
      grade: created.grade,
      isActive: created.isActive,
    };
  },

  /**
   * Met à jour un enseignant existant (et synchronise son nom/email sur ses matières)
   */
  async updateTeacher(idOrEmail, updates) {
    requireDb();
    const existing = await User.findOne(buildTeacherLookup(idOrEmail));
    if (!existing) {
      throw { status: 404, message: "Enseignant introuvable" };
    }

    const prevEmail = existing.email;
    const prevNom = existing.nom;

    if (updates.nom !== undefined) existing.nom = String(updates.nom).trim();
    if (updates.email !== undefined) {
      const nextEmail = String(updates.email).trim().toLowerCase();
      if (nextEmail !== prevEmail) {
        const conflict = await User.findOne({ email: nextEmail, _id: { $ne: existing._id } });
        if (conflict) {
          throw { status: 409, message: `L'email ${nextEmail} est déjà utilisé` };
        }
        existing.email = nextEmail;
      }
    }
    if (updates.departement !== undefined) existing.departement = String(updates.departement).trim();
    if (updates.grade !== undefined) existing.grade = String(updates.grade).trim();
    if (updates.isActive !== undefined) existing.isActive = Boolean(updates.isActive);
    if (updates.password && String(updates.password).trim().length >= 3) {
      existing.password = String(updates.password).trim();
    }

    await existing.save();

    // Synchroniser les matières assignées si le nom ou l'email a changé
    if (existing.nom !== prevNom || existing.email !== prevEmail) {
      await Subject.updateMany(
        { $or: [{ enseignantEmail: prevEmail }, { enseignantResponsable: prevNom }] },
        { enseignantResponsable: existing.nom, enseignantEmail: existing.email }
      );
    }

    return {
      id: String(existing._id),
      nom: existing.nom,
      email: existing.email,
      departement: existing.departement || "Département Informatique",
      grade: existing.grade || "Enseignant",
      isActive: existing.isActive !== false,
    };
  },

  /**
   * Archive ou réactive un enseignant
   */
  async toggleActive(idOrEmail) {
    requireDb();
    const existing = await User.findOne(buildTeacherLookup(idOrEmail));
    if (!existing) {
      throw { status: 404, message: "Enseignant introuvable" };
    }
    existing.isActive = !(existing.isActive !== false);
    await existing.save();

    return {
      id: String(existing._id),
      nom: existing.nom,
      email: existing.email,
      departement: existing.departement || "Département Informatique",
      grade: existing.grade || "Enseignant",
      isActive: existing.isActive,
    };
  },

  /**
   * Supprime définitivement un enseignant de MongoDB
   */
  async deleteTeacher(idOrEmail) {
    requireDb();
    const deleted = await User.findOneAndDelete(buildTeacherLookup(idOrEmail));
    if (!deleted) {
      throw { status: 404, message: "Enseignant introuvable" };
    }
    return {
      id: String(deleted._id),
      nom: deleted.nom,
      email: deleted.email,
    };
  },
};
