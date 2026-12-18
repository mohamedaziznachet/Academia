import { useState } from "react";
import type { Claim } from "../../types";
import { Icon } from "../common/Icon";
import { Button } from "../common/Button";
import { useApp } from "../../context/AppContext";

export function StudentClaimModal() {
  const {
    portalStudent,
    subjects,
    grades,
    claimPreselectedSubject,
    addClaim,
    closeClaimModal,
    showToast,
  } = useApp();

  const [subjectCode, setSubjectCode] = useState(
    claimPreselectedSubject || subjects[0]?.code || "",
  );
  const [evalType, setEvalType] = useState<"Examen" | "DS" | "TP">("Examen");
  const [justification, setJustification] = useState("");
  const [attachmentName, setAttachmentName] = useState("copie_etudiant.pdf");
  const [submitted, setSubmitted] = useState(false);

  const selectedSubject = subjects.find((s) => s.code === subjectCode);
  const currentGradeObj = grades[portalStudent.id]?.[subjectCode];
  const currentScore =
    evalType === "Examen"
      ? currentGradeObj?.exam ?? 0
      : evalType === "DS"
        ? currentGradeObj?.ds ?? 0
        : currentGradeObj?.tp ?? 0;

  const handleSubmit = async () => {
    if (!justification.trim() || !subjectCode) return;

    const newClaim: Claim = {
      id: `CLM-2026-${String(Date.now()).slice(-4)}`,
      studentId: portalStudent.id,
      studentName: portalStudent.name,
      initials: portalStudent.initials,
      subjectCode,
      subjectName: selectedSubject?.name || subjectCode,
      evalType,
      currentScore,
      justification: justification.trim(),
      attachmentName: attachmentName || "copie_contestee.pdf",
      status: "PENDING",
      time: "À l’instant",
      tone: portalStudent.color,
    };

    const ok = await addClaim(newClaim);
    if (ok) {
      setSubmitted(true);
    }
  };

  return (
    <div className="overlay centered" onMouseDown={closeClaimModal}>
      <div className="modal student-claim-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <span className="eyebrow">CIRCUIT DE RÉCLAMATION LMD</span>
            <h2>Déposer une réclamation de note</h2>
            <p>Votre requête sera directement transmise à l'enseignant responsable.</p>
          </div>
          <button onClick={closeClaimModal}>×</button>
        </div>

        {submitted ? (
          <div className="claim-success">
            <span>
              <Icon name="check" size={25} />
            </span>
            <h3>Réclamation transmise avec succès</h3>
            <p>
              Votre dossier a été enregistré et assigné à l'enseignant de {selectedSubject?.name}.
            </p>
            <Button onClick={closeClaimModal}>Fermer et retourner au portail</Button>
          </div>
        ) : (
          <>
            <div className="modal-body">
              <div className="form-grid">
                <label>
                  Matière concernée
                  <select
                    value={subjectCode}
                    onChange={(e) => {
                      const nextCode = e.target.value;
                      setSubjectCode(nextCode);
                      const nextSub = subjects.find((s) => s.code === nextCode);
                      if (evalType === "TP" && !nextSub?.hasTP) {
                        setEvalType("Examen");
                      }
                    }}
                  >
                    {subjects.map((sub) => (
                      <option key={sub.code} value={sub.code}>
                        {sub.code} · {sub.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Épreuve contestée
                  <select
                    value={evalType}
                    onChange={(e) => setEvalType(e.target.value as "Examen" | "DS" | "TP")}
                  >
                    <option value="Examen">Examen final</option>
                    <option value="DS">Devoir surveillé (DS)</option>
                    {selectedSubject?.hasTP && <option value="TP">Travaux Pratiques (TP)</option>}
                  </select>
                </label>
              </div>

              <div className="current-score">
                <div>
                  <span>NOTE OFFICIELLE ACTUELLE</span>
                  <strong>
                    {currentScore.toFixed(2)}
                    <small>/20</small>
                  </strong>
                </div>
              </div>

              <label>
                Motif détaillé de la contestation *
                <textarea
                  className="claim-textarea"
                  placeholder="Décrivez précisément l'erreur constatée (erreur de calcul, question omise, non prise en compte d'une annexe)..."
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                />
              </label>

              <label className="upload-zone">
                <Icon name="upload" size={20} />
                <strong>Joindre une copie d'examen ou un justificatif</strong>
                <span>PDF, PNG ou JPG (Fichier simulé : {attachmentName})</span>
                <input
                  type="file"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setAttachmentName(f.name);
                  }}
                />
              </label>
            </div>
            <div className="drawer-foot">
              <Button variant="secondary" onClick={closeClaimModal}>
                Annuler
              </Button>
              <Button
                icon="arrow"
                onClick={handleSubmit}
                disabled={justification.trim().length === 0}
              >
                Envoyer la réclamation
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
