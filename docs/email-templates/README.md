# FocusFlow Supabase Auth Email Setup

These HTML templates are designed for **Supabase Dashboard -> Authentication -> Email Templates** using table-based layout and inline CSS for Gmail, Outlook, and Apple Mail compatibility.

## 1. URL Configuration (Supabase Dashboard -> Authentication -> URL Configuration)
- **Site URL:** `https://focusflow-focusly.vercel.app/`
- **Redirect URLs:**
  - `https://focusflow-focusly.vercel.app/`
  - `https://focusflow-focusly.vercel.app/**`
  - `http://localhost:5173/` (local development only)

## 2. Email Templates
Paste each template's HTML into the matching section in **Authentication -> Email Templates**:
- **Confirm signup** (`confirm-signup.html`) — Subject: `Confirm your FocusFlow email address`
- **Reset password** (`reset-password.html`) — Subject: `Reset your FocusFlow password`
- **Change email address** (`change-email.html`) — Subject: `Confirm your new FocusFlow email address`
- **Magic Link** (`magic-link.html`) — Subject: `Your FocusFlow sign-in link`

## 3. Custom SMTP & Domain Authentication (Production Deliverability)
Supabase's built-in mailer has strict hourly rate limits and is intended for development. For reliable production delivery:
1. Configure a verified SMTP provider (e.g., Resend, Postmark, Amazon SES) under **Project Settings -> Authentication -> SMTP Settings**.
2. Set a verified sender identity (e.g., `FocusFlow` with a verified domain address you own).
3. Add and verify the **SPF**, **DKIM**, and **DMARC** DNS records provided by your SMTP provider in your domain's DNS panel.
