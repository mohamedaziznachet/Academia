import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deliberationService } from "./deliberation.service.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const soapService = {
  /**
   * Charge le contrat WSDL (Web Services Description Language) en XML.
   * Ce fichier définit l'interface publique du service SOAP :
   * types XSD, messages, opérations (portType), protocole (binding) et URL (service).
   */
  loadWsdl() {
    const wsdlPath = path.resolve(__dirname, "../../contracts/deliberation.wsdl");
    if (!fs.existsSync(wsdlPath)) {
      throw new Error(`Contrat WSDL introuvable au chemin : ${wsdlPath}`);
    }
    return fs.readFileSync(wsdlPath, "utf8");
  },

  /**
   * Implémentation du Service Web SOAP conforme au contrat WSDL.
   * Hiérarchie SOAP obligatoire : Service -> Port -> Opération(args).
   * Délègue le calcul métier au service d'orchestration `deliberationService`.
   */
  getSoapDefinition() {
    return {
      DeliberationService: {
        DeliberationPort: {
          // Opération SOAP appelée via une enveloppe XML <soapenv:Body>
          DelibererEtudiant: async (args) => {
            const matricule = args.matricule || "24-IOT-001";
            try {
              // Appel du service d'orchestration LMD (réutilisation du même service métier que REST)
              const res = await deliberationService.computeStudentDeliberation(matricule);
              return {
                resultat: {
                  matricule: res.student.matricule,
                  nomComplet: `${res.student.prenom} ${res.student.nom}`,
                  moyenneGenerale: res.gpa,
                  totalCreditsECTS: res.totalEctsAcquired,
                  decision: res.decision,
                  mention: res.mention,
                  dateDeliberation: res.deliberationDate,
                },
              };
            } catch (err) {
              // Réponse SOAP structurée en cas d'étudiant introuvable ou d'erreur métier
              return {
                resultat: {
                  matricule,
                  nomComplet: "Étudiant Inconnu",
                  moyenneGenerale: 0.0,
                  totalCreditsECTS: 0,
                  decision: "ERREUR_TRAITEMENT",
                  mention: "Aucune",
                  dateDeliberation: new Date().toISOString(),
                },
              };
            }
          },
        },
      },
    };
  },
};
