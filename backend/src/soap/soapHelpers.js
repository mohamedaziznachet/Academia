import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Loads a WSDL contract file from backend/contracts/.
 * @param {string} filename - WSDL filename (e.g. "inscriptions.wsdl")
 */
export function loadContractWsdl(filename) {
  const wsdlPath = path.resolve(__dirname, `../../contracts/${filename}`);
  if (!fs.existsSync(wsdlPath)) {
    throw new Error(`Contrat WSDL introuvable au chemin : ${wsdlPath}`);
  }
  return fs.readFileSync(wsdlPath, "utf8");
}

/**
 * Normalizes a Mongoose document or plain object for clean XML serialization in node-soap.
 * Converts ObjectId (`_id`) and `Date` fields to strings, and strips `undefined`/`null`/`__v`
 * so optional XSD elements are omitted instead of serialized as empty/invalid tags.
 */
export function serializeDoc(doc) {
  if (!doc) return undefined;
  const plain = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  const result = {};
  for (const [key, val] of Object.entries(plain)) {
    if (val === undefined || val === null || key === "__v") continue;
    if (key === "_id") {
      result._id = String(val);
    } else if (val instanceof Date) {
      result[key] = val.toISOString();
    } else {
      result[key] = val;
    }
  }
  return result;
}

/**
 * Wraps an async SOAP mutation handler so business/validation errors (400, 404, 409)
 * return a structured `{ success: false, error, statusCode }` XML response
 * instead of an unhandled HTTP 500 SOAP Fault.
 */
export async function handleSoapMutation(fn) {
  try {
    return await fn();
  } catch (err) {
    return {
      success: false,
      error: err?.message || "Erreur interne du service SOAP",
      ...(err?.status ? { statusCode: err.status } : {}),
    };
  }
}
