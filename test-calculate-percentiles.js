import fetch from "node-fetch";

async function runTest() {
  try {
    // Use caminho relativo, pois o Bolt roda em preview
    const response = await fetch("/api/children/calculate-percentiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        child_id: "uuid-de-teste",   // substituir por um ID válido do Supabase
        age_months: 84,
        sex: "M",
        height_cm: 130,
        weight_kg: 28
      })
    });

    const data = await response.json();
    console.log("Resposta do endpoint:", data);

  } catch (err) {
    console.error("Erro no teste:", err);
  }
}

runTest();