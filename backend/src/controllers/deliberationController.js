import { deliberationService } from "../services/deliberation.service.js";

export async function getStudentDeliberation(req, res) {
  try {
    const result = await deliberationService.computeStudentDeliberation(req.params.matricule);
    return res.status(200).json(result);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || "Erreur de calcul LMD" });
  }
}

export async function getCohortDeliberations(req, res) {
  try {
    const { classe } = req.query;
    const results = await deliberationService.computeCohortDeliberations(classe || "all");
    return res.status(200).json(results);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || "Erreur délibération de cohorte" });
  }
}
