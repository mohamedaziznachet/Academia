import mongoose from "mongoose";

const registrationRequestSchema = new mongoose.Schema(
  {
    requestId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    role: {
      type: String,
      required: [true, "Le rôle demandé est obligatoire"],
      enum: ["Étudiant", "Enseignant"],
    },
    nom: {
      type: String,
      required: [true, "Le nom est obligatoire"],
      trim: true,
    },
    prenom: {
      type: String,
      required: [true, "Le prénom est obligatoire"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "L'adresse email est obligatoire"],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Adresse email invalide"],
      index: true,
    },
    password: {
      type: String,
      required: [true, "Le mot de passe est obligatoire"],
      minlength: [3, "Le mot de passe doit contenir au moins 3 caractères"],
    },
    classe: {
      type: String,
      trim: true,
      default: "",
    },
    filiere: {
      type: String,
      trim: true,
      default: "",
    },
    departement: {
      type: String,
      trim: true,
      default: "",
    },
    specialite: {
      type: String,
      trim: true,
      default: "",
    },
    matricule: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    decisionNote: {
      type: String,
      default: "",
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const RegistrationRequest = mongoose.model("RegistrationRequest", registrationRequestSchema);
