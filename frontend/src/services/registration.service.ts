import { SoapClient, getElementsByLocalName, xmlElementToRecord } from "./soap.client";
import type { RegistrationRequest } from "../types";

const ENDPOINT = "/soap/inscriptions";
const NAMESPACE = "http://univ.edu/services/inscriptions";

/**
 * Service client SOAP pour la gestion des demandes d'inscription (/soap/inscriptions).
 */
export const registrationService = {
  /** Récupère la liste des demandes d'inscription (filtrable par statut) */
  async getRequests(status?: string): Promise<RegistrationRequest[]> {
    const res = await SoapClient.call(ENDPOINT, NAMESPACE, "GetRegistrationRequests", {
      status: status && status !== "ALL" ? status : undefined,
    });
    if (!res.ok || !res.responseEl) return [];

    return getElementsByLocalName(res.responseEl, "requests")
      .map((el) => xmlElementToRecord(el) as RegistrationRequest)
      .filter(Boolean);
  },

  async createRequest(payload: {
    role: "Étudiant" | "Enseignant";
    nom: string;
    prenom: string;
    email: string;
    password: string;
    classe?: string;
    filiere?: string;
    specialite?: string;
  }): Promise<{ success: boolean; data?: RegistrationRequest; error?: string }> {
    const res = await SoapClient.call(ENDPOINT, NAMESPACE, "CreateRegistrationRequest", payload);
    if (!res.ok || !res.responseEl) {
      return { success: false, error: res.error || "Impossible d'envoyer la demande d'inscription" };
    }

    const parsed = xmlElementToRecord(res.responseEl);
    const requestEl = getElementsByLocalName(res.responseEl, "request")[0] || null;
    const request = xmlElementToRecord(requestEl) as RegistrationRequest | undefined;

    if (parsed?.success && request) {
      return { success: true, data: request };
    }
    return {
      success: false,
      error: parsed?.error || "Impossible d'envoyer la demande d'inscription",
    };
  },

  async resolveRequest(
    requestId: string,
    status: "APPROVED" | "REJECTED",
    decisionNote?: string
  ): Promise<{ success: boolean; data?: RegistrationRequest; error?: string }> {
    const res = await SoapClient.call(ENDPOINT, NAMESPACE, "ResolveRegistrationRequest", {
      requestId,
      status,
      decisionNote,
    });
    if (!res.ok || !res.responseEl) {
      return { success: false, error: res.error || "Erreur lors du traitement de la demande" };
    }

    const parsed = xmlElementToRecord(res.responseEl);
    const requestEl = getElementsByLocalName(res.responseEl, "request")[0] || null;
    const request = xmlElementToRecord(requestEl) as RegistrationRequest | undefined;

    if (parsed?.success && request) {
      return { success: true, data: request };
    }
    return {
      success: false,
      error: parsed?.error || "Erreur lors du traitement de la demande",
    };
  },
};
