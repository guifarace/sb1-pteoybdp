import fetch from "node-fetch";

async function runTest() {
  try {
    const child_id = "1bc9a826-e53d-4ef3-a03a-e583997a7a94"; // seu child_id válido

    const response = await fetch(`http://localhost:3000/api/children/${child_id}/percentiles`, {
      method: "GET",
      headers: { "Content-Type": "application/json" }
    });

    if (response.status === 404) {
      console.log("Criança não encontrada:", await response.json());
      return;
    }

    const data = await response.json();
    console.log("Resultado do GET percentiles:", data);

  } catch (err) {
    console.error("Erro no teste GET:", err);
  }
}

runTest();