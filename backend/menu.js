export const menu = {
  fee: 600,
  pizzas: [
    ["Margherita", "Tomate, muçarela e manjericão fresco", 3500],
    ["Calabresa", "Calabresa, cebola roxa e orégano", 3800],
    ["Quatro queijos", "Gorgonzola, parmesão, muçarela e requeijão", 4400],
    ["Pepperoni", "Pepperoni, muçarela e molho de tomate", 4600],
    ["Frango cremoso", "Frango desfiado, milho e requeijão", 4200],
  ].map(([name, description, price], id) => ({ id, name, description, price })),
  sizes: { "P · 4 fatias": 0, "M · 6 fatias": 900, "G · 8 fatias": 1600 },
  payments: ["Pix", "Cartão", "Dinheiro"],
};
export function validate(ok, message = "Pedido inválido") {
  if (!ok) throw Object.assign(new Error(message), { status: 400 });
}
function field(value, min, max) {
  validate(
    typeof value === "string" &&
      value.trim().length >= min &&
      value.length <= max,
    "Confira nome, telefone, endereço e observações.",
  );
  return value.trim();
}
export function quote(data) {
  validate(
    Array.isArray(data?.items) &&
      data.items.length > 0 &&
      data.items.length <= 30,
  );
  const items = data.items.map((line) => {
    const { ids, size, qty, note } = line || {};
    validate(
      Array.isArray(ids) &&
        [1, 2].includes(ids.length) &&
        new Set(ids).size === ids.length,
    );
    validate(
      ids.every((id) => Number.isInteger(id) && menu.pizzas[id]) &&
        typeof size === "string" &&
        Object.hasOwn(menu.sizes, size),
    );
    validate(Number.isInteger(qty) && qty > 0 && qty <= 10);
    const flavors = ids.map((id) => menu.pizzas[id]);
    return {
      name: flavors.map((f) => f.name).join(" / "),
      size,
      qty,
      note: field(note ?? "", 0, 120),
      unit: Math.max(...flavors.map((f) => f.price)) + menu.sizes[size],
    };
  });
  validate(
    ["Entrega", "Retirada"].includes(data.mode) &&
      menu.payments.includes(data.payment),
  );
  const fee = data.mode === "Entrega" ? menu.fee : 0;
  const total = items.reduce((sum, i) => sum + i.qty * i.unit, fee);
  validate(
    data.total === total,
    "O preço mudou. Reabra o cardápio e refaça o pedido.",
  );
  const phone = field(data.phone, 10, 11);
  validate(/^\d{10,11}$/.test(phone), "Informe telefone com DDD.");
  return {
    items,
    fee,
    total,
    mode: data.mode,
    payment: data.payment,
    name: field(data.name, 2, 70),
    phone,
    address: data.mode === "Entrega" ? field(data.address, 8, 200) : "",
  };
}
export function stages(mode) {
  return [
    "Recebido",
    "Em preparo",
    mode === "Entrega" ? "Saiu para entrega" : "Pronto para retirada",
    "Concluído",
  ];
}
