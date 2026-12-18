import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "L'adresse email est requise"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Adresse email invalide"],
    },
    password: {
      type: String,
      required: [true, "Le mot de passe est obligatoire"],
      minlength: [3, "Le mot de passe doit contenir au moins 3 caractères"],
    },
    nom: {
      type: String,
      required: [true, "Le nom est obligatoire"],
      trim: true,
    },
    role: {
      type: String,
      required: true,
      enum: ["Administration", "Enseignant", "Étudiant"],
      default: "Administration",
    },
    matricule: {
      type: String,
      trim: true,
      sparse: true,
    },
    departement: {
      type: String,
      trim: true,
      default: "",
    },
    grade: {
      type: String,
      trim: true,
      default: "",
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const User = mongoose.model("User", userSchema);
