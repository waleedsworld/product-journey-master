# 🛍️ Storefront Studio

> A headless, Supabase-powered storefront builder — spin up a polished product landing page, wire in dynamic CMS pages, take payments, and watch it all through a full commerce admin. One codebase, zero page-builders-that-cost-$99-a-month.

Storefront Studio is what happens when a product landing page and a mini-CMS fall in love. The public site renders a hero, product carousel, feature grid, reviews and footer — but every word, price and image is driven by content you edit in the admin dashboard (or seed from sensible defaults, so it looks great before you touch a thing). Behind the counter there's analytics, order tracking, payments and custom-domain sitemap tooling.

<p align="center">
  <img src="assets/demo.gif" alt="Storefront Studio landing page — animated tour" width="880">
</p>

<p align="center">
  <img src="docs/media/home_desktop.png" alt="Storefront Studio landing page on desktop" width="880">
</p>

---

## ✨ Why it's cool

- **Content lives in the cloud, not in your JSX.** Pages, brand name, hero copy, product details, reviews and footer links all come from a Supabase `pages` table — edit them live, no redeploy.
- **Dynamic routes from a slug.** `/about`, `/features`, `/why-us`, plus any `:category/:slug` you invent, all render from stored content through a single `DynamicPage`.
- **A real admin, not a settings screen.** Dashboard analytics (visits, locations, button clicks, swipes, sign-ins), Categories, Pages, Users, API status, Payments/Orders and Domain + sitemap management.
- **Payments that actually charge.** [Ziina](https://ziina.com) payment intents with a `test` toggle, order records in Supabase, and dedicated success / failed / order-tracking pages.
- **Built-in analytics.** Swipe tracking, button-click tracking and sign-in tracking hooks feed the dashboard charts (Recharts).
- **Edge-powered SEO.** Supabase Edge Functions generate sitemaps (including an Apache-path variant) so search engines find every dynamic page.
- **Looks good on the phone in your pocket.** Responsive from 320px up.

<p align="center">
  <img src="docs/media/home_mobile.png" alt="Landing page on mobile" width="300">
  &nbsp;&nbsp;
  <img src="docs/media/login_desktop.png" alt="Sign-in screen" width="520">
</p>

---

## 🧰 Built with

| Layer | Tech |
| --- | --- |
| Framework | [React 18](https://react.dev) + [Vite 5](https://vitejs.dev) |
| Language | [TypeScript](https://www.typescriptlang.org) |
| Styling | [Tailwind CSS](https://tailwindcss.com) + [shadcn/ui](https://ui.shadcn.com) (Radix primitives) |
| Data / auth | [Supabase](https://supabase.com) (Postgres, Auth, Edge Functions) |
| Server state | [TanStack Query](https://tanstack.com/query) |
| Routing | [React Router 6](https://reactrouter.com) |
| Payments | [Ziina](https://ziina.com) payment intents |
| Charts | [Recharts](https://recharts.org) |

---

## 🚀 Get it running (beginner-friendly, promise)

You don't need to be a wizard. If you can copy-paste, you can run this.

### 1. Prerequisites

- **[Node.js](https://nodejs.org) 18 or newer** — check with `node -v`. If that errors, install it (nvm is the comfy way: [nvm install guide](https://github.com/nvm-sh/nvm#installing-and-updating)).
- **npm** — comes bundled with Node.
- A **[Supabase](https://supabase.com) project** (free tier is plenty) if you want live data. Not required just to see the site — it falls back to built-in demo content.

### 2. Clone & install

```sh
# Grab the code
git clone https://github.com/waleedsworld/product-journey-master.git
cd product-journey-master

# Install the dependencies (grab a coffee, it's a chunky UI kit)
npm install
```

### 3. Point it at your Supabase (optional but recommended)

Copy the example env file and drop in your own project keys:

```sh
cp .env.example .env
```

Then edit `.env`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

> 🔒 Both values are **public, browser-safe** keys — the anon key is scoped by Supabase Row Level Security. Never paste a `service_role` key here. If you skip this step entirely, the app still boots against the bundled demo project so you're never staring at a blank screen.

### 4. Fire it up

```sh
npm run dev
```

Open the URL Vite prints (usually **http://localhost:8080**) and you're live. Edit a component, hit save, watch it hot-reload. Magic.

### 5. Build for production

```sh
npm run build     # outputs to ./dist
npm run preview   # serve the built site locally to sanity-check
```

---

## 🗂️ Project layout

```
src/
├─ components/
│  ├─ admin/           # The whole back-office: dashboard, categories,
│  │                   # pages, users, payments, domains, api-status
│  ├─ api-manager/     # Content editor + default content
│  ├─ auth/            # AuthProvider, login form, protected routes
│  ├─ header/          # Nav, cart, auth buttons
│  ├─ sections/        # Default pages & section templates
│  ├─ ui/              # shadcn/ui primitives
│  ├─ Hero.tsx  Features.tsx  ProductSection.tsx  Reviews.tsx  Footer.tsx
│  └─ ColorSchemeProvider.tsx   # per-page brand colors → CSS vars
├─ pages/              # Index, Login, DynamicPage, ApiManager,
│                      # OrderTracking, Payment(Success|Failed), Sitemap
├─ hooks/              # useSwipeTracking, useButtonTracking, …
├─ services/           # ziina.ts (payment intents)
├─ integrations/supabase/   # client + generated types
└─ utils/              # initializeDefaultPages, helpers

supabase/
└─ functions/          # sitemap, manage-apache-sitemap, save-sitemap-locally
```

---

## 🧭 The routes worth knowing

| Route | What it does |
| --- | --- |
| `/` | The storefront landing page (hero, product, features, reviews) |
| `/login` | Sign in / register |
| `/about`, `/features`, `/why-us`, `/reviews` | Dynamic CMS pages |
| `/order-tracking/:orderId` | Look up an order's status |
| `/payment/success`, `/payment/failed` | Post-checkout landings |
| `/sitemap.xml` | Generated sitemap |
| `/admin/*` | The protected commerce dashboard |

---

## 🌐 Live demo

**Deploying soon** — a hosted demo link will live right here once it's up. In the meantime, `npm run dev` gets you the full experience in about a minute.

---

## 🤝 Contributing

Found a rough edge or have a slick idea? Open an issue or a PR. Keep components small, lean on the existing shadcn/ui primitives, and run `npm run build` before you push so TypeScript stays happy.

---

## 📄 License

Released under the MIT License — use it, remix it, ship your own store with it.
