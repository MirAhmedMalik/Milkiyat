// End-to-end checks against a running server: npm test
// Creates throwaway accounts and a throwaway property, and removes them after.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const prisma = require("../src/lib/prisma");
const { signToken } = require("../src/lib/authMiddleware");
const { duePayouts } = require("../src/lib/engine");

const BASE = process.env.API || "http://localhost:4000/api";
const tag = `t${Date.now()}`;
const users = {};
let property;

async function api(path, { as, method = "GET", body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(as ? { Authorization: `Bearer ${as.token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}
const post = (path, as, body = {}) => api(path, { as, method: "POST", body });

before(async () => {
  for (const n of ["a", "b"]) {
    const r = await post("/auth/signup", null, { name: `Test ${n.toUpperCase()} User`, email: `${tag}${n}@test.milkiyat.test`, password: "longenough1", ...(n === "b" ? { referral: users.a.user.referralCode } : {}) });
    assert.equal(r.status, 201, JSON.stringify(r.data));
    users[n] = { token: r.data.token, user: r.data.user };
  }
  const admin = await prisma.user.create({ data: { name: "Test Admin", email: `${tag}admin@test.milkiyat.test`, passwordHash: "x", role: "admin" } });
  users.admin = { token: signToken(admin.id), user: admin };
  property = await prisma.property.create({ data: { title: `Test Tower ${tag}`, city: "Lahore", priceTotal: 1000, minInvestment: 10, expectedYield: 12 } });
});

after(async () => {
  const ids = Object.values(users).map((u) => u.user.id);
  await prisma.investment.deleteMany({ where: { OR: [{ userId: { in: ids } }, { propertyId: property.id }] } });
  await prisma.property.deleteMany({ where: { title: { contains: tag } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
  await prisma.$disconnect();
});

test("signup and login reject bad input", async () => {
  assert.equal((await post("/auth/signup", null, { name: "X Y", email: "nope", password: "longenough1" })).status, 400);
  assert.equal((await post("/auth/signup", null, { name: "X Y", email: `${tag}z@test.milkiyat.test`, password: "short" })).status, 400);
  assert.equal((await post("/auth/login", null, { email: `${tag}a@test.milkiyat.test`, password: "wrong" })).status, 401);
  assert.equal((await post("/auth/login", null, { email: `${tag}A@TEST.milkiyat.test`, password: "longenough1" })).status, 200);
  assert.equal((await api("/wallet")).status, 401);
  assert.equal((await api("/properties/abc")).status, 400);
  assert.equal((await api("/admin/overview", { as: users.a })).status, 403);
});

test("money cannot be spent without balance", async () => {
  const r = await post(`/properties/${property.id}/invest`, users.a, { amountInvested: 50 });
  assert.equal(r.status, 400);
  assert.match(r.data.error, /balance/);
  assert.equal((await post("/wallet/deposit", users.a, { amount: -5 })).status, 400);
  assert.equal((await post("/wallet/withdraw", users.a, { amount: 5 })).status, 400);
});

test("investing, minimums and the unverified limit", async () => {
  await post("/wallet/deposit", users.a, { amount: 2000 });
  assert.equal((await post(`/properties/${property.id}/invest`, users.a, { amountInvested: 5 })).status, 400);
  assert.equal((await post(`/properties/${property.id}/invest`, users.a, { amountInvested: 501 })).status, 403);
  assert.equal((await post(`/properties/${property.id}/invest`, users.a, { amountInvested: 400 })).status, 201);
  const w = await api("/wallet", { as: users.a });
  assert.equal(w.data.balance, 1600);
  assert.equal((await post(`/properties/${property.id}/invest`, users.a, { amountInvested: 101 })).status, 403);
});

test("referral pays both sides once", async () => {
  await post("/wallet/deposit", users.b, { amount: 2000 });
  await post(`/properties/${property.id}/invest`, users.b, { amountInvested: 100 });
  assert.equal((await api("/wallet", { as: users.b })).data.balance, 1905);
  assert.equal((await api("/wallet", { as: users.a })).data.balance, 1605);
  await post(`/properties/${property.id}/invest`, users.b, { amountInvested: 10 });
  assert.equal((await api("/wallet", { as: users.a })).data.balance, 1605);
});

test("KYC goes to review, then an admin approves it", async () => {
  const bad = await post("/kyc/confirm", users.b, { fields: { name: "Test B", id_number: "123", dob: "1990-01-01" } });
  assert.equal(bad.status, 400);
  const young = await post("/kyc/confirm", users.b, { fields: { name: "Test B", id_number: "12345-1234567-1", dob: "2020-01-01" } });
  assert.equal(young.status, 400);
  const n = String(Date.now()).slice(-7);
  const ok = await post("/kyc/confirm", users.b, { fields: { name: "Test B", id_number: `98765-${n}-1`, dob: "1990-01-01" } });
  assert.equal(ok.data.status, "review");
  const dup = await post("/kyc/confirm", users.a, { fields: { name: "Test A", id_number: `98765-${n}-1`, dob: "1990-01-01" } });
  assert.equal(dup.status, 400);
  const queue = (await api("/admin/kyc", { as: users.admin })).data;
  const mine = queue.find((k) => k.userId === users.b.user.id);
  assert.ok(mine && !("idHash" in mine));
  assert.equal((await post(`/admin/kyc/${mine.id}`, users.admin, { status: "verified" })).status, 200);
  assert.equal((await api("/auth/me", { as: users.b })).data.user.kycStatus, "verified");
});

test("simultaneous buyers cannot overfund a property", async () => {
  // 510 raised, so 490 is left; five buyers ask for 200 each.
  const r = await Promise.all(Array.from({ length: 5 }, () => post(`/properties/${property.id}/invest`, users.b, { amountInvested: 200 })));
  assert.equal(r.filter((x) => x.status === 201).length, 2);
  const p = (await api(`/properties/${property.id}`)).data;
  assert.ok(p.raised <= 1000);
  assert.equal(p.remaining, 90);
});

test("resale moves shares and money exactly once", async () => {
  const tooMuch = await post("/listings", users.a, { propertyId: property.id, units: 500, askPrice: 500 });
  assert.equal(tooMuch.status, 400);
  const l = await post("/listings", users.a, { propertyId: property.id, units: 100, askPrice: 110 });
  assert.equal(l.status, 201);
  assert.equal((await post("/listings", users.a, { propertyId: property.id, units: 350, askPrice: 350 })).status, 400);
  assert.equal((await post(`/listings/${l.data.id}/buy`, users.a)).status, 409);
  const [x, y] = await Promise.all([post(`/listings/${l.data.id}/buy`, users.b), post(`/listings/${l.data.id}/buy`, users.b)]);
  assert.deepEqual([x.status, y.status].sort(), [200, 409]);
  assert.equal((await api("/wallet", { as: users.a })).data.balance, 1715);
  const d = (await api("/dashboard/me", { as: users.a })).data;
  assert.equal(d.stats.totalInvested, 300);
  assert.equal((await api(`/properties/${property.id}`)).data.raised, 910);
});

test("certificates verify, and tampered codes do not", async () => {
  const [c] = (await api("/certificates", { as: users.a })).data;
  const v = await api(`/certificates/verify/${c.code}`);
  assert.equal(v.status, 200);
  assert.equal(v.data.units, 300);
  assert.equal((await api(`/certificates/verify/${c.code.replace(/.$/, c.code.endsWith("0") ? "1" : "0")}`)).status, 404);
});

test("goals share one portfolio", async () => {
  const g = { title: "Car", icon: "car", targetAmount: 5000, monthly: 50, allocation: 70, targetDate: "2035-01-01" };
  assert.equal((await post("/goals", users.a, g)).status, 201);
  assert.equal((await post("/goals", users.a, { ...g, allocation: 40 })).status, 400);
  const list = (await api("/goals", { as: users.a })).data;
  assert.equal(list.goals[0].current, 210);
  assert.equal((await api(`/goals/${list.goals[0].id}`, { as: users.b, method: "DELETE" })).status, 200);
  assert.equal((await api("/goals", { as: users.a })).data.goals.length, 1);
});

test("auto-invest plans and alerts", async () => {
  const p = await post("/plans", users.b, { strategy: "property", propertyId: property.id, amount: 20, frequency: "monthly" });
  assert.equal(p.status, 201);
  const al = await post("/alerts", users.a, { type: "funding_above", propertyId: property.id, threshold: 92 });
  assert.equal(al.status, 201);
  const run = await post(`/plans/${p.data.id}/run`, users.b);
  assert.equal(run.data.ok, true);
  assert.equal((await post(`/plans/${p.data.id}/run`, users.a)).status, 404);
  const n = (await api("/notifications", { as: users.a })).data;
  assert.ok(n.some((x) => x.title === "Funding alert"));
});

test("support, questions and activity", async () => {
  const t = await post("/tickets", users.a, { subject: "Hello there", category: "General", body: "A question" });
  assert.equal(t.status, 201);
  assert.equal((await post(`/tickets/${t.data.id}/reply`, users.b, { body: "not mine" })).status, 404);
  assert.equal((await post(`/admin/tickets/${t.data.id}/reply`, users.admin, { body: "Hi!" })).status, 200);
  assert.equal((await api("/tickets", { as: users.a })).data[0].status, "answered");
  assert.equal((await post(`/properties/${property.id}/questions`, users.a, { body: "Is parking included?" })).status, 201);
  assert.ok((await api("/dashboard/activity", { as: users.a })).data.length > 5);
  for (const path of ["/dashboard/payouts", `/dashboard/report/${new Date().getFullYear()}`, "/auth/referrals", "/listings/mine", "/watchlist"]) {
    assert.equal((await api(path, { as: users.a })).status, 200, path);
  }
});

test("admin can manage properties safely", async () => {
  const body = { title: `Admin Made ${tag}`, city: "Multan", listingType: "Buy", category: "House", priceTotal: 5000, minInvestment: 5, expectedYield: 8, bedrooms: 1, bathrooms: 1, area: 500, occupancy: 90, featured: false, available: true, amenities: [] };
  const c = await post("/admin/properties", users.admin, body);
  assert.equal(c.status, 201, JSON.stringify(c.data));
  assert.equal((await api(`/admin/properties/${c.data.id}`, { as: users.admin, method: "PUT", body: { ...body, expectedYield: 9 } })).data.expectedYield, 9);
  assert.equal((await api(`/admin/properties/${c.data.id}`, { as: users.admin, method: "DELETE" })).status, 200);
  assert.equal((await api(`/admin/properties/${property.id}`, { as: users.admin, method: "DELETE" })).status, 400);
});

test("payouts cover full months only", () => {
  const at = (s) => new Date(`${s}T00:00:00Z`);
  const rows = [{ date: at("2026-01-15"), amountInvested: 1200 }, { date: at("2026-03-10"), amountInvested: -600 }];
  const due = duePayouts(rows, 10, at("2026-05-02"));
  assert.deepEqual(due.map((d) => [d.period, d.amount]), [["2026-02", 10], ["2026-03", 5], ["2026-04", 5]]);
});
