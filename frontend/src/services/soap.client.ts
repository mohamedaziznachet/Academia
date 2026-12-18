/**
 * Client SOAP 1.1 léger pour le navigateur (sans dépendance externe).
 * Construit les enveloppes XML, envoie les requêtes HTTP POST avec `SOAPAction`
 * et parse les réponses XML (ou Faults SOAP) via `DOMParser`.
 */
import { ApiClient } from "./api.client";

const SOAP_BASE_URL = "http://localhost:5000";

/** Échappe les caractères spéciaux XML dans les valeurs envoyées */
function escapeXml(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Sérialise un objet clé/valeur en balises XML `<tns:clé>valeur</tns:clé>` */
function serializeParams(params: Record<string, unknown>): string {
  return Object.entries(params)
    .filter(([, val]) => val !== undefined && val !== null && val !== "")
    .map(([key, val]) => `<tns:${key}>${escapeXml(val)}</tns:${key}>`)
    .join("");
}

/**
 * Converts a simple XML element (with scalar child elements) into a plain JS object.
 */
export function xmlElementToRecord(
  el: Element | null,
  numericFields: string[] = []
): Record<string, any> | undefined {
  if (!el) return undefined;
  const obj: Record<string, any> = {};
  const numericSet = new Set(numericFields);

  for (const child of Array.from(el.children)) {
    const key = child.localName || child.nodeName.split(":").pop() || "";
    const text = child.textContent ?? "";
    if (numericSet.has(key)) {
      const num = Number(text);
      obj[key] = Number.isNaN(num) ? 0 : num;
    } else if (text === "true") {
      obj[key] = true;
    } else if (text === "false") {
      obj[key] = false;
    } else {
      obj[key] = text;
    }
  }
  return obj;
}

/**
 * Finds all direct or nested child elements matching a local tag name.
 */
export function getElementsByLocalName(parent: Element | Document, localName: string): Element[] {
  return Array.from(parent.getElementsByTagNameNS("*", localName)).concat(
    Array.from(parent.getElementsByTagName(localName))
  ).filter((el, index, arr) => arr.indexOf(el) === index);
}

export interface SoapCallResult {
  ok: boolean;
  responseEl: Element | null;
  error?: string;
}

export class SoapClient {
  /**
   * Appelle une opération SOAP sur le backend.
   * @param endpoint  Chemin du service (ex. "/soap/notes")
   * @param namespace TargetNamespace du WSDL (ex. "http://univ.edu/services/notes")
   * @param operation Nom de l'opération WSDL (ex. "GetGrades") — envoie `<tns:${operation}Request>`
   * @param params    Paramètres scalaires à inclure dans le corps SOAP
   */
  public static async call(
    endpoint: string,
    namespace: string,
    operation: string,
    params: Record<string, unknown> = {}
  ): Promise<SoapCallResult> {
    const envelope = `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tns="${namespace}">
  <soapenv:Header/>
  <soapenv:Body>
    <tns:${operation}Request>${serializeParams(params)}</tns:${operation}Request>
  </soapenv:Body>
</soapenv:Envelope>`;

    const headers: Record<string, string> = {
      "Content-Type": "text/xml; charset=utf-8",
      SOAPAction: `"${namespace}/${operation}"`,
    };

    const token = ApiClient.getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    try {
      const res = await fetch(`${SOAP_BASE_URL}${endpoint}`, {
        method: "POST",
        headers,
        body: envelope,
      });

      const xmlText = await res.text();
      const doc = new DOMParser().parseFromString(xmlText, "text/xml");

      const fault = getElementsByLocalName(doc, "Fault")[0];
      if (fault) {
        const faultString =
          getElementsByLocalName(fault, "faultstring")[0]?.textContent ||
          getElementsByLocalName(fault, "Text")[0]?.textContent ||
          `Erreur SOAP HTTP ${res.status}`;
        return { ok: false, responseEl: null, error: faultString };
      }

      const responseEl =
        getElementsByLocalName(doc, `${operation}Response`)[0] ||
        getElementsByLocalName(doc, "Body")[0]?.firstElementChild ||
        null;

      if (!res.ok) {
        return {
          ok: false,
          responseEl,
          error: `Erreur serveur SOAP HTTP ${res.status}`,
        };
      }

      return { ok: true, responseEl };
    } catch {
      return {
        ok: false,
        responseEl: null,
        error: "Impossible de contacter le service SOAP (Backend hors ligne)",
      };
    }
  }
}
