import express from "express";
const router = express.Router();

router.get("/", async (req, res) => {
  const { id } = req.params;
  if (id !== "1bc9a826-e53d-4ef3-a03a-e583997a7a94") {
    return res.status(404).json({ error: "Criança não encontrada" });
  }
  // placeholder produtos fictícios
  const products = [
    { product_id: "p1", name: "Camiseta Vermelha", category: "Roupas", recommended_size: "10", reason: "fase Preschooler" },
    { product_id: "p2", name: "Tênis Azul", category: "Calçados", recommended_size: "32", reason: "percentil 70" },
    { product_id: "p3", name: "Bermuda Verde", category: "Roupas", recommended_size: "10", reason: "fase Preschooler" }
  ];
  return res.json(products);
});

export default router;