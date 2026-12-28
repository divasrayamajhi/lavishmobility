# Deploying Lavish Mobility on cPanel (Node.js 20.20.2 Production)

This application is 100% self-hosted — it does **not** require Google Cloud, Firebase, AI Studio, or any third-party map API keys. All CMS content, uploaded media (images, PDFs, videos, custom fonts, icons, 360° frames), and form leads are stored locally inside the `data/` folder on your own hosting server.

---

## 1. Build Locally (or on Server via SSH)

Before uploading (or after uploading via Git/SSH), make sure the production bundles are built:

```bash
npm install
npm run build
```

This creates:
- `dist/` — compiled React frontend + static assets (`dist/src/assets/...`)
- `dist-server/server.mjs` — compiled Node.js 20 production backend server

> **Tip:** If your cPanel shared hosting has low RAM for running `vite build` on the server, run `npm run build` on your local machine first, then upload the project folder (excluding `node_modules/`) and run **Run NPM Install** in cPanel.

---

## 2. cPanel -> Setup Node.js App Settings

In cPanel, open **Setup Node.js App** and configure:

| Field | Value |
| --- | --- |
| **Node.js version** | `20.20.2` |
| **Application mode** | `Production` |
| **Application root** | `lavishmobility-app` |
| **Application URL** | `lavishmobility.com` |
| **Application startup file** | `app.cjs` |

Click **Create** (or **Save**), then click **Run NPM Install** so cPanel installs the production dependencies into the Node 20.20.2 virtual environment.

---

## 3. Environment Variables (SMTP Email & Domain)

Inside **Setup Node.js App -> Environment variables**, add the following keys (or place them in `lavishmobility-app/.env` with file permissions `600`):

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `APP_URL` | `https://lavishmobility.com` |
| `SMTP_HOST` | `mail.lavishmobility.com` |
| `SMTP_PORT` | `465` |
| `SMTP_SECURE` | `true` |
| `SMTP_USER` | `info@lavishmobility.com` |
| `SMTP_PASS` | *(paste your `info@lavishmobility.com` mailbox password here)* |
| `SMTP_FROM` | `Lavish Mobility <info@lavishmobility.com>` |
| `DEFAULT_FORM_EMAIL` | `info@lavishmobility.com` |

> **Security Note:** Never store `SMTP_PASS` or `ADMIN_PASSWORD` in source files or Git repositories. Keep them strictly inside cPanel Environment Variables (or a server-only `.env` file).

Click **Save** and then click **Restart** in cPanel.

---

## 4. Verify Live Site, Admin CMS & SMTP Email

1. Visit `https://lavishmobility.com` to confirm the storefront loads cleanly with no `#` in URLs.
2. Visit `https://lavishmobility.com/admin`:
   - On first launch (if `ADMIN_EMAIL` / `ADMIN_PASSWORD` are not set in env), you will see a one-time **Create Super Admin Account** screen.
3. Inside Admin CMS -> **Forms & Email Routing**:
   - Confirm the badge shows **Connected** (`mail.lavishmobility.com:465 (SSL/TLS)`).
   - Enter an email address and click **Send Test Email** to confirm live SMTP delivery.
   - Edit per-form recipient emails, layouts, and fields at any time.
4. Inside Admin CMS -> **Storefront Identity & SEO**:
   - Set your live Canonical Domain to `https://lavishmobility.com`, upload your Favicon, and customize SEO meta tags.

---

## 5. Backups & Persistence

All CMS edits, uploaded media, and submitted leads are stored on disk inside:
- `lavishmobility-app/data/cms-db.json`
- `lavishmobility-app/data/media/`

When deploying code updates in the future, **always preserve the `data/` directory** so none of your uploaded images, PDFs, videos, custom pages, or leads are overwritten.
