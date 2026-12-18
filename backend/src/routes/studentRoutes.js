import { Router } from "express";
import {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  softDeleteStudent,
  restoreStudent,
} from "../controllers/studentController.js";

const router = Router();

router.get("/", getStudents);
router.get("/:id", getStudentById);
router.post("/", createStudent);
router.put("/:id", updateStudent);
router.delete("/:id", softDeleteStudent);
router.patch("/:id/restore", restoreStudent);

export default router;
