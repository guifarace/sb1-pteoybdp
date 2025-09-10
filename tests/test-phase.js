import fetch from "node-fetch";

async function runTest() {
  const child_id = "1bc9a826-e53d-4ef3-a03a-e583997a7a94";
  const post = await fetch(`http://localhost:3000/api/children/${child_id}/define-phase`, { method: "POST" });
  console.log("POST /define-phase:", await post.json());
  const get = await fetch(`http://localhost:3000/api/children/${child_id}/phase`);
  console.log("GET /phase:", await get.json());
}

runTest();