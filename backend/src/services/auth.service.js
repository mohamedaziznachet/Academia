import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { Student } from "../models/Student.js";
import { RegistrationRequest } from "../models/RegistrationRequest.js";
import { requireDb } from "../config/db.js";

const JWT_SECRET = process.env.JWT_SECRET || "academia_lmd_super_secret_jwt_key_2026";
const JWT_EXPIRES_IN = "24h";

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
 * SERVICE SOA : Authentification & Sécurité (Stateless JWT)
 * Responsabilité unique : gérer la connexion, l'inscription directe (Sign Up) étudiante
 * et la signature/vérification des jetons JWT pour permettre une API REST sans état (Stateless).
 */
export const authService = {
  /**
   * Authentification d'un utilisateur depuis MongoDB et génération de JWT
   */
  async login(email, password) {
    if (!email || !password) {
      throw { status: 400, message: "L'adresse email et le mot de passe sont requis" };
    }

    requireDb();
    const cleanEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });

    if (!user) {
      const latestRequest = await RegistrationRequest.findOne({ email: cleanEmail }).sort({
        createdAt: -1,
      });
      if (latestRequest?.status === "PENDING") {
        throw {
          status: 403,
          message: "Votre demande d'inscription est en attente de validation par l'administration.",
        };
      }
      if (latestRequest?.status === "REJECTED") {
        throw {
          status: 403,
          message: "Votre demande d'inscription a été refusée par l'administration.",
        };
      }
      throw { status: 401, message: "Identifiants invalides (email ou mot de passe incorrect)" };
    }

    if (user.password !== password) {
      throw { status: 401, message: "Identifiants invalides (email ou mot de passe incorrect)" };
    }
    if (user.isActive === false) {
      throw { status: 403, message: "Ce compte est désactivé. Contactez l'administration." };
    }

    const payload = {
      email: user.email,
      nom: user.nom,
      role: user.role,
      matricule: user.matricule || null,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    return {
      success: true,
      token,
      user: {
        email: user.email,
        nom: user.nom,
        role: user.role,
        matricule: user.matricule || null,
      },
    };
  },

  /**
   * Inscription directe (Sign Up) d'un étudiant dans MongoDB
   */
  async signupStudent({ nom, prenom, email, password, classe, filiere, departement }) {
    if (!email || !password) {
      throw { status: 400, message: "L'adresse email et le mot de passe sont requis" };
    }
    if (String(password).length < 3) {
      throw { status: 400, message: "Le mot de passe doit contenir au moins 3 caractères" };
    }

    requireDb();
    const cleanEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      throw { status: 409, message: `Un compte utilisateur existe déjà avec l'adresse ${cleanEmail}` };
    }

    let student = await Student.findOne({ email: cleanEmail });
    if (!student) {
      if (!nom || !prenom || !classe) {
        throw {
          status: 400,
          message: "Les champs nom, prénom et classe sont obligatoires pour créer votre dossier étudiant",
        };
      }
      const matricule = await generateStudentMatricule(classe.trim());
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

      student = await Student.create({
        matricule,
        nom: nom.trim(),
        prenom: prenom.trim(),
        email: cleanEmail,
        classe: classe.trim(),
        filiere: resolvedFiliere,
        departement: resolvedDepartement,
        is_active: true,
      });
    }

    const fullName = `${student.prenom} ${student.nom}`.trim();
    const user = await User.create({
      email: cleanEmail,
      password,
      nom: fullName,
      role: "Étudiant",
      matricule: student.matricule,
    });

    const payload = {
      email: user.email,
      nom: user.nom,
      role: user.role,
      matricule: user.matricule,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    return {
      success: true,
      token,
      user: payload,
    };
  },

  /**
   * Vérification du token JWT
   */
  verifyToken(token) {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch {
      throw { status: 401, message: "Session expirée ou jeton JWT invalide" };
    }
  },
};
