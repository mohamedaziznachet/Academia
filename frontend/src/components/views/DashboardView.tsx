import { useMemo } from "react";
import type { IconName, View } from "../../types";
import { Icon } from "../common/Icon";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { PageHeader } from "../common/PageHeader";
import { MetricCard } from "../common/MetricCard";
import { useApp } from "../../context/AppContext";
import { computeCohortDeliberations } from "../../utils/lmd";

export function DashboardView() {
  const { setView, students, subjects, grades, pendingClaimsCount, setStudentDrawer, role } = useApp();
  const activeStudents = useMemo(() => students.filter((s) => s.active), [students]);
  const activeStudentsCount = activeStudents.length;

  // Calcul 100% réel du taux de réussite sur la cohorte
  const cohort = useMemo(() => {
    return computeCohortDeliberations(students, subjects, grades);
  }, [students, subjects, grades]);

  const passRate = useMemo(() => {
    if (cohort.length === 0) return "0.0%";
    const passed = cohort.filter((d) => d.status === "ADMIS" || d.status === "ADMIS PAR RACHAT").length;
    return `${((passed / cohort.length) * 100).toFixed(1)}%`;
  }, [cohort]);

  // Calcul du score d'avancement des délibérations
  const readinessPercent = useMemo(() => {
    let score = 0;
    if (activeStudentsCount > 0) score += 25;
    if (subjects.length > 0) score += 25;
    if (activeStudentsCount > 0 && Object.keys(grades).length >= activeStudentsCount) score += 30;
    if (pendingClaimsCount === 0) score += 20;
    else score += 10;
    return Math.min(score, 100);
  }, [activeStudentsCount, subjects.length, grades, pendingClaimsCount]);

  // Répartition par Département & Filière
  const departmentBreakdown = useMemo(() => {
    const map: Record<
      string,
      { departement: string; filiere: string; studentCount: number; subjectCount: number; avgGpa: string }
    > = {};

    for (const st of activeStudents) {
      const dept = st.departement || "Département Informatique";
      const fil = st.filiere || "Informatique";
      const key = `${dept}::${fil}`;
      if (!map[key]) {
        map[key] = { departement: dept, filiere: fil, studentCount: 0, subjectCount: 0, avgGpa: "0.00" };
      }
      map[key].studentCount += 1;
    }

    for (const key of Object.keys(map)) {
      const { departement, filiere } = map[key];
      map[key].subjectCount = subjects.filter(
        (s) => (s.departement || "Département Informatique") === departement && (s.filiere || "Informatique") === filiere
      ).length;

      const groupResults = cohort.filter(
        (d) => (d.student.departement || "Département Informatique") === departement && (d.student.filiere || "Informatique") === filiere
      );
      if (groupResults.length > 0) {
        const sum = groupResults.reduce((acc, r) => acc + r.gpa, 0);
        map[key].avgGpa = (sum / groupResults.length).toFixed(2);
      }
    }

    return Object.values(map).filter((item) => role === "Administration" || item.subjectCount > 0);
  }, [activeStudents, subjects, cohort, role]);

  return (
    <>
      <PageHeader
        eyebrow={
          role === "Enseignant"
            ? "ESPACE ENSEIGNANT · SUIVI PÉDAGOGIQUE"
            : "SCOLARITÉ CENTRALE · PILOTAGE DU SEMESTRE"
        }
        title={role === "Enseignant" ? "Tableau de bord enseignant" : "Tableau de bord académique"}
        description={
          role === "Enseignant"
            ? "Suivi de la complétude des feuilles d'évaluation, modules pédagogiques et requêtes étudiantes."
            : "État d'avancement des saisies, délibérations LMD et réclamations synchronisées avec MongoDB."
        }
        actions={
          role === "Administration" ? (
            <Button icon="plus" onClick={() => setStudentDrawer(true)}>
              Ajouter un étudiant
            </Button>
          ) : (
            <Button icon="edit" onClick={() => setView("grades")}>
              Saisir les notes
            </Button>
          )
        }
      />
      <div className="metrics">
        <MetricCard
          label="Étudiants actifs"
          value={String(activeStudentsCount)}
          trend={`${students.length} au total`}
          icon="users"
        />
        <MetricCard
          label="Matières configurées"
          value={String(subjects.length)}
          trend="Semestre 1"
          icon="book"
          tone="violet"
        />
        <MetricCard
          label="Taux de réussite LMD"
          value={passRate}
          trend={`${cohort.filter((d) => d.status !== "AJOURNÉ").length} admis`}
          icon="jury"
          tone="green"
        />
        <MetricCard
          label="Réclamations en attente"
          value={String(pendingClaimsCount)}
          trend={pendingClaimsCount > 0 ? "Action requise" : "À jour"}
          icon="claim"
          tone="amber"
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel semester-board">
          <div className="semester-board-head">
            <div>
              <span className="section-index">S1 · 2026/27</span>
              <h3>Préparation des délibérations</h3>
              <p>Licence 2 & 3 Informatique · Session normale</p>
            </div>
            <div className="readiness-score">
              <span>PRÊT À DÉLIBÉRER</span>
              <strong>
                {readinessPercent}<small>%</small>
              </strong>
            </div>
          </div>
          <div className="readiness-track">
            <i style={{ width: `${readinessPercent}%` }} />
          </div>
          <div className="readiness-list">
            {[
              ["01", "Dossiers étudiants inscrits", `${activeStudentsCount} actifs`, "Conforme", "green"],
              ["02", "Configuration catalogue pédagogique", `${subjects.length} matières ECTS`, "Terminé", "green"],
              ["03", "Saisie des notes & épreuves", `${Object.keys(grades).length} dossiers notés`, "À vérifier", "blue"],
              [
                "04",
                "Réclamations pré-jury",
                `${pendingClaimsCount} en attente`,
                pendingClaimsCount > 0 ? "Action requise" : "Traité",
                pendingClaimsCount > 0 ? "amber" : "green",
              ],
            ].map(([index, label, detail, status, tone]) => (
              <button
                className="readiness-row"
                key={index}
                onClick={() =>
                  setView(
                    index === "04"
                      ? "claims"
                      : index === "03"
                        ? "grades"
                        : index === "02"
                          ? "catalog"
                          : "students",
                  )
                }
              >
                <span className="readiness-index">{index}</span>
                <span className="readiness-label">
                  <strong>{label}</strong>
                  <small>{detail}</small>
                </span>
                <Badge tone={tone as any}>{status}</Badge>
              </button>
            ))}
          </div>
        </section>
        <div className="dashboard-actions">
          <button type="button" className="action-card" onClick={() => setView("grades")}>
            <span className="action-icon">
              <Icon name="grades" />
            </span>
            <strong>Saisie des notes</strong>
            <p>Remplissage des épreuves DS, Examen et TP avec validation temps réel [0..20].</p>
          </button>

          {role === "Administration" ? (
            <button type="button" className="action-card" onClick={() => setView("jury")}>
              <span className="action-icon action-icon-jury">
                <Icon name="jury" />
              </span>
              <strong>Procès-verbal de jury</strong>
              <p>Calcul de la moyenne générale, compensation LMD et consultation SOAP WSDL.</p>
            </button>
          ) : (
            <button type="button" className="action-card" onClick={() => setView("catalog")}>
              <span className="action-icon">
                <Icon name="book" />
              </span>
              <strong>Catalogue des matières</strong>
              <p>Consultation des unités d’enseignement, syllabus, coefficients et crédits ECTS.</p>
            </button>
          )}

          <button type="button" className="action-card" onClick={() => setView("claims")}>
            <span className="action-icon action-icon-claims">
              <Icon name="claim" />
            </span>
            <strong>Circuit des réclamations</strong>
            <p>
              {role === "Administration"
                ? "Traitement des contestations avec rectification automatique des notes."
                : "Vérification des réclamations et des copies déposées par les étudiants."}
            </p>
          </button>

          {role === "Administration" ? (
            <button type="button" className="action-card" onClick={() => setView("reports")}>
              <span className="action-icon">
                <Icon name="report" />
              </span>
              <strong>Rapports & Exports CSV</strong>
              <p>Génération de fichiers officiels pour l'administration et archivage académique.</p>
            </button>
          ) : (
            <button type="button" className="action-card" onClick={() => setView("students")}>
              <span className="action-icon">
                <Icon name="users" />
              </span>
              <strong>Liste des étudiants</strong>
              <p>Consultation des promotions, fiches de contact et dossiers académiques.</p>
            </button>
          )}
        </div>
      </div>

      {departmentBreakdown.length > 0 && (
        <section className="panel table-panel" style={{ marginTop: "18px" }}>
          <div className="table-title">
            <div>
              <h3>Répartition par Département & Filière</h3>
              <span>Organisation académique des promotions, matières et moyennes</span>
            </div>
            <Badge tone="blue">{departmentBreakdown.length} filière(s)</Badge>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>DÉPARTEMENT</th>
                  <th>FILIÈRE</th>
                  <th>ÉTUDIANTS ACTIFS</th>
                  <th>MATIÈRES</th>
                  <th>MOYENNE GÉNÉRALE</th>
                </tr>
              </thead>
              <tbody>
                {departmentBreakdown.map((item) => (
                  <tr key={`${item.departement}-${item.filiere}`}>
                    <td>
                      <strong>{item.departement}</strong>
                    </td>
                    <td>
                      <Badge tone="blue">{item.filiere}</Badge>
                    </td>
                    <td>{item.studentCount}</td>
                    <td>{item.subjectCount}</td>
                    <td>
                      <strong style={{ color: Number(item.avgGpa) >= 10 ? "#059669" : "#dc2626" }}>
                        {item.avgGpa} / 20
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
