import { Router } from "express";
import {
  getTeachers,
  createTeacher,
  updateTeacher,
  toggleTeacherActive,
  deleteTeacher,
} from "../controllers/teacherController.js";

const router = Router();

router.get("/", getTeachers);
router.post("/", createTeacher);
router.put("/:id", updateTeacher);
router.patch("/:id/toggle", toggleTeacherActive);
router.delete("/:id", deleteTeacher);

export default router;
