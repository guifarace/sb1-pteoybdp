import express from "express";
const router = express.Router();

function definePhase(age_months) {
  if (age_months <= 11) return "Infant";
  if (age_months <= 35) return "Toddler";
  if (age_months <= 59) return "Preschooler";
  if (age_months <= 95) return "Early School";
  if (age_months <= 143) return "Late School";
  return "Teen";
}

router.post("/", async (req, res) => {
  const { id } = req.params;
  // placeholder idade fixa
  const age_months = 84;
  const phase = definePhase(age_months);
  return res.json({ child_id: id, phase });
});

export default router;