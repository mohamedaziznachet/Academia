import mongoose from "mongoose";

const gradeSchema = new mongoose.Schema(
  {
    studentMatricule: {
      type: String,
      required: [true, "Le matricule de l'étudiant est obligatoire"],
      uppercase: true,
      index: true,
      trim: true,
    },
    subjectCode: {
      type: String,
      required: [true, "Le code matière est obligatoire"],
      uppercase: true,
      index: true,
      trim: true,
    },
    evalType: {
      type: String,
      required: [true, "Le type d'évaluation est requis (DS, Examen ou TP)"],
      enum: {
        values: ["DS", "Examen", "TP"],
        message: "{VALUE} n'est pas un type d'épreuve valide (autorisés: DS, Examen, TP)",
      },
    },
    valeur: {
      type: Number,
      required: [true, "La note est obligatoire"],
      min: [0, "La note ne peut pas être inférieure à 0"],
      max: [20, "La note ne peut pas être supérieure à 20"],
    },
    enseignantEmail: {
      type: String,
      trim: true,
      lowercase: true,
    },
    commentaires: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Contrainte d'intégrité composée : Interdiction stricte des doublons d'épreuves (409 Conflict)
gradeSchema.index({ studentMatricule: 1, subjectCode: 1, evalType: 1 }, { unique: true });

export const Grade = mongoose.model("Grade", gradeSchema);
