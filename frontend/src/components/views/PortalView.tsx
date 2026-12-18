import { useMemo } from "react";
import { Avatar } from "../common/Avatar";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { PageHeader } from "../common/PageHeader";
import { Icon } from "../common/Icon";
import { computeDeliberationForStudent } from "../../utils/lmd";
import { useApp } from "../../context/AppContext";

export function PortalView() {
  const {
    portalStudent,
    students,
    subjects,
    grades,
    claims,
    openClaimModal,
    openTranscript,
    setSelectedPortalStudentId,
    role,
  } = useApp();

  const studentSubjects = useMemo(() => {
    if (!portalStudent.class) return subjects;
    return subjects.filter(
      (s) => !s.classes || s.classes.length === 0 || s.classes.includes(portalStudent.class)
    );
  }, [subjects, portalStudent.class]);

  const deliberation = useMemo(() => {
    return computeDeliberationForStudent(portalStudent, studentSubjects, grades);
  }, [portalStudent, studentSubjects, grades]);

  const maxEcts = useMemo(() => {
    return studentSubjects.reduce((sum, s) => sum + (s.ects || 0), 0) || 30;
  }, [studentSubjects]);
  const rachatThreshold = Math.ceil(maxEcts * 0.75);

  const studentClaims = useMemo(() => {
    return claims.filter((c) => c.studentId === portalStudent.id);
  }, [claims, portalStudent.id]);

  const activeClaim = studentClaims[0];

  return (
    <>
      <PageHeader
        eyebrow="ESPACE PERSONNEL ÉTUDIANT"
        title={`Bonjour, ${portalStudent.firstName}`}
        description="Consultez vos notes certifiées, votre moyenne semestrielle et déposez une réclamation si nécessaire."
        actions={
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            {/* Student Switcher pour l'Administration uniquement */}
            {role === "Administration" && (
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ fontSize: "12px", color: "#64748b" }}>Inspecter étudiant :</span>
                <select
                  value={portalStudent.id}
                  onChange={(e) => setSelectedPortalStudentId(e.target.value)}
                  style={{ padding: "6px 10px", borderRadius: "6px", fontSize: "13px" }}
                >
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.id})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <Button icon="download" onClick={() => openTranscript(portalStudent.id)}>
              Télécharger le bulletin officiel
            </Button>
          </div>
        }
      />

      <div className="student-id-strip">
        <div>
          <Avatar initials={portalStudent.initials} color={portalStudent.color} />
          <span>
            <strong>{portalStudent.name}</strong>
            <small>Matricule {portalStudent.id}</small>
          </span>
        </div>
        <div>
          <span>FILIÈRE</span>
          <strong>{portalStudent.filiere}</strong>
        </div>
        <div>
          <span>CLASSE</span>
          <strong>{portalStudent.class}</strong>
        </div>
        <div>
          <span>ANNÉE UNIVERSITAIRE</span>
          <strong>2026—2027 · Semestre 1</strong>
        </div>
      </div>

      <section className="status-hero">
        <div className="hero-gpa">
          <span>MOYENNE GÉNÉRALE</span>
          <strong>
            {deliberation.gpa.toFixed(2)}
            <small>/20</small>
          </strong>
          <p>
            Mention <b>{deliberation.mention}</b>
          </p>
        </div>
        <div className="hero-progress">
          <div>
            <span>Crédits ECTS capitalisés</span>
            <strong>
              {deliberation.totalEcts} <small>/ {maxEcts} ECTS</small>
            </strong>
          </div>
          <div className="progress">
            <i
              style={{
                width: `${Math.min(100, (deliberation.totalEcts / maxEcts) * 100)}%`,
              }}
            />
          </div>
          <p>
            {deliberation.totalEcts >= rachatThreshold
              ? "Condition de rachat / admission remplie"
              : `Encore ${rachatThreshold - deliberation.totalEcts} crédits pour le seuil de rachat (75%)`}
          </p>
        </div>
        <div className="hero-decision">
          <span>DÉCISION DU JURY</span>
          <Badge
            tone={
              deliberation.status === "ADMIS"
                ? "green"
                : deliberation.status === "ADMIS PAR RACHAT"
                  ? "amber"
                  : "red"
            }
          >
            {deliberation.status}
          </Badge>
          <p>Session normale · PV officiel</p>
        </div>
      </section>

      <section className="panel table-panel">
        <div className="table-title">
          <div>
            <h3>Détail des résultats par matière</h3>
            <span>Semestre 1 · {deliberation.subjectBreakdown.length} unités d’enseignement</span>
          </div>
          <Badge tone="green">Notes publiées</Badge>
        </div>
        <div className="table-wrap grades-detail">
          <table>
            <thead>
              <tr>
                <th>CODE</th>
                <th>MATIÈRE</th>
                <th>COEFF.</th>
                <th>ECTS</th>
                <th>NOTE DS</th>
                <th>NOTE TP</th>
                <th>EXAMEN</th>
                <th>MOYENNE</th>
                <th>STATUT UE</th>
                <th>CONTESTATION</th>
              </tr>
            </thead>
            <tbody>
              {deliberation.subjectBreakdown.map((item) => (
                <tr key={item.subject.code}>
                  <td>
                    <span className="code-chip">{item.subject.code}</span>
                  </td>
                  <td>
                    <strong>{item.subject.name}</strong>
                  </td>
                  <td>{item.subject.coeff.toFixed(1)}</td>
                  <td>{item.subject.ects}</td>
                  <td>{item.grade.ds.toFixed(1)}</td>
                  <td>{item.grade.tp !== null ? item.grade.tp.toFixed(1) : "—"}</td>
                  <td>{item.grade.exam.toFixed(1)}</td>
                  <td>
                    <strong className={item.capitalized ? "positive" : "amber"}>
                      {item.average.toFixed(2)}
                    </strong>
                  </td>
                  <td>
                    <Badge tone={item.capitalized ? "green" : "amber"}>
                      {item.capitalized ? "Capitalisée" : "Non validée"}
                    </Badge>
                  </td>
                  <td>
                    <button
                      className="claim-link"
                      onClick={() => openClaimModal(item.subject.code)}
                      title="Déposer une réclamation pour cette matière"
                    >
                      Contester
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {activeClaim && (
        <section className="student-claim-card">
          <div className="student-claim-title">
            <span className="tone-amber">
              <Icon name="claim" size={18} />
            </span>
            <div>
              <strong>
                Réclamation active · {activeClaim.subjectCode} ({activeClaim.evalType})
              </strong>
              <small>Dossier {activeClaim.id} · Déposée en temps réel</small>
            </div>
            <Badge
              tone={
                activeClaim.status === "APPROVED"
                  ? "green"
                  : activeClaim.status === "REJECTED"
                    ? "red"
                    : "amber"
              }
            >
              {activeClaim.status === "PENDING"
                ? "Enregistrée"
                : activeClaim.status === "UNDER_REVIEW"
                  ? "En cours d'instruction"
                  : activeClaim.status === "APPROVED"
                    ? "Acceptée & Rectifiée"
                    : "Rejetée"}
            </Badge>
          </div>
          <div className="student-claim-timeline">
            <div className="done">
              <i>
                <Icon name="check" size={12} />
              </i>
              <span>
                <strong>Enregistrée</strong>
                <small>{activeClaim.time}</small>
              </span>
            </div>
            <div
              className={
                activeClaim.status === "UNDER_REVIEW" ||
                activeClaim.status === "APPROVED" ||
                activeClaim.status === "REJECTED"
                  ? "done"
                  : "current"
              }
            >
              <i>
                <Icon name="clock" size={12} />
              </i>
              <span>
                <strong>En cours d’instruction</strong>
                <small>Enseignant assigné</small>
              </span>
            </div>
            <div
              className={
                activeClaim.status === "APPROVED" || activeClaim.status === "REJECTED"
                  ? "done"
                  : ""
              }
            >
              <i>
                {activeClaim.status === "APPROVED" || activeClaim.status === "REJECTED" ? (
                  <Icon name="check" size={12} />
                ) : null}
              </i>
              <span>
                <strong>Décision finale</strong>
                <small>
                  {activeClaim.status === "APPROVED"
                    ? "Note corrigée & délibération mise à jour"
                    : activeClaim.status === "REJECTED"
                      ? `Rejetée: ${activeClaim.decisionNote || "Motif officiel"}`
                      : "En attente du jury"}
                </small>
              </span>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
