import { useState, useMemo } from "react";
import { Avatar } from "../common/Avatar";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { PageHeader } from "../common/PageHeader";
import { Icon } from "../common/Icon";
import { computeDeliberationForStudent } from "../../utils/lmd";
import { exportToCSV } from "../../utils/csv";
import { useApp } from "../../context/AppContext";

export function JuryView() {
  const { students, subjects, grades, openTranscript, showToast, role } = useApp();

  const [soapModalOpen, setSoapModalOpen] = useState(false);
  const [selectedStudentForSoap, setSelectedStudentForSoap] = useState<string>("24-IOT-001");
  const [departementFilter, setDepartementFilter] = useState("all");
  const [filiereFilter, setFiliereFilter] = useState("all");
  const [classFilter, setClassFilter] = useState("all");

  const departements = useMemo(() => {
    return Array.from(new Set(students.map((s) => s.departement).filter(Boolean)));
  }, [students]);

  const filieres = useMemo(() => {
    const base =
      departementFilter === "all"
        ? students
        : students.filter((s) => s.departement === departementFilter);
    return Array.from(new Set(base.map((s) => s.filiere).filter(Boolean)));
  }, [students, departementFilter]);

  const classes = useMemo(() => {
    const base = students.filter((s) => {
      if (departementFilter !== "all" && s.departement !== departementFilter) return false;
      if (filiereFilter !== "all" && s.filiere !== filiereFilter) return false;
      return true;
    });
    return Array.from(new Set(base.map((s) => s.class))).filter(Boolean);
  }, [students, departementFilter, filiereFilter]);

  const activeStudents = useMemo(() => {
    return students.filter((s) => s.active);
  }, [students]);

  const maxEcts = useMemo(() => {
    return subjects.reduce((sum, s) => sum + (s.ects || 0), 0) || 30;
  }, [subjects]);
  const rachatThreshold = Math.ceil(maxEcts * 0.75);

  const deliberationResults = useMemo(() => {
    const list = activeStudents.map((st) => {
      return computeDeliberationForStudent(st, subjects, grades);
    });
    // Sort by GPA descending (Classement officiel)
    return list.sort((a, b) => b.gpa - a.gpa);
  }, [activeStudents, subjects, grades]);

  const filteredResults = useMemo(() => {
    return deliberationResults.filter((r) => {
      if (departementFilter !== "all" && r.student.departement !== departementFilter) return false;
      if (filiereFilter !== "all" && r.student.filiere !== filiereFilter) return false;
      if (classFilter !== "all" && r.student.class !== classFilter) return false;
      return true;
    });
  }, [deliberationResults, departementFilter, filiereFilter, classFilter]);

  const juryStats = useMemo(() => {
    if (filteredResults.length === 0)
      return { avg: "0.00", max: "0.00", min: "0.00", rachatRate: "0%" };
    const sum = filteredResults.reduce((acc, r) => acc + r.gpa, 0);
    const avg = (sum / filteredResults.length).toFixed(2);
    const max = filteredResults[0]?.gpa.toFixed(2) || "0.00";
    const min = filteredResults[filteredResults.length - 1]?.gpa.toFixed(2) || "0.00";
    const rachatCount = filteredResults.filter((r) => r.status === "ADMIS PAR RACHAT").length;
    const rachatRate = `${Math.round((rachatCount / filteredResults.length) * 100)}%`;
    return { avg, max, min, rachatRate };
  }, [filteredResults]);

  const soapStudent = useMemo(() => {
    return filteredResults.find((r) => r.student.id === selectedStudentForSoap) || filteredResults[0];
  }, [filteredResults, selectedStudentForSoap]);

  if (role !== "Administration") {
    return (
      <div className="panel" style={{ padding: "40px", textAlign: "center" }}>
        <Icon name="alert" size={32} />
        <h3 style={{ marginTop: "12px", color: "#1e293b" }}>Accès Restreint · Présidence du Jury LMD</h3>
        <p style={{ color: "#64748b", maxWidth: "480px", margin: "8px auto 20px", fontSize: "14px" }}>
          L'accès à la clôture des délibérations, au calcul de compensation, aux règles de rachat et aux procès-verbaux officiels est strictement réservé à la commission de délibération et à la Scolarité Centrale.
        </p>
      </div>
    );
  }

  const handleLaunchSoap = (studentMatricule?: string) => {
    const targetMat = studentMatricule || filteredResults[0]?.student.id || "24-INF-001";
    setSelectedStudentForSoap(targetMat);
    setSoapModalOpen(true);
  };

  const handleExportCSV = () => {
    const headers = [
      "Rang",
      "Matricule",
      "Nom",
      "Classe",
      "Crédits ECTS (/60)",
      "Moyenne Générale",
      "Mention",
      "Décision Jury",
    ];
    const rows = filteredResults.map((r, i) => [
      String(i + 1).padStart(2, "0"),
      r.student.id,
      r.student.name,
      r.student.class,
      `${r.totalEcts} / 60`,
      r.gpa,
      r.mention,
      r.status,
    ]);
    exportToCSV("deliberation_lmd_jury.csv", headers, rows);
    showToast("Tableau de délibération LMD exporté en CSV !");
  };

  return (
    <>
      <PageHeader
        eyebrow="SERVICE DÉLIBÉRATION LMD · MOTEUR SOA WSDL"
        title="Jury & résultats de délibération"
        description="Calcul de la moyenne générale pondérée, capitalisation des 45/60 crédits ECTS et attributions des mentions LMD."
        actions={
          <div style={{ display: "flex", gap: "10px" }}>
            <Button variant="secondary" icon="download" onClick={handleExportCSV}>
              Exporter CSV
            </Button>
            <Button icon="jury" onClick={() => handleLaunchSoap()}>
              Inspecteur SOAP WSDL
            </Button>
          </div>
        }
      />

      <div className="jury-selector">
        <div>
          <span>DÉPARTEMENT</span>
          <select
            value={departementFilter}
            onChange={(e) => {
              setDepartementFilter(e.target.value);
              setFiliereFilter("all");
              setClassFilter("all");
            }}
          >
            <option value="all">Tous les départements</option>
            {departements.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span>FILIÈRE</span>
          <select
            value={filiereFilter}
            onChange={(e) => {
              setFiliereFilter(e.target.value);
              setClassFilter("all");
            }}
          >
            <option value="all">Toutes les filières</option>
            {filieres.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span>PROMOTION / CLASSE</span>
          <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            <option value="all">Toutes les promotions ({students.length} inscrits)</option>
            {classes.map((c) => (
              <option key={c} value={c}>
                Promotion {c}
              </option>
            ))}
          </select>
        </div>
        <Badge tone="blue">PV de Jury Conforme LMD</Badge>
      </div>

      <div className="jury-overview">
        <section className="panel distribution">
          <div className="panel-title">
            <div>
              <h3>Distribution des moyennes générales</h3>
              <p>{filteredResults.length} étudiants délibérés · Échelle [0..20]</p>
            </div>
          </div>
          <div className="bars">
            {[
              {
                label: "0–8",
                count: filteredResults.filter((r) => r.gpa < 8).length,
                tone: "#ef4444",
              },
              {
                label: "8–10",
                count: filteredResults.filter((r) => r.gpa >= 8 && r.gpa < 10).length,
                tone: "#f59e0b",
              },
              {
                label: "10–12",
                count: filteredResults.filter((r) => r.gpa >= 10 && r.gpa < 12).length,
                tone: "#3b82f6",
              },
              {
                label: "12–14",
                count: filteredResults.filter((r) => r.gpa >= 12 && r.gpa < 14).length,
                tone: "#10b981",
              },
              {
                label: "14–16",
                count: filteredResults.filter((r) => r.gpa >= 14 && r.gpa < 16).length,
                tone: "#059669",
              },
              {
                label: "16–20",
                count: filteredResults.filter((r) => r.gpa >= 16).length,
                tone: "#7c3aed",
              },
            ].map((col) => {
              const heightPct = Math.min(100, Math.max(16, (col.count / (filteredResults.length || 1)) * 100));
              return (
                <div key={col.label}>
                  <span
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: col.count > 0 ? col.tone : "var(--slate-200)",
                    }}
                    title={`${col.count} étudiant(s)`}
                  />
                  <small>{col.label}</small>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel jury-stats">
          <div>
            <span>Moyenne générale de classe</span>
            <strong>
              {juryStats.avg}
              <small>/20</small>
            </strong>
            <b className="positive">Calcul pondéré ECTS</b>
          </div>
          <div>
            <span>Major de promotion (Rang 1)</span>
            <strong>
              {juryStats.max}
              <small>/20</small>
            </strong>
            <b style={{ color: "var(--blue)" }}>{filteredResults[0]?.student.name || "—"}</b>
          </div>
          <div>
            <span>Note minimale de cohorte</span>
            <strong>
              {juryStats.min}
              <small>/20</small>
            </strong>
            <b>{filteredResults[filteredResults.length - 1]?.student.name || "—"}</b>
          </div>
          <div>
            <span>Taux de compensation (Rachat)</span>
            <strong>{juryStats.rachatRate}</strong>
            <b>Règle ≥ {rachatThreshold}/{maxEcts} ECTS (75%)</b>
          </div>
        </section>
      </div>

      <section className="panel table-panel">
        <div className="table-title">
          <div>
            <h3>Tableau maître de délibération (Classement officiel)</h3>
            <span>Résultats ordonnés par moyenne générale décroissante</span>
          </div>
          <Button
            variant="secondary"
            icon="file"
            onClick={() => openTranscript(filteredResults[0]?.student.id || "24-INF-001")}
          >
            Aperçu bulletin du major
          </Button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>RANG</th>
                <th>ÉTUDIANT</th>
                <th>ECTS CAPITALISÉS</th>
                <th>MOYENNE GÉNÉRALE</th>
                <th>MENTION LMD</th>
                <th>DÉCISION DU JURY</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredResults.map((r, i) => (
                <tr key={r.student.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <span className={`rank ${i < 3 ? "top" : ""}`}>
                        {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                  </td>
                  <td>
                    <div className="person">
                      <Avatar initials={r.student.initials} color={r.student.color} small />
                      <div>
                        <strong>{r.student.name}</strong>
                        <span className="mono" style={{ fontSize: "11px", color: "var(--slate-400)" }}>
                          {r.student.id} · {r.student.class}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px", minWidth: "120px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                        <strong>{r.totalEcts} / {maxEcts} ECTS</strong>
                        <span style={{ color: r.totalEcts >= rachatThreshold ? "#10b981" : "#ef4444", fontSize: "11px" }}>
                          {Math.round((r.totalEcts / maxEcts) * 100)}%
                        </span>
                      </div>
                      <div style={{ height: "6px", background: "var(--slate-200)", borderRadius: "3px", overflow: "hidden" }}>
                        <div
                          style={{
                            height: "100%",
                            width: `${Math.min(100, (r.totalEcts / maxEcts) * 100)}%`,
                            background: r.totalEcts >= rachatThreshold ? "#10b981" : "#ef4444",
                            borderRadius: "3px",
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td>
                    <strong style={{ fontSize: "15px", color: r.gpa >= 10 ? "#059669" : "#dc2626" }}>
                      {r.gpa.toFixed(2)} / 20
                    </strong>
                  </td>
                  <td>
                    <span style={{ fontWeight: 500 }}>{r.mention}</span>
                  </td>
                  <td>
                    <Badge
                      tone={
                        r.status === "ADMIS"
                          ? "green"
                          : r.status === "ADMIS PAR RACHAT"
                            ? "amber"
                            : "red"
                      }
                    >
                      {r.status}
                    </Badge>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        className="button button-secondary"
                        style={{ padding: "4px 8px", fontSize: "11px" }}
                        onClick={() => openTranscript(r.student.id)}
                        title="Voir le relevé de notes officiel"
                      >
                        <Icon name="eye" size={13} /> Relevé PDF
                      </button>
                      <button
                        className="button button-secondary"
                        style={{ padding: "4px 8px", fontSize: "11px" }}
                        onClick={() => handleLaunchSoap(r.student.id)}
                        title="Inspecter l'enveloppe SOAP WSDL pour cet étudiant"
                      >
                        XML SOAP
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* MODALE D'INSPECTION SOAP WSDL INTERACTIVE */}
      {soapModalOpen && soapStudent && (
        <div className="drawer-overlay" onClick={() => setSoapModalOpen(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: "750px", width: "90%" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="mono" style={{ fontSize: "12px", color: "var(--blue)" }}>
                  SERVICE WEB SOAP WSDL · ARCHITECTURE SOA
                </span>
                <h3 style={{ margin: "4px 0" }}>
                  Enveloppe SOAP de Délibération : {soapStudent.student.name}
                </h3>
              </div>
              <button
                className="icon-button"
                onClick={() => setSoapModalOpen(false)}
                style={{ border: 0, background: "none" }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: "16px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>
              <div
                style={{
                  background: "var(--slate-50)",
                  border: "1px solid var(--slate-200)",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              >
                <strong>Endpoint SOAP : </strong>
                <code>http://localhost:5000/soap/deliberation?wsdl</code>
                <br />
                <strong>Port WSDL : </strong>
                <code>DeliberationPort (Operation: DelibererEtudiant)</code>
              </div>

              <div>
                <strong style={{ fontSize: "12px", display: "block", marginBottom: "6px" }}>
                  1. Enveloppe SOAP Request (Requête client XML) :
                </strong>
                <pre
                  style={{
                    background: "#0f172a",
                    color: "#38bdf8",
                    padding: "12px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    overflowX: "auto",
                    margin: 0,
                  }}
                >
{`<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:sig="http://siga.tn/soap/deliberation">
   <soapenv:Header/>
   <soapenv:Body>
      <sig:DelibererEtudiant>
         <sig:matricule>${soapStudent.student.id}</sig:matricule>
      </sig:DelibererEtudiant>
   </soapenv:Body>
</soapenv:Envelope>`}
                </pre>
              </div>

              <div>
                <strong style={{ fontSize: "12px", display: "block", marginBottom: "6px" }}>
                  2. Enveloppe SOAP Response (Réponse certifiée du moteur LMD) :
                </strong>
                <pre
                  style={{
                    background: "#0f172a",
                    color: "#4ade80",
                    padding: "12px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    overflowX: "auto",
                    margin: 0,
                  }}
                >
{`<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
   <soapenv:Body>
      <sig:DelibererEtudiantResponse>
         <sig:resultat>
            <sig:matricule>${soapStudent.student.id}</sig:matricule>
            <sig:nomComplet>${soapStudent.student.name}</sig:nomComplet>
            <sig:moyenneGenerale>${soapStudent.gpa.toFixed(2)}</sig:moyenneGenerale>
            <sig:totalCreditsECTS>${soapStudent.totalEcts}</sig:totalCreditsECTS>
            <sig:decision>${soapStudent.status}</sig:decision>
            <sig:mention>${soapStudent.mention}</sig:mention>
            <sig:dateDeliberation>${new Date().toISOString()}</sig:dateDeliberation>
         </sig:resultat>
      </sig:DelibererEtudiantResponse>
   </soapenv:Body>
</soapenv:Envelope>`}
                </pre>
              </div>
            </div>

            <div className="modal-foot">
              <Button variant="secondary" onClick={() => setSoapModalOpen(false)}>
                Fermer
              </Button>
              <Button
                icon="check"
                onClick={() => {
                  setSoapModalOpen(false);
                  showToast(`Calcul SOAP certifié pour l'étudiant ${soapStudent.student.name} !`);
                }}
              >
                Valider la délibération
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
