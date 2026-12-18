import { useState, useEffect, useMemo } from "react";
import { Icon } from "../common/Icon";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { useApp } from "../../context/AppContext";

export function CourseDetailModal() {
  const {
    selectedSubjectForDetail,
    students,
    teachers,
    grades,
    closeSubjectDetail,
    updateSubjectDetails,
    role,
  } = useApp();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(selectedSubjectForDetail?.name ?? "");
  const [coeff, setCoeff] = useState(selectedSubjectForDetail?.coeff ?? 1);
  const [ects, setEcts] = useState(selectedSubjectForDetail?.ects ?? 1);
  const [teacher, setTeacher] = useState(selectedSubjectForDetail?.teacher ?? "");
  const [hasTP, setHasTP] = useState(selectedSubjectForDetail?.hasTP ?? true);

  useEffect(() => {
    if (selectedSubjectForDetail) {
      setName(selectedSubjectForDetail.name);
      setCoeff(selectedSubjectForDetail.coeff);
      setEcts(selectedSubjectForDetail.ects);
      setTeacher(selectedSubjectForDetail.teacher);
      setHasTP(selectedSubjectForDetail.hasTP);
      setIsEditing(false);
    }
  }, [selectedSubjectForDetail?.code]);

  const activeTeachers = useMemo(() => {
    const active = teachers.filter((t) => t.isActive);
    if (active.length > 0) return active;
    if (!selectedSubjectForDetail) return [];
    return [
      {
        id: "current",
        nom: selectedSubjectForDetail.teacher,
        email: selectedSubjectForDetail.teacherEmail || "",
        departement: "",
        grade: "",
        isActive: true,
      },
    ];
  }, [teachers, selectedSubjectForDetail]);

  if (!selectedSubjectForDetail) return null;

  const activeStudents = students.filter((s) => {
    if (!s.active) return false;
    const classes = selectedSubjectForDetail.classes;
    if (classes && classes.length > 0 && !classes.includes(s.class)) return false;
    return true;
  });

  // Compute stats for this course
  const courseStats = (() => {
    let sum = 0;
    let count = 0;
    let passing = 0;
    activeStudents.forEach((st) => {
      const g = grades[st.id]?.[selectedSubjectForDetail.code] || {
        ds: 0,
        tp: hasTP ? 0 : null,
        exam: 0,
      };
      const avg = hasTP
        ? g.exam * 0.7 + g.ds * 0.2 + (g.tp ?? 0) * 0.1
        : g.exam * 0.8 + g.ds * 0.2;
      sum += avg;
      if (avg >= 10.0) passing++;
      count++;
    });
    return {
      avg: count > 0 ? (sum / count).toFixed(2) : "0.00",
      passRate: count > 0 ? Math.round((passing / count) * 100) : 0,
      totalEnrolled: count,
    };
  })();

  const handleSave = () => {
    const matched = activeTeachers.find((t) => t.nom === teacher);
    updateSubjectDetails({
      ...selectedSubjectForDetail,
      name: name.trim(),
      coeff: Number(coeff),
      ects: Number(ects),
      teacher,
      teacherEmail: matched?.email || selectedSubjectForDetail.teacherEmail,
      hasTP,
    });
    setIsEditing(false);
  };

  return (
    <div className="overlay centered" onMouseDown={closeSubjectDetail}>
      <div className="modal" style={{ maxWidth: "620px" }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <span className="eyebrow">UNITÉ D'ENSEIGNEMENT</span>
            <h2>
              {selectedSubjectForDetail.code} · {selectedSubjectForDetail.name}
            </h2>
            <p>Fiche pédagogique détaillée et configuration d’évaluation.</p>
          </div>
          <button onClick={closeSubjectDetail}>×</button>
        </div>

        <div className="modal-body">
          {/* Quick Metrics Bar */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "8px",
              marginBottom: "16px",
            }}
          >
            <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>COEFFICIENT</span>
              <strong style={{ fontSize: "16px" }}>{selectedSubjectForDetail.coeff.toFixed(1)}</strong>
            </div>
            <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>CRÉDITS ECTS</span>
              <strong style={{ fontSize: "16px" }}>{selectedSubjectForDetail.ects} ECTS</strong>
            </div>
            <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>MOYENNE PROMO</span>
              <strong style={{ fontSize: "16px" }}>{courseStats.avg} / 20</strong>
            </div>
            <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>RÉUSSITE</span>
              <strong style={{ fontSize: "16px", color: "#059669" }}>{courseStats.passRate}%</strong>
            </div>
          </div>

          {/* Form or Info View */}
          {isEditing ? (
            <div className="form-grid">
              <label className="wide">
                Intitulé de la matière
                <input value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label>
                Coefficient (≥ 1.0)
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  value={coeff}
                  onChange={(e) => setCoeff(Number(e.target.value))}
                />
              </label>
              <label>
                Crédits ECTS (1 à 30)
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={ects}
                  onChange={(e) => setEcts(Number(e.target.value))}
                />
              </label>
              <label className="wide">
                Enseignant responsable
                <select value={teacher} onChange={(e) => setTeacher(e.target.value)}>
                  {activeTeachers.map((t) => (
                    <option key={t.id} value={t.nom}>
                      {t.nom} {t.email ? `(${t.email})` : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="toggle-row wide" style={{ marginTop: "6px" }}>
                <button
                  type="button"
                  className={`toggle ${hasTP ? "on" : ""}`}
                  onClick={() => setHasTP(!hasTP)}
                >
                  <span />
                </button>
                <span>Inclure Travaux Pratiques (TP: 10% / DS: 20% / Exam: 70%)</span>
              </label>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <span style={{ fontSize: "11px", color: "#64748b" }}>ENSEIGNANT RESPONSABLE</span>
                <p style={{ margin: "2px 0 0", fontWeight: 600, fontSize: "14px" }}>
                  {selectedSubjectForDetail.teacher}
                </p>
              </div>
              <div>
                <span style={{ fontSize: "11px", color: "#64748b" }}>FORMULE DE NOTATION EN VIGUEUR</span>
                <p style={{ margin: "4px 0 0" }}>
                  <Badge tone={selectedSubjectForDetail.hasTP ? "blue" : "slate"}>
                    {selectedSubjectForDetail.hasTP
                      ? "70% Examen + 20% Devoir Surveillé + 10% Travaux Pratiques"
                      : "80% Examen + 20% Devoir Surveillé"}
                  </Badge>
                </p>
              </div>
              <div>
                <span style={{ fontSize: "11px", color: "#64748b" }}>EFFECTIF ASSOCIÉ</span>
                <p style={{ margin: "2px 0 0", color: "#334155" }}>
                  {courseStats.totalEnrolled} étudiants inscrits
                  {selectedSubjectForDetail.classes?.length
                    ? ` (${selectedSubjectForDetail.classes.join(", ")})`
                    : ""}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="drawer-foot">
          {isEditing && role === "Administration" ? (
            <>
              <Button variant="secondary" onClick={() => setIsEditing(false)}>
                Annuler
              </Button>
              <Button onClick={handleSave}>Enregistrer</Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={closeSubjectDetail}>
                Fermer
              </Button>
              {role === "Administration" && (
                <Button icon="edit" onClick={() => setIsEditing(true)}>
                  Modifier la matière
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
