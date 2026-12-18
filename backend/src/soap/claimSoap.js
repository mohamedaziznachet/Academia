import { claimService } from "../services/claim.service.js";
import { handleSoapMutation, loadContractWsdl, serializeDoc } from "./soapHelpers.js";

/**
 * Adaptateur SOAP pour le service des réclamations sur notes (/soap/reclamations).
 * Fait le pont entre le contrat WSDL (contracts/reclamations.wsdl) et `claimService`.
 */
export function loadReclamationsWsdl() {
  return loadContractWsdl("reclamations.wsdl");
}

export function getReclamationsSoapService() {
  return {
    // Hiérarchie obligatoire node-soap : <service> -> <port> -> <operation>
    ReclamationsService: {
      ReclamationsPort: {
        // node-soap passe `null` si le corps XML de la requête est vide
        GetClaims: async (args) => {
          const params = args || {};
          const claims = await claimService.getAllClaims({
            status: params.status || undefined,
            studentMatricule: params.studentMatricule || undefined,
          });
          return {
            claims: claims.map(serializeDoc),
          };
        },

        CreateClaim: async (args = {}) =>
          handleSoapMutation(async () => {
            const created = await claimService.createClaim({
              claimId: args.claimId || undefined,
              studentMatricule: args.studentMatricule,
              studentName: args.studentName || undefined,
              subjectCode: args.subjectCode,
              evalType: args.evalType,
              currentScore: args.currentScore !== undefined ? Number(args.currentScore) : 0,
              justification: args.justification,
              pieceJointe: args.pieceJointe || undefined,
            });
            return {
              success: true,
              statusCode: 201,
              claim: serializeDoc(created),
            };
          }),

        ResolveClaim: async (args = {}) =>
          handleSoapMutation(async () => {
            const resolved = await claimService.processDecision(args.claimId, {
              status: args.status,
              decisionNote: args.decisionNote || undefined,
              reviewerEmail: args.reviewerEmail || undefined,
              rectifiedScore:
                args.rectifiedScore !== undefined && args.rectifiedScore !== ""
                  ? Number(args.rectifiedScore)
                  : undefined,
            });
            return {
              success: true,
              claim: serializeDoc(resolved),
            };
          }),
      },
    },
  };
}
