import "../src/config/env.js";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { User } from "../src/models/User.js";
import { Student } from "../src/models/Student.js";

const PORTAL_DIR = "C:/Users/DELL/Desktop/university-portal";
const PORTAL_MONGO_URI = "mongodb://127.0.0.1:27017/university-portal";
const ACADEMIA_MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/academia_lmd";

async function runImport() {
  console.log("🔍 [Scrape] Lecture des données depuis", PORTAL_DIR);

  // 1. Lire teachersIssat.json
  const teachersJsonPath = path.join(PORTAL_DIR, "frontend/src/data/teachersIssat.json");
  let jsonTeachers = [];
  if (fs.existsSync(teachersJsonPath)) {
    jsonTeachers = JSON.parse(fs.readFileSync(teachersJsonPath, "utf8"));
  }

  // 2. Lire users depuis la base university-portal
  const portalConn = await mongoose.createConnection(PORTAL_MONGO_URI).asPromise();
  const portalUsers = await portalConn.db.collection("users").find({}).toArray();
  await portalConn.close();

  const portalTeachers = portalUsers.filter((u) => u.role === "teacher");
  const portalStudents = portalUsers.filter((u) => u.role === "student");

  // 3. Connexion à academia_lmd
  await mongoose.connect(ACADEMIA_MONGO_URI);
  console.log("✅ [Academia DB] Connecté à", ACADEMIA_MONGO_URI);

  let teachersAdded = 0;
  let teachersSkipped = 0;

  // Fusionner teachersIssat.json + portalTeachers
  const allTeachers = [
    ...jsonTeachers.map((t) => ({
      nom: `${(t.prenom || "").trim()} ${(t.nom || "").trim()}`.trim(),
      email: (t.email || "").trim().toLowerCase(),
      departement: (t.filiere || "Département Informatique").trim(),
      grade: (t.grade || "Maître assistant").trim(),
    })),
    ...portalTeachers.map((t) => ({
      nom: `${(t.firstName || "").trim()} ${(t.lastName || "").trim()}`.trim(),
      email: (t.email || "").trim().toLowerCase(),
      departement: (t.filiere || "Département Informatique").trim(),
      grade: "Enseignant",
    })),
  ];

  for (const t of allTeachers) {
    if (!t.email || !t.nom) continue;
    const exists = await User.findOne({ email: t.email });
    if (exists) {
      teachersSkipped++;
      continue;
    }
    try {
      await User.create({
        email: t.email,
        password: "prof",
        nom: t.nom,
        role: "Enseignant",
        departement: t.departement,
        grade: t.grade,
      });
      teachersAdded++;
    } catch {
      teachersSkipped++;
    }
  }

  // 4. Importer les étudiants depuis university-portal
  let studentsAdded = 0;
  let studentsSkipped = 0;
  let nextSeq = (await Student.countDocuments({ classe: "L2-GLSI" })) + 1;

  for (const st of portalStudents) {
    const cleanEmail = (st.email || "").trim().toLowerCase();
    if (!cleanEmail) continue;

    let existingStudent = await Student.findOne({ email: cleanEmail });
    if (!existingStudent) {
      let matricule = `24-GLSI-${String(nextSeq).padStart(3, "0")}`;
      while (await Student.findOne({ matricule })) {
        nextSeq++;
        matricule = `24-GLSI-${String(nextSeq).padStart(3, "0")}`;
      }
      nextSeq++;

      existingStudent = await Student.create({
        matricule,
        nom: (st.lastName || "").trim(),
        prenom: (st.firstName || "").trim(),
        email: cleanEmail,
        classe: "L2-GLSI",
        filiere: "Génie Logiciel & SI (GLSI)",
        departement: "Département Informatique",
        dateNaissance: st.birthDate ? new Date(st.birthDate) : new Date("2004-01-01"),
        is_active: true,
      });
      studentsAdded++;
    } else {
      studentsSkipped++;
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (!existingUser) {
      await User.create({
        email: cleanEmail,
        password: "password123",
        nom: `${existingStudent.prenom} ${existingStudent.nom}`.trim(),
        role: "Étudiant",
        matricule: existingStudent.matricule,
        departement: existingStudent.departement,
      });
    }
  }

  console.log(`👨‍🏫 Enseignants importés : ${teachersAdded} (ignorés/existants : ${teachersSkipped})`);
  console.log(`🎓 Étudiants importés  : ${studentsAdded} (ignorés/existants : ${studentsSkipped})`);

  await mongoose.disconnect();
  process.exit(0);
}

runImport().catch((err) => {
  console.error("❌ Erreur import :", err);
  process.exit(1);
});
