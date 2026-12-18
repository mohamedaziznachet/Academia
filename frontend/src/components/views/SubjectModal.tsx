import { useState, useMemo } from "react";
import type { Subject } from "../../types";
import { Icon } from "../common/Icon";
import { Button } from "../common/Button";
import { useApp } from "../../context/AppContext";

export function SubjectModal() {
  const { subjects, teachers, addSubject, setSubjectModal } = useApp();

  const activeTeachers = useMemo(() => {
    const active = teachers.filter((t) => t.isActive);
    if (active.length > 0) return active;
    return [
      { id: "1", nom: "Dr. Karim Ben Ali", email: "prof.benali@academia.tn", departement: "", grade: "", isActive: true },
      { id: "2", nom: "Mme. Samira Cherif", email: "prof.cherif@academia.tn", departement: "", grade: "", isActive: true },
      { id: "3", nom: "Dr. Tarek Mansour", email: "prof.mansour@academia.tn", departement: "", grade: "", isActive: true },
      { id: "4", nom: "Dr. Nadia Trabelsi", email: "prof.trabelsi@academia.tn", departement: "", grade: "", isActive: true },
      { id: "5", nom: "Mme. Linda Foster", email: "prof.foster@academia.tn", departement: "", grade: "", isActive: true },
    ];
  }, [teachers]);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [coeff, setCoeff] = useState(2.0);
  const [ects, setEcts] = useState(4);
  const [teacher, setTeacher] = useState(activeTeachers[0]?.nom || "Dr. Karim Ben Ali");
  const [departement, setDepartement] = useState("Département Systèmes Embarqués & IoT");
  const [filiere, setFiliere] = useState("Systèmes Embarqués & IoT");
  const [selectedClasses, setSelectedClasses] = useState<string[]>(["L2-ISI-IOT"]);
  const [hasTP, setHasTP] = useState(true);

  const existingCodes = useMemo(() => subjects.map((s) => s.code.toUpperCase()), [subjects]);

  const cleanCode = code.trim().toUpperCase();
  const isCodeTaken = existingCodes.includes(cleanCode);
  const isCodeValid = cleanCode.length >= 3;
  const canSubmit = isCodeValid && !isCodeTaken && name.trim().length > 0 && coeff >= 1.0 && selectedClasses.length > 0;

  const toggleClass = (cls: string) => {
    setSelectedClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
    );
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    const matchedTeacher = activeTeachers.find((t) => t.nom === teacher);
    addSubject({
      code: cleanCode,
      name: name.trim(),
      coeff: Number(coeff),
      ects: Number(ects),
      teacher,
      teacherEmail: matchedTeacher?.email || "",
      classes: selectedClasses,
      filiere,
      departement,
      hasTP,
    });
  };

  const close = () => setSubjectModal(false);

  return (
    <div className="overlay centered" onMouseDown={close}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <span className="eyebrow">CATALOGUE PÉDAGOGIQUE</span>
            <h2>Créer une nouvelle matière</h2>
            <p>Ajoutez l'unité d’enseignement au catalogue du semestre.</p>
          </div>
          <button onClick={close}>×</button>
        </div>
        <div className="modal-body">
          <label>
            Code unique de la matière *
            <div className="validated-input">
              <input
                placeholder="Ex: INF307"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              {isCodeValid && !isCodeTaken && <Icon name="check" size={16} />}
              {isCodeTaken && <Icon name="alert" size={16} />}
            </div>
            {isCodeTaken && (
              <small style={{ color: "#ef4444" }}>Ce code matière existe déjà.</small>
            )}
            {isCodeValid && !isCodeTaken && (
              <small className="success-text">Code disponible et valide</small>
            )}
          </label>
          <label>
            Libellé de la matière *
            <input
              placeholder="Ex: Systèmes Répartis & Cloud"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <div className="form-grid">
            <label>
              Coefficient (≥ 1.0) *
              <input
                type="number"
                step="0.5"
                min="1"
                value={coeff}
                onChange={(e) => setCoeff(Number(e.target.value))}
              />
            </label>
            <label>
              Crédits ECTS (1 à 30) *
              <input
                type="number"
                min="1"
                max="30"
                value={ects}
                onChange={(e) => setEcts(Number(e.target.value))}
              />
            </label>
          </div>
          <label>
            Enseignant responsable
            <select value={teacher} onChange={(e) => setTeacher(e.target.value)}>
              {activeTeachers.map((t) => (
                <option key={t.id} value={t.nom}>
                  {t.nom} ({t.email})
                </option>
              ))}
            </select>
          </label>
          <div className="form-grid" style={{ marginTop: "8px" }}>
            <label>
              Département
              <select
                value={departement}
                onChange={(e) => {
                  const dept = e.target.value;
                  setDepartement(dept);
                  if (dept === "Département Systèmes Embarqués & IoT") {
                    setFiliere("Systèmes Embarqués & IoT");
                    setSelectedClasses(["L2-ISI-IOT"]);
                  } else {
                    setFiliere("Génie Logiciel & SI (GLSI)");
                    setSelectedClasses(["L2-GLSI"]);
                  }
                }}
              >
                <option value="Département Systèmes Embarqués & IoT">Département Systèmes Embarqués & IoT</option>
                <option value="Département Informatique">Département Informatique</option>
              </select>
            </label>
            <label>
              Filière
              <input value={filiere} onChange={(e) => setFiliere(e.target.value)} />
            </label>
          </div>
          <div style={{ marginTop: "8px" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "6px" }}>
              Classes concernées *
            </span>
            <div style={{ display: "flex", gap: "8px" }}>
              {["L2-ISI-IOT", "L2-GLSI"].map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => toggleClass(cls)}
                  className={`button ${selectedClasses.includes(cls) ? "" : "button-secondary"}`}
                  style={{ padding: "5px 10px", fontSize: "12px" }}
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>
          <label className="toggle-row" style={{ marginTop: "10px" }}>
            <button
              type="button"
              className={`toggle ${hasTP ? "on" : ""}`}
              onClick={() => setHasTP(!hasTP)}
            >
              <span />
            </button>
            <span>
              Inclure une épreuve de Travaux Pratiques (TP)
              <br />
              <small className="muted">
                {hasTP ? "Formule: 70% Examen + 20% DS + 10% TP" : "Formule: 80% Examen + 20% DS"}
              </small>
            </span>
          </label>
        </div>
        <div className="drawer-foot">
          <Button variant="secondary" onClick={close}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit}>
            Créer la matière
          </Button>
        </div>
      </div>
    </div>
  );
}
