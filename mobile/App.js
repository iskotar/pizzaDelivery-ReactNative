import React, { useState, useEffect, useContext, createContext } from "react";
import {
  Text,
  View,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  Alert,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { io } from "socket.io-client";
import Pizza from "./Pizza";

const api = (
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000"
).replace(/\/$/, "");
const key = "forno:last:" + api;
const Stack = createNativeStackNavigator(),
  Context = createContext(null);
const green = "#153e32",
  red = "#c53e17",
  paper = "#f8f5ed";
const money = (c) => "R$ " + (c / 100).toFixed(2).replace(".", ",");
async function request(path, data) {
  const r = await fetch(
    api + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const value = await r.json();
  if (!r.ok) throw Error(value.error || "Erro no pedido");
  return value;
}
function Page({ children, bottom }) {
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: paper }}
      edges={["bottom", "left", "right"]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ padding: 20, gap: 16 }}
      >
        {children}
      </ScrollView>
      {bottom && (
        <View style={{ padding: 16, backgroundColor: "white" }}>{bottom}</View>
      )}
    </SafeAreaView>
  );
}
function Button({ label, onPress, light, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        light && { backgroundColor: "#e9e8de" },
        (disabled || pressed) && { opacity: 0.55 },
      ]}
    >
      <Text
        style={[
          s.bold,
          { color: light ? green : "white", textAlign: "center" },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
function Choices({ values, value, set }) {
  return (
    <View style={[s.row, { flexWrap: "wrap" }]}>
      {values.map((v) => (
        <Button key={v} label={v} light={value !== v} onPress={() => set(v)} />
      ))}
    </View>
  );
}
function Home({ navigation: n }) {
  const { menu, cart, last } = useContext(Context);
  const [search, set] = useState("");
  const filtered = menu.pizzas.filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <Page
      bottom={
        cart.length > 0 && (
          <Button
            label={"Ver sacola   ·   " + money(subtotal(cart))}
            onPress={() => n.navigate("Sacola")}
          />
        )
      }
    >
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <Text style={s.title}>
          forno<Text style={{ color: red }}>.</Text>
        </Text>
        {last && (
          <Button
            light
            label="Meu pedido"
            onPress={() => n.navigate("Pedido", { id: last })}
          />
        )}
      </View>
      <Pressable
        onPress={() => n.navigate("Montar", { id: 0 })}
        style={[
          s.card,
          {
            backgroundColor: green,
            overflow: "hidden",
            minHeight: 176,
            justifyContent: "center",
          },
        ]}
      >
        <View style={{ position: "absolute", right: -56, top: 6 }}>
          <Pizza id={3} width={180} />
        </View>
        <Text style={{ color: "#ffb887", fontWeight: "800", letterSpacing: 2 }}>
          MEIO A MEIO
        </Text>
        <Text style={[s.title, { color: paper, fontSize: 26, width: "60%" }]}>
          Dois sabores, uma pizza.
        </Text>
        <Text style={{ color: "#fff" }}>Montar agora →</Text>
      </Pressable>
      <TextInput
        style={s.input}
        placeholder="Buscar um sabor"
        placeholderTextColor="#606d63"
        value={search}
        onChangeText={set}
      />
      <Text style={s.h}>Cardápio</Text>
      {!filtered.length && <Text>Nenhum sabor encontrado.</Text>}
      {filtered.map((p) => (
        <Pressable
          key={p.id}
          style={[s.row, s.card]}
          onPress={() => n.navigate("Montar", { id: p.id })}
        >
          <Pizza id={p.id} width={86} />
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={s.bold}>{p.name}</Text>
            <Text style={s.muted}>{p.description}</Text>
            <Text style={{ color: red, fontWeight: "700" }}>
              Desde {money(p.price)} +
            </Text>
          </View>
        </Pressable>
      ))}
    </Page>
  );
}
function Build({ route, navigation: n }) {
  const { menu, cart, update } = useContext(Context);
  const p = menu.pizzas[route.params.id],
    sizes = Object.keys(menu.sizes);
  const [size, setSize] = useState(sizes[0]),
    [other, choose] = useState("Inteira"),
    [note, write] = useState("");
  const second = menu.pizzas.find((f) => f.name === other);
  const unit = Math.max(p.price, second?.price || 0) + menu.sizes[size];
  function add() {
    const flavors = second ? [p, second] : [p];
    update([
      ...cart,
      {
        ids: flavors.map((f) => f.id),
        name: flavors.map((f) => f.name).join(" / "),
        size,
        note,
        unit,
        qty: 1,
      },
    ]);
    n.replace("Sacola");
  }
  return (
    <Page
      bottom={<Button label={"Adicionar   ·   " + money(unit)} onPress={add} />}
    >
      <View style={{ alignItems: "center" }}>
        <Pizza id={p.id} width={190} />
      </View>
      <Text style={s.title}>{p.name}</Text>
      <Text style={s.muted}>{p.description}</Text>
      <Text style={s.h}>Tamanho</Text>
      <Choices values={sizes} value={size} set={setSize} />
      <Text style={s.h}>Segunda metade</Text>
      <Text style={s.muted}>Vale o preço do sabor mais caro.</Text>
      <Choices
        values={[
          "Inteira",
          ...menu.pizzas.filter((f) => f.id !== p.id).map((f) => f.name),
        ]}
        value={other}
        set={choose}
      />
      <TextInput
        style={s.input}
        placeholderTextColor="#606d63"
        placeholder="Observações, ex. sem cebola"
        maxLength={120}
        value={note}
        onChangeText={write}
      />
    </Page>
  );
}
const subtotal = (cart) => cart.reduce((a, c) => a + c.qty * c.unit, 0);
function Cart({ navigation: n }) {
  const { cart, update, menu, save } = useContext(Context);
  const [form, change] = useState({
    name: "",
    phone: "",
    address: "",
    mode: "Entrega",
    payment: menu.payments[0],
  });
  const [busy, setBusy] = useState(false);
  const edit = (k) => (value) => change((prev) => ({ ...prev, [k]: value }));
  const fee = form.mode === "Entrega" ? menu.fee : 0,
    total = subtotal(cart) + fee;
  function field(k, label, max) {
    return (
      <TextInput
        placeholderTextColor="#606d63"
        style={s.input}
        placeholder={label}
        maxLength={max}
        keyboardType={k === "phone" ? "phone-pad" : "default"}
        value={form[k]}
        onChangeText={edit(k)}
      />
    );
  }
  function adjust(index, delta) {
    update(
      cart
        .map((item, i) =>
          i === index ? { ...item, qty: item.qty + delta } : item,
        )
        .filter((item) => item.qty),
    );
  }
  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      const order = await request("/orders", { ...form, items: cart, total });
      save(order.id);
      update([]);
      n.reset({
        index: 1,
        routes: [
          { name: "Início" },
          { name: "Pedido", params: { id: order.id } },
        ],
      });
    } catch (e) {
      Alert.alert("Confira o pedido", e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!cart.length)
    return (
      <Page>
        <Text style={s.h}>Sua sacola está vazia</Text>
        <Button label="Ver cardápio" onPress={() => n.popToTop()} />
      </Page>
    );
  return (
    <Page
      bottom={
        <Button
          disabled={busy}
          label={busy ? "Enviando…" : "Confirmar   ·   " + money(total)}
          onPress={submit}
        />
      }
    >
      {cart.map((item, i) => (
        <View key={i} style={s.card}>
          <Text style={s.bold}>{item.name}</Text>
          <Text>
            {item.size} · {money(item.unit * item.qty)}
          </Text>
          {!!item.note && <Text>{item.note}</Text>}
          <View style={s.row}>
            <Button
              light
              label={item.qty === 1 ? "Remover" : "−"}
              onPress={() => adjust(i, -1)}
            />
            <Text style={s.bold}>{item.qty}</Text>
            <Button
              light
              label="+"
              disabled={item.qty >= 10}
              onPress={() => adjust(i, 1)}
            />
          </View>
        </View>
      ))}
      <Button
        light
        label="+ Adicionar outra pizza"
        onPress={() => n.popToTop()}
      />
      <Choices
        values={["Entrega", "Retirada"]}
        value={form.mode}
        set={edit("mode")}
      />
      {field("name", "Seu nome", 70)}
      {field("phone", "Telefone com DDD, só números", 11)}
      {form.mode === "Entrega" &&
        field("address", "Rua, número, bairro e cidade", 200)}
      <Text style={s.h}>Pague ao receber</Text>
      <Choices
        values={menu.payments}
        value={form.payment}
        set={edit("payment")}
      />
      <Text style={s.bold}>
        Subtotal {money(subtotal(cart))} · Taxa {money(fee)}
      </Text>
    </Page>
  );
}
function Track({ route, navigation: n }) {
  const { id } = route.params;
  const [order, set] = useState(null),
    [error, show] = useState("");
  useEffect(() => {
    let active = true,
      seq = 0;
    async function refresh() {
      const current = ++seq;
      try {
        const o = await request("/orders/" + id);
        if (active && seq === current) {
          set(o);
          show("");
        }
      } catch {
        if (active) show("Sem atualização. Tentando novamente…");
      }
    }
    const socket = io(api, { auth: { id } });
    socket.on("refresh", refresh);
    socket.on("connect", refresh);
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => {
      active = false;
      clearInterval(timer);
      socket.disconnect();
    };
  }, [id]);
  return (
    <Page>
      <Text style={s.muted}>PEDIDO #{id.slice(0, 6)}</Text>
      {!!error && <Text>{error}</Text>}
      {!order ? (
        <ActivityIndicator />
      ) : (
        <>
          <Text style={s.title}>{order.status}</Text>
          {order.step !== -1 && (
            <View style={s.card}>
              {[
                "Recebido",
                "Em preparo",
                order.mode === "Entrega"
                  ? "Saiu para entrega"
                  : "Pronto para retirada",
                "Concluído",
              ].map((step, i) => (
                <Text
                  key={step}
                  style={[
                    s.bold,
                    { color: order.step >= i ? green : "#828980", padding: 6 },
                  ]}
                >
                  {i <= order.step ? "●" : "○"} {step}
                </Text>
              ))}
            </View>
          )}
          {order.items.map((p, i) => (
            <Text key={i}>
              {p.qty} × {p.name} · {p.size}
            </Text>
          ))}
          <Text style={s.bold}>
            {money(order.total)} · {order.payment} no recebimento
          </Text>
          <Text>{order.address || order.mode}</Text>
        </>
      )}
      <Button label="Voltar ao cardápio" onPress={() => n.popToTop()} />
    </Page>
  );
}
export default function App() {
  const [menu, set] = useState(null),
    [error, show] = useState(false),
    [cart, update] = useState([]),
    [last, remember] = useState("");
  function load() {
    show(false);
    request("/menu")
      .then(set)
      .catch(() => show(true));
  }
  useEffect(() => {
    load();
    AsyncStorage.getItem(key)
      .then(remember)
      .catch(() => {});
  }, []);
  function save(id) {
    remember(id);
    AsyncStorage.setItem(key, id).catch(() =>
      Alert.alert(
        "Pedido registrado",
        "Não foi possível salvar o histórico local.",
      ),
    );
  }
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <Context.Provider value={{ menu, cart, update, last, save }}>
        {!menu ? (
          <View
            style={{ flex: 1, justifyContent: "center", padding: 24, gap: 16 }}
          >
            {error ? (
              <>
                <Text>
                  Não foi possível acessar {api}. Confira a API e a rede.
                </Text>
                <Button label="Tentar novamente" onPress={load} />
              </>
            ) : (
              <ActivityIndicator />
            )}
          </View>
        ) : (
          <NavigationContainer>
            <Stack.Navigator
              screenOptions={{
                headerStyle: { backgroundColor: paper },
                headerShadowVisible: false,
                headerTintColor: green,
                headerBackTitle: "Voltar",
              }}
            >
              <Stack.Screen
                name="Início"
                options={{ title: "", headerShown: false }}
                component={SafeHome}
              />
              <Stack.Screen name="Montar" component={Build} />
              <Stack.Screen name="Sacola" component={Cart} />
              <Stack.Screen name="Pedido" component={Track} />
            </Stack.Navigator>
          </NavigationContainer>
        )}
      </Context.Provider>
    </SafeAreaProvider>
  );
}
function SafeHome(props) {
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: paper }}>
      <Home {...props} />
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  title: { fontSize: 36, fontWeight: "900", letterSpacing: -1.4, color: green },
  h: { fontSize: 22, fontWeight: "800", color: green },
  bold: { fontSize: 16, fontWeight: "700", color: green },
  muted: { color: "#56645a", lineHeight: 20 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  card: { padding: 16, borderRadius: 24, backgroundColor: "white", gap: 10 },
  input: {
    padding: 15,
    borderRadius: 16,
    fontSize: 16,
    color: green,
    backgroundColor: "white",
  },
  btn: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: red,
  },
});
