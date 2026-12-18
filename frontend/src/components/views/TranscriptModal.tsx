import { useMemo } from "react";
import { Icon } from "../common/Icon";
import { Button } from "../common/Button";
import { computeDeliberationForStudent } from "../../utils/lmd";
import { useApp } from "../../context/AppContext";

export function TranscriptModal() {
  const { transcriptStudent, subjects, grades, closeTranscript } = useApp();

  const deliberation = useMemo(() => {
    return computeDeliberationForStudent(transcriptStudent, subjects, grades);
  }, [transcriptStudent, subjects, grades]);

  const maxEcts = useMemo(() => {
    return deliberation.subjectBreakdown.reduce((sum, item) => sum + item.subject.ects, 0) || 30;
  }, [deliberation]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="overlay transcript-overlay" onMouseDown={closeTranscript}>
      <div className="transcript-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="preview-toolbar">
          <div>
            <strong>Aperçu du relevé officiel LMD</strong>
            <span>Document certifié · Conforme au décret ministériel</span>
          </div>
          <div>
            <Button variant="secondary" onClick={closeTranscript}>
              Fermer
            </Button>
            <Button icon="download" onClick={handlePrint}>
              Télécharger / Imprimer PDF
            </Button>
          </div>
        </div>
        <div className="paper">
          <div className="paper-head">
            <div className="seal">
              <Icon name="school" size={30} />
            </div>
            <div>
              <span>RÉPUBLIQUE ALGÉRIENNE DÉMOCRATIQUE ET POPULAIRE</span>
              <h2>Université des Sciences et Technologies</h2>
              <p>Faculté des Mathématiques et de l’Informatique · Service de la Scolarité</p>
            </div>
            <div className="qr">
              UST
              <br />
              <small>LMD-2027</small>
            </div>
          </div>
          <div className="official-title">
            <span>RELEVÉ OFFICIEL DE NOTES & DÉLIBÉRATION</span>
            <h1>{transcriptStudent.filiere} · Semestre 1</h1>
            <p>Session normale · Année universitaire 2026—2027</p>
          </div>
          <div className="bio-grid">
            <div>
              <span>Nom et prénom</span>
              <strong>{transcriptStudent.name.toUpperCase()}</strong>
            </div>
            <div>
              <span>Matricule</span>
              <strong>{transcriptStudent.id}</strong>
            </div>
            <div>
              <span>Date de naissance</span>
              <strong>{transcriptStudent.birthDate}</strong>
            </div>
            <div>
              <span>Classe d’affectation</span>
              <strong>{transcriptStudent.class}</strong>
            </div>
          </div>
          <table className="official-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Intitulé de l’unité d’enseignement</th>
                <th>Coef.</th>
                <th>ECTS</th>
                <th>Note /20</th>
                <th>Résultat LMD</th>
              </tr>
            </thead>
            <tbody>
              {deliberation.subjectBreakdown.map((item) => (
                <tr key={item.subject.code}>
                  <td>{item.subject.code}</td>
                  <td>{item.subject.name}</td>
                  <td>{item.subject.coeff.toFixed(1)}</td>
                  <td>{item.subject.ects}</td>
                  <td>
                    <strong>{item.average.toFixed(2)}</strong>
                  </td>
                  <td>{item.capitalized ? "Capitalisée" : "Non validée"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="paper-summary">
            <div>
              <span>MOYENNE SEMESTRIELLE</span>
              <strong>{deliberation.gpa.toFixed(2)} / 20</strong>
            </div>
            <div>
              <span>CRÉDITS CAPITALISÉS</span>
              <strong>
                {deliberation.totalEcts} / {maxEcts} ECTS
              </strong>
            </div>
            <div>
              <span>MENTION ACADÉMIQUE</span>
              <strong>{deliberation.mention}</strong>
            </div>
            <div>
              <span>DÉCISION DU JURY</span>
              <strong>{deliberation.status}</strong>
            </div>
          </div>
          <div className="paper-foot">
            <div className="watermark">DOCUMENT OFFICIEL NUMÉRIQUE · ACADÉMIA LMD AUTHENTIFIED</div>
            <div>
              <span>Fait à Alger, le 24 mars 2027</span>
              <strong>Le Doyen de la Faculté</strong>
              <div className="signature">Signature & Cachet Officiel</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
