import { test, expect } from "@playwright/test";

test("healthz returns 200 OK without touching DB", async ({ request }) => {
  const res = await request.get("/healthz");
  expect(res.status()).toBe(200);
  expect((await res.text()).trim()).toBe("OK");
});

test("home page renders with no runtime errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const res = await page.goto("/", { waitUntil: "domcontentloaded" });
  expect(res?.status()).toBe(200);
  await expect(page).toHaveTitle(/MathMentor/i);
  await expect(page.locator("#root")).not.toBeEmpty();
  expect(errors).toEqual([]);
});

test("login and register pages render password input", async ({ page }) => {
  for (const route of ["/login", "/register"]) {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(route, { waitUntil: "domcontentloaded" });
    await expect(page.locator('input[type="password"]').first()).toBeVisible();
    expect(errors).toEqual([]);
  }
});

test("private API routes reject unauthenticated access", async ({ request }) => {
  const me = await request.get("/api/user");
  expect(me.status()).toBe(200);
  expect(await me.json()).toBeNull();

  const users = await request.get("/api/users");
  expect(users.status()).toBe(403);

  const weekly = await request.get("/api/weekly-schedule");
  expect(weekly.status()).toBe(401);

  const tg = await request.post("/api/notify/telegram", { data: { message: "smoke" } });
  expect(tg.status()).toBe(403);

  const del = await request.delete("/api/slots/abc");
  expect(del.status()).toBe(403);
});

test("public slots endpoint responds cleanly", async ({ request }) => {
  const res = await request.get("/api/slots");
  expect(res.status()).toBe(200);
  expect(Array.isArray(await res.json())).toBe(true);
});
