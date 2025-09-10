import fetch from "node-fetch";

async function runTest() {
  const child_id = "1bc9a826-e53d-4ef3-a03a-e583997a7a94"; // substitua por um ID válido

  try {
    // Teste GET /recommendations
    const response = await fetch(`http://localhost:3000/api/children/${child_id}/recommendations`, {
      method: "GET",
      headers: { "Content-Type": "application/json" }
    });

    if (response.status === 404) {
      console.log("Criança não encontrada:", await response.json());
      return;
    }

    if (response.status !== 200) {
      console.log("Erro inesperado:", response.status, await response.text());
      return;
    }

    const data = await response.json();

    console.log("GET /recommendations: Resultado:");
    console.table(data);

    // Validar formato básico
    if (Array.isArray(data) && data.length > 0) {
      data.forEach(item => {
        if (!item.product_id || !item.name || !item.recommended_size) {
          console.warn("Item com formato incorreto:", item);
        }
      });
    } else {
      console.log("Retornou array vazio ou nenhum item.");
    }

  } catch (err) {
    console.error("Erro no teste de recomendações:", err);
  }
}

runTest();