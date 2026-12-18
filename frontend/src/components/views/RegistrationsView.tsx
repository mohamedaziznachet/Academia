import { useMemo, useState } from "react";
import { Avatar } from "../common/Avatar";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { PageHeader } from "../common/PageHeader";
import { Icon } from "../common/Icon";
import { useApp } from "../../context/AppContext";

export function RegistrationsView() {
  const { registrationRequests, resolveRegistration, role, refreshData } = useApp();
  const [filterTab, setFilterTab] = useState<"PENDING" | "ALL">("PENDING");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return registrationRequests.filter((req) => {
      if (filterTab === "PENDING" && req.status !== "PENDING") return false;
      if (q) {
        return (
          req.requestId.toLowerCase().includes(q) ||
          req.nom.toLowerCase().includes(q) ||
          req.prenom.toLowerCase().includes(q) ||
          req.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [registrationRequests, filterTab, search]);

  if (role !== "Administration") {
    return (
      <div className="panel" style={{ padding: "40px", textAlign: "center" }}>
        <Icon name="alert" size={32} />
        <h3 style={{ marginTop: "12px", color: "#1e293b" }}>Accès Restreint · Administration</h3>
        <p style={{ color: "#64748b", maxWidth: "480px", margin: "8px auto 20px", fontSize: "14px" }}>
          La validation des demandes d'inscription est réservée à la Scolarité Centrale.
        </p>
      </div>
    );
  }

  const pendingCount = registrationRequests.filter((r) => r.status === "PENDING").length;

  return (
    <>
      <PageHeader
        eyebrow="SCOLARITÉ CENTRALE · VALIDATION DES COMPTES"
        title="Demandes d'inscription"
        description="Approuvez ou rejetez les demandes d'inscription des étudiants et des enseignants."
        actions={
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <Button variant="secondary" icon="refresh" onClick={refreshData}>
              Actualiser
            </Button>
            <div className="claim-count">
              <strong>{pendingCount}</strong>
              <span>en attente</span>
            </div>
          </div>
        }
      />

      <div className="filter-card">
        <div className="filter-search grow">
          <Icon name="search" size={17} />
          <input
            placeholder="Rechercher par nom, prénom, email ou ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="inbox-tabs" style={{ margin: 0 }}>
          <button
            className={filterTab === "PENDING" ? "active" : ""}
            onClick={() => setFilterTab("PENDING")}
          >
            En attente <span>{pendingCount}</span>
          </button>
          <button
            className={filterTab === "ALL" ? "active" : ""}
            onClick={() => setFilterTab("ALL")}
          >
            Toutes <span>{registrationRequests.length}</span>
          </button>
        </div>
      </div>

      <section className="panel table-panel">
        <div className="table-title">
          <div>
            <h3>Dossiers de demande d'accès</h3>
            <span>{filtered.length} demande(s) affichée(s)</span>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>CANDIDAT</th>
                <th>PROFIL</th>
                <th>EMAIL</th>
                <th>CLASSE / SPÉCIALITÉ</th>
                <th>STATUT</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: "30px", color: "#64748b" }}>
                    Aucune demande d'inscription trouvée.
                  </td>
                </tr>
              ) : (
                filtered.map((req) => {
                  const initials = `${req.prenom?.[0] || ""}${req.nom?.[0] || ""}`.toUpperCase() || "IN";
                  return (
                    <tr key={req.requestId}>
                      <td>
                        <div className="person">
                          <Avatar
                            initials={initials}
                            color={req.role === "Enseignant" ? "amber" : "blue"}
                            small
                          />
                          <div>
                            <strong>
                              {req.prenom} {req.nom}
                            </strong>
                            <span className="mono" style={{ fontSize: "11px", color: "var(--slate-400)" }}>
                              {req.requestId}
                              {req.matricule ? ` · ${req.matricule}` : ""}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge tone={req.role === "Enseignant" ? "amber" : "blue"}>{req.role}</Badge>
                      </td>
                      <td className="muted">{req.email}</td>
                      <td>
                        {req.role === "Étudiant"
                          ? req.classe || "—"
                          : req.specialite || "Enseignant"}
                      </td>
                      <td>
                        <Badge
                          tone={
                            req.status === "APPROVED"
                              ? "green"
                              : req.status === "REJECTED"
                                ? "red"
                                : "amber"
                          }
                        >
                          {req.status === "APPROVED"
                            ? "Approuvée"
                            : req.status === "REJECTED"
                              ? "Rejetée"
                              : "En attente"}
                        </Badge>
                      </td>
                      <td>
                        {req.status === "PENDING" ? (
                          <div style={{ display: "flex", gap: "6px" }}>
                            <Button
                              icon="check"
                              onClick={() => resolveRegistration(req.requestId, "APPROVED")}
                            >
                              Approuver
                            </Button>
                            <Button
                              variant="danger"
                              onClick={() =>
                                resolveRegistration(
                                  req.requestId,
                                  "REJECTED",
                                  "Demande refusée par la scolarité"
                                )
                              }
                            >
                              Rejeter
                            </Button>
                          </div>
                        ) : (
                          <span className="muted" style={{ fontSize: "12px" }}>
                            {req.decisionNote || "Traitée"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
