# SIGA - Plateforme Académique LMD & SOA (MERN Stack)

Architecture modulaire scindée en deux répertoires autonomes : **`frontend/`** et **`backend/`**.

---

## 📁 Architecture du Projet

```
SGVS/
├── backend/                  # Serveur Node.js / Express SOA + Base MongoDB
│   ├── contracts/            # Contrats formels WSDL, OpenAPI 3.0 & collection Postman
│   │   ├── deliberation.wsdl
│   │   ├── openapi.yaml
│   │   └── siga_postman_collection.json
│   ├── src/
│   │   ├── config/           # Connecteur MongoDB Mongoose résilient (db.js)
│   │   ├── controllers/      # Contrôleurs HTTP (auth, student, subject, grade, claim, deliberation)
│   │   ├── models/           # Schémas Mongoose (User, Student, Subject, Grade, Claim)
│   │   ├── routes/           # Routeurs Express REST v1
│   │   ├── services/         # Services Métier découplés (auth, student, subject, grade, claim, deliberation, soap)
│   │   └── soap/             # Montage WSDL SOAP pour la délibération
│   ├── .env                  # Variables d'environnement (PORT=5000, MONGO_URI, JWT_SECRET)
│   ├── package.json          # Dépendances du backend
│   ├── seed.js               # Script d'initialisation et peuplement MongoDB
│   └── server.js             # Point d'entrée du serveur Express + SOAP
│
├── frontend/                 # Application Client SPA React 19 + TypeScript
│   ├── public/               # Assets statiques
│   ├── src/
│   │   ├── components/       # Vues & composants UI (Dashboard, Étudiants, Notes, Jury, Réclamations...)
│   │   ├── context/          # Store global d'état (AppContext)
│   │   ├── services/         # Client API HTTP, Auth, Étudiants, Notes, Délibérations, Persistance
│   │   ├── types/            # Contrats TypeScript de l'application
│   │   ├── utils/            # Moteur de calcul LMD et export CSV
│   │   ├── App.tsx           # Composant racine
│   │   ├── index.css         # Styles Tailwind CSS v4
│   │   └── main.tsx          # Point d'entrée React
│   ├── index.html            # Shell HTML
│   ├── package.json          # Dépendances du frontend
│   ├── tsconfig.json         # Configuration TypeScript
│   └── vite.config.ts        # Configuration Vite & Tailwind v4
│
├── package.json              # Orchestrateur racine des scripts de développement
├── vite.config.ts            # Configuration Vite racine connectée à frontend/
└── README.md
```

---

## 🚀 Commande Unique de Démarrage (One-Command Run)

Désormais, **une seule commande** démarre l'ensemble de la pile (Backend REST & SOAP + Base MongoDB + Frontend React) :

```bash
npm run dev
```

Cette commande exécute simultanément et de façon synchronisée :
- 🟣 `[BACKEND]` : API Express REST & Service SOAP WSDL sur `http://localhost:5000` avec connexion MongoDB
- 🔵 `[FRONTEND]` : Serveur Vite React 19 sur `http://localhost:8443`

---

### Commandes Utiles complémentaires

```bash
# Peupler ou réinitialiser la base de données MongoDB avec les données de test :
npm run seed

# Construire le bundle de production optimisé du frontend :
npm run build
```

---

## 🌐 URLs et Points d'Accès

| Service | URL | Rôle |
| :--- | :--- | :--- |
| **Interface Frontend** | `http://localhost:8443` | Application web React 19 pour étudiants, enseignants et jury |
| **Backend REST API** | `http://localhost:5000/api/v1` | Endpoints REST v1 (auth, etudiants, matieres, notes, reclamations) |
| **Santé & MongoDB** | `http://localhost:5000/health` | Statut de la connexion MongoDB en temps réel |
| **Service SOAP WSDL** | `http://localhost:5000/soap/deliberation?wsdl` | Calcul formel SOAP de délibération |
| **Spécification OpenAPI** | `http://localhost:5000/api/v1/openapi.yaml` | Contrat de l'API REST conforme OpenAPI 3.0 |

---

## 🔑 Identifiants de Test (Comptes de Démonstration)

| Rôle | Email | Mot de passe | Description |
| :--- | :--- | :--- | :--- |
| **Administration** | `admin@siga.tn` | `admin` | Gestion complète, délibération, validation réclamations |
| **Enseignant** | `prof.benali@siga.tn` | `prof` | Saisie des notes, consultation du catalogue |
| **Étudiante** | `etudiant@siga.tn` | `etu` | Portail étudiant, consultation relevé, réclamations |
| **Jury LMD** | `jury@siga.tn` | `jury` | Délibération et publication des résultats |
