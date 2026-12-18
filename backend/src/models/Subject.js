import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Le code matière est obligatoire"],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    intitule: {
      type: String,
      required: [true, "L'intitulé de la matière est obligatoire"],
      trim: true,
    },
    coefficient: {
      type: Number,
      required: [true, "Le coefficient est obligatoire"],
      min: [0.5, "Le coefficient doit être d'au moins 0.5"],
      default: 2.0,
    },
    ects: {
      type: Number,
      required: [true, "Le quota de crédits ECTS est obligatoire"],
      min: [1, "Le crédit ECTS minimum est de 1"],
      max: [30, "Le crédit ECTS maximum est de 30"],
      default: 5,
    },
    enseignantResponsable: {
      type: String,
      required: [true, "L'enseignant responsable doit être assigné"],
      trim: true,
    },
    enseignantEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    classes: {
      type: [String],
      default: [],
    },
    filiere: {
      type: String,
      trim: true,
      default: "Informatique",
    },
    departement: {
      type: String,
      trim: true,
      default: "Département Informatique",
    },
    hasTP: {
      type: Boolean,
      default: true,
    },
    semestre: {
      type: Number,
      enum: [1, 2],
      default: 1,
    },
    description: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

export const Subject = mongoose.model("Subject", subjectSchema);
