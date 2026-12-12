"use client";

import { useState, type FormEvent } from "react";

const API = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

export default function Booking({ apartment }: { apartment: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const today = new Date().toLocaleDateString("en-CA");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    setError("");
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch(`${API}/api/bookings`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...fields, apartment }),
        signal: AbortSignal.timeout(25000),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error);
      setConfirmed(data.confirmationSent);
      setState("sent");
    } catch (err) {
      const known = err instanceof Error && err.name === "Error" && err.message;
      setError(known || "We couldn't reach the server. Check your connection and try again.");
      setState("idle");
    }
  }

  if (state === "sent")
    return (
      <div role="status">
        <h2>Request sent</h2>
        <p>Our team will contact you to confirm a time.{confirmed && " A confirmation is on its way to your inbox."}</p>
      </div>
    );

  return (
    <form onSubmit={submit}>
      <h2>Book a viewing</h2>
      {apartment && <p>Apartment {apartment}</p>}
      <label>Name<input name="name" required minLength={2} maxLength={80} autoComplete="name" /></label>
      <label>Email<input name="email" type="email" required maxLength={120} autoComplete="email" /></label>
      <label>Phone<input name="phone" type="tel" required pattern="\+?[0-9 \(\)\-]{7,20}" title="7 to 20 digits; spaces, brackets and + are fine" autoComplete="tel" /></label>
      <label>Preferred date<input name="date" type="date" required min={today} /></label>
      <label>Message (optional)<textarea name="message" rows={3} maxLength={1000} /></label>
      <input className="trap" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send request"}</button>
    </form>
  );
}
