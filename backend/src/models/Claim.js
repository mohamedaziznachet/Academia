import mongoose from "mongoose";

const claimSchema = new mongoose.Schema(
  {
    claimId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      index: true,
    },
    studentMatricule: {
      type: String,
      required: true,
      uppercase: true,
      index: true,
    },
    studentName: {
      type: String,
      required: true,
    },
    subjectCode: {
      type: String,
      required: true,
      uppercase: true,
      index: true,
    },
    evalType: {
      type: String,
      required: true,
      enum: ["DS", "Examen", "TP"],
    },
    currentScore: {
      type: Number,
      required: true,
      min: 0,
      max: 20,
    },
    claimedScore: {
      type: Number,
      min: 0,
      max: 20,
    },
    justification: {
      type: String,
      required: [true, "La justification détaillée de la contestation est obligatoire"],
    },
    pieceJointe: {
      type: String,
      default: "copie_examen.pdf",
    },
    // Cycle de vie selon l'énumération UML (Livrable L2)
    status: {
      type: String,
      required: true,
      enum: ["PENDING", "UNDER_REVIEW", "APPROVED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    decisionNote: {
      type: String,
      default: "",
    },
    reviewedBy: {
      type: String,
      default: null,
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

export const Claim = mongoose.model("Claim", claimSchema);
