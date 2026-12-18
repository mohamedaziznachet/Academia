import mongoose from "mongoose";
import { RegistrationRequest } from "../models/RegistrationRequest.js";
import { User } from "../models/User.js";
import { Student } from "../models/Student.js";
import { requireDb } from "../config/db.js";

function buildRequestLookupQuery(idOrRequestId) {
  const clean = String(idOrRequestId || "").trim();
  const conditions = [{ requestId: clean }];
  if (mongoose.Types.ObjectId.isValid(clean)) {
    conditions.push({ _id: clean });
  }
  return { $or: conditions };
}

async function generateStudentMatricule(classe) {
  const prefix = classe === "L2-GLSI" ? "24-GLSI-" : "24-IOT-";
  const count = await Student.countDocuments({ classe });
  let seq = count + 1;
  while (true) {
    const candidate = `${prefix}${String(seq).padStart(3, "0")}`;
    const exists = await Student.findOne({ matricule: candidate });
    if (!exists) return candidate;
    seq += 1;
  }
}

/**
 * SERVICE SOA : Demandes d'Inscription
 * Responsabilité unique : enregistrer les demandes d'accès (Étudiant / Enseignant)
 * et orchestrer la création automatique du compte `User` (et `Student` si étudiant) lors de la validation.
 */
export const registrationService = {
  /**
   * Récupère la liste des demandes d'inscription depuis MongoDB
   */
  async getRequests({ status } = {}) {
    requireDb();
    const query = {};
    if (status && status !== "ALL") query.status = status;

    return RegistrationRequest.find(query).select("-password").sort({ createdAt: -1 });
  },

  /**
   * Soumet une nouvelle demande d'inscription (Étudiant ou Enseignant)
   */
  async createRequest({ role, nom, prenom, email, password, classe, filiere, departement, specialite }) {
    if (!role || !["Étudiant", "Enseignant"].includes(role)) {
      throw { status: 400, message: "Le profil demandé doit être Étudiant ou Enseignant" };
    }
    if (!nom || !prenom || !email || !password) {
      throw { status: 400, message: "Les champs nom, prénom, email et mot de passe sont obligatoires" };
    }
    if (String(password).length < 3) {
      throw { status: 400, message: "Le mot de passe doit contenir au moins 3 caractères" };
    }
    if (role === "Étudiant" && !classe) {
      throw { status: 400, message: "La classe est obligatoire pour une inscription étudiant" };
    }

    requireDb();
    const cleanEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      throw { status: 409, message: `Un compte utilisateur existe déjà avec l'adresse ${cleanEmail}` };
    }

    const existingPending = await RegistrationRequest.findOne({
      email: cleanEmail,
      status: "PENDING",
    });
    if (existingPending) {
      throw {
        status: 409,
        message: `Une demande d'inscription est déjà en attente pour ${cleanEmail}`,
      };
    }

    const resolvedFiliere =
      filiere ||
      (classe === "L2-GLSI"
        ? "Génie Logiciel & SI (GLSI)"
        : classe === "L2-ISI-IOT"
          ? "Systèmes Embarqués & IoT"
          : "Informatique");

    const resolvedDepartement =
      departement ||
      (classe === "L2-ISI-IOT"
        ? "Département Systèmes Embarqués & IoT"
        : "Département Informatique");

    const requestId = `REQ-2026-${String(Date.now()).slice(-4)}`;
    const created = await RegistrationRequest.create({
      requestId,
      role,
      nom: nom.trim(),
      prenom: prenom.trim(),
      email: cleanEmail,
      password,
      classe: role === "Étudiant" ? classe.trim() : "",
      filiere: role === "Étudiant" ? resolvedFiliere : "",
      departement: role === "Étudiant" ? resolvedDepartement : "",
      specialite: role === "Enseignant" ? (specialite || "").trim() : "",
      status: "PENDING",
    });

    const obj = created.toObject();
    delete obj.password;
    return obj;
  },

  /**
   * Validation ou rejet d'une demande d'inscription par l'Administration
   * En cas d'approbation, crée automatiquement le compte User (et Student si Étudiant) dans MongoDB
   */
  async processDecision(idOrRequestId, { status, decisionNote }) {
    if (!["APPROVED", "REJECTED"].includes(status)) {
      throw { status: 400, message: "Statut invalide. Valeurs acceptées : APPROVED, REJECTED" };
    }

    requireDb();
    const request = await RegistrationRequest.findOne(buildRequestLookupQuery(idOrRequestId));
    if (!request) {
      throw { status: 404, message: "Demande d'inscription introuvable" };
    }
    if (request.status !== "PENDING") {
      throw { status: 400, message: `Cette demande a déjà été traitée (${request.status})` };
    }

    if (status === "APPROVED") {
      const existingUser = await User.findOne({ email: request.email });
      if (existingUser) {
        throw { status: 409, message: `Un compte avec l'email ${request.email} existe déjà` };
      }

      const fullName = `${request.prenom} ${request.nom}`.trim();
      let assignedMatricule = null;

      if (request.role === "Étudiant") {
        const existingStudent = await Student.findOne({ email: request.email });
        if (existingStudent) {
          assignedMatricule = existingStudent.matricule;
        } else {
          assignedMatricule = await generateStudentMatricule(request.classe || "L2-ISI-IOT");
          await Student.create({
            matricule: assignedMatricule,
            nom: request.nom,
            prenom: request.prenom,
            email: request.email,
            classe: request.classe || "L2-ISI-IOT",
            filiere: request.filiere || "Systèmes Embarqués & IoT",
            departement: request.departement || "Département Systèmes Embarqués & IoT",
            is_active: true,
          });
        }
        request.matricule = assignedMatricule;
      }

      await User.create({
        email: request.email,
        password: request.password,
        nom: fullName,
        role: request.role,
        ...(assignedMatricule ? { matricule: assignedMatricule } : {}),
      });
    }

    request.status = status;
    request.decisionNote = decisionNote || "";
    request.reviewedAt = new Date();
    await request.save();

    const result = request.toObject();
    delete result.password;
    return result;
  },
};
