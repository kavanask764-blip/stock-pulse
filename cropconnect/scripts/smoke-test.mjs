#!/usr/bin/env node
/**
 * CropConnect smoke test
 * ------------------------------------------------------------------
 * Exercises the running app over HTTP: public pages, auth, role
 * separation, contact privacy, and a complete negotiated order flow
 * (list -> offer -> counter -> accept -> contact -> chat -> GPS ->
 * statuses) followed by cleanup of the records it created.
 *
 * Usage:
 *   npm run dev                 # in another terminal
 *   npm run smoke               # defaults to http://localhost:3000
 *   SMOKE_BASE_URL=http://localhost:3100 npm run smoke
 *
 * Requirements: the dev/prod server is running and the database is seeded.
 * The script never deletes pre-existing data: it only removes the listing,
 * offer, order, messages and notifications it created itself.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BASE = (process.env.SMOKE_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const SKIP_FLOW = process.env.SMOKE_SKIP_FLOW === "1";

const DEMO = {
  farmer: { email: "farmer@cropconnect.in", password: "Farmer@123" },
  buyer: { email: "buyer@cropconnect.in", password: "Buyer@123" },
  transport: { email: "transport@cropconnect.in", password: "Transport@123" },
  storage: { email: "storage@cropconnect.in", password: "Storage@123" },
  admin: { email: "admin@cropconnect.in", password: "Admin@123" }
};

const results = [];
let failures = 0;

function record(ok, name, detail = "") {
  results.push({ ok, name, detail });
  if (!ok) failures += 1;
  const mark = ok ? "PASS" : "FAIL";
  console.log(`  [${mark}] ${name}${detail ? ` — ${detail}` : ""}`);
}

function check(name, condition, detail = "") {
  record(Boolean(condition), name, detail);
  return Boolean(condition);
}

function section(title) {
  console.log(`\n${title}`);
}

async function waitForServer(timeoutMs = 90_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${BASE}/api/health`);
      if (response.ok) return;
    } catch {
      // server not ready yet
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error(`Server did not become ready at ${BASE} within ${timeoutMs / 1000}s.`);
}

async function request(pathname, { method = "GET", body, session, redirect = "manual" } = {}) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (session) headers.cookie = session;
  const response = await fetch(`${BASE}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // page HTML / non-JSON response
  }
  return { response, status: response.status, text, json, session: cookieFrom(response) };
}

function cookieFrom(response) {
  const raw = response.headers.get("set-cookie");
  if (!raw) return null;
  const first = raw.split(";")[0]?.trim();
  return first && first.includes("=") ? first : null;
}

function dataOf(result) {
  return result.json && typeof result.json === "object" ? result.json.data ?? result.json : null;
}

async function login(role) {
  const result = await request("/api/auth/login", {
    method: "POST",
    body: DEMO[role]
  });
  const session = result.session;
  check(
    `${role} login`,
    result.status === 200 && Boolean(session),
    `HTTP ${result.status}${session ? "" : " (no cookie)"}`
  );
  return { session, result };
}

async function main() {
  console.log(`CropConnect smoke test\nBase URL: ${BASE}\n`);

  section("Server & health");
  await waitForServer();
  const health = await request("/api/health");
  check("GET /api/health", health.status === 200 && health.json?.database === "connected");
  check(
    "market data mode is explicit",
    ["SAMPLE", "LIVE_CAPABLE"].includes(health.json?.marketDataMode),
    health.json?.marketDataMode
  );

  section("Public pages");
  for (const pathname of ["/", "/about", "/marketplace", "/market-prices", "/transport", "/storage", "/login", "/register"]) {
    const page = await request(pathname);
    check(`GET ${pathname}`, page.status === 200, `HTTP ${page.status}`);
  }
  const home = await request("/");
  check("home page exposes the sample-data notice", /SAMPLE DATA/i.test(home.text));

  section("Public API & privacy");
  const crops = await request("/api/crops?pageSize=5");
  const cropItems = dataOf(crops)?.items ?? [];
  check("GET /api/crops returns listings", crops.status === 200 && cropItems.length > 0, `${cropItems.length} item(s)`);
  check("public crop payload contains no phone field", !/"phone"\s*:/.test(crops.text));

  const prices = await request("/api/market-prices");
  check("GET /api/market-prices", prices.status === 200 && (dataOf(prices)?.items ?? []).length > 0);
  check("price rows are labelled sample/live", /"isSample"\s*:\s*(true|false)/.test(prices.text));

  const unauthOffers = await request("/api/offers");
  check("offers require authentication", [401, 403].includes(unauthOffers.status), `HTTP ${unauthOffers.status}`);
  const unauthOrders = await request("/api/orders");
  check("orders require authentication", [401, 403].includes(unauthOrders.status), `HTTP ${unauthOrders.status}`);

  section("Route protection");
  const protectedPage = await request("/dashboard/farmer");
  check(
    "/dashboard/farmer redirects signed-out visitors to login",
    [301, 302, 303, 307, 308].includes(protectedPage.status) &&
      String(protectedPage.response.headers.get("location") || "").includes("/login"),
    `HTTP ${protectedPage.status}`
  );

  section("Role-based sign-in");
  const farmer = await login("farmer");
  const buyer = await login("buyer");
  const transport = await login("transport");
  const storage = await login("storage");
  const admin = await login("admin");

  const me = await request("/api/auth/me", { session: farmer.session });
  check("GET /api/auth/me returns the farmer", me.status === 200 && dataOf(me)?.user?.role === "FARMER");

  const farmerOffers = await request("/api/offers", { session: farmer.session });
  const buyerOffers = await request("/api/offers", { session: buyer.session });
  const transportOffers = await request("/api/offers", { session: transport.session });
  const storageOffers = await request("/api/offers", { session: storage.session });
  check("farmer can read own offers", farmerOffers.status === 200);
  check("buyer can read own offers", buyerOffers.status === 200);
  check("transport cannot read buyer/farmer offers", transportOffers.status === 403, `HTTP ${transportOffers.status}`);
  check("storage cannot read buyer/farmer offers", storageOffers.status === 403, `HTTP ${storageOffers.status}`);

  const farmerAdmin = await request("/api/admin/stats", { session: farmer.session });
  const adminStats = await request("/api/admin/stats", { session: admin.session });
  check("farmer cannot open admin statistics", farmerAdmin.status === 403, `HTTP ${farmerAdmin.status}`);
  check("admin can open admin statistics", adminStats.status === 200);

  const transportPage = await request("/dashboard/transport", { session: farmer.session });
  check(
    "middleware blocks a farmer from the transport dashboard",
    [301, 302, 303, 307, 308].includes(transportPage.status),
    `HTTP ${transportPage.status}`
  );

  section("Invalid registration is rejected");
  const badRegister = await request("/api/auth/register", {
    method: "POST",
    body: {
      name: "Smoke Test",
      email: `smoke-${Date.now()}@example.invalid`,
      phone: "12345",
      password: "short",
      role: "FARMER"
    }
  });
  check("registration validates phone/password", [400, 422].includes(badRegister.status), `HTTP ${badRegister.status}`);

  let createdListingId = null;
  let createdOrderId = null;
  let prisma = null;

  if (SKIP_FLOW) {
    section("End-to-end offer flow skipped (SMOKE_SKIP_FLOW=1)");
  } else {
    section("End-to-end negotiated order flow");
    const categories = await request("/api/categories", { session: farmer.session });
    const categoryId = (dataOf(categories)?.items ?? [])[0]?.id;
    check("farmer can load categories", Boolean(categoryId));

    const listingResponse = await request("/api/crops", {
      method: "POST",
      session: farmer.session,
      body: {
        cropName: `Smoke Test Tomato ${Date.now()}`,
        categoryId,
        quantity: 5,
        unit: "quintal",
        expectedPrice: 24,
        quality: "A",
        harvestDate: new Date().toISOString(),
        village: "Smoke Village",
        district: "Mysuru",
        state: "Karnataka",
        pickupLocation: "Smoke test farm gate, Mysuru",
        description: "Temporary listing created by the automated smoke test. Safe to delete.",
        status: "ACTIVE"
      }
    });
    createdListingId = dataOf(listingResponse)?.id ?? null;
    check("farmer can create a listing", listingResponse.status === 201 && Boolean(createdListingId), `HTTP ${listingResponse.status}`);

    const listingBefore = await request(`/api/crops/${createdListingId}`);
    check("listing is visible publicly", listingBefore.status === 200);
    check("public listing does not leak phone numbers", !/"phone"\s*:/.test(listingBefore.text));

    const offerResponse = await request("/api/offers", {
      method: "POST",
      session: buyer.session,
      body: {
        listingId: createdListingId,
        quantity: 2,
        offeredPrice: 21,
        deliveryLocation: "Smoke test warehouse, Bengaluru 560001",
        message: "Automated smoke test offer."
      }
    });
    const offerId = dataOf(offerResponse)?.id ?? null;
    check("buyer can make an offer", offerResponse.status === 201 && Boolean(offerId), `HTTP ${offerResponse.status}`);

    if (offerId) {
      const farmerOffersAfter = await request("/api/offers", { session: farmer.session });
      const offerJson = JSON.stringify(dataOf(farmerOffersAfter) ?? {});
      check("farmer sees the new offer", offerJson.includes(offerId));
      check("offer payload hides phone numbers before acceptance", !/"phone"\s*:/.test(offerJson));

      const counterResponse = await request(`/api/offers/${offerId}/counter`, {
        method: "POST",
        session: farmer.session,
        body: { price: 23, quantity: 2, message: "Counter from automated smoke test." }
      });
      check("farmer can counter the offer", counterResponse.status === 201, `HTTP ${counterResponse.status}`);

      const acceptResponse = await request(`/api/offers/${offerId}/accept`, {
        method: "POST",
        session: buyer.session
      });
      createdOrderId = dataOf(acceptResponse)?.order?.id ?? null;
      check("buyer can accept the counter", acceptResponse.status === 200 && Boolean(createdOrderId), `HTTP ${acceptResponse.status}`);

      if (createdOrderId) {
        const farmerOrder = await request(`/api/orders/${createdOrderId}`, { session: farmer.session });
        const buyerOrder = await request(`/api/orders/${createdOrderId}`, { session: buyer.session });
        check("farmer can read the order", farmerOrder.status === 200);
        check("buyer can read the order", buyerOrder.status === 200);
        check(
          "contact details are revealed to the order parties",
          /"phone"\s*:/.test(farmerOrder.text) && /"phone"\s*:/.test(buyerOrder.text)
        );
        check("order cannot be read by transport", (await request(`/api/orders/${createdOrderId}`, { session: transport.session })).status === 403);
        check("order cannot be read by storage", (await request(`/api/orders/${createdOrderId}`, { session: storage.session })).status === 403);

        const messageResponse = await request("/api/messages", {
          method: "POST",
          session: farmer.session,
          body: { orderId: createdOrderId, body: "Automated smoke test chat message." }
        });
        check("farmer can send an order message", messageResponse.status === 201, `HTTP ${messageResponse.status}`);

        const conversation = await request(`/api/messages/${createdOrderId}`, { session: buyer.session });
        check(
          "buyer can read the conversation",
          conversation.status === 200 && conversation.text.includes("Automated smoke test chat message")
        );
        check(
          "transport cannot read the conversation",
          (await request(`/api/messages/${createdOrderId}`, { session: transport.session })).status === 403
        );

        const startLocation = await request(`/api/orders/${createdOrderId}/location`, {
          method: "POST",
          session: farmer.session,
          body: { latitude: 12.3245, longitude: 76.7211, accuracy: 15, consent: true }
        });
        check("farmer can start consented live location", startLocation.status === 200, `HTTP ${startLocation.status}`);

        const buyerWithLocation = await request(`/api/orders/${createdOrderId}`, { session: buyer.session });
        check("buyer sees the active consented location", /"active"\s*:\s*true/.test(buyerWithLocation.text));

        const stopLocation = await request(`/api/orders/${createdOrderId}/location`, {
          method: "DELETE",
          session: farmer.session,
          body: { reason: "Smoke test finished." }
        });
        check("farmer can stop live location", [200, 204].includes(stopLocation.status), `HTTP ${stopLocation.status}`);

        const buyerDispatch = await request(`/api/orders/${createdOrderId}/status`, {
          method: "PUT",
          session: buyer.session,
          body: { status: "DISPATCHED" }
        });
        check("status cannot skip the sequence", buyerDispatch.status === 409, `HTTP ${buyerDispatch.status}`);

        const sharedStep = await request(`/api/orders/${createdOrderId}/status`, {
          method: "PUT",
          session: farmer.session,
          body: { status: "CONTACT_ENABLED" }
        });
        check("shared status step advances", sharedStep.status === 200, `HTTP ${sharedStep.status}`);

        const transportStep = await request(`/api/orders/${createdOrderId}/status`, {
          method: "PUT",
          session: buyer.session,
          body: { status: "TRANSPORT_ARRANGED" }
        });
        check("either party can mark transport arranged", transportStep.status === 200, `HTTP ${transportStep.status}`);

        const buyerDispatchBlocked = await request(`/api/orders/${createdOrderId}/status`, {
          method: "PUT",
          session: buyer.session,
          body: { status: "DISPATCHED" }
        });
        check("buyer cannot mark dispatched", buyerDispatchBlocked.status === 403, `HTTP ${buyerDispatchBlocked.status}`);

        const farmerDispatch = await request(`/api/orders/${createdOrderId}/status`, {
          method: "PUT",
          session: farmer.session,
          body: { status: "DISPATCHED" }
        });
        check("farmer can mark dispatched", farmerDispatch.status === 200, `HTTP ${farmerDispatch.status}`);

        const farmerDelivered = await request(`/api/orders/${createdOrderId}/status`, {
          method: "PUT",
          session: farmer.session,
          body: { status: "DELIVERED" }
        });
        check("farmer cannot confirm delivery", farmerDelivered.status === 403, `HTTP ${farmerDelivered.status}`);

        const buyerDelivered = await request(`/api/orders/${createdOrderId}/status`, {
          method: "PUT",
          session: buyer.session,
          body: { status: "DELIVERED" }
        });
        check("buyer can confirm delivery", buyerDelivered.status === 200, `HTTP ${buyerDelivered.status}`);

        const complete = await request(`/api/orders/${createdOrderId}/status`, {
          method: "PUT",
          session: buyer.session,
          body: { status: "COMPLETED" }
        });
        check("order can be completed", complete.status === 200, `HTTP ${complete.status}`);

        const adminAfter = await request("/api/admin/stats", { session: admin.session });
        check("admin statistics remain available", adminAfter.status === 200);
      }
    }
  }

  // ---------------------------------------------------------------------
  // Cleanup: remove only the temporary smoke-test records.
  // ---------------------------------------------------------------------
  if (createdListingId || createdOrderId) {
    section("Cleanup");
    try {
      const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
      const envPath = path.join(root, ".env");
      if (!process.env.DATABASE_URL && fs.existsSync(envPath)) {
        for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
          const match = line.match(/^\s*DATABASE_URL\s*=\s*"?([^"]+)"?\s*$/);
          if (match) process.env.DATABASE_URL = match[1];
        }
      }
      const { PrismaClient } = await import("@prisma/client");
      prisma = new PrismaClient();
      if (createdOrderId) {
        await prisma.order.deleteMany({ where: { id: createdOrderId } });
      }
      if (createdListingId) {
        await prisma.cropListing.deleteMany({ where: { id: createdListingId } });
      }
      check("temporary listing/order removed", true);
    } catch (error) {
      check("temporary listing/order removed", false, error instanceof Error ? error.message : String(error));
    } finally {
      if (prisma) await prisma.$disconnect().catch(() => undefined);
    }
  }

  const passed = results.length - failures;
  console.log(`\n${"-".repeat(60)}`);
  console.log(`Result: ${passed}/${results.length} checks passed, ${failures} failed.`);
  if (failures > 0) {
    console.log("\nFailed checks:");
    for (const item of results.filter((entry) => !entry.ok)) {
      console.log(` - ${item.name}${item.detail ? ` (${item.detail})` : ""}`);
    }
    process.exitCode = 1;
  } else {
    console.log("All smoke checks passed.");
  }
}

main().catch((error) => {
  console.error("\nSmoke test crashed:", error);
  process.exitCode = 1;
});
