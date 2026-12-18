import "./src/config/env.js";
import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import soap from "soap";

import { connectDatabase, getDbStatus, closeDatabase } from "./src/config/db.js";
import apiRouter from "./src/routes/index.js";
import { getDeliberationSoapService, loadWsdl } from "./src/soap/deliberationSoap.js";
import { getInscriptionsSoapService, loadInscriptionsWsdl } from "./src/soap/registrationSoap.js";
import { getReclamationsSoapService, loadReclamationsWsdl } from "./src/soap/claimSoap.js";
import { getNotesSoapService, loadNotesWsdl } from "./src/soap/gradeSoap.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors({ origin: "*" }));
app.use(express.json());

// ============================================================================
// COUCHE D'EXPOSITION SOA (REST API + CONTRAT OPENAPI + SERVICE SOAP/WSDL)
// ============================================================================

// 1. Exposition des services REST (JSON sur HTTP, architecture Stateless via JWT)
app.use("/api/v1", apiRouter);

// 2. Contrat OpenAPI 3.0 : décrit toutes les ressources et schémas de l'API REST
app.get("/api/v1/openapi.yaml", (req, res) => {
  const openApiPath = path.resolve(__dirname, "./contracts/openapi.yaml");
  if (fs.existsSync(openApiPath)) {
    res.setHeader("Content-Type", "text/yaml");
    return res.sendFile(openApiPath);
  }
  return res.status(404).send("Spécification OpenAPI introuvable");
});

// Santé du serveur & Monitoring Base de données
app.get("/health", (req, res) => {
  res.json({
    status: "UP",
    service: "ACADÉMIA LMD Platform Backend",
    architecture: "SOA (REST API + SOAP WSDL Service)",
    database: getDbStatus(),
    timestamp: new Date().toISOString(),
  });
});

// Route racine informative
app.get("/", (req, res) => {
  res.json({
    name: "ACADÉMIA LMD SOA Backend API",
    version: "1.0.0",
    docs: "/api/v1/openapi.yaml",
    soapServices: {
      deliberation: `http://localhost:${PORT}/soap/deliberation?wsdl`,
      inscriptions: `http://localhost:${PORT}/soap/inscriptions?wsdl`,
      reclamations: `http://localhost:${PORT}/soap/reclamations?wsdl`,
      notes: `http://localhost:${PORT}/soap/notes?wsdl`,
    },
    health: "/health",
    endpoints: [
      "/api/v1/auth/login",
      "/api/v1/etudiants",
      "/api/v1/enseignants",
      "/api/v1/matieres",
      "/api/v1/deliberations/cohorte",
    ],
  });
});

// Démarrage du serveur et montage des services SOAP
async function startServer() {
  await connectDatabase();

  // 3. Montage des Services Web SOAP (XML) basés sur les contrats formels WSDL
  // Montés sur `app` afin que le middleware CORS s'applique aux requêtes browser (OPTIONS / POST)
  const soapEndpoints = [
    {
      path: "/soap/deliberation",
      label: "Délibération",
      loadWsdl,
      getService: getDeliberationSoapService,
    },
    {
      path: "/soap/inscriptions",
      label: "Inscriptions",
      loadWsdl: loadInscriptionsWsdl,
      getService: getInscriptionsSoapService,
    },
    {
      path: "/soap/reclamations",
      label: "Réclamations",
      loadWsdl: loadReclamationsWsdl,
      getService: getReclamationsSoapService,
    },
    {
      path: "/soap/notes",
      label: "Notes",
      loadWsdl: loadNotesWsdl,
      getService: getNotesSoapService,
    },
  ];

  for (const ep of soapEndpoints) {
    try {
      const wsdlXml = ep.loadWsdl();
      const soapDef = ep.getService();
      soap.listen(app, ep.path, soapDef, wsdlXml, () => {
        console.log(`📡 [SOAP] Service ${ep.label} initialisé sur ${ep.path}?wsdl`);
      });
    } catch (err) {
      console.warn(`⚠️ [SOAP] Échec de montage WSDL (${ep.path}) : ${err.message}`);
    }
  }

  const server = app.listen(PORT, "127.0.0.1", () => {
    console.log(`\n======================================================`);
    console.log(`🎓 PLATEFORME SOA ACADÉMIA (Système LMD) - BACKEND`);
    console.log(`======================================================`);
    console.log(`🚀 REST API   : http://localhost:${PORT}/api/v1`);
    console.log(`📄 OpenAPI    : http://localhost:${PORT}/api/v1/openapi.yaml`);
    console.log(`🧼 SOAP WSDL  : http://localhost:${PORT}/soap/deliberation?wsdl`);
    console.log(`🧼 SOAP WSDL  : http://localhost:${PORT}/soap/inscriptions?wsdl`);
    console.log(`🧼 SOAP WSDL  : http://localhost:${PORT}/soap/reclamations?wsdl`);
    console.log(`🧼 SOAP WSDL  : http://localhost:${PORT}/soap/notes?wsdl`);
    console.log(`🩺 Health/DB  : http://localhost:${PORT}/health`);
    console.log(`======================================================\n`);
  });

  // Graceful shutdown
  const shutdown = async () => {
    console.log("\nArrêt en cours du serveur...");
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer();
