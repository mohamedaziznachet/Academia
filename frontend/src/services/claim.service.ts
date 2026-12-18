import { SoapClient, getElementsByLocalName, xmlElementToRecord } from "./soap.client";
import type { Claim } from "../types";

const ENDPOINT = "/soap/reclamations";
const NAMESPACE = "http://univ.edu/services/reclamations";
const CLAIM_NUMERIC_FIELDS = ["currentScore"];

export const claimService = {
  /**
   * Récupère la liste des réclamations via SOAP
   */
  async getClaims(status?: string): Promise<Claim[]> {
    const res = await SoapClient.call(ENDPOINT, NAMESPACE, "GetClaims", {
      status: status && status !== "ALL" ? status : undefined,
    });
    if (!res.ok || !res.responseEl) return [];

    return getElementsByLocalName(res.responseEl, "claims")
      .map((el) => xmlElementToRecord(el, CLAIM_NUMERIC_FIELDS) as Claim)
      .filter(Boolean);
  },

  /**
   * Crée une contestation de note via SOAP
   */
  async createClaim(claimData: {
    claimId?: string;
    studentMatricule: string;
    studentName?: string;
    subjectCode: string;
    evalType: "DS" | "Examen" | "TP";
    currentScore: number;
    justification: string;
    pieceJointe?: string;
  }): Promise<{ success: boolean; data?: any; error?: string; statusCode?: number }> {
    const res = await SoapClient.call(ENDPOINT, NAMESPACE, "CreateClaim", claimData);
    if (!res.ok || !res.responseEl) {
      return { success: false, error: res.error || "Impossible de soumettre la réclamation" };
    }

    const parsed = xmlElementToRecord(res.responseEl, ["statusCode"]);
    const claimEl = getElementsByLocalName(res.responseEl, "claim")[0] || null;
    const claim = xmlElementToRecord(claimEl, CLAIM_NUMERIC_FIELDS);

    if (parsed?.success && claim) {
      return { success: true, data: claim, statusCode: parsed.statusCode || 201 };
    }
    return {
      success: false,
      error: parsed?.error || "Impossible de soumettre la réclamation",
      statusCode: parsed?.statusCode,
    };
  },

  /**
   * Traitement d'une réclamation (Validation / Rejet avec note de décision) via SOAP
   */
  async resolveClaim(
    claimId: string,
    decision: "APPROVED" | "REJECTED" | "UNDER_REVIEW",
    decisionNote: string,
    rectifiedScore?: number
  ): Promise<{ success: boolean; data?: Claim; error?: string }> {
    const res = await SoapClient.call(ENDPOINT, NAMESPACE, "ResolveClaim", {
      claimId,
      status: decision,
      decisionNote,
      rectifiedScore,
    });
    if (!res.ok || !res.responseEl) {
      return { success: false, error: res.error || "Erreur de traitement de la réclamation" };
    }

    const parsed = xmlElementToRecord(res.responseEl);
    const claimEl = getElementsByLocalName(res.responseEl, "claim")[0] || null;
    const claim = xmlElementToRecord(claimEl, CLAIM_NUMERIC_FIELDS) as Claim | undefined;

    if (parsed?.success && claim) {
      return { success: true, data: claim };
    }
    return {
      success: false,
      error: parsed?.error || "Erreur de traitement de la réclamation",
    };
  },
};
