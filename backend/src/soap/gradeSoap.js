import { gradeService } from "../services/grade.service.js";
import { handleSoapMutation, loadContractWsdl, serializeDoc } from "./soapHelpers.js";

/**
 * Adaptateur SOAP pour le service d'évaluation et de saisie des notes (/soap/notes).
 * Fait le pont entre le contrat WSDL (contracts/notes.wsdl) et `gradeService`.
 */
export function loadNotesWsdl() {
  return loadContractWsdl("notes.wsdl");
}

export function getNotesSoapService() {
  return {
    // Hiérarchie obligatoire node-soap : <service> -> <port> -> <operation>
    NotesService: {
      NotesPort: {
        // node-soap passe `null` si le corps XML de la requête est vide
        GetGrades: async (args) => {
          const params = args || {};
          const grades = await gradeService.getGrades({
            studentMatricule: params.studentMatricule || undefined,
            subjectCode: params.subjectCode || undefined,
            evalType: params.evalType || undefined,
          });
          return {
            grades: grades.map(serializeDoc),
          };
        },

        RecordGrade: async (args = {}) =>
          handleSoapMutation(async () => {
            const grade = await gradeService.recordGrade({
              studentMatricule: args.studentMatricule,
              subjectCode: args.subjectCode,
              evalType: args.evalType,
              valeur: args.valeur !== undefined && args.valeur !== "" ? Number(args.valeur) : undefined,
              enseignantEmail: args.enseignantEmail || undefined,
              commentaires: args.commentaires || undefined,
            });
            return {
              success: true,
              grade: serializeDoc(grade),
            };
          }),
      },
    },
  };
}
