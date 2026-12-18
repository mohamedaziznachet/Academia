import { Router } from "express";
import { getSubjects, getSubjectByCode, createSubject, updateSubject } from "../controllers/subjectController.js";

const router = Router();

router.get("/", getSubjects);
router.get("/:code", getSubjectByCode);
router.post("/", createSubject);
router.put("/:code", updateSubject);

export default router;
