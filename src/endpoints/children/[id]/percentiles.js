import express from "express";
const router = express.Router();

router.get("/", async (req, res) => {
  const { id } = req.params;
  // placeholder: buscar child_id no Supabase
  if (id === "1bc9a826-e53d-4ef3-a03a-e583997a7a94") {
    return res.json({
      child_id: id,
      age_months: 84,
      sex: "M",
      height_cm: 130,
      weight_kg: 28,
      bmi: 16.6,
      percentile_height: 70,
      percentile_weight: 65,
      phase: "Preschooler",
      updated_at: new Date().toISOString()
    });
  }
  return res.status(404).json({ error: "Criança não encontrada" });
});

export default router;