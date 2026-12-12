import { cors } from "@elysiajs/cors";
import { Elysia, t } from "elysia";
import { sendBooking, type Booking } from "./mail";
import { isRateLimited } from "./rate-limit";

const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "http://localhost:3000")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""));

const bookingSchema = t.Object({
  name: t.String({ minLength: 2, maxLength: 80 }),
  email: t.String({ maxLength: 120, pattern: "^[^\\s@<>,;]+@[^\\s@<>,;]+\\.[^\\s@<>,;]+$" }),
  phone: t.String({ pattern: "^\\+?[0-9 ()-]{7,20}$" }),
  date: t.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" }),
  message: t.Optional(t.String({ maxLength: 1000 })),
  apartment: t.Optional(t.String({ maxLength: 80 })),
  // Honeypot: hidden on the site, so only bots fill it in.
  company: t.Optional(t.String({ maxLength: 200 })),
});

/** Today in the sales office's time zone, as YYYY-MM-DD. */
const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

const isRealDate = (value: string) => {
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
};

const app = new Elysia()
  .use(cors({ origin: (req) => allowedOrigins.includes(req.headers.get("origin") ?? ""), methods: ["GET", "POST", "OPTIONS"] }))
  .onError(({ code, status }) => {
    if (code === "VALIDATION") return status(422, { ok: false, error: "Please check your details and try again." });
    if (code === "PARSE") return status(400, { ok: false, error: "The request could not be read." });
  })
  .get("/", () => ({ ok: true, service: "solenne-api" }))
  .get("/health", () => ({ ok: true, smtpConfigured: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS) }))
  .post(
    "/api/bookings",
    async ({ body, request, status }) => {
      if (body.company) return { ok: true, confirmationSent: false };

      const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
      if (isRateLimited(ip)) return status(429, { ok: false, error: "Too many requests. Please try again in a few minutes." });

      if (!isRealDate(body.date) || body.date < today())
        return status(422, { ok: false, error: "Choose today or a future date." });

      try {
        const { confirmationSent } = await sendBooking(body as Booking);
        return { ok: true, confirmationSent };
      } catch (error) {
        console.error("Booking email failed:", error instanceof Error ? error.message : error);
        return status(502, { ok: false, error: "We couldn't send your request. Please try again shortly." });
      }
    },
    { body: bookingSchema },
  );

export default app;
