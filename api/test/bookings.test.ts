import { afterAll, beforeAll, expect, test } from "bun:test";
import { SMTPServer } from "smtp-server";
import app from "../src/index";

const inbox: { to: string[]; raw: string }[] = [];
const smtp = new SMTPServer({
  disabledCommands: ["STARTTLS"],
  allowInsecureAuth: true,
  onAuth: (auth, _session, done) => done(null, { user: auth.username }),
  onData(stream, session, done) {
    let raw = "";
    stream.on("data", (chunk) => (raw += chunk));
    stream.on("end", () => {
      inbox.push({ to: session.envelope.rcptTo.map((r) => r.address), raw });
      done();
    });
  },
});

beforeAll(async () => {
  await new Promise<void>((resolve) => smtp.listen(2525, "127.0.0.1", resolve));
  Object.assign(process.env, {
    SMTP_HOST: "127.0.0.1", SMTP_PORT: "2525",
    SMTP_USER: "sales@example.com", SMTP_PASS: "test-only", SALES_TO: "sales@example.com",
  });
});
afterAll(() => new Promise<void>((resolve) => smtp.close(() => resolve())));

const valid = { name: "Asha Rao", email: "asha@example.com", phone: "+91 98765 43210", date: "2099-01-15", message: "Evening please" };
let ip = 0;
const post = (body: object, from = `10.0.0.${++ip}`) =>
  app.handle(new Request("http://localhost/api/bookings", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": from },
    body: JSON.stringify(body),
  }));

test("emails the sales team and the visitor", async () => {
  const res = await post(valid);
  expect(await res.json()).toEqual({ ok: true, confirmationSent: true });
  expect(inbox.map((m) => m.to)).toEqual([["sales@example.com"], ["asha@example.com"]]);
  expect(inbox[0].raw).toContain("Evening please");
  expect(inbox[1].raw).not.toContain("Evening please");
});

test("rejects bad input and past dates without sending", async () => {
  const before = inbox.length;
  expect((await post({ ...valid, email: "nope" })).status).toBe(422);
  expect((await post({ ...valid, date: "2001-01-01" })).status).toBe(422);
  expect((await post({ ...valid, date: "2099-02-31" })).status).toBe(422);
  expect(inbox.length).toBe(before);
});

test("silently drops honeypot submissions", async () => {
  const before = inbox.length;
  expect((await post({ ...valid, company: "bot" })).status).toBe(200);
  expect(inbox.length).toBe(before);
});

test("rate limits repeated requests from one address", async () => {
  const statuses: number[] = [];
  for (let i = 0; i < 6; i++) statuses.push((await post({ ...valid, date: "2001-01-01" }, "9.9.9.9")).status);
  expect(statuses.at(-1)).toBe(429);
});
