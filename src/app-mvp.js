import express from "express";
import dotenv from "dotenv";
import percentiles from "./endpoints/children/[id]/percentiles.js";
import phase from "./endpoints/children/[id]/phase.js";
import definePhase from "./endpoints/children/[id]/define-phase.js";
import recommendations from "./endpoints/children/recommendations.js";

dotenv.config();
const app = express();
app.use(express.json());

// Endpoints
app.use("/api/children/:id/percentiles", percentiles);
app.use("/api/children/:id/phase", phase);
app.use("/api/children/:id/define-phase", definePhase);
app.use("/api/children/:id/recommendations", recommendations);

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));

export default app;