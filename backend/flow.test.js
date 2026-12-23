import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
const key = randomUUID();
let proc, url;
before(async () => {
  proc = spawn(process.execPath, ["server.js"], {
    env: {
      ...process.env,
      PORT: "0",
      ADMIN_KEY: key,
      MYSQL_URL: "",
      SQLITE_FILE: ":memory:",
      NODE_ENV: "test",
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const [out] = await once(proc.stdout, "data");
  url = "http://localhost:" + String(out).trim().split(" ").at(-1);
});
after(() => proc.kill());
const data = {
  items: [{ ids: [0, 3], size: "M · 6 fatias", qty: 2, unit: 1 }],
  mode: "Entrega",
  name: "Teste",
  address: "Rua Um, 10, Centro",
  phone: "73999999999",
  payment: "Pix",
  total: 11600,
};
async function call(path, body, status = 200, admin = false) {
  const r = await fetch(url + path, {
    method: !body ? "GET" : admin ? "PATCH" : "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: admin ? "Bearer " + key : "",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await r.json();
  assert.equal(r.status, status, JSON.stringify(json));
  return json;
}
test("cardápio e acesso restrito", async () => {
  assert.equal((await call("/menu")).fee, 600);
  await call("/admin/orders", null, 401);
  await call("/orders/inexistente", null, 404);
});
test("bloqueia adulteração, itens e telefone inválidos", async () => {
  for (const diff of [
    { total: 1 },
    { items: [] },
    { phone: "abc" },
    { items: [{ ...data.items[0], qty: -1 }] },
    { items: [{ ...data.items[0], ids: [999] }] },
  ])
    await call("/orders", { ...data, ...diff }, 400);
});
test("meio a meio, entrega, etapas e bloqueio após conclusão", async () => {
  const o = await call("/orders", data, 201);
  assert.equal(o.items[0].unit, 5500);
  assert.equal((await call("/admin/orders", null, 200, true))[0].id, o.id);
  const path = "/admin/orders/" + o.id;
  await call(path, { step: 2 }, 400, true);
  for (const step of [1, 2, 3]) await call(path, { step }, 200, true);
  assert.equal((await call("/orders/" + o.id)).status, "Concluído");
  await call(path, { step: -1 }, 400, true);
});
test("retirada sem taxa e cancelamento", async () => {
  const o = await call(
    "/orders",
    { ...data, mode: "Retirada", address: "", total: 11000 },
    201,
  );
  assert.equal(o.fee, 0);
  assert.equal(
    (await call("/admin/orders/" + o.id, { step: -1 }, 200, true)).status,
    "Cancelado",
  );
});
