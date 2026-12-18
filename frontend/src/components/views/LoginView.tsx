import { useState } from "react";
import { Icon } from "../common/Icon";
import { useApp } from "../../context/AppContext";
import { registrationService } from "../../services";

export function LoginView() {
  const { login } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState(
    "Vérifiez votre adresse e-mail et votre mot de passe."
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Registration request fields
  const [regRole, setRegRole] = useState<"Étudiant" | "Enseignant">("Étudiant");
  const [regPrenom, setRegPrenom] = useState("");
  const [regNom, setRegNom] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regClasse, setRegClasse] = useState("L2-ISI-IOT");
  const [regSpecialite, setRegSpecialite] = useState("");

  const handleConnect = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setShowError(false);

    if (!email.trim() || !password.trim()) {
      setErrorMessage("Veuillez saisir votre adresse e-mail et votre mot de passe.");
      setShowError(true);
      return;
    }

    setLoading(true);
    try {
      const res = await login(email.trim(), password.trim());
      if (!res.success) {
        setErrorMessage(
          res.error || "Identifiants incorrects. Vérifiez votre adresse e-mail et votre mot de passe."
        );
        setShowError(true);
      }
    } catch {
      setErrorMessage("Impossible de joindre le serveur d'authentification.");
      setShowError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowError(false);
    setSuccessMessage(null);

    if (!regPrenom.trim() || !regNom.trim() || !regEmail.trim() || regPassword.trim().length < 3) {
      setErrorMessage("Veuillez remplir tous les champs (mot de passe d'au moins 3 caractères).");
      setShowError(true);
      return;
    }

    setLoading(true);
    try {
      const res = await registrationService.createRequest({
        role: regRole,
        prenom: regPrenom.trim(),
        nom: regNom.trim(),
        email: regEmail.trim(),
        password: regPassword.trim(),
        ...(regRole === "Étudiant"
          ? { classe: regClasse }
          : { specialite: regSpecialite.trim() }),
      });

      if (res.success) {
        setSuccessMessage(
          `Demande d'inscription (${res.data?.requestId || "enregistrée"}) envoyée à l'administration. Vous pourrez vous connecter dès validation.`
        );
        setRegPrenom("");
        setRegNom("");
        setRegEmail("");
        setRegPassword("");
        setRegSpecialite("");
      } else {
        setErrorMessage(res.error || "Impossible d'envoyer la demande.");
        setShowError(true);
      }
    } catch {
      setErrorMessage("Impossible de joindre le serveur.");
      setShowError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-panel">
        <div className="brand brand-dark">
          <span className="brand-mark">
            <Icon name="school" size={23} />
          </span>
          <span className="brand-copy">
            <strong>ACADÉMIA</strong>
            <small>Plateforme de gestion académique LMD</small>
          </span>
        </div>
        <div className="auth-copy">
          <span className="eyebrow light">PLATEFORME ACADÉMIQUE INTÉGRÉE</span>
          <h1>
            Gérez le parcours académique,
            <br />
            de l’inscription au diplôme.
          </h1>
          <p>
            Une plateforme unifiée, transparente et conforme au système LMD pour toute votre
            communauté universitaire.
          </p>
          <div className="auth-stats">
            <div>
              <strong>12 480</strong>
              <span>Étudiants actifs</span>
            </div>
            <div>
              <strong>98.7%</strong>
              <span>Données à jour</span>
            </div>
            <div>
              <strong>24 / 7</strong>
              <span>Accès sécurisé</span>
            </div>
          </div>
        </div>
        <div className="auth-footer">Université des Sciences & Technologies · Année universitaire 2026—2027</div>
      </div>
      <div className="login-wrap">
        <div className="mobile-brand brand">
          <span className="brand-mark">
            <Icon name="school" size={23} />
          </span>
          <span className="brand-copy">
            <strong>ACADÉMIA</strong>
            <small>Plateforme de gestion académique LMD</small>
          </span>
        </div>
        <form className="login-card" onSubmit={mode === "login" ? handleConnect : handleRegister}>
          <span className="eyebrow">
            {mode === "login" ? "ESPACE SÉCURISÉ" : "NOUVELLE INSCRIPTION"}
          </span>
          <h2>{mode === "login" ? "Bienvenue" : "Demande d'inscription"}</h2>
          <p>
            {mode === "login"
              ? "Connectez-vous à votre espace académique."
              : "Soumettez une demande pour rejoindre ACADÉMIA en tant qu'étudiant ou enseignant."}
          </p>

          {showError && (
            <div className="alert-error" role="alert">
              <Icon name="alert" size={18} />
              <div>
                <strong>{mode === "login" ? "Identifiants incorrects" : "Erreur d'inscription"}</strong>
                <span>{errorMessage}</span>
              </div>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              style={{
                display: "flex",
                gap: "10px",
                alignItems: "flex-start",
                padding: "12px 14px",
                borderRadius: "10px",
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                color: "#065f46",
                fontSize: "13px",
                marginBottom: "14px",
              }}
            >
              <Icon name="check" size={18} />
              <span>{successMessage}</span>
            </div>
          )}

          {mode === "login" ? (
            <>
              <label className="field-label">Adresse e-mail académique</label>
              <div className="input-wrap">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (showError) setShowError(false);
                  }}
                  placeholder="votre.nom@academia.tn"
                  required
                />
                <span>@</span>
              </div>
              <div className="label-row">
                <label className="field-label">Mot de passe</label>
                <a href="#reset" onClick={(e) => e.preventDefault()}>
                  Mot de passe oublié ?
                </a>
              </div>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (showError) setShowError(false);
                }}
                required
              />
              <label className="check-row">
                <input type="checkbox" defaultChecked />
                <span>Se souvenir de moi sur cet appareil</span>
              </label>
              <button className="login-button" type="submit" disabled={loading}>
                {loading ? "Connexion en cours..." : "Se connecter"} <Icon name="arrow" size={17} />
              </button>
              <button
                className="demo-error"
                type="button"
                onClick={() => {
                  setMode("register");
                  setShowError(false);
                  setSuccessMessage(null);
                }}
              >
                Pas encore de compte ? Faire une demande d'inscription
              </button>
            </>
          ) : (
            <>
              <label className="field-label">Profil demandé</label>
              <div className="role-tabs">
                {(["Étudiant", "Enseignant"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={regRole === r ? "active" : ""}
                    onClick={() => setRegRole(r)}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label className="field-label">Prénom *</label>
                  <input
                    className="input"
                    value={regPrenom}
                    onChange={(e) => setRegPrenom(e.target.value)}
                    placeholder="Ex: Yasmine"
                    required
                  />
                </div>
                <div>
                  <label className="field-label">Nom *</label>
                  <input
                    className="input"
                    value={regNom}
                    onChange={(e) => setRegNom(e.target.value)}
                    placeholder="Ex: Trabelsi"
                    required
                  />
                </div>
              </div>

              <label className="field-label">Adresse e-mail *</label>
              <div className="input-wrap">
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder={
                    regRole === "Étudiant"
                      ? "prenom.nom@etudiant.academia.tn"
                      : "prof.nom@academia.tn"
                  }
                  required
                />
                <span>@</span>
              </div>

              {regRole === "Étudiant" ? (
                <>
                  <label className="field-label">Classe *</label>
                  <select
                    className="input"
                    value={regClasse}
                    onChange={(e) => setRegClasse(e.target.value)}
                  >
                    <option value="L2-ISI-IOT">L2-ISI-IOT (Systèmes Embarqués & IoT)</option>
                    <option value="L2-GLSI">L2-GLSI (Génie Logiciel & SI)</option>
                  </select>
                </>
              ) : (
                <>
                  <label className="field-label">Spécialité / Département</label>
                  <input
                    className="input"
                    value={regSpecialite}
                    onChange={(e) => setRegSpecialite(e.target.value)}
                    placeholder="Ex: Systèmes Embarqués, IA, Réseaux..."
                  />
                </>
              )}

              <label className="field-label">Mot de passe *</label>
              <input
                className="input"
                type="password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Minimum 3 caractères"
                required
              />

              <button className="login-button" type="submit" disabled={loading} style={{ marginTop: "14px" }}>
                {loading ? "Traitement en cours..." : "Envoyer la demande"}{" "}
                <Icon name="arrow" size={17} />
              </button>
              <button
                className="demo-error"
                type="button"
                onClick={() => {
                  setMode("login");
                  setShowError(false);
                  setSuccessMessage(null);
                }}
              >
                Déjà inscrit ? Retour à la connexion
              </button>
            </>
          )}

          <div className="secure-note">
            <span>
              <Icon name="check" size={13} />
            </span>{" "}
            Connexion chiffrée par Token JWT
          </div>
        </form>
      </div>
    </div>
  );
}
