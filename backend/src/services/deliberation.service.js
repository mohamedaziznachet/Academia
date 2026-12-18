import { studentService } from "./student.service.js";
import { subjectService } from "./subject.service.js";
import { gradeService } from "./grade.service.js";

export const deliberationService = {
  /**
   * Service d'ORCHESTRATION SOA : compose 3 services métier indépendants
   * (studentService, subjectService, gradeService) pour calculer le bilan LMD.
   * Réutilisé à la fois par l'API REST (/api/v1/deliberations) et le Service SOAP (/soap/deliberation).
   */
  async computeStudentDeliberation(matricule) {
    // 1. Appel au service Étudiants : récupération du dossier et de la classe
    const student = await studentService.getStudentById(matricule);
    // 2. Appel au service Catalogue : récupération uniquement des matières de sa classe
    const subjects = await subjectService.getAllSubjects({ classe: student.classe });
    // 3. Appel au service Notes : récupération de toutes ses évaluations (DS, TP, Examen)
    const grades = await gradeService.getGrades({ studentMatricule: matricule });

    let totalPoints = 0;
    let totalCoeffs = 0;
    let totalEctsAcquired = 0;
    const maxEcts = subjects.reduce((sum, s) => sum + (s.ects || 0), 0);

    const subjectDetails = subjects.map((subj) => {
      const subjectGrades = grades.filter((g) => g.subjectCode === subj.code);
      const average = gradeService.computeSubjectAverage(subjectGrades, subj.hasTP);

      const isValidated = average !== null && average >= 10.0;
      const ectsEarned = isValidated ? subj.ects : 0;

      if (average !== null) {
        totalPoints += average * subj.coefficient;
      }
      totalCoeffs += subj.coefficient;

      totalEctsAcquired += ectsEarned;

      return {
        subjectCode: subj.code,
        intitule: subj.intitule,
        coefficient: subj.coefficient,
        ects: subj.ects,
        average,
        isValidated,
        ectsEarned,
        grades: subjectGrades,
      };
    });

    const gpa = totalCoeffs > 0 ? Math.round((totalPoints / totalCoeffs) * 100) / 100 : 0;

    // Verdict LMD : Admis si moyenne >= 10, Admis par rachat si moyenne >= 9 avec >= 75% des ECTS
    const rachatThreshold = maxEcts > 0 ? Math.ceil(maxEcts * 0.75) : 45;
    let decision = "AJOURNÉ";
    if (gpa >= 10.0) {
      decision = "ADMIS";
    } else if (gpa >= 9.0 && totalEctsAcquired >= rachatThreshold) {
      decision = "ADMIS_COMPENSATION";
    } else {
      decision = "AJOURNÉ";
    }

    // Règle d'attribution de la mention LMD
    let mention = "Ajourné";
    if (decision === "ADMIS_COMPENSATION") mention = "Passable (Rachat)";
    else if (gpa >= 16.0) mention = "Très Bien";
    else if (gpa >= 14.0) mention = "Bien";
    else if (gpa >= 12.0) mention = "Assez Bien";
    else if (gpa >= 10.0) mention = "Passable";

    return {
      student: {
        matricule: student.matricule,
        nom: student.nom,
        prenom: student.prenom,
        classe: student.classe,
        filiere: student.filiere,
      },
      gpa,
      totalEctsAcquired,
      maxEcts,
      decision,
      mention,
      subjects: subjectDetails,
      deliberationDate: new Date().toISOString(),
    };
  },

  /**
   * Délibération d'une cohorte de classe entière avec classement
   */
  async computeCohortDeliberations(classe = "all") {
    const students = await studentService.getAllStudents({
      onlyActive: true,
      ...(classe && classe !== "all" ? { classe } : {}),
    });
    const results = [];

    for (const student of students) {
      try {
        const delib = await this.computeStudentDeliberation(student.matricule);
        results.push(delib);
      } catch (err) {
        console.error(`Erreur délibération étudiant ${student.matricule}:`, err);
      }
    }

    // Tri par moyenne générale décroissante pour établir le rang
    results.sort((a, b) => b.gpa - a.gpa);

    return results.map((res, index) => ({
      rank: index + 1,
      totalRanked: results.length,
      ...res,
    }));
  },
};
