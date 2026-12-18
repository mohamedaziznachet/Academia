import { Grade } from "../models/Grade.js";
import { requireDb } from "../config/db.js";
import { studentService } from "./student.service.js";
import { subjectService } from "./subject.service.js";

/**
 * SERVICE SOA : Évaluations & Notes
 * Responsabilité unique : saisie sécurisée des notes [0..20] avec vérification des règles
 * pédagogiques (étudiant actif, inscription à la matière, existence d'un TP) et calcul des moyennes LMD.
 * Consomme studentService et subjectService pour valider l'intégrité avant écriture.
 */
export const gradeService = {
  /**
   * Récupère les notes depuis MongoDB selon les filtres
   */
  async getGrades({ studentMatricule, subjectCode, evalType } = {}) {
    requireDb();
    const query = {};
    if (studentMatricule) query.studentMatricule = studentMatricule.toUpperCase();
    if (subjectCode) query.subjectCode = subjectCode.toUpperCase();
    if (evalType) query.evalType = evalType;

    return Grade.find(query).sort({ subjectCode: 1, evalType: 1 });
  },

  /**
   * Enregistre ou met à jour une note dans MongoDB (Vérification [0, 20] & Unicité composée)
   */
  async recordGrade({ studentMatricule, subjectCode, evalType, valeur, enseignantEmail, commentaires }) {
    if (!studentMatricule || !subjectCode || !evalType || valeur === undefined) {
      throw {
        status: 400,
        message: "Les champs studentMatricule, subjectCode, evalType et valeur sont requis",
      };
    }

    const numVal = Number(valeur);
    if (isNaN(numVal) || numVal < 0 || numVal > 20) {
      throw {
        status: 400,
        message: "Règle de validation LMD violée : la note doit être comprise entre 0.00 et 20.00",
      };
    }

    const validTypes = ["DS", "Examen", "TP"];
    if (!validTypes.includes(evalType)) {
      throw {
        status: 400,
        message: `Type d'épreuve invalide : ${evalType}. Types acceptés : DS, Examen, TP`,
      };
    }

    requireDb();
    const sMat = studentMatricule.trim().toUpperCase();
    const sCode = subjectCode.trim().toUpperCase();

    const student = await studentService.getStudentById(sMat);
    if (student.is_active === false) {
      throw {
        status: 400,
        message: `Impossible de saisir une note : l'étudiant ${sMat} est archivé`,
      };
    }

    const subject = await subjectService.getSubjectByCode(sCode);
    if (Array.isArray(subject.classes) && subject.classes.length > 0 && !subject.classes.includes(student.classe)) {
      throw {
        status: 400,
        message: `Règle pédagogique : l'étudiant ${sMat} (${student.classe}) n'est pas inscrit à la matière ${sCode}`,
      };
    }
    if (evalType === "TP" && subject.hasTP === false) {
      throw {
        status: 400,
        message: `Règle pédagogique : la matière ${sCode} n'inclut pas d'épreuve de TP`,
      };
    }

    try {
      return await Grade.findOneAndUpdate(
        { studentMatricule: sMat, subjectCode: sCode, evalType },
        {
          valeur: numVal,
          enseignantEmail: enseignantEmail || "enseignant@academia.tn",
          commentaires: commentaires || "",
        },
        { new: true, upsert: true, runValidators: true }
      );
    } catch (err) {
      if (err.code === 11000) {
        throw {
          status: 409,
          message: `Conflit d'unicité : une note de ${evalType} existe déjà pour l'étudiant ${sMat} dans la matière ${sCode}`,
        };
      }
      throw err;
    }
  },

  /**
   * Calcul de la moyenne pondérée d'une matière selon la présence ou non de TP
   */
  computeSubjectAverage(evaluations, hasTP = true) {
    const examen = evaluations.find((e) => e.evalType === "Examen")?.valeur;
    const ds = evaluations.find((e) => e.evalType === "DS")?.valeur;
    const tp = evaluations.find((e) => e.evalType === "TP")?.valeur;

    if (examen === undefined && ds === undefined && tp === undefined) {
      return null;
    }

    if (hasTP) {
      const exVal = examen ?? 0;
      const dsVal = ds ?? 0;
      const tpVal = tp ?? 0;
      const avg = 0.7 * exVal + 0.2 * dsVal + 0.1 * tpVal;
      return Math.round(avg * 100) / 100;
    } else {
      const exVal = examen ?? 0;
      const dsVal = ds ?? 0;
      const avg = 0.8 * exVal + 0.2 * dsVal;
      return Math.round(avg * 100) / 100;
    }
  },
};
