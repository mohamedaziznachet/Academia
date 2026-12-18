import { useState, useMemo } from "react";
import type { Student } from "../../types";
import { Icon } from "../common/Icon";
import { Button } from "../common/Button";
import { useApp } from "../../context/AppContext";

export function StudentDrawer() {
  const { students, addStudent, setStudentDrawer } = useApp();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [departement, setDepartement] = useState("Département Systèmes Embarqués & IoT");
  const [filiere, setFiliere] = useState("Systèmes Embarqués & IoT");
  const [classe, setClasse] = useState("L2-ISI-IOT");
  const [birthDate, setBirthDate] = useState("2003-01-15");

  const existingEmails = useMemo(() => students.map((s) => s.email.toLowerCase()), [students]);
  const existingIds = useMemo(() => students.map((s) => s.id), [students]);

  const normalizedEmail = email.trim().toLowerCase();
  const isEmailTaken = existingEmails.includes(normalizedEmail);
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);

  const generatedId = useMemo(() => {
    const prefix = classe === "L2-GLSI" ? "24-GLSI-" : "24-IOT-";
    let seq = students.filter((s) => s.class === classe).length + 1;
    while (existingIds.includes(`${prefix}${String(seq).padStart(3, "0")}`)) {
      seq++;
    }
    return `${prefix}${String(seq).padStart(3, "0")}`;
  }, [existingIds, students, classe]);

  const canSubmit =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    isEmailValid &&
    !isEmailTaken;

  const handleSubmit = () => {
    if (!canSubmit) return;
    const colors = ["blue", "violet", "amber", "rose", "slate"];
    const initials = `${firstName.trim()[0] || ""}${lastName.trim()[0] || ""}`.toUpperCase();
    const newStudent: Student = {
      id: generatedId,
      name: `${firstName.trim()} ${lastName.trim()}`,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      initials,
      class: classe,
      filiere,
      departement,
      email: normalizedEmail,
      active: true,
      color: colors[Math.floor(Math.random() * colors.length)],
      birthDate,
    };
    addStudent(newStudent);
  };

  const close = () => setStudentDrawer(false);

  return (
    <div className="overlay" onMouseDown={close}>
      <div className="drawer" onMouseDown={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <span className="eyebrow">NOUVEAU DOSSIER ÉTUDIANT</span>
            <h2>Ajouter un étudiant</h2>
            <p>Vérification d’intégrité & unicité de l’email en temps réel.</p>
          </div>
          <button onClick={close}>×</button>
        </div>
        <div className="drawer-body">
          <div className="section-label">
            <span>01</span>
            <div>
              <strong>Identité de l’étudiant</strong>
              <small>Informations d’état civil</small>
            </div>
          </div>
          <div className="form-grid">
            <label>
              Prénom *
              <input
                placeholder="Ex: Yasmine"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </label>
            <label>
              Nom *
              <input
                placeholder="Ex: Meziani"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </label>
            <label className="wide">
              Adresse e-mail académique *
              <div className="validated-input">
                <input
                  placeholder="nom.prenom@univ.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {isEmailValid && !isEmailTaken && <Icon name="check" size={16} />}
                {isEmailTaken && <Icon name="alert" size={16} />}
              </div>
              {isEmailTaken && (
                <small style={{ color: "#ef4444" }}>
                  Cette adresse e-mail existe déjà (Règle d'unicité violée).
                </small>
              )}
              {isEmailValid && !isEmailTaken && (
                <small className="success-text">Cette adresse e-mail est valide et disponible.</small>
              )}
            </label>
            <label>
              Matricule (généré automatiquement)
              <input value={generatedId} readOnly className="mono" />
            </label>
            <label>
              Date de naissance
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
            </label>
          </div>
          <div className="section-label">
            <span>02</span>
            <div>
              <strong>Affectation pédagogique</strong>
              <small>Classe et filière universitaire</small>
            </div>
          </div>
          <div className="form-grid">
            <label>
              Département
              <select
                value={departement}
                onChange={(e) => {
                  const dept = e.target.value;
                  setDepartement(dept);
                  if (dept === "Département Systèmes Embarqués & IoT") {
                    setFiliere("Systèmes Embarqués & IoT");
                    setClasse("L2-ISI-IOT");
                  } else {
                    setFiliere("Génie Logiciel & SI (GLSI)");
                    setClasse("L2-GLSI");
                  }
                }}
              >
                <option value="Département Systèmes Embarqués & IoT">Département Systèmes Embarqués & IoT</option>
                <option value="Département Informatique">Département Informatique</option>
              </select>
            </label>
            <label>
              Filière
              <select
                value={filiere}
                onChange={(e) => {
                  const f = e.target.value;
                  setFiliere(f);
                  if (f === "Systèmes Embarqués & IoT") {
                    setDepartement("Département Systèmes Embarqués & IoT");
                    setClasse("L2-ISI-IOT");
                  } else {
                    setDepartement("Département Informatique");
                    setClasse("L2-GLSI");
                  }
                }}
              >
                <option value="Systèmes Embarqués & IoT">Systèmes Embarqués & IoT</option>
                <option value="Génie Logiciel & SI (GLSI)">Génie Logiciel & SI (GLSI)</option>
              </select>
            </label>
            <label>
              Classe
              <select
                value={classe}
                onChange={(e) => {
                  const c = e.target.value;
                  setClasse(c);
                  if (c === "L2-ISI-IOT") {
                    setDepartement("Département Systèmes Embarqués & IoT");
                    setFiliere("Systèmes Embarqués & IoT");
                  } else {
                    setDepartement("Département Informatique");
                    setFiliere("Génie Logiciel & SI (GLSI)");
                  }
                }}
              >
                <option value="L2-ISI-IOT">L2-ISI-IOT</option>
                <option value="L2-GLSI">L2-GLSI</option>
              </select>
            </label>
            <label>
              Année universitaire
              <select defaultValue="2026-2027">
                <option value="2026-2027">2026—2027 · Semestre 1</option>
                <option value="2026-2027-S2">2026—2027 · Semestre 2</option>
              </select>
            </label>
          </div>
        </div>
        <div className="drawer-foot">
          <Button variant="secondary" onClick={close}>
            Annuler
          </Button>
          <Button icon="check" onClick={handleSubmit} disabled={!canSubmit}>
            Créer le dossier
          </Button>
        </div>
      </div>
    </div>
  );
}
