import mongoose from "mongoose";
import { Claim } from "../models/Claim.js";
import { gradeService } from "./grade.service.js";
import { requireDb } from "../config/db.js";

function buildClaimLookupQuery(idOrClaimId) {
  const clean = String(idOrClaimId || "").trim();
  const conditions = [{ claimId: clean }];
  if (mongoose.Types.ObjectId.isValid(clean)) {
    conditions.push({ _id: clean });
  }
  return { $or: conditions };
}

/**
 * SERVICE SOA : Réclamations sur Notes
 * Responsabilité unique : gérer le cycle de vie des contestations (PENDING -> UNDER_REVIEW -> APPROVED/REJECTED).
 * Exemple d'ORCHESTRATION SOA : lors d'une approbation (APPROVED), ce service appelle
 * automatiquement `gradeService.recordGrade()` pour rectifier la note en base de données.
 */
export const claimService = {
  /**
   * Récupère la liste des réclamations depuis MongoDB
   */
  async getAllClaims({ status, studentMatricule } = {}) {
    requireDb();
    const query = {};
    if (status) query.status = status;
    if (studentMatricule) query.studentMatricule = studentMatricule.toUpperCase();

    return Claim.find(query).sort({ createdAt: -1 });
  },

  /**
   * Crée une nouvelle réclamation pour une épreuve dans MongoDB
   */
  async createClaim({ claimId: providedClaimId, studentMatricule, studentName, subjectCode, evalType, currentScore, justification, pieceJointe }) {
    if (!studentMatricule || !subjectCode || !evalType || !justification) {
      throw {
        status: 400,
        message: "Champs requis : matricule, code matière, type d'épreuve et justification",
      };
    }

    requireDb();
    const sMat = studentMatricule.trim().toUpperCase();
    const sCode = subjectCode.trim().toUpperCase();

    const existingClaims = await this.getAllClaims({ studentMatricule: sMat });
    const hasOpenDuplicate = existingClaims.some(
      (c) =>
        c.subjectCode === sCode &&
        c.evalType === evalType &&
        (c.status === "PENDING" || c.status === "UNDER_REVIEW")
    );
    if (hasOpenDuplicate) {
      throw {
        status: 409,
        message: `Une réclamation est déjà en cours pour ${sCode} (${evalType})`,
      };
    }

    const claimId = providedClaimId || `CLM-2026-${String(Date.now()).slice(-4)}`;
    return Claim.create({
      claimId,
      studentMatricule: sMat,
      studentName: studentName || "Étudiant ACADÉMIA",
      subjectCode: sCode,
      evalType,
      currentScore: Number(currentScore) || 0,
      justification: justification.trim(),
      pieceJointe: pieceJointe || "piece_justificative.pdf",
      status: "PENDING",
      createdAt: new Date(),
    });
  },

  /**
   * Prise de décision sur une réclamation (APPROVED / REJECTED) dans MongoDB
   * Si approuvée, répercute automatiquement la note rectifiée dans le service des notes
   */
  async processDecision(idOrClaimId, { status, decisionNote, reviewerEmail, rectifiedScore }) {
    if (!["APPROVED", "REJECTED", "UNDER_REVIEW"].includes(status)) {
      throw {
        status: 400,
        message: "Statut de décision invalide. Valeurs acceptées : APPROVED, REJECTED, UNDER_REVIEW",
      };
    }

    if (status === "APPROVED" && rectifiedScore !== undefined) {
      const numRectified = Number(rectifiedScore);
      if (isNaN(numRectified) || numRectified < 0 || numRectified > 20) {
        throw {
          status: 400,
          message: "La note rectifiée doit être comprise entre 0.00 et 20.00",
        };
      }
    }

    requireDb();
    const claim = await Claim.findOne(buildClaimLookupQuery(idOrClaimId));
    if (!claim) throw { status: 404, message: "Réclamation introuvable" };

    claim.status = status;
    claim.decisionNote = decisionNote || "";
    claim.reviewedBy = reviewerEmail || "commission@academia.tn";
    claim.reviewedAt = new Date();
    await claim.save();

    if (status === "APPROVED" && rectifiedScore !== undefined) {
      await gradeService.recordGrade({
        studentMatricule: claim.studentMatricule,
        subjectCode: claim.subjectCode,
        evalType: claim.evalType,
        valeur: Number(rectifiedScore),
        enseignantEmail: reviewerEmail || "commission@academia.tn",
        commentaires: `Rectifié suite à la réclamation validée ${claim.claimId}`,
      });
    }

    return claim;
  },
};
