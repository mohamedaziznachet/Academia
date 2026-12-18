import { useState, useMemo } from "react";
import { Avatar } from "../common/Avatar";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { PageHeader } from "../common/PageHeader";
import { Icon } from "../common/Icon";
import { useApp } from "../../context/AppContext";

export function ClaimsView() {
  const { claims, subjects, resolveClaim, showToast, role, portalStudent, openClaimModal } = useApp();

  const [filterTab, setFilterTab] = useState<"pending" | "under_review" | "all">("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [decisionMode, setDecisionMode] = useState<"accept" | "reject" | null>(null);
  const [correctedScore, setCorrectedScore] = useState<number>(13.5);
  const [rejectionReason, setRejectionReason] = useState<string>("");

  // Pour les étudiants : uniquement leurs réclamations. Pour les enseignants : uniquement leurs matières.
  const roleClaims = useMemo(() => {
    if (role === "Étudiant") {
      return claims.filter((c) => c.studentId === portalStudent.id);
    }
    if (role === "Enseignant") {
      const taughtCodes = new Set(subjects.map((s) => s.code));
      return claims.filter((c) => taughtCodes.has(c.subjectCode));
    }
    return claims;
  }, [claims, subjects, role, portalStudent.id]);

  const [selectedClaimId, setSelectedClaimId] = useState<string>(roleClaims[0]?.id || "");

  const filteredClaims = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return roleClaims.filter((c) => {
      if (filterTab === "pending" && c.status !== "PENDING" && c.status !== "UNDER_REVIEW") {
        return false;
      }
      if (filterTab === "under_review" && c.status !== "UNDER_REVIEW") {
        return false;
      }
      if (q) {
        return (
          c.id.toLowerCase().includes(q) ||
          c.studentName.toLowerCase().includes(q) ||
          c.studentId.toLowerCase().includes(q) ||
          c.subjectCode.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [roleClaims, filterTab, searchQuery]);

  const selectedClaim = useMemo(() => {
    return roleClaims.find((c) => c.id === selectedClaimId) || filteredClaims[0] || roleClaims[0];
  }, [roleClaims, selectedClaimId, filteredClaims]);

  const handleConfirmDecision = () => {
    if (!selectedClaim) return;
    if (decisionMode === "accept") {
      if (isNaN(correctedScore) || correctedScore < 0 || correctedScore > 20) {
        showToast("Règle LMD : la note rectifiée doit être comprise entre 0.00 et 20.00.");
        return;
      }
      resolveClaim(selectedClaim.id, "accept", correctedScore);
    } else if (decisionMode === "reject") {
      if (!rejectionReason.trim()) {
        showToast("Une justification formelle de rejet est obligatoire.");
        return;
      }
      resolveClaim(selectedClaim.id, "reject", undefined, rejectionReason.trim());
    }
    setDecisionMode(null);
  };

  return (
    <>
      <PageHeader
        eyebrow={
          role === "Étudiant"
            ? "ESPACE PERSONNEL ÉTUDIANT · CONTESTATIONS"
            : role === "Enseignant"
              ? "CONCERTATION PÉDAGOGIQUE · ÉVALUATIONS"
              : "CENTRE D’INSTRUCTION DES RÉCLAMATIONS"
        }
        title={role === "Étudiant" ? "Mes réclamations de notes" : "Traitement des contestations de notes"}
        description={
          role === "Étudiant"
            ? "Consultez l'état de traitement de vos contestations et déposez une réclamation en cas d'erreur de barème."
            : "Instruction des requêtes étudiantes, rectification des notes et recalcul immédiat des moyennes LMD."
        }
        actions={
          role === "Étudiant" ? (
            <Button icon="plus" onClick={() => openClaimModal()}>
              Déposer une réclamation
            </Button>
          ) : (
            <div className="claim-count">
              <strong>{claims.filter((c) => c.status === "PENDING").length}</strong>
              <span>en attente</span>
            </div>
          )
        }
      />

      <div className="claims-layout">
        <section className="panel claims-list">
          <div className="claims-list-head">
            <div className="filter-search">
              <Icon name="search" size={16} />
              <input
                placeholder="Rechercher…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="inbox-tabs">
            <button
              className={filterTab === "pending" ? "active" : ""}
              onClick={() => setFilterTab("pending")}
            >
              À traiter <span>{roleClaims.filter((c) => c.status !== "APPROVED" && c.status !== "REJECTED").length}</span>
            </button>
            <button
              className={filterTab === "all" ? "active" : ""}
              onClick={() => setFilterTab("all")}
            >
              Toutes <span>{roleClaims.length}</span>
            </button>
          </div>
          {filteredClaims.map((c) => (
            <button
              className={`claim-item ${selectedClaim?.id === c.id ? "active" : ""}`}
              onClick={() => {
                setSelectedClaimId(c.id);
                setDecisionMode(null);
                setCorrectedScore(c.currentScore);
              }}
              key={c.id}
            >
              <Avatar initials={c.initials} color={c.tone} small />
              <span>
                <strong>{c.studentName}</strong>
                <b>
                  {c.subjectCode} · {c.evalType}
                </b>
                <small>{c.time}</small>
              </span>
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
            </button>
          ))}
        </section>

        {selectedClaim ? (
          <section className="panel claim-detail">
            <div className="claim-detail-head">
              <div>
                <Badge
                  tone={
                    selectedClaim.status === "APPROVED"
                      ? "green"
                      : selectedClaim.status === "REJECTED"
                        ? "red"
                        : "amber"
                  }
                >
                  {selectedClaim.status}
                </Badge>
                <h2>
                  Contestation : {selectedClaim.subjectName} ({selectedClaim.evalType})
                </h2>
                <p>
                  Dossier <span>{selectedClaim.id}</span> · Étudiant matricule{" "}
                  <strong>{selectedClaim.studentId}</strong>
                </p>
              </div>
            </div>

            <div className="claim-student">
              <Avatar initials={selectedClaim.initials} color={selectedClaim.tone} />
              <div>
                <strong>{selectedClaim.studentName}</strong>
                <span>Matricule : {selectedClaim.studentId}</span>
              </div>
              <div className="score-compare">
                <span>
                  NOTE ACTUELLE
                  <strong>
                    {selectedClaim.currentScore.toFixed(1)}
                    <small>/20</small>
                  </strong>
                </span>
              </div>
            </div>

            <div className="claim-section">
              <span className="section-kicker">MOTIF EXPRIMÉ PAR L'ÉTUDIANT</span>
              <p>« {selectedClaim.justification} »</p>
              <div className="attachment">
                <span>
                  <Icon name="file" size={19} />
                </span>
                <div>
                  <strong>{selectedClaim.attachmentName}</strong>
                  <small>Document justificatif annexé</small>
                </div>
                <button
                  onClick={() =>
                    showToast(`Téléchargement de ${selectedClaim.attachmentName}...`)
                  }
                  title="Télécharger la pièce jointe"
                >
                  <Icon name="download" size={17} />
                </button>
              </div>
            </div>

            <div className="timeline">
              <div className="done">
                <i>
                  <Icon name="check" size={13} />
                </i>
                <span>
                  <strong>Réclamation enregistrée</strong>
                  <small>{selectedClaim.time}</small>
                </span>
              </div>
              <div
                className={
                  selectedClaim.status === "APPROVED" || selectedClaim.status === "REJECTED"
                    ? "done"
                    : "current"
                }
              >
                <i>
                  <Icon name="clock" size={13} />
                </i>
                <span>
                  <strong>En cours d’instruction</strong>
                  <small>Vérification de copie</small>
                </span>
              </div>
              <div
                className={
                  selectedClaim.status === "APPROVED" || selectedClaim.status === "REJECTED"
                    ? "done"
                    : ""
                }
              >
                <i>
                  {selectedClaim.status === "APPROVED" || selectedClaim.status === "REJECTED" ? (
                    <Icon name="check" size={13} />
                  ) : null}
                </i>
                <span>
                  <strong>Décision finale</strong>
                  <small>
                    {selectedClaim.status === "APPROVED"
                      ? "Note rectifiée dans le système"
                      : selectedClaim.status === "REJECTED"
                        ? "Contestation rejetée avec motif"
                        : "En attente"}
                  </small>
                </span>
              </div>
            </div>

            {selectedClaim.status !== "APPROVED" && selectedClaim.status !== "REJECTED" && (
              <>
                {role === "Administration" ? (
                  <>
                    {decisionMode && (
                      <div className={`decision-box ${decisionMode}`}>
                        <label>
                          {decisionMode === "accept"
                            ? "Nouvelle note corrigée (/20) :"
                            : "Motif officiel du rejet (obligatoire) :"}
                          {decisionMode === "accept" ? (
                            <input
                              autoFocus
                              type="number"
                              step="0.5"
                              min="0"
                              max="20"
                              value={correctedScore}
                              onChange={(e) => setCorrectedScore(Number(e.target.value))}
                            />
                          ) : (
                            <textarea
                              autoFocus
                              placeholder="Rédigez la justification officielle transmise à l’étudiant…"
                              value={rejectionReason}
                              onChange={(e) => setRejectionReason(e.target.value)}
                            />
                          )}
                        </label>
                        <p>
                          <Icon name="alert" size={15} />
                          {decisionMode === "accept"
                            ? "La note, la moyenne et la délibération de l'étudiant seront recalculées automatiquement."
                            : "La notification de rejet sera archivée dans le dossier de l'étudiant."}
                        </p>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <Button variant="secondary" onClick={() => setDecisionMode(null)}>
                            Annuler
                          </Button>
                          <Button onClick={handleConfirmDecision}>Confirmer la décision</Button>
                        </div>
                      </div>
                    )}

                    {!decisionMode && (
                      <div className="claim-actions">
                        {selectedClaim.status === "PENDING" && (
                          <Button
                            variant="secondary"
                            icon="clock"
                            onClick={() => resolveClaim(selectedClaim.id, "review")}
                          >
                            Mettre en instruction
                          </Button>
                        )}
                        <Button variant="danger" onClick={() => setDecisionMode("reject")}>
                          Rejeter la contestation
                        </Button>
                        <Button icon="check" onClick={() => setDecisionMode("accept")}>
                          Accepter & rectifier la note
                        </Button>
                      </div>
                    )}
                  </>
                ) : role === "Enseignant" ? (
                  <div
                    style={{
                      padding: "14px",
                      background: "rgba(245, 158, 11, 0.08)",
                      border: "1px solid rgba(245, 158, 11, 0.3)",
                      borderRadius: "8px",
                      marginTop: "16px",
                      fontSize: "13px",
                      color: "#b45309",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "12px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <strong>Avis pédagogique enseignant :</strong>{" "}
                      {selectedClaim.status === "PENDING"
                        ? "Prenez le dossier en charge pour vérification de la copie d'examen."
                        : "Dossier en cours d'instruction. La Scolarité Centrale validera la rectification finale."}
                    </div>
                    {selectedClaim.status === "PENDING" && (
                      <Button
                        variant="secondary"
                        icon="clock"
                        onClick={() => resolveClaim(selectedClaim.id, "review")}
                      >
                        Prendre en charge (Instruction)
                      </Button>
                    )}
                  </div>
                ) : (
                  <div
                    style={{
                      padding: "14px",
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      borderRadius: "8px",
                      marginTop: "16px",
                      fontSize: "13px",
                      color: "#166534",
                    }}
                  >
                    <strong>Dossier déposé :</strong> Votre réclamation est en attente d'instruction par la commission d'examen. Vous recevrez une notification officielle dès que la décision aura été prononcée.
                  </div>
                )}
              </>
            )}

            {(selectedClaim.status === "APPROVED" || selectedClaim.status === "REJECTED") && (
              <div
                style={{
                  padding: "16px",
                  background: selectedClaim.status === "APPROVED" ? "#ecfdf5" : "#fef2f2",
                  borderRadius: "8px",
                  marginTop: "16px",
                  fontSize: "13px",
                  color: selectedClaim.status === "APPROVED" ? "#065f46" : "#991b1b",
                }}
              >
                <strong>Dossier clôturé :</strong> Statut {selectedClaim.status}.{" "}
                {selectedClaim.decisionNote && `« ${selectedClaim.decisionNote} »`}
              </div>
            )}
          </section>
        ) : (
          <div style={{ padding: "40px", color: "#64748b" }}>Aucune réclamation sélectionnée.</div>
        )}
      </div>
    </>
  );
}
