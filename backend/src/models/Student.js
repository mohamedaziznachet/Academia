import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    matricule: {
      type: String,
      required: [true, "Le matricule est obligatoire"],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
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
      required: [true, "L'adresse e-mail est obligatoire"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Veuillez renseigner une adresse e-mail valide",
      ],
      index: true,
    },
    classe: {
      type: String,
      required: [true, "La classe est obligatoire (ex: L2-INFO-A)"],
      trim: true,
      index: true,
    },
    filiere: {
      type: String,
      required: [true, "La filière est obligatoire"],
      default: "Informatique",
      index: true,
    },
    departement: {
      type: String,
      required: [true, "Le département est obligatoire"],
      default: "Département Informatique",
      trim: true,
      index: true,
    },
    dateNaissance: {
      type: Date,
      default: () => new Date("2003-01-01"),
    },
    // Règle d'archivage logique (Soft Delete)
    is_active: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for full name
studentSchema.virtual("fullName").get(function () {
  return `${this.prenom} ${this.nom}`;
});

export const Student = mongoose.model("Student", studentSchema);
