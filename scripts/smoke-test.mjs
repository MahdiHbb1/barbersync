// Verify primary routes, authentication, validation, and origin protection.
process.env.PORT = process.env.SMOKE_PORT || "4555";
process.env.NODE_ENV = "test";
process.env.JWT_SECRET ||= "barbersync-smoke-test-secret";
process.env.ADMIN_PASSWORD ||= "admin123";
process.env.USER_PASSWORD ||= "user123";
process.env.OPERATOR_PASSWORD ||= "operator123";

const BASE = `http://localhost:${process.env.PORT}`;
let passed = 0;
let failed = 0;

const check = (name, condition, detail = "") => {
  if (condition) {
    passed += 1;
    console.log(`  ok   - ${name}`);
  } else {
    failed += 1;
    console.error(`  FAIL - ${name}${detail ? ` (${detail})` : ""}`);
  }
};

const run = async () => {
  // Start the application server.
  const { server } = await import("../server.js");
  await new Promise((r) => setTimeout(r, 600));

  try {
    // Health and public routes
    const health = await fetch(`${BASE}/healthz`);
    check("GET /healthz is 200", health.status === 200);

    for (const path of ["/", "/login", "/register", "/api/services"]) {
      const res = await fetch(`${BASE}${path}`);
      check(`GET ${path} is 200`, res.status === 200, `got ${res.status}`);
    }

    // Invalid dates return 400
    const badDate = await fetch(`${BASE}/api/barbers?date=not-a-date`);
    check("invalid date -> 400", badDate.status === 400, `got ${badDate.status}`);

    // Unknown routes return 404
    const notFound = await fetch(`${BASE}/definitely-missing`);
    check("unknown route -> 404", notFound.status === 404);

    // Protected pages redirect unauthenticated users
    const guarded = await fetch(`${BASE}/admin`, { redirect: "manual" });
    check(
      "GET /admin unauthenticated -> 302",
      guarded.status === 302,
      `got ${guarded.status}`,
    );

    // Login returns an HttpOnly session cookie
    const login = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: "admin", password: "admin123" }),
    });
    const loginBody = await login.json();
    const setCookie = login.headers.get("set-cookie") || "";
    check("login succeeds", login.status === 200 && loginBody.ok === true);
    check("login response has NO token", loginBody.token === undefined);
    check("auth cookie is HttpOnly", /HttpOnly/i.test(setCookie));

    // Cookie-authenticated mutations require an origin
    const cookie = setCookie.split(";")[0];
    const csrf = await fetch(`${BASE}/api/admin/schedules/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie },
      body: JSON.stringify({}),
    });
    check(
      "mutation without Origin -> 403 (CSRF guard)",
      csrf.status === 403,
      `got ${csrf.status}`,
    );
  } finally {
    server.close();
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
};

run().catch((err) => {
  console.error("Smoke test crashed:", err);
  process.exit(1);
});
