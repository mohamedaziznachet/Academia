import { useState, useMemo, useEffect } from "react";
import { Icon } from "../common/Icon";
import { Badge } from "../common/Badge";
import { Avatar } from "../common/Avatar";
import { Button } from "../common/Button";
import { computeDeliberationForStudent } from "../../utils/lmd";
import { useApp } from "../../context/AppContext";

export function StudentDetailDrawer() {
  const {
    selectedStudentForDetail,
    subjects,
    grades,
    claims,
    closeStudentDetail,
    toggleActiveStudent,
    updateStudentDetails,
    openTranscript,
    role,
  } = useApp();

  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState(selectedStudentForDetail?.firstName ?? "");
  const [lastName, setLastName] = useState(selectedStudentForDetail?.lastName ?? "");
  const [email, setEmail] = useState(selectedStudentForDetail?.email ?? "");
  const [classe, setClasse] = useState(selectedStudentForDetail?.class ?? "L2-ISI-IOT");
  const [filiere, setFiliere] = useState(selectedStudentForDetail?.filiere ?? "Systèmes Embarqués & IoT");
  const [departement, setDepartement] = useState(selectedStudentForDetail?.departement ?? "Département Systèmes Embarqués & IoT");

  useEffect(() => {
    if (selectedStudentForDetail) {
      setFirstName(selectedStudentForDetail.firstName);
      setLastName(selectedStudentForDetail.lastName);
      setEmail(selectedStudentForDetail.email);
      setClasse(selectedStudentForDetail.class);
      setFiliere(selectedStudentForDetail.filiere);
      setDepartement(selectedStudentForDetail.departement);
      setIsEditing(false);
    }
  }, [selectedStudentForDetail?.id]);

  const deliberation = useMemo(() => {
    if (!selectedStudentForDetail) return null;
    return computeDeliberationForStudent(selectedStudentForDetail, subjects, grades);
  }, [selectedStudentForDetail, subjects, grades]);

  const studentClaims = useMemo(() => {
    if (!selectedStudentForDetail) return [];
    return claims.filter((c) => c.studentId === selectedStudentForDetail.id);
  }, [claims, selectedStudentForDetail]);

  if (!selectedStudentForDetail || !deliberation) return null;

  const maxEcts = deliberation.subjectBreakdown.reduce((sum, item) => sum + item.subject.ects, 0) || 30;

  const handleSave = () => {
    updateStudentDetails({
      ...selectedStudentForDetail,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      name: `${firstName.trim()} ${lastName.trim()}`,
      initials: `${firstName.trim()[0] || ""}${lastName.trim()[0] || ""}`.toUpperCase(),
      email: email.trim().toLowerCase(),
      class: classe,
      filiere,
      departement,
    });
    setIsEditing(false);
  };

  return (
    <div className="overlay" onMouseDown={closeStudentDetail}>
      <div className="drawer" onMouseDown={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <span className="eyebrow">DOSSIER ACADÉMIQUE COMPLET</span>
            <h2>{selectedStudentForDetail.name}</h2>
            <p>Matricule : {selectedStudentForDetail.id} · Système LMD</p>
          </div>
          <button onClick={closeStudentDetail}>×</button>
        </div>

        <div className="drawer-body">
          {/* Identity & Status card */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "14px",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              marginBottom: "18px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <Avatar initials={selectedStudentForDetail.initials} color={selectedStudentForDetail.color} />
              <div>
                <strong style={{ fontSize: "15px" }}>{selectedStudentForDetail.name}</strong>
                <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                  {selectedStudentForDetail.email}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
              <Badge tone={selectedStudentForDetail.active ? "green" : "slate"}>
                {selectedStudentForDetail.active ? "Actif" : "Archivé (Soft delete)"}
              </Badge>
              {role === "Administration" && (
                <button
                  style={{
                    fontSize: "11px",
                    color: "#2563eb",
                    background: "none",
                    border: "none",
                    textDecoration: "underline",
                    cursor: "pointer",
                  }}
                  onClick={() => toggleActiveStudent(selectedStudentForDetail.id)}
                >
                  {selectedStudentForDetail.active ? "Archiver ce dossier" : "Restaurer ce dossier"}
                </button>
              )}
            </div>
          </div>

          {/* Academic Standing Banner */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "10px",
              marginBottom: "20px",
            }}
          >
            <div style={{ padding: "12px", background: "#f1f5f9", borderRadius: "8px" }}>
              <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>MOYENNE LMD</span>
              <strong style={{ fontSize: "18px", color: "#1e293b" }}>
                {deliberation.gpa.toFixed(2)} / 20
              </strong>
            </div>
            <div style={{ padding: "12px", background: "#f1f5f9", borderRadius: "8px" }}>
              <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>CRÉDITS ECTS</span>
              <strong style={{ fontSize: "18px", color: "#1e293b" }}>
                {deliberation.totalEcts} / {maxEcts}
              </strong>
            </div>
            <div style={{ padding: "12px", background: "#f1f5f9", borderRadius: "8px" }}>
              <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>STATUT JURY</span>
              <strong
                style={{
                  fontSize: "13px",
                  color:
                    deliberation.status === "ADMIS"
                      ? "#059669"
                      : deliberation.status === "ADMIS PAR RACHAT"
                        ? "#d97706"
                        : "#dc2626",
                }}
              >
                {deliberation.status}
              </strong>
            </div>
          </div>

          {/* Edit form toggle */}
          <div className="section-label">
            <span>01</span>
            <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "center" }}>
              <div>
                <strong>Informations d'inscription</strong>
                <small>Données administratives, département et filière</small>
              </div>
              {role === "Administration" && (
                <Button
                  variant="ghost"
                  onClick={() => setIsEditing(!isEditing)}
                >
                  <Icon name="edit" size={14} /> {isEditing ? "Annuler" : "Modifier"}
                </Button>
              )}
            </div>
          </div>

          {isEditing && role === "Administration" ? (
            <div className="form-grid" style={{ marginBottom: "20px" }}>
              <label>
                Prénom
                <input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              </label>
              <label>
                Nom
                <input value={lastName} onChange={(e) => setLastName(e.target.value)} />
              </label>
              <label className="wide">
                Email académique
                <input value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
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
              <label className="wide">
                Filière
                <select value={filiere} onChange={(e) => setFiliere(e.target.value)}>
                  <option value="Systèmes Embarqués & IoT">Systèmes Embarqués & IoT</option>
                  <option value="Génie Logiciel & SI (GLSI)">Génie Logiciel & SI (GLSI)</option>
                </select>
              </label>
              <div style={{ gridColumn: "1 / -1", marginTop: "10px" }}>
                <Button onClick={handleSave}>Enregistrer les modifications</Button>
              </div>
            </div>
          ) : (
            <div className="bio-grid" style={{ marginBottom: "20px" }}>
              <div>
                <span>Département</span>
                <strong>{selectedStudentForDetail.departement}</strong>
              </div>
              <div>
                <span>Classe</span>
                <strong>{selectedStudentForDetail.class}</strong>
              </div>
              <div>
                <span>Filière</span>
                <strong>{selectedStudentForDetail.filiere}</strong>
              </div>
              <div>
                <span>Date de naissance</span>
                <strong>{selectedStudentForDetail.birthDate}</strong>
              </div>
              <div>
                <span>Mention estimée</span>
                <strong>{deliberation.mention}</strong>
              </div>
            </div>
          )}

          {/* Grades recap */}
          <div className="section-label">
            <span>02</span>
            <div>
              <strong>Relevé des notes semestrielles</strong>
              <small>Unités d'enseignement de la classe {selectedStudentForDetail.class}</small>
            </div>
          </div>

          <table className="official-table" style={{ fontSize: "12px", marginBottom: "20px" }}>
            <thead>
              <tr>
                <th>Code</th>
                <th>Matière</th>
                <th>Coeff</th>
                <th>Note /20</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {deliberation.subjectBreakdown.map((item) => (
                <tr key={item.subject.code}>
                  <td>
                    <span className="code-chip">{item.subject.code}</span>
                  </td>
                  <td>{item.subject.name}</td>
                  <td>{item.subject.coeff}</td>
                  <td>
                    <strong>{item.average.toFixed(2)}</strong>
                  </td>
                  <td>
                    <Badge tone={item.capitalized ? "green" : "amber"}>
                      {item.capitalized ? "Capitalisée" : "Non validée"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Claims History */}
          <div className="section-label">
            <span>03</span>
            <div>
              <strong>Historique des réclamations</strong>
              <small>{studentClaims.length} contestation(s) enregistrée(s)</small>
            </div>
          </div>

          {studentClaims.length === 0 ? (
            <p style={{ color: "#64748b", fontSize: "13px", margin: "10px 0 20px" }}>
              Aucune réclamation déposée par cet étudiant.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "20px" }}>
              {studentClaims.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: "10px",
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                    <strong>
                      {c.subjectCode} · {c.evalType}
                    </strong>
                    <Badge
                      tone={
                        c.status === "APPROVED"
                          ? "green"
                          : c.status === "REJECTED"
                            ? "red"
                            : "amber"
                      }
                    >
                      {c.status}
                    </Badge>
                  </div>
                  <p style={{ margin: 0, color: "#64748b" }}>« {c.justification} »</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="drawer-foot">
          <Button variant="secondary" onClick={closeStudentDetail}>
            Fermer
          </Button>
          <Button
            icon="printer"
            onClick={() => {
              openTranscript(selectedStudentForDetail.id);
            }}
          >
            Imprimer Bulletin Officiel
          </Button>
        </div>
      </div>
    </div>
  );
}
