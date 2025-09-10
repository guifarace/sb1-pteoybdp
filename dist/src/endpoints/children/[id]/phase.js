import express from "express";
const router = express.Router();

router.get("/", async (req, res) => {
  const { id } = req.params;
  // placeholder
  if (id === "1bc9a826-e53d-4ef3-a03a-e583997a7a94") {
    return res.json({ child_id: id, phase: "Preschooler" });
  }
  return res.status(404).json({ error: "Criança não encontrada" });
});

export default router;