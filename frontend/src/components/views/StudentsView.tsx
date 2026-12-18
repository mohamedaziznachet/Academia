import { useState, useMemo } from "react";
import { Icon } from "../common/Icon";
import { Badge } from "../common/Badge";
import { Avatar } from "../common/Avatar";
import { Button } from "../common/Button";
import { PageHeader } from "../common/PageHeader";
import { exportToCSV } from "../../utils/csv";
import { useApp } from "../../context/AppContext";

export function StudentsView() {
  const {
    students,
    toggleActiveStudent,
    setStudentDrawer,
    openTranscript,
    openStudentDetail,
    showToast,
    role,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState("");
  const [departementFilter, setDepartementFilter] = useState("all");
  const [classFilter, setClassFilter] = useState("all");
  const [filiereFilter, setFiliereFilter] = useState("all");
  const [onlyActive, setOnlyActive] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const departements = useMemo(() => {
    return Array.from(new Set(students.map((s) => s.departement).filter(Boolean)));
  }, [students]);

  const filieres = useMemo(() => {
    const base = departementFilter === "all" ? students : students.filter((s) => s.departement === departementFilter);
    return Array.from(new Set(base.map((s) => s.filiere).filter(Boolean)));
  }, [students, departementFilter]);

  const classes = useMemo(() => {
    const base = students.filter((s) => {
      if (departementFilter !== "all" && s.departement !== departementFilter) return false;
      if (filiereFilter !== "all" && s.filiere !== filiereFilter) return false;
      return true;
    });
    return Array.from(new Set(base.map((s) => s.class).filter(Boolean)));
  }, [students, departementFilter, filiereFilter]);

  const filtered = useMemo(() => {
    return students.filter((s) => {
      if (onlyActive && !s.active) return false;
      if (departementFilter !== "all" && s.departement !== departementFilter) return false;
      if (classFilter !== "all" && s.class !== classFilter) return false;
      if (filiereFilter !== "all" && s.filiere !== filiereFilter) return false;
      if (searchTerm.trim() !== "") {
        const query = searchTerm.toLowerCase();
        const matchName = s.name.toLowerCase().includes(query);
        const matchId = s.id.toLowerCase().includes(query);
        const matchEmail = s.email.toLowerCase().includes(query);
        if (!matchName && !matchId && !matchEmail) return false;
      }
      return true;
    });
  }, [students, onlyActive, departementFilter, classFilter, filiereFilter, searchTerm]);

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const handleExportCSV = () => {
    const headers = ["Matricule", "Nom", "Classe", "Filière", "Email", "Statut"];
    const rows = filtered.map((s) => [
      s.id,
      s.name,
      s.class,
      s.filiere,
      s.email,
      s.active ? "Actif" : "Archivé",
    ]);
    exportToCSV("etudiants_academia.csv", headers, rows);
    showToast("Export CSV des étudiants téléchargé avec succès !");
  };

  return (
    <>
      <PageHeader
        eyebrow={
          role === "Enseignant"
            ? "CONSULTATION DES PROMOTIONS · ENSEIGNEMENT"
            : "SERVICE GESTION DES DOSSIERS ÉTUDIANTS"
        }
        title={role === "Enseignant" ? "Liste des étudiants" : "Dossiers étudiants"}
        description={
          role === "Enseignant"
            ? "Consultez les informations de contact, classes et dossiers de notes des étudiants."
            : "Consultez, filtrez, créez et appliquez la suppression logique (soft-delete)."
        }
        actions={
          <>
            <Button variant="secondary" icon="download" onClick={handleExportCSV}>
              Exporter CSV
            </Button>
            {role === "Administration" && (
              <Button icon="plus" onClick={() => setStudentDrawer(true)}>
                Ajouter un étudiant
              </Button>
            )}
          </>
        }
      />
      <div className="filter-card">
        <div className="filter-search">
          <Icon name="search" size={17} />
          <input
            placeholder="Rechercher par nom, matricule ou e-mail…"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          value={departementFilter}
          onChange={(e) => {
            setDepartementFilter(e.target.value);
            setFiliereFilter("all");
            setClassFilter("all");
            setPage(1);
          }}
        >
          <option value="all">Tous les départements</option>
          {departements.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          value={filiereFilter}
          onChange={(e) => {
            setFiliereFilter(e.target.value);
            setClassFilter("all");
            setPage(1);
          }}
        >
          <option value="all">Toutes les filières</option>
          {filieres.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
        <select
          value={classFilter}
          onChange={(e) => {
            setClassFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">Toutes les classes</option>
          {classes.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <label className="toggle-row">
          <button
            type="button"
            className={`toggle ${onlyActive ? "on" : ""}`}
            onClick={() => {
              setOnlyActive(!onlyActive);
              setPage(1);
            }}
          >
            <span />
          </button>
          Étudiants actifs uniquement
        </label>
      </div>
      <section className="panel table-panel">
        <div className="table-title">
          <div>
            <h3>Liste des dossiers étudiants</h3>
            <span>
              {filtered.length} dossiers trouvés {onlyActive ? "(actifs uniquement)" : "(tous)"}
            </span>
          </div>
          <div className="table-tools">
            <span>
              Page {page} sur {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              title="Page précédente"
            >
              ‹
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              title="Page suivante"
            >
              ›
            </button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ÉTUDIANT</th>
                <th>MATRICULE</th>
                <th>CLASSE</th>
                <th>ADRESSE E-MAIL</th>
                <th>STATUT</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: "30px", color: "#64748b" }}>
                    Aucun étudiant ne correspond à ces critères de recherche.
                  </td>
                </tr>
              ) : (
                paginated.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div
                        className="person"
                        onClick={() => openStudentDetail(s.id)}
                        style={{ cursor: "pointer" }}
                        title="Consulter le dossier détaillé"
                      >
                        <Avatar initials={s.initials} color={s.color} />
                        <strong>{s.name}</strong>
                      </div>
                    </td>
                    <td>
                      <span className="mono">{s.id}</span>
                    </td>
                    <td>
                      <strong>{s.class}</strong>
                      <span style={{ fontSize: "11px", color: "var(--slate-400)", display: "block" }}>
                        {s.departement} · {s.filiere}
                      </span>
                    </td>
                    <td className="muted">{s.email}</td>
                    <td>
                      <Badge tone={s.active ? "green" : "slate"}>
                        {s.active ? "Actif" : "Archivé"}
                      </Badge>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          className="button button-secondary"
                          style={{ padding: "4px 8px", fontSize: "11px" }}
                          onClick={() => openStudentDetail(s.id)}
                          title="Consulter le dossier complet et notes"
                        >
                          <Icon name="eye" size={13} /> Dossier
                        </button>
                        <button
                          className="button button-ghost"
                          style={{ padding: "4px 8px", fontSize: "11px" }}
                          onClick={() => openTranscript(s.id)}
                          title="Consulter le relevé officiel"
                        >
                          <Icon name="file" size={13} /> Relevé
                        </button>
                        {role === "Administration" && (
                          <button
                            className="button button-ghost"
                            style={{ padding: "4px 8px", fontSize: "11px" }}
                            onClick={() => toggleActiveStudent(s.id)}
                            title={s.active ? "Suppression logique (Archiver)" : "Restaurer le dossier"}
                          >
                            <Icon name="archive" size={13} /> {s.active ? "Archiver" : "Restaurer"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>{filtered.length} étudiants au total</span>
          <div>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                className={page === p ? "active" : ""}
                onClick={() => setPage(p)}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
