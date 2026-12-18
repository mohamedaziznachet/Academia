import { useState, useMemo, type ReactNode } from "react";
import type { Role, IconName, View } from "../../types";
import { Icon } from "../common/Icon";
import { Avatar } from "../common/Avatar";
import { useApp } from "../../context/AppContext";

export function Shell({ children }: { children: ReactNode }) {
  const {
    theme,
    toggleTheme,
    view,
    setView,
    role,
    setLoggedIn,
    logout,
    currentUser,
    claims,
    pendingClaimsCount,
    pendingRegistrationsCount,
    notifications,
    unreadNotificationsCount,
    markNotificationsAsRead,
    toggleCommandPalette,
    portalStudent,
    isDbConnected,
    isLoading,
    refreshData,
    openTranscript,
  } = useApp();

  const [showNotifications, setShowNotifications] = useState(false);

  // Éléments de navigation strictement filtrés selon les droits de chaque acteur
  const navItems = useMemo(() => {
    if (role === "Étudiant") {
      return [
        { id: "portal" as View, label: "Mon Portail académique", icon: "school" as IconName },
        { id: "claims" as View, label: "Mes Réclamations", icon: "claim" as IconName },
        { id: "catalog" as View, label: "Catalogue des matières", icon: "book" as IconName },
      ];
    }
    if (role === "Enseignant") {
      return [
        { id: "dashboard" as View, label: "Tableau de bord", icon: "grid" as IconName },
        { id: "grades" as View, label: "Saisie des notes", icon: "grades" as IconName },
        { id: "catalog" as View, label: "Catalogue matières", icon: "book" as IconName },
        { id: "students" as View, label: "Liste des étudiants", icon: "users" as IconName },
        { id: "claims" as View, label: "Réclamations", icon: "claim" as IconName },
      ];
    }
    return [
      { id: "dashboard" as View, label: "Vue d’ensemble", icon: "grid" as IconName },
      { id: "students" as View, label: "Dossiers étudiants", icon: "users" as IconName },
      { id: "teachers" as View, label: "Enseignants", icon: "users" as IconName },
      { id: "catalog" as View, label: "Catalogue matières", icon: "book" as IconName },
      { id: "grades" as View, label: "Délibération & notes", icon: "grades" as IconName },
      { id: "jury" as View, label: "Jury & résultats", icon: "jury" as IconName },
      { id: "claims" as View, label: "Réclamations", icon: "claim" as IconName },
      { id: "registrations" as View, label: "Inscriptions", icon: "users" as IconName },
    ];
  }, [role]);

  // Nombre de réclamations propres à l'étudiant vs ensemble de l'établissement
  const studentPendingClaimsCount = useMemo(() => {
    return claims.filter(
      (c) =>
        c.studentId === portalStudent.id &&
        (c.status === "PENDING" || c.status === "UNDER_REVIEW")
    ).length;
  }, [claims, portalStudent.id]);

  const profile =
    role === "Étudiant"
      ? {
          initials: portalStudent.initials || "SB",
          name: portalStudent.name || "Sofia Ben Ali",
          title: `Étudiante · ${portalStudent.class || "L2-INFO-A"}`,
          color: portalStudent.color || "blue",
        }
      : role === "Enseignant"
        ? {
            initials: (currentUser?.nom || "Dr. Karim Ben Ali")
              .split(" ")
              .filter((p) => p.length > 0 && !p.endsWith("."))
              .slice(-2)
              .map((p) => p[0])
              .join("")
              .toUpperCase() || "EN",
            name: currentUser?.nom || "Enseignant",
            title: "Enseignant Responsable",
            color: "amber",
          }
        : {
            initials: "DP",
            name: currentUser?.nom || "Direction Pédagogique",
            title: "Scolarité Centrale (Admin)",
            color: "violet",
          };

  const topbarRoleLabel =
    role === "Étudiant"
      ? "Espace Personnel Étudiant"
      : role === "Enseignant"
        ? "Espace Enseignant · Département Informatique"
        : "Scolarité Centrale · Administration LMD";

  const currentViewLabel = useMemo(() => {
    switch (view) {
      case "dashboard":
        return role === "Enseignant" ? "Tableau de bord enseignant" : "Vue d’ensemble";
      case "students":
        return role === "Enseignant" ? "Liste des étudiants (Consultation)" : "Dossiers étudiants";
      case "teachers":
        return "Gestion des enseignants";
      case "catalog":
        return "Catalogue des matières";
      case "grades":
        return role === "Enseignant" ? "Saisie & Évaluation des notes" : "Délibération & notes";
      case "jury":
        return "Jury & Résultats LMD";
      case "claims":
        return role === "Étudiant" ? "Mes Réclamations de notes" : "Traitement des réclamations";
      case "registrations":
        return "Demandes d'inscription";
      case "portal":
        return "Mon Portail académique";
      case "reports":
        return "Rapports & exports officiels";
      default:
        return "Gestion académique";
    }
  }, [view, role]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <Icon name="school" size={22} />
          </span>
          <span className="brand-copy">
            <strong>ACADÉMIA</strong>
            <small>Plateforme de gestion académique LMD</small>
          </span>
        </div>
        <div className="workspace">
          <span>ESPACE CONNECTÉ</span>
          <button type="button" style={{ cursor: "default" }}>
            {role}
          </button>
        </div>
        <nav>
          <span className="nav-label">
            {role === "Étudiant"
              ? "ESPACE ÉTUDIANT"
              : role === "Enseignant"
                ? "MODULES ENSEIGNANT"
                : "GESTION ACADÉMIQUE"}
          </span>
          {navItems.map((item) => {
            const count =
              item.id === "claims"
                ? role === "Étudiant"
                  ? studentPendingClaimsCount
                  : pendingClaimsCount
                : item.id === "registrations"
                  ? pendingRegistrationsCount
                  : 0;

            return (
              <button
                key={item.id}
                className={view === item.id ? "active" : ""}
                onClick={() => setView(item.id)}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
                {count > 0 && <b>{count}</b>}
              </button>
            );
          })}

          <span className="nav-label nav-spaced">OUTILS & RACCOURCIS</span>
          {role === "Administration" && (
            <button
              className={view === "reports" ? "active" : ""}
              onClick={() => setView("reports")}
            >
              <Icon name="report" />
              <span>Rapports & exports</span>
            </button>
          )}

          {role === "Enseignant" && (
            <button
              className={view === "grades" ? "active" : ""}
              onClick={() => setView("grades")}
            >
              <Icon name="edit" />
              <span>Saisie rapide notes</span>
            </button>
          )}

          {role === "Étudiant" && (
            <button onClick={() => openTranscript(portalStudent.id)}>
              <Icon name="file" />
              <span>Relevé de notes officiel</span>
            </button>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span>
              <Icon name="book" size={16} />
            </span>
            <strong>Rôle : {role}</strong>
            <p>
              {role === "Étudiant"
                ? "Consultation notes & réclamations"
                : role === "Enseignant"
                  ? "Saisie des notes & épreuves"
                  : "Supervision LMD & Délibérations"}
            </p>
          </div>
          <button className="user-mini" onClick={logout} title="Se déconnecter">
            <Avatar initials={profile.initials} color={profile.color} small />
            <span>
              <strong>{profile.name}</strong>
              <small>{profile.title}</small>
            </span>
            <Icon name="logout" size={16} />
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="topbar-context">
            <span>{topbarRoleLabel}</span>
            <i />
            <strong>{currentViewLabel}</strong>
          </div>
          <div className="top-actions">
            {/* Indicateur d'état MongoDB en direct */}
            <div
              className="db-status-pill"
              onClick={refreshData}
              title="Cliquez pour forcer la synchronisation avec MongoDB"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "7px",
                padding: "6px 12px",
                borderRadius: "20px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                background: isDbConnected ? "rgba(16, 185, 129, 0.12)" : "rgba(245, 158, 11, 0.12)",
                color: isDbConnected ? "#059669" : "#d97706",
                border: `1px solid ${isDbConnected ? "rgba(16, 185, 129, 0.3)" : "rgba(245, 158, 11, 0.3)"}`,
                transition: "all 0.2s ease",
              }}
            >
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  backgroundColor: isDbConnected ? "#10b981" : "#f59e0b",
                  boxShadow: isDbConnected ? "0 0 6px #10b981" : "none",
                }}
              />
              <span>{isDbConnected ? "MongoDB Connecté" : "Base Locale"}</span>
              {isLoading && <span style={{ opacity: 0.6 }}>...</span>}
            </div>

            {/* Bouton Thème Sombre / Clair */}
            <button
              className="icon-button"
              onClick={toggleTheme}
              title={theme === "dark" ? "Activer le mode clair" : "Activer le mode sombre"}
              style={{
                fontSize: "16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {theme === "dark" ? "☀️" : "🌙"}
            </button>

            <div
              className="global-search"
              onClick={() => toggleCommandPalette(true)}
              style={{ cursor: "pointer" }}
            >
              <Icon name="search" size={16} />
              <input
                placeholder="Recherche globale…"
                readOnly
                onClick={() => toggleCommandPalette(true)}
                style={{ cursor: "pointer" }}
              />
              <kbd>⌘ K</kbd>
            </div>

            <button className="semester">
              <span />
              Semestre 1 · 2026/27 <Icon name="chevron" size={13} />
            </button>

            {/* Notification button & Popover */}
            <div style={{ position: "relative" }}>
              <button
                className="icon-button"
                title="Notifications"
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  if (unreadNotificationsCount > 0) {
                    markNotificationsAsRead();
                  }
                }}
              >
                <Icon name="bell" size={19} />
                {unreadNotificationsCount > 0 && <i />}
              </button>

              {showNotifications && (
                <div
                  style={{
                    position: "absolute",
                    top: "45px",
                    right: 0,
                    width: "320px",
                    background: "var(--card-bg, #ffffff)",
                    border: "1px solid var(--slate-200)",
                    borderRadius: "10px",
                    boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
                    zIndex: 100,
                    padding: "12px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "10px",
                      paddingBottom: "8px",
                      borderBottom: "1px solid var(--slate-200)",
                    }}
                  >
                    <strong style={{ fontSize: "13px" }}>Notifications système</strong>
                    <span style={{ fontSize: "11px", color: "var(--slate-400)" }}>
                      {notifications.length} récentes
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        style={{
                          padding: "8px",
                          borderRadius: "6px",
                          background: n.unread ? "rgba(37, 99, 235, 0.05)" : "transparent",
                          borderLeft: n.unread ? "3px solid var(--blue)" : "3px solid transparent",
                          fontSize: "12px",
                        }}
                      >
                        <div style={{ fontWeight: 600, color: "var(--slate-900)" }}>{n.title}</div>
                        <div style={{ color: "var(--slate-500)", marginTop: "2px" }}>{n.message}</div>
                        <div style={{ fontSize: "10px", color: "var(--slate-400)", marginTop: "4px" }}>
                          {n.time}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="content">{children}</div>
      </main>
    </div>
  );
}
