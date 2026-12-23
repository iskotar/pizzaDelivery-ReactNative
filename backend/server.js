import express from "express";
import { rateLimit } from "express-rate-limit";
import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import { Server } from "socket.io";
import { fileURLToPath } from "node:url";
import { menu, quote, stages, validate } from "./menu.js";

const mysql = process.env.MYSQL_URL;
const secret = process.env.ADMIN_KEY || randomBytes(24).toString("hex");
if (
  secret.length < 20 ||
  (!process.env.ADMIN_KEY && (mysql || process.env.NODE_ENV === "production"))
)
  throw Error("Configure ADMIN_KEY com pelo menos 20 caracteres.");
if (!process.env.ADMIN_KEY) console.log("Chave local temporária:", secret);
let run;
if (mysql) {
  const { createPool } = await import("mysql2/promise");
  const pool = createPool(mysql);
  run = async (sql, args = []) => (await pool.execute(sql, args))[0];
} else {
  if (process.env.NODE_ENV === "production") throw Error("Configure MYSQL_URL");
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(process.env.SQLITE_FILE || "forno.sqlite");
  run = async (sql, args = []) =>
    /^SELECT/.test(sql)
      ? db.prepare(sql).all(...args)
      : db.prepare(sql).run(...args);
}
await run(
  "CREATE TABLE IF NOT EXISTS forno_orders (id VARCHAR(36) PRIMARY KEY, created BIGINT NOT NULL, step INT NOT NULL, payload TEXT NOT NULL)",
);
const app = express(),
  server = createServer(app),
  io = new Server(server);
app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.get("/", (req, res) =>
  res.sendFile(fileURLToPath(new URL("./admin.html", import.meta.url))),
);
app.get("/menu", (req, res) => res.json(menu));
function unpack(row) {
  const data = JSON.parse(row.payload);
  return {
    ...data,
    id: row.id,
    created: Number(row.created),
    step: row.step,
    status: row.step === -1 ? "Cancelado" : stages(data.mode)[row.step],
  };
}
async function find(id) {
  const [row] = await run("SELECT * FROM forno_orders WHERE id=?", [id]);
  if (!row) throw Object.assign(Error("Pedido inexistente"), { status: 404 });
  return unpack(row);
}
app.post(
  "/orders",
  rateLimit({ windowMs: 60000, limit: 20 }),
  async (req, res) => {
    const order = quote(req.body),
      id = randomUUID();
    await run(
      "INSERT INTO forno_orders (id,created,step,payload) VALUES (?,?,0,?)",
      [id, Date.now(), JSON.stringify(order)],
    );
    io.to("admin").emit("refresh");
    res.status(201).json(await find(id));
  },
);
app.get("/orders/:id", async (req, res) => res.json(await find(req.params.id)));
app.use(
  "/admin",
  rateLimit({ windowMs: 60000, limit: 30, skipSuccessfulRequests: true }),
  (req, res, next) => {
    if (req.get("Authorization") !== "Bearer " + secret)
      return res.status(401).json({ error: "Chave inválida" });
    next();
  },
);
app.get("/admin/orders", async (req, res) =>
  res.json(
    (
      await run(
        "SELECT * FROM forno_orders ORDER BY CASE WHEN step IN (0,1,2) THEN 0 ELSE 1 END, created DESC LIMIT 200",
      )
    ).map(unpack),
  ),
);
app.patch("/admin/orders/:id", async (req, res) => {
  const { step } = req.body || {},
    order = await find(req.params.id);
  validate(
    order.step >= 0 &&
      order.step < 3 &&
      (step === order.step + 1 || step === -1),
    "Mudança de etapa inválida",
  );
  const result = await run(
    "UPDATE forno_orders SET step=? WHERE id=? AND step=?",
    [step, order.id, order.step],
  );
  validate(
    (result.changes ?? result.affectedRows) === 1,
    "Pedido alterado, atualize a tela.",
  );
  io.to("admin")
    .to("order:" + order.id)
    .emit("refresh");
  res.json(await find(order.id));
});
io.on("connection", (socket) => {
  const { key, id } = socket.handshake.auth;
  if (key === secret) socket.join("admin");
  else if (typeof id === "string" && id.length === 36)
    socket.join("order:" + id);
});
app.use((err, req, res, next) => {
  if (!err.status) console.error(err.code || "Falha interna");
  res
    .status(err.status || 500)
    .json({
      error:
        err.status === 400
          ? err.message
          : "Não foi possível processar o pedido.",
    });
});
server.listen(Number(process.env.PORT ?? 3000), () =>
  console.log("Forno online", server.address().port),
);
