/**
 * Best-effort transactional email for portal auth (password reset).
 * Prefers Resend when RESEND_API_KEY is set; otherwise logs the reset URL
 * for operators (never log the raw token unless PASSWORD_RESET_LOG_TOKENS=1).
 */

/**
 * @param {{
 *   to: string;
 *   resetUrl: string;
 *   username: string;
 * }} opts
 * @returns {Promise<{ sent: boolean; channel: "resend" | "log" | "none"; error?: string }>}
 */
export async function sendPasswordResetEmail({ to, resetUrl, username }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    process.env.AUTH_EMAIL_FROM?.trim() ||
    "Openbentt <onboarding@resend.dev>";

  if (apiKey && to) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject: "Reset your Openbentt password",
          text: [
            `Hi ${username || "there"},`,
            "",
            "We received a request to reset your Openbentt portal password.",
            "Open this link within about one hour (single use):",
            "",
            resetUrl,
            "",
            "If you did not request this, you can ignore this email.",
            "",
            "— Openbentt",
          ].join("\n"),
          html: [
            `<p>Hi ${escapeHtml(username || "there")},</p>`,
            `<p>We received a request to reset your Openbentt portal password.</p>`,
            `<p><a href="${escapeAttr(resetUrl)}">Reset your password</a></p>`,
            `<p style="word-break:break-all;font-size:12px;color:#666">${escapeHtml(resetUrl)}</p>`,
            `<p>This link expires in about one hour and can only be used once.</p>`,
            `<p>If you did not request this, you can ignore this email.</p>`,
          ].join(""),
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (res.ok) return { sent: true, channel: "resend" };
      const detail = await res.text().catch(() => "");
      console.error("[portal-mail] resend failed", res.status, detail.slice(0, 240));
      return { sent: false, channel: "resend", error: `resend_${res.status}` };
    } catch (err) {
      console.error("[portal-mail] resend error", err?.message || err);
      return { sent: false, channel: "resend", error: "resend_error" };
    }
  }

  const allowLog =
    process.env.PASSWORD_RESET_LOG_TOKENS === "1" ||
    process.env.NODE_ENV !== "production" ||
    !process.env.VERCEL;
  if (allowLog) {
    console.info("[portal-mail] password reset URL (no mailer configured)", {
      to: to || "(no email on account)",
      username,
      resetUrl,
    });
    return { sent: false, channel: "log" };
  }

  console.info("[portal-mail] password reset issued; email not sent (set RESEND_API_KEY)", {
    to: to ? "(redacted)" : "(none)",
    username,
  });
  return { sent: false, channel: "none" };
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/'/g, "&#39;");
}
