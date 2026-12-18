import { Router } from "express";
import {
  getStudentDeliberation,
  getCohortDeliberations,
} from "../controllers/deliberationController.js";

const router = Router();

router.get("/etudiant/:matricule", getStudentDeliberation);
router.get("/cohorte", getCohortDeliberations);

export default router;
