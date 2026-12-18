import { registrationService } from "../services/registration.service.js";
import { handleSoapMutation, loadContractWsdl, serializeDoc } from "./soapHelpers.js";

/**
 * Adaptateur SOAP pour le service des demandes d'inscription (/soap/inscriptions).
 * Fait le pont entre le contrat WSDL (contracts/inscriptions.wsdl) et `registrationService`.
 */
export function loadInscriptionsWsdl() {
  return loadContractWsdl("inscriptions.wsdl");
}

export function getInscriptionsSoapService() {
  return {
    // Hiérarchie obligatoire node-soap : <service> -> <port> -> <operation>
    InscriptionsService: {
      InscriptionsPort: {
        // node-soap passe `null` si le corps XML de la requête est vide
        GetRegistrationRequests: async (args) => {
          const params = args || {};
          const requests = await registrationService.getRequests({
            status: params.status || undefined,
          });
          return {
            requests: requests.map(serializeDoc),
          };
        },

        CreateRegistrationRequest: async (args = {}) =>
          handleSoapMutation(async () => {
            const created = await registrationService.createRequest({
              role: args.role,
              nom: args.nom,
              prenom: args.prenom,
              email: args.email,
              password: args.password,
              classe: args.classe || undefined,
              filiere: args.filiere || undefined,
              departement: args.departement || undefined,
              specialite: args.specialite || undefined,
            });
            return {
              success: true,
              request: serializeDoc(created),
            };
          }),

        ResolveRegistrationRequest: async (args = {}) =>
          handleSoapMutation(async () => {
            const resolved = await registrationService.processDecision(args.requestId, {
              status: args.status,
              decisionNote: args.decisionNote || undefined,
            });
            return {
              success: true,
              request: serializeDoc(resolved),
            };
          }),
      },
    },
  };
}
