import fetch from "node-fetch";

async function runTest() {
  const child_id = "1bc9a826-e53d-4ef3-a03a-e583997a7a94";
  const res = await fetch(`http://localhost:3000/api/children/${child_id}/recommendations`);
  console.log("GET /recommendations:", await res.json());
}

runTest();