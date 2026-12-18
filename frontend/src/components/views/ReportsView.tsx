import { useMemo } from "react";
import { Icon } from "../common/Icon";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { PageHeader } from "../common/PageHeader";
import { MetricCard } from "../common/MetricCard";
import { computeDeliberationForStudent } from "../../utils/lmd";
import { exportToCSV } from "../../utils/csv";
import { useApp } from "../../context/AppContext";

export function ReportsView() {
  const { students, subjects, grades, claims, showToast, openTranscript, role } = useApp();

  const activeStudents = useMemo(() => students.filter((s) => s.active), [students]);

  const deliberations = useMemo(() => {
    return activeStudents
      .map((st) => computeDeliberationForStudent(st, subjects, grades))
      .sort((a, b) => b.gpa - a.gpa);
  }, [activeStudents, subjects, grades]);

  // Overall Statistics
  const stats = useMemo(() => {
    if (deliberations.length === 0)
      return {
        avgGPA: "0.00",
        admisCount: 0,
        rachatCount: 0,
        ajourneCount: 0,
        successRate: "0%",
      };

    const sum = deliberations.reduce((acc, d) => acc + d.gpa, 0);
    const avgGPA = (sum / deliberations.length).toFixed(2);
    const admisCount = deliberations.filter((d) => d.status === "ADMIS").length;
    const rachatCount = deliberations.filter((d) => d.status === "ADMIS PAR RACHAT").length;
    const ajourneCount = deliberations.filter((d) => d.status === "AJOURNÉ").length;
    const successRate = `${Math.round(((admisCount + rachatCount) / deliberations.length) * 100)}%`;

    return {
      avgGPA,
      admisCount,
      rachatCount,
      ajourneCount,
      successRate,
    };
  }, [deliberations]);

  if (role !== "Administration") {
    return (
      <div className="panel" style={{ padding: "40px", textAlign: "center" }}>
        <Icon name="alert" size={32} />
        <h3 style={{ marginTop: "12px", color: "#1e293b" }}>Accès Restreint · Scolarité Centrale</h3>
        <p style={{ color: "#64748b", maxWidth: "480px", margin: "8px auto 20px", fontSize: "14px" }}>
          La génération des synthèses ministérielles, bilans de promotion LMD et exports CSV consolidés de l'établissement est réservée à la Scolarité Centrale (Administration).
        </p>
      </div>
    );
  }

  // Export handlers
  const handleExportAllStudents = () => {
    const headers = ["Matricule", "Nom", "Prénom", "Classe", "Filière", "Email", "Statut"];
    const rows = students.map((s) => [
      s.id,
      s.lastName,
      s.firstName,
      s.class,
      s.filiere,
      s.email,
      s.active ? "Actif" : "Archivé",
    ]);
    exportToCSV("export_global_etudiants.csv", headers, rows);
    showToast("Export global de tous les étudiants téléchargé.");
  };

  const maxEcts = useMemo(() => {
    return subjects.reduce((sum, s) => sum + (s.ects || 0), 0) || 30;
  }, [subjects]);
  const rachatThreshold = Math.ceil(maxEcts * 0.75);

  const handleExportDeliberations = () => {
    const headers = [
      "Rang",
      "Matricule",
      "Nom",
      "Classe",
      "Moyenne Générale",
      "Crédits ECTS",
      "Mention",
      "Décision Finale",
    ];
    const rows = deliberations.map((d, i) => [
      i + 1,
      d.student.id,
      d.student.name,
      d.student.class,
      d.gpa.toFixed(2),
      `${d.totalEcts} / ${maxEcts}`,
      d.mention,
      d.status,
    ]);
    exportToCSV("proces_verbal_deliberation_lmd.csv", headers, rows);
    showToast("Procès-verbal de délibération LMD exporté en CSV.");
  };

  const handleExportClaimsReport = () => {
    const headers = [
      "ID Dossier",
      "Matricule",
      "Étudiant",
      "Matière",
      "Épreuve",
      "Note Initiale",
      "Statut",
      "Justification",
    ];
    const rows = claims.map((c) => [
      c.id,
      c.studentId,
      c.studentName,
      c.subjectCode,
      c.evalType,
      c.currentScore,
      c.status,
      c.justification,
    ]);
    exportToCSV("rapport_audit_reclamations.csv", headers, rows);
    showToast("Rapport d'audit des réclamations exporté.");
  };

  return (
    <>
      <PageHeader
        eyebrow="CENTRE DE STATISTIQUES & EXPORTS LMD"
        title="Rapports d’audit & Exports officiels"
        description="Génération des procès-verbaux de jurys, bilans de promotion et exports CSV pour archivage ministériel."
        actions={
          <div style={{ display: "flex", gap: "8px" }}>
            <Button
              variant="secondary"
              icon="printer"
              onClick={() => openTranscript(deliberations[0]?.student.id)}
            >
              Imprimer PV officiel
            </Button>
            <Button icon="download" onClick={handleExportDeliberations}>
              Exporter tout le jury (CSV)
            </Button>
          </div>
        }
      />

      <div className="metrics">
        <MetricCard
          label="Taux de réussite global"
          value={stats.successRate}
          trend="+3,4%"
          icon="jury"
          tone="green"
        />
        <MetricCard
          label="Moyenne générale promo"
          value={`${stats.avgGPA} / 20`}
          trend="+0,8"
          icon="grades"
          tone="blue"
        />
        <MetricCard
          label="Admis directs (GPA ≥ 10)"
          value={String(stats.admisCount)}
          trend="Validation intégrale"
          icon="check"
          tone="violet"
        />
        <MetricCard
          label="Admis par rachat"
          value={String(stats.rachatCount)}
          trend="Compensation LMD"
          icon="claim"
          tone="amber"
        />
      </div>

      <div className="dashboard-grid">
        <section className="panel" style={{ padding: "20px" }}>
          <div className="panel-title" style={{ marginBottom: "16px" }}>
            <div>
              <h3>Bilan de progression LMD · Semestre 1</h3>
              <p>Répartition des décisions académiques</p>
            </div>
            <Badge tone="blue">Promotion 2026—2027</Badge>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <span>
                  <strong>Admis directs</strong> (GPA ≥ 10.00)
                </span>
                <b>
                  {stats.admisCount} étudiants (
                  {Math.round((stats.admisCount / (deliberations.length || 1)) * 100)}%)
                </b>
              </div>
              <div style={{ height: "8px", background: "#e2e8f0", borderRadius: "4px", overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    background: "#10b981",
                    width: `${(stats.admisCount / (deliberations.length || 1)) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <span>
                  <strong>Admis par rachat</strong> (9.0 ≤ GPA &lt; 10 et ≥ {rachatThreshold}/{maxEcts} ECTS)
                </span>
                <b>
                  {stats.rachatCount} étudiants (
                  {Math.round((stats.rachatCount / (deliberations.length || 1)) * 100)}%)
                </b>
              </div>
              <div style={{ height: "8px", background: "#e2e8f0", borderRadius: "4px", overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    background: "#f59e0b",
                    width: `${(stats.rachatCount / (deliberations.length || 1)) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <span>
                  <strong>Ajournés</strong> (GPA &lt; 10 avec compensation insuffisante)
                </span>
                <b>
                  {stats.ajourneCount} étudiants (
                  {Math.round((stats.ajourneCount / (deliberations.length || 1)) * 100)}%)
                </b>
              </div>
              <div style={{ height: "8px", background: "#e2e8f0", borderRadius: "4px", overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    background: "#ef4444",
                    width: `${(stats.ajourneCount / (deliberations.length || 1)) * 100}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="panel" style={{ padding: "20px" }}>
          <div className="panel-title" style={{ marginBottom: "16px" }}>
            <div>
              <h3>Hub d’exportation des données</h3>
              <p>Téléchargement instantané aux formats normalisés</p>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
              }}
            >
              <div>
                <strong>Dossiers étudiants complets</strong>
                <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                  Toutes les inscriptions avec matricules et contacts
                </p>
              </div>
              <Button variant="secondary" icon="download" onClick={handleExportAllStudents}>
                CSV
              </Button>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
              }}
            >
              <div>
                <strong>Procès-verbal de délibération LMD</strong>
                <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                  Moyennes générales, mentions et décisions du jury
                </p>
              </div>
              <Button variant="secondary" icon="download" onClick={handleExportDeliberations}>
                CSV
              </Button>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
              }}
            >
              <div>
                <strong>Rapport d’audit des réclamations</strong>
                <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                  Historique complet des contestations et résolutions
                </p>
              </div>
              <Button variant="secondary" icon="download" onClick={handleExportClaimsReport}>
                CSV
              </Button>
            </div>
          </div>
        </section>
      </div>

      <section className="panel table-panel" style={{ marginTop: "20px" }}>
        <div className="table-title">
          <div>
            <h3>Indicateurs de réussite par unité d’enseignement</h3>
            <span>Statistiques calculées sur l’ensemble de la promotion</span>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>CODE</th>
                <th>INTITULÉ DE LA MATIÈRE</th>
                <th>COEFF.</th>
                <th>ECTS</th>
                <th>ENSEIGNANT</th>
                <th>TAUX DE VALIDATION (≥ 10)</th>
                <th>TYPE D’ÉVALUATION</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((sub) => {
                const enrolled = activeStudents.filter(
                  (st) => !sub.classes || sub.classes.length === 0 || sub.classes.includes(st.class)
                );
                const passingStudents = enrolled.filter((st) => {
                  const g = grades[st.id]?.[sub.code] || { ds: 0, tp: sub.hasTP ? 0 : null, exam: 0 };
                  const avg = sub.hasTP
                    ? g.exam * 0.7 + g.ds * 0.2 + (g.tp ?? 0) * 0.1
                    : g.exam * 0.8 + g.ds * 0.2;
                  return avg >= 10.0;
                }).length;
                const passRate = Math.round((passingStudents / (enrolled.length || 1)) * 100);

                return (
                  <tr key={sub.code}>
                    <td>
                      <span className="code-chip">{sub.code}</span>
                    </td>
                    <td>
                      <strong>{sub.name}</strong>
                    </td>
                    <td>{sub.coeff.toFixed(1)}</td>
                    <td>{sub.ects} ECTS</td>
                    <td>{sub.teacher}</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontWeight: 600 }}>{passRate}%</span>
                        <div
                          style={{
                            width: "70px",
                            height: "6px",
                            background: "#e2e8f0",
                            borderRadius: "3px",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              height: "100%",
                              background: passRate >= 75 ? "#10b981" : passRate >= 50 ? "#f59e0b" : "#ef4444",
                              width: `${passRate}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>
                      <Badge tone={sub.hasTP ? "blue" : "slate"}>
                        {sub.hasTP ? "70% Ex + 20% DS + 10% TP" : "80% Ex + 20% DS"}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
