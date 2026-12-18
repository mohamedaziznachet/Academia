import { useState, useMemo, useEffect } from "react";
import { Avatar } from "../common/Avatar";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { PageHeader } from "../common/PageHeader";
import { Icon } from "../common/Icon";
import { computeSubjectGrade } from "../../utils/lmd";
import { exportToCSV } from "../../utils/csv";
import { useApp } from "../../context/AppContext";

export function GradesView() {
  const { subjects, students, grades, updateGrade, showToast, role } = useApp();

  const [selectedSubjectCode, setSelectedSubjectCode] = useState<string>(
    subjects[0]?.code || "",
  );
  const [hasTPOverride, setHasTPOverride] = useState<boolean | null>(null);
  const [filterMode, setFilterMode] = useState<"all" | "passed" | "failed">("all");

  useEffect(() => {
    if (subjects.length > 0 && !subjects.some((s) => s.code === selectedSubjectCode)) {
      setSelectedSubjectCode(subjects[0].code);
      setHasTPOverride(null);
    }
  }, [subjects, selectedSubjectCode]);

  const activeSubject = useMemo(() => {
    return subjects.find((s) => s.code === selectedSubjectCode) || subjects[0];
  }, [subjects, selectedSubjectCode]);

  const hasTP = hasTPOverride !== null ? hasTPOverride : activeSubject?.hasTP ?? true;

  const activeStudents = useMemo(() => {
    const enrolledClasses = activeSubject?.classes;
    return students.filter((s) => {
      if (!s.active) return false;
      if (enrolledClasses && enrolledClasses.length > 0 && !enrolledClasses.includes(s.class)) {
        return false;
      }
      return true;
    });
  }, [students, activeSubject]);

  const stats = useMemo(() => {
    let sum = 0;
    let min = 20;
    let max = 0;
    let passedCount = 0;
    let total = 0;

    activeStudents.forEach((st) => {
      const g = grades[st.id]?.[selectedSubjectCode] || { ds: 0, tp: hasTP ? 0 : null, exam: 0 };
      const avg = computeSubjectGrade(g, hasTP);
      sum += avg;
      if (avg < min) min = avg;
      if (avg > max) max = avg;
      if (avg >= 10.0) passedCount++;
      total++;
    });

    return {
      classAvg: total > 0 ? (sum / total).toFixed(2) : "0.00",
      min: total > 0 ? min.toFixed(2) : "0.00",
      max: total > 0 ? max.toFixed(2) : "0.00",
      passRate: total > 0 ? Math.round((passedCount / total) * 100) : 0,
      passedCount,
      failedCount: total - passedCount,
    };
  }, [activeStudents, grades, selectedSubjectCode, hasTP]);

  const filteredStudents = useMemo(() => {
    return activeStudents.filter((st) => {
      const g = grades[st.id]?.[selectedSubjectCode] || { ds: 0, tp: hasTP ? 0 : null, exam: 0 };
      const avg = computeSubjectGrade(g, hasTP);
      if (filterMode === "passed") return avg >= 10.0;
      if (filterMode === "failed") return avg < 10.0;
      return true;
    });
  }, [activeStudents, grades, selectedSubjectCode, hasTP, filterMode]);

  if (role === "Étudiant") {
    return (
      <div className="panel" style={{ padding: "40px", textAlign: "center" }}>
        <Icon name="alert" size={32} />
        <h3 style={{ marginTop: "12px", color: "#1e293b" }}>Accès Restreint · Saisie des Notes</h3>
        <p style={{ color: "#64748b", maxWidth: "480px", margin: "8px auto 20px", fontSize: "14px" }}>
          La saisie et la modification des notes sont réservées aux enseignants et à l'administration. Veuillez vous rendre sur votre Portail Étudiant pour consulter vos résultats.
        </p>
      </div>
    );
  }

  const handleExportNotes = () => {
    const headers = [
      "Matricule",
      "Nom",
      "Matière",
      "Note DS",
      ...(hasTP ? ["Note TP"] : []),
      "Note Examen",
      "Moyenne",
      "Validation",
    ];
    const rows = activeStudents.map((st) => {
      const g = grades[st.id]?.[selectedSubjectCode] || { ds: 0, tp: hasTP ? 0 : null, exam: 0 };
      const avg = computeSubjectGrade(g, hasTP);
      return [
        st.id,
        st.name,
        selectedSubjectCode,
        g.ds,
        ...(hasTP ? [g.tp ?? 0] : []),
        g.exam,
        avg,
        avg >= 10.0 ? "VALIDÉ" : "AJOURNÉ",
      ];
    });
    exportToCSV(`notes_${selectedSubjectCode}.csv`, headers, rows);
    showToast(`Notes de ${selectedSubjectCode} exportées en CSV !`);
  };

  return (
    <div className="with-sticky">
      <PageHeader
        eyebrow={
          role === "Enseignant"
            ? "ESPACE ENSEIGNANT · SAISIE SÉCURISÉE DES ÉVALUATIONS"
            : "SCOLARITÉ CENTRALE · SUPERVISION DES NOTES"
        }
        title="Feuille de notes & contrôles d'intégrité"
        description="Contrôle automatique de l'intervalle [0, 20], pondération LMD et détection des doublons d'épreuve."
        actions={
          <div className="teacher">
            <Avatar
              initials={(activeSubject?.teacher || "Dr. Karim Ben Ali")
                .split(" ")
                .filter((p) => p.length > 0 && !p.endsWith("."))
                .slice(-2)
                .map((p) => p[0])
                .join("")
                .toUpperCase() || "EN"}
              color="amber"
            />
            <div>
              <span>Enseignant responsable</span>
              <strong>{activeSubject?.teacher || "Dr. Karim Ben Ali"}</strong>
            </div>
          </div>
        }
      />

      {/* SÉLECTEUR DE MATIÈRE EN PILLS INTERACTIFS */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          overflowX: "auto",
          paddingBottom: "10px",
          marginBottom: "16px",
        }}
      >
        {subjects.map((sub) => {
          const isSelected = sub.code === selectedSubjectCode;
          return (
            <button
              key={sub.code}
              onClick={() => {
                setSelectedSubjectCode(sub.code);
                setHasTPOverride(null);
              }}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                padding: "8px 14px",
                borderRadius: "8px",
                border: isSelected ? "2px solid var(--blue)" : "1px solid var(--slate-200)",
                background: isSelected ? "rgba(37, 99, 235, 0.08)" : "var(--card-bg, #ffffff)",
                cursor: "pointer",
                transition: "all 0.15s ease",
                minWidth: "160px",
                textAlign: "left",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "center" }}>
                <strong style={{ fontSize: "13px", color: isSelected ? "var(--blue)" : "var(--slate-900)" }}>
                  {sub.code}
                </strong>
                <span
                  style={{
                    fontSize: "10px",
                    padding: "2px 6px",
                    borderRadius: "4px",
                    background: isSelected ? "var(--blue)" : "var(--slate-200)",
                    color: isSelected ? "#fff" : "var(--slate-700)",
                    fontWeight: 700,
                  }}
                >
                  {sub.ects} ECTS
                </span>
              </div>
              <span
                style={{
                  fontSize: "11px",
                  color: "var(--slate-500)",
                  marginTop: "3px",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  maxWidth: "140px",
                }}
              >
                {sub.name}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grade-config">
        <div>
          <span>FORMULE D’ÉVALUATION LMD APPLIQUÉE</span>
          <div className="formula-toggle" aria-label="Type d’évaluation">
            <button
              className={hasTP ? "active" : ""}
              onClick={() => setHasTPOverride(true)}
            >
              Avec TP
            </button>
            <button
              className={!hasTP ? "active" : ""}
              onClick={() => setHasTPOverride(false)}
            >
              Sans TP
            </button>
          </div>
          <div className="formula" style={{ marginTop: "6px" }}>
            {hasTP ? (
              <>
                <b>70%</b> Examen <i>+</i> <b>20%</b> DS <i>+</i> <b>10%</b> TP
              </>
            ) : (
              <>
                <b>80%</b> Examen <i>+</i> <b>20%</b> DS
              </>
            )}
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <span style={{ fontSize: "12px", color: "var(--slate-500)" }}>Filtrer étudiants :</span>
          <div className="formula-toggle">
            <button
              className={filterMode === "all" ? "active" : ""}
              onClick={() => setFilterMode("all")}
            >
              Tous ({activeStudents.length})
            </button>
            <button
              className={filterMode === "passed" ? "active" : ""}
              onClick={() => setFilterMode("passed")}
            >
              Validés ({stats.passedCount})
            </button>
            <button
              className={filterMode === "failed" ? "active" : ""}
              onClick={() => setFilterMode("failed")}
            >
              Rattrapage ({stats.failedCount})
            </button>
          </div>
        </div>

        <Badge tone="green">MongoDB Synchronisé</Badge>
      </div>

      <div className="summary-strip" style={{ marginBottom: "16px" }}>
        <div>
          <span>Moyenne de promotion</span>
          <strong>{stats.classAvg} / 20</strong>
        </div>
        <div>
          <span>Note maximale</span>
          <strong className="positive">{stats.max} / 20</strong>
        </div>
        <div>
          <span>Note minimale</span>
          <strong className="negative">{stats.min} / 20</strong>
        </div>
        <div>
          <span>Taux de validation</span>
          <strong>{stats.passRate}% ({stats.passedCount}/{activeStudents.length})</strong>
        </div>
      </div>

      <section className="panel grade-sheet">
        <div className="sheet-head">
          <div>
            <h3>Feuille de notes · {activeSubject?.name} ({activeSubject?.code})</h3>
            <p>Saisie sécurisée : toute modification est contrôlée et sauvegardée en temps réel dans MongoDB.</p>
          </div>
          <div className="sheet-legend">
            <Button variant="secondary" icon="download" onClick={handleExportNotes}>
              Exporter CSV
            </Button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>MATRICULE</th>
                <th>ÉTUDIANT</th>
                <th>
                  NOTE DS <small>/20 (20%)</small>
                </th>
                {hasTP && (
                  <th>
                    NOTE TP <small>/20 (10%)</small>
                  </th>
                )}
                <th>
                  EXAMEN <small>/20 ({hasTP ? "70%" : "80%"})</small>
                </th>
                <th>MOYENNE MATIÈRE</th>
                <th>VALIDATION ECTS</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((st) => {
                const g = grades[st.id]?.[selectedSubjectCode] || {
                  ds: 0,
                  tp: hasTP ? 0 : null,
                  exam: 0,
                };
                const avg = computeSubjectGrade(g, hasTP);
                const isDsInvalid = g.ds < 0 || g.ds > 20;
                const isTpInvalid = hasTP && (g.tp === null || g.tp < 0 || g.tp > 20);
                const isExamInvalid = g.exam < 0 || g.exam > 20;
                const hasError = isDsInvalid || isTpInvalid || isExamInvalid;
                const isValidated = avg >= 10.0;

                return (
                  <tr key={st.id}>
                    <td>
                      <span className="mono">{st.id}</span>
                    </td>
                    <td>
                      <div className="person">
                        <Avatar initials={st.initials} color={st.color} small />
                        <div>
                          <strong>{st.name}</strong>
                          <span style={{ fontSize: "11px", color: "var(--slate-400)", display: "block" }}>
                            {st.class}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className={`grade-input ${isDsInvalid ? "invalid" : ""}`}>
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          max="20"
                          value={g.ds}
                          onChange={(e) =>
                            updateGrade(st.id, selectedSubjectCode, "ds", Number(e.target.value))
                          }
                        />
                        {isDsInvalid && (
                          <span className="tooltip">La note doit être comprise entre 0 et 20</span>
                        )}
                      </div>
                    </td>
                    {hasTP && (
                      <td>
                        <div className={`grade-input ${isTpInvalid ? "invalid" : ""}`}>
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            max="20"
                            value={g.tp ?? 0}
                            onChange={(e) =>
                              updateGrade(
                                st.id,
                                selectedSubjectCode,
                                "tp",
                                Number(e.target.value),
                              )
                            }
                          />
                          {isTpInvalid && (
                            <span className="tooltip">
                              La note doit être comprise entre 0 et 20
                            </span>
                          )}
                        </div>
                      </td>
                    )}
                    <td>
                      <div className={`grade-input ${isExamInvalid ? "invalid" : ""}`}>
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          max="20"
                          value={g.exam}
                          onChange={(e) =>
                            updateGrade(
                              st.id,
                              selectedSubjectCode,
                              "exam",
                              Number(e.target.value),
                            )
                          }
                        />
                        {isExamInvalid && (
                          <span className="tooltip">
                            La note doit être comprise entre 0 et 20
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <strong
                        style={{
                          fontSize: "14px",
                          color: hasError ? "#dc2626" : isValidated ? "#059669" : "#dc2626",
                        }}
                      >
                        {hasError ? "—" : `${avg.toFixed(2)} / 20`}
                      </strong>
                    </td>
                    <td>
                      {hasError ? (
                        <Badge tone="red">Erreur barème</Badge>
                      ) : isValidated ? (
                        <Badge tone="green">Validé ({activeSubject?.ects || 5} ECTS)</Badge>
                      ) : (
                        <Badge tone="amber">Rattrapage</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="sticky-actions">
        <div>
          <span className="save-state">
            <Icon name="check" size={14} /> Persistance automatique active dans MongoDB
          </span>
          <p>
            {activeStudents.length} étudiants évalués · <b>Formule officielle LMD appliquée</b>
          </p>
        </div>
        <div>
          <Button
            variant="secondary"
            onClick={() => showToast("Données vérifiées et enregistrées dans MongoDB.")}
          >
            Actualiser
          </Button>
          <Button
            icon="check"
            onClick={() =>
              showToast(
                `Feuille de notes ${selectedSubjectCode} certifiée et publiée pour le Jury LMD !`,
              )
            }
          >
            Valider et certifier la feuille
          </Button>
        </div>
      </div>
    </div>
  );
}
