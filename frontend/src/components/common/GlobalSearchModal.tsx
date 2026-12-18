import { useState, useMemo, useEffect } from "react";
import { Icon } from "./Icon";
import { Avatar } from "./Avatar";
import { Badge } from "./Badge";
import { useApp } from "../../context/AppContext";

export function GlobalSearchModal() {
  const {
    isCommandPaletteOpen,
    toggleCommandPalette,
    students,
    subjects,
    claims,
    setView,
    openStudentDetail,
    openSubjectDetail,
    role,
    portalStudent,
  } = useApp();

  const [query, setQuery] = useState("");

  // Keyboard shortcut listener: Cmd+K or Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggleCommandPalette();
      } else if (e.key === "Escape" && isCommandPaletteOpen) {
        toggleCommandPalette(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCommandPaletteOpen, toggleCommandPalette]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const isStudent = role === "Étudiant";
    const allowedClaims = isStudent
      ? claims.filter((c) => c.studentId === portalStudent.id)
      : claims;

    if (!q) {
      return {
        students: isStudent ? [] : students.slice(0, 3),
        subjects: subjects.slice(0, 3),
        claims: allowedClaims.slice(0, 2),
      };
    }
    return {
      students: isStudent
        ? []
        : students.filter(
            (s) =>
              s.name.toLowerCase().includes(q) ||
              s.id.toLowerCase().includes(q) ||
              s.email.toLowerCase().includes(q),
          ),
      subjects: subjects.filter(
        (sub) => sub.name.toLowerCase().includes(q) || sub.code.toLowerCase().includes(q),
      ),
      claims: allowedClaims.filter(
        (c) =>
          c.id.toLowerCase().includes(q) ||
          c.studentName.toLowerCase().includes(q) ||
          c.subjectCode.toLowerCase().includes(q),
      ),
    };
  }, [query, students, subjects, claims, role, portalStudent.id]);

  if (!isCommandPaletteOpen) return null;

  return (
    <div
      className="overlay centered"
      style={{ zIndex: 60 }}
      onMouseDown={() => toggleCommandPalette(false)}
    >
      <div
        className="modal"
        style={{
          width: "560px",
          maxWidth: "92vw",
          padding: "0",
          overflow: "hidden",
          borderRadius: "12px",
          boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            padding: "14px 18px",
            borderBottom: "1px solid #e2e8f0",
            gap: "10px",
          }}
        >
          <Icon name="search" size={20} />
          <input
            autoFocus
            placeholder="Rechercher un étudiant, une matière, un dossier de réclamation..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              fontSize: "15px",
              background: "transparent",
            }}
          />
          <kbd
            style={{
              padding: "3px 6px",
              background: "#f1f5f9",
              border: "1px solid #cbd5e1",
              borderRadius: "4px",
              fontSize: "11px",
              color: "#64748b",
            }}
          >
            ESC
          </kbd>
        </div>

        <div style={{ maxHeight: "380px", overflowY: "auto", padding: "12px 16px" }}>
          {/* Étudiants */}
          {results.students.length > 0 && (
            <div style={{ marginBottom: "14px" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#94a3b8",
                  letterSpacing: "0.06em",
                  display: "block",
                  marginBottom: "6px",
                }}
              >
                DOSSIERS ÉTUDIANTS
              </span>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                {results.students.map((st) => (
                  <button
                    key={st.id}
                    onClick={() => {
                      openStudentDetail(st.id);
                      toggleCommandPalette(false);
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      textAlign: "left",
                      width: "100%",
                      transition: "background 0.15s",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "#f1f5f9")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <Avatar initials={st.initials} color={st.color} small />
                      <div>
                        <strong style={{ fontSize: "13px" }}>{st.name}</strong>
                        <small style={{ color: "#64748b", display: "block" }}>
                          {st.id} · {st.class}
                        </small>
                      </div>
                    </div>
                    <Badge tone={st.active ? "green" : "slate"}>{st.active ? "Actif" : "Archivé"}</Badge>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Matières */}
          {results.subjects.length > 0 && (
            <div style={{ marginBottom: "14px" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#94a3b8",
                  letterSpacing: "0.06em",
                  display: "block",
                  marginBottom: "6px",
                }}
              >
                CATALOGUE PÉDAGOGIQUE
              </span>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                {results.subjects.map((sub) => (
                  <button
                    key={sub.code}
                    onClick={() => {
                      openSubjectDetail(sub.code);
                      toggleCommandPalette(false);
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      textAlign: "left",
                      width: "100%",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "#f1f5f9")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <div>
                      <strong style={{ fontSize: "13px" }}>
                        {sub.code} · {sub.name}
                      </strong>
                      <small style={{ color: "#64748b", display: "block" }}>
                        {sub.teacher} · Coeff {sub.coeff}
                      </small>
                    </div>
                    <span className="code-chip">{sub.ects} ECTS</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Navigation views shortcuts */}
          <div>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#94a3b8",
                letterSpacing: "0.06em",
                display: "block",
                marginBottom: "6px",
              }}
            >
              MODULES RAPIDES
            </span>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {(role === "Étudiant"
                ? [
                    { label: "Mon Portail", view: "portal" },
                    { label: "Mes Réclamations", view: "claims" },
                    { label: "Catalogue matières", view: "catalog" },
                  ]
                : role === "Enseignant"
                  ? [
                      { label: "Tableau de bord", view: "dashboard" },
                      { label: "Saisie des notes", view: "grades" },
                      { label: "Catalogue matières", view: "catalog" },
                      { label: "Réclamations", view: "claims" },
                    ]
                  : [
                      { label: "Enseignants", view: "teachers" },
                      { label: "Jury LMD", view: "jury" },
                      { label: "Saisie des notes", view: "grades" },
                      { label: "Réclamations", view: "claims" },
                      { label: "Inscriptions", view: "registrations" },
                      { label: "Rapports & Exports", view: "reports" },
                    ]
              ).map((m) => (
                <button
                  key={m.view}
                  onClick={() => {
                    setView(m.view as any);
                    toggleCommandPalette(false);
                  }}
                  style={{
                    padding: "6px 10px",
                    background: "#f8fafc",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
