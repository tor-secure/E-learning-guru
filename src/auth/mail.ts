import "server-only";

import nodemailer from "nodemailer";

export function smtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
}

async function send(to: string, subject: string, text: string) {
  if (!smtpConfigured()) {
    throw new Error("SMTP is not configured.");
  }
  const port = Number(process.env.SMTP_PORT || 587);
  const pass = process.env.SMTP_PASS?.replace(/\s+/g, "");
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth:
      process.env.SMTP_USER && pass
        ? { user: process.env.SMTP_USER, pass }
        : undefined,
  });
  await transporter.sendMail({ from: process.env.SMTP_FROM, to, subject, text });
}

export async function sendAuthEmail(to: string, otp: string, type: string) {
  const subject =
    type === "forget-password" ? "Reset your E-Learning Guru password" : "Your E-Learning Guru verification code";
  await send(
    to,
    subject,
    `Your code is ${otp}. It expires in 10 minutes. If you did not request this, ignore this email.`,
  );
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  await send(
    to,
    "Reset your E-Learning Guru password",
    `Use this link within 30 minutes:\n\n${resetUrl}\n\nIf you did not ask for this, ignore this email.`,
  );
}
