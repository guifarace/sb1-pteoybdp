import fetch from "node-fetch";

async function runTest() {
  const response = await fetch("http://localhost:3000/api/children/calculate-percentiles", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      child_id: "uuid-de-teste",
      age_months: 84,
      sex: "M",
      height_cm: 130,
      weight_kg: 28
    })
  });

  const data = await response.json();
  console.log("Resposta do endpoint:", data);
}

runTest().catch(console.error);