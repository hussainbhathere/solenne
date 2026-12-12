import nodemailer from "nodemailer";

export type Booking = {
  name: string;
  email: string;
  phone: string;
  date: string;
  message?: string;
  apartment?: string;
};

const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();

function createTransport() {
  const { SMTP_HOST = "smtp.gmail.com", SMTP_PORT = "465", SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_USER || !SMTP_PASS) throw new Error("SMTP_USER and SMTP_PASS must be set");
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 8000,
    socketTimeout: 10000,
  });
}

export async function sendBooking(booking: Booking) {
  const transport = createTransport();
  const from = { name: "Solenne Residences", address: process.env.SMTP_USER! };
  const apartment = oneLine(booking.apartment || "Not specified");

  // Plain text only, so nothing a visitor types is ever rendered as HTML.
  await transport.sendMail({
    from,
    to: process.env.SALES_TO || process.env.SMTP_USER,
    replyTo: { name: oneLine(booking.name), address: booking.email },
    subject: `Viewing request: ${oneLine(booking.name)}, ${booking.date}`,
    text: [
      `Name: ${oneLine(booking.name)}`,
      `Email: ${booking.email}`,
      `Phone: ${booking.phone}`,
      `Preferred date: ${booking.date}`,
      `Apartment: ${apartment}`,
      "",
      booking.message || "(no message)",
    ].join("\n"),
  });

  // The visitor's copy deliberately repeats none of their free text, so the form
  // can't be used to deliver someone else's message to an arbitrary inbox.
  try {
    await transport.sendMail({
      from,
      to: booking.email,
      subject: "We received your viewing request",
      text: `Hello,\n\nThank you for your interest in Solenne Residences. We received a viewing request for ${booking.date} and our team will contact you to confirm a time.\n\nIf you did not make this request, you can ignore this email.\n\nSolenne Residences\n(A concept project for demonstration.)`,
    });
    return { confirmationSent: true };
  } catch (error) {
    console.warn("Confirmation email failed:", error instanceof Error ? error.message : error);
    return { confirmationSent: false };
  }
}
