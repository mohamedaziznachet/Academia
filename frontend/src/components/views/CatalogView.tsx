import { useState, useMemo } from "react";
import { Icon } from "../common/Icon";
import { Badge } from "../common/Badge";
import { Avatar } from "../common/Avatar";
import { Button } from "../common/Button";
import { PageHeader } from "../common/PageHeader";
import { useApp } from "../../context/AppContext";

export function CatalogView() {
  const { subjects, setSubjectModal, openSubjectDetail, role } = useApp();
  const [search, setSearch] = useState("");
  const [departementFilter, setDepartementFilter] = useState("all");
  const [filiereFilter, setFiliereFilter] = useState("all");

  const departements = useMemo(() => {
    return Array.from(new Set(subjects.map((s) => s.departement).filter(Boolean) as string[]));
  }, [subjects]);

  const filieres = useMemo(() => {
    const base =
      departementFilter === "all"
        ? subjects
        : subjects.filter((s) => s.departement === departementFilter);
    return Array.from(new Set(base.map((s) => s.filiere).filter(Boolean) as string[]));
  }, [subjects, departementFilter]);

  const filtered = useMemo(() => {
    return subjects.filter((s) => {
      if (departementFilter !== "all" && s.departement !== departementFilter) return false;
      if (filiereFilter !== "all" && s.filiere !== filiereFilter) return false;
      const q = search.toLowerCase();
      return s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q);
    });
  }, [subjects, search, departementFilter, filiereFilter]);

  const groupedByDeptFiliere = useMemo(() => {
    const groups: Record<string, { departement: string; filiere: string; items: typeof filtered }> = {};
    for (const sub of filtered) {
      const dept = sub.departement || "Département Informatique";
      const fil = sub.filiere || "Informatique";
      const key = `${dept}::${fil}`;
      if (!groups[key]) {
        groups[key] = { departement: dept, filiere: fil, items: [] };
      }
      groups[key].items.push(sub);
    }
    return Object.values(groups);
  }, [filtered]);

  const totalEcts = useMemo(() => {
    return filtered.reduce((sum, s) => sum + s.ects, 0);
  }, [filtered]);

  return (
    <>
      <PageHeader
        eyebrow="SERVICE CATALOGUE PÉDAGOGIQUE"
        title="Catalogue des matières"
        description="Configuration des unités d’enseignement, coefficients (≥1) et crédits ECTS."
        actions={
          role === "Administration" ? (
            <Button icon="plus" onClick={() => setSubjectModal(true)}>
              Nouvelle matière
            </Button>
          ) : undefined
        }
      />
      <div className="summary-strip">
        <div>
          <span>Matières configurées</span>
          <strong>{subjects.length}</strong>
        </div>
        <div>
          <span>Total crédits ECTS</span>
          <strong>{totalEcts} ECTS</strong>
        </div>
        <div>
          <span>Règle d'évaluation</span>
          <strong>Avec ou sans TP</strong>
        </div>
        <div className="progress-stat">
          <span>Semestre 2</span>
          <strong>Prêt</strong>
          <i>
            <b style={{ width: "100%" }} />
          </i>
        </div>
      </div>
      <div className="filter-card">
        <div className="filter-search grow">
          <Icon name="search" size={17} />
          <input
            placeholder="Rechercher une matière par code ou libellé…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          value={departementFilter}
          onChange={(e) => {
            setDepartementFilter(e.target.value);
            setFiliereFilter("all");
          }}
        >
          <option value="all">Tous les départements</option>
          {departements.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select value={filiereFilter} onChange={(e) => setFiliereFilter(e.target.value)}>
          <option value="all">Toutes les filières</option>
          {filieres.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>
      {groupedByDeptFiliere.length === 0 ? (
        <section className="panel table-panel" style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>
          Aucune matière ne correspond à ces critères.
        </section>
      ) : (
        groupedByDeptFiliere.map((group) => (
          <section
            className="panel table-panel"
            key={`${group.departement}-${group.filiere}`}
            style={{ marginBottom: "18px" }}
          >
            <div className="table-title">
              <div>
                <h3>
                  {group.departement} · {group.filiere}
                </h3>
                <span>
                  {group.items.length} matières · {group.items.reduce((acc, s) => acc + s.ects, 0)} ECTS · Cliquez sur une ligne pour voir les détails
                </span>
              </div>
              <Badge tone="blue">{group.filiere}</Badge>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>CODE</th>
                    <th>LIBELLÉ DE LA MATIÈRE</th>
                    <th>COEFFICIENT</th>
                    <th>CRÉDITS ECTS</th>
                    <th>TYPE D'ÉVALUATION</th>
                    <th>ENSEIGNANT RESPONSABLE</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {group.items.map((s, i) => (
                    <tr key={s.code}>
                      <td>
                        <span
                          className="code-chip"
                          onClick={() => openSubjectDetail(s.code)}
                          style={{ cursor: "pointer" }}
                        >
                          {s.code}
                        </span>
                      </td>
                      <td>
                        <strong
                          onClick={() => openSubjectDetail(s.code)}
                          style={{ cursor: "pointer", color: "#1e293b" }}
                          title="Consulter la fiche détaillée"
                        >
                          {s.name}
                        </strong>
                      </td>
                      <td>{s.coeff.toFixed(1)}</td>
                      <td>
                        <span className="ects">{s.ects} ECTS</span>
                      </td>
                      <td>
                        <Badge tone={s.hasTP ? "blue" : "slate"}>
                          {s.hasTP ? "Avec TP (70/20/10)" : "Sans TP (80/20)"}
                        </Badge>
                      </td>
                      <td>
                        <div className="person">
                          <Avatar
                            initials={s.teacher
                              .split(" ")
                              .slice(-2)
                              .map((x) => x[0])
                              .join("")}
                            color={["blue", "violet", "amber", "rose"][i % 4]}
                            small
                          />
                          <span>{s.teacher}</span>
                        </div>
                      </td>
                      <td>
                        <button
                          className="button button-secondary"
                          style={{ padding: "4px 8px", fontSize: "11px" }}
                          onClick={() => openSubjectDetail(s.code)}
                        >
                          <Icon name="edit" size={13} /> Gérer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))
      )}
    </>
  );
}
