import { soapService } from "../services/soap.service.js";

/**
 * Adaptateur SOAP (SOA) : expose l'implémentation du service et le contrat WSDL
 * pour le montage sur le serveur HTTP Express dans backend/server.js.
 */
export function getDeliberationSoapService() {
  return soapService.getSoapDefinition();
}

export function loadWsdl() {
  return soapService.loadWsdl();
}