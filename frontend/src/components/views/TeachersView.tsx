import { useMemo, useState } from "react";
import type { Teacher } from "../../types";
import { Avatar } from "../common/Avatar";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { PageHeader } from "../common/PageHeader";
import { Icon } from "../common/Icon";
import { useApp } from "../../context/AppContext";

export function TeachersView() {
  const { teachers, subjects, addTeacher, updateTeacher, toggleActiveTeacher, deleteTeacher, role } = useApp();

  const [search, setSearch] = useState("");
  const [departementFilter, setDepartementFilter] = useState("all");
  const [onlyActive, setOnlyActive] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Modal state for Add / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [departement, setDepartement] = useState("Mathématique et Informatique");
  const [grade, setGrade] = useState("Maître assistant");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const departements = useMemo(() => {
    return Array.from(new Set(teachers.map((t) => t.departement).filter(Boolean)));
  }, [teachers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.filter((t) => {
      if (onlyActive && !t.isActive) return false;
      if (departementFilter !== "all" && t.departement !== departementFilter) return false;
      if (q) {
        return (
          t.nom.toLowerCase().includes(q) ||
          t.email.toLowerCase().includes(q) ||
          t.grade.toLowerCase().includes(q) ||
          t.departement.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [teachers, onlyActive, departementFilter, search]);

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const subjectCountByTeacher = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const sub of subjects) {
      const keyEmail = (sub.teacherEmail || "").toLowerCase();
      const keyName = (sub.teacher || "").toLowerCase();
      if (keyEmail) counts[keyEmail] = (counts[keyEmail] || 0) + 1;
      if (keyName) counts[keyName] = (counts[keyName] || 0) + 1;
    }
    return counts;
  }, [subjects]);

  if (role !== "Administration") {
    return (
      <div className="panel" style={{ padding: "40px", textAlign: "center" }}>
        <Icon name="alert" size={32} />
        <h3 style={{ marginTop: "12px", color: "#1e293b" }}>Accès Restreint · Administration</h3>
        <p style={{ color: "#64748b", maxWidth: "480px", margin: "8px auto 20px", fontSize: "14px" }}>
          La gestion du corps enseignant est réservée à la Scolarité Centrale.
        </p>
      </div>
    );
  }

  const openAddModal = () => {
    setEditingTeacher(null);
    setNom("");
    setEmail("");
    setDepartement(departements[0] || "Mathématique et Informatique");
    setGrade("Maître assistant");
    setPassword("prof");
    setModalOpen(true);
  };

  const openEditModal = (t: Teacher) => {
    setEditingTeacher(t);
    setNom(t.nom);
    setEmail(t.email);
    setDepartement(t.departement);
    setGrade(t.grade);
    setPassword("");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom.trim() || !email.trim()) return;
    setSubmitting(true);
    let ok = false;
    if (editingTeacher) {
      ok = await updateTeacher(editingTeacher.id, {
        nom: nom.trim(),
        email: email.trim().toLowerCase(),
        departement: departement.trim(),
        grade: grade.trim(),
        ...(password.trim().length >= 3 ? { password: password.trim() } : {}),
      });
    } else {
      ok = await addTeacher({
        nom: nom.trim(),
        email: email.trim().toLowerCase(),
        departement: departement.trim(),
        grade: grade.trim(),
        password: password.trim() || "prof",
      });
    }
    setSubmitting(false);
    if (ok) setModalOpen(false);
  };

  return (
    <>
      <PageHeader
        eyebrow="SCOLARITÉ CENTRALE · CORPS ENSEIGNANT"
        title="Gestion des enseignants"
        description="Consultez, ajoutez, modifiez et gérez les comptes des professeurs par département."
        actions={
          <Button icon="plus" onClick={openAddModal}>
            Ajouter un enseignant
          </Button>
        }
      />

      <div className="filter-card">
        <div className="filter-search">
          <Icon name="search" size={17} />
          <input
            placeholder="Rechercher par nom, email, grade…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          value={departementFilter}
          onChange={(e) => {
            setDepartementFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">Tous les départements ({teachers.length})</option>
          {departements.map((d) => (
            <option key={d} value={d}>
              {d}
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
          Actifs uniquement
        </label>
      </div>

      <section className="panel table-panel">
        <div className="table-title">
          <div>
            <h3>Annuaire des enseignants</h3>
            <span>{filtered.length} enseignant(s) trouvé(s)</span>
          </div>
          <div className="table-tools">
            <span>
              Page {page} sur {totalPages}
            </span>
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
              ‹
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              ›
            </button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ENSEIGNANT</th>
                <th>EMAIL</th>
                <th>DÉPARTEMENT</th>
                <th>GRADE</th>
                <th>MATIÈRES</th>
                <th>STATUT</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "30px", color: "#64748b" }}>
                    Aucun enseignant ne correspond à ces critères.
                  </td>
                </tr>
              ) : (
                paginated.map((t, idx) => {
                  const initials =
                    t.nom
                      .split(" ")
                      .filter((p) => p.length > 0 && !p.endsWith("."))
                      .slice(-2)
                      .map((p) => p[0])
                      .join("")
                      .toUpperCase() || "PR";
                  const assignedCount =
                    subjectCountByTeacher[t.email.toLowerCase()] ||
                    subjectCountByTeacher[t.nom.toLowerCase()] ||
                    0;

                  return (
                    <tr key={t.id}>
                      <td>
                        <div className="person">
                          <Avatar
                            initials={initials}
                            color={["amber", "blue", "violet", "rose"][idx % 4]}
                            small
                          />
                          <strong>{t.nom}</strong>
                        </div>
                      </td>
                      <td className="muted">{t.email}</td>
                      <td>{t.departement}</td>
                      <td>{t.grade}</td>
                      <td>
                        <Badge tone={assignedCount > 0 ? "blue" : "slate"}>
                          {assignedCount} matière(s)
                        </Badge>
                      </td>
                      <td>
                        <Badge tone={t.isActive ? "green" : "slate"}>
                          {t.isActive ? "Actif" : "Archivé"}
                        </Badge>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            className="button button-secondary"
                            style={{ padding: "4px 8px", fontSize: "11px" }}
                            onClick={() => openEditModal(t)}
                          >
                            <Icon name="edit" size={13} /> Modifier
                          </button>
                          <button
                            className="button button-ghost"
                            style={{ padding: "4px 8px", fontSize: "11px" }}
                            onClick={() => toggleActiveTeacher(t.id)}
                          >
                            <Icon name="archive" size={13} /> {t.isActive ? "Archiver" : "Réactiver"}
                          </button>
                          <button
                            className="button button-ghost"
                            style={{ padding: "4px 8px", fontSize: "11px", color: "#dc2626" }}
                            onClick={() => {
                              if (window.confirm(`Supprimer définitivement l'enseignant ${t.nom} ?`)) {
                                deleteTeacher(t.id);
                              }
                            }}
                          >
                            <Icon name="trash" size={13} /> Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="overlay centered" onMouseDown={() => setModalOpen(false)}>
          <form className="modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={handleSave}>
            <div className="drawer-head">
              <div>
                <span className="eyebrow">CORPS ENSEIGNANT</span>
                <h2>{editingTeacher ? "Modifier l'enseignant" : "Nouvel enseignant"}</h2>
                <p>
                  {editingTeacher
                    ? "Mettez à jour les informations du professeur."
                    : "Créez un compte enseignant dans MongoDB."}
                </p>
              </div>
              <button type="button" onClick={() => setModalOpen(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <label>
                Nom complet *
                <input
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  placeholder="Ex: Dr. Karim Ben Ali"
                  required
                />
              </label>
              <label>
                Adresse e-mail *
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom.prenom@academia.tn"
                  required
                />
              </label>
              <div className="form-grid">
                <label>
                  Département
                  <input
                    value={departement}
                    onChange={(e) => setDepartement(e.target.value)}
                    placeholder="Mathématique et Informatique"
                  />
                </label>
                <label>
                  Grade
                  <input
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    placeholder="Maître assistant"
                  />
                </label>
              </div>
              <label>
                {editingTeacher ? "Nouveau mot de passe (optionnel)" : "Mot de passe initial"}
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editingTeacher ? "Laisser vide pour conserver l'actuel" : "Par défaut : prof"}
                />
              </label>
            </div>
            <div className="drawer-foot">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" icon="check" disabled={submitting}>
                {submitting ? "Enregistrement..." : editingTeacher ? "Enregistrer" : "Créer l'enseignant"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
