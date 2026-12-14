# Alpha Moneyplant

Website and self-service investing platform for **Alpha Moneyplant**, an AMFI-registered Mutual Fund Distributor.

Clients can sign up, complete their investor profile, and invest in mutual funds on their own (SIP or lumpsum), routed through
**BSE StAR MF** or **NSE NMF II**. Every charge and the distributor commission are shown before they confirm.

- `client/` — React 18 + Vite website (all pages, calculators, fund explorer, invest flow, portfolio)
- `server/` — Node.js + Express API (accounts, investor onboarding, orders, SIPs, mandates, exchange adapters)

## Quickest start on Windows

1. Install **Node.js LTS** from https://nodejs.org (one time).
2. Put the project in `C:\Users\Admin\Documents\ALPHAMONEYPLANT`.
3. Double-click **`START-WEBSITE.bat`**. The first run installs packages; then the site opens at http://localhost:5173.
4. To edit: open VS Code → File → Open Folder → `ALPHAMONEYPLANT`.

## Run it on your laptop (VS Code)

You need **Node.js 20 or newer** (https://nodejs.org) and **Git**.

```bash
git clone https://github.com/BagadBillu/LUCY.git alpha-money-plant
cd alpha-money-plant
git checkout claude/tender-fermi-2djb2m
code .                      # opens the folder in VS Code
npm install
cp server/.env.example server/.env   # Windows: copy server\.env.example server\.env
npm run dev
```

Open http://localhost:5173. The site starts in **sandbox mode**: you can sign up, fill a test profile, place orders and "pay"
on a simulated gateway, but no money moves and no exchange is called.

## Open it on your phone

1. Connect your phone and laptop to the **same Wi-Fi**.
2. Run `npm run dev` on the laptop. Vite prints two addresses, for example:
   ```
   ➜  Local:   http://localhost:5173/
   ➜  Network: http://192.168.1.7:5173/
   ```
3. Type the **Network** address into your phone's browser (Chrome / Safari).

If the phone can't load it, Windows is probably blocking it: when Windows asks "Allow Node.js to communicate on networks", allow
**Private networks**. Or go to Windows Security → Firewall → Allow an app → tick Node.js for Private. Also make sure the Wi-Fi is set
to "Private" (not "Public") in Windows network settings. Some office/hotel Wi-Fi blocks devices from seeing each other; a phone
hotspot from another phone works as a fallback.

## Single-file demo (no server)

`npm run build:demo -w client` creates `client/dist-demo/alpha-moneyplant-demo.html`: the whole site in one file that runs in
any browser, phone included, with no server. Sign-ups, orders and enquiries are simulated and stored only on that device. Fund
data is fetched live where possible, with a built-in snapshot as fallback (refresh it with `npm run demo:snapshot -w client`).
Good for showing the design to family or clients before the site goes live.

## Where to edit things

| What | File |
|---|---|
| Business name, ARNs, phone, email, address, stats, testimonials, AMC list, broker partner | `client/src/config/site.js` |
| Service pages text | `client/src/config/services.js` |
| Who can open the Admin panel | `server/.env` → `ADMIN_EMAILS` |
| Commission ranges shown to clients | `client/src/config/site.js` → `COMMISSION_RANGES` |
| ARN / EUIN sent with orders, exchange mode, credentials | `server/.env` |
| Colours and fonts | `client/src/styles.css` (top of file) |
| Page content | `client/src/pages/*.jsx` |

## Pages

- **Home**: hero with SIP estimate, stats, services, goal planner, savings vs FD vs gold vs MF illustration, 4-step approach,
  AMC partners, FAQ, call-back form
- **Services**: Mutual Funds, PMS, SIF, AIF, Insurance, Bonds, Corporate FDs, Child Education Planning, NPS (each with an
  enquiry form). Edit the text in `client/src/config/services.js`.
- **Mutual Funds**: search all ~38,000 AMFI schemes; fund detail with NAV chart and 1Y/3Y/5Y returns
- **Tools**: Calculators (SIP, step-up SIP, lumpsum, goal, crorepati, SWP, STP, EMI), Top funds by category, Risk profile,
  Financial health check, Useful links
- **Stocks**, **Charges & commissions**, **Disclosures**, **Investor grievance redressal**, **About**, **Contact**
- **Client area**: Sign up / Log in, Invest (profile → order → payment), My Portfolio (holdings, SIPs with cancel, orders)
- **Admin panel** (`/admin`): every enquiry (with call/WhatsApp links and status), client, order and SIP. To get access,
  put your email in `ADMIN_EMAILS` in `server/.env`, restart, and sign up / log in with that email.

## Going live: checklist

The site is built and the whole flow works in sandbox mode. To take real orders:

1. **Exchange membership.** Register your ARN(s) as members on BSE StAR MF and/or NSE NMF II. They issue API documents,
   UAT (test) access and credentials.
2. **Fill the live adapters.** `server/src/exchanges/bseStarMF.js` and `nseNmf.js` mark each call (client registration,
   mandate, order entry, payment link, SIP registration and cancellation). Implement them from the exchange's document, test on
   UAT, then set `EXCHANGE_MODE=live` in `server/.env`.
3. **Scheme codes.** Exchanges use their own scheme codes. Load the scheme master file from each exchange and map AMFI code →
   exchange code (`resolveSchemeCode`).
4. **Payments.** No separate payment gateway (Razorpay etc.) is needed for mutual funds. The exchanges give a payment link
   (UPI / net banking) and e-mandates for SIPs, and money goes straight to the clearing corporation. As a distributor you must
   not collect client money into your own account.
5. **Database and hosting.** Replace the JSON file store (`server/src/db.js`) with PostgreSQL, host the app (e.g. a VPS, Render
   or Railway), point your GoDaddy domain's DNS to it and enable HTTPS. Set a strong `JWT_SECRET`.
6. **Real details.** Replace every `TODO` in `client/src/config/site.js` (ARNs, validity dates, contacts, grievance officer).
7. **Security before launch.** Add OTP verification on signup, rate limiting on login, encryption of bank details at rest, and
   a privacy policy and terms reviewed by a professional.

## Stocks: important

An ARN lets you distribute **mutual funds only**. To let clients buy shares you must either become a SEBI-registered stock
broker or become an **Authorised Person (AP)** of a SEBI-registered broker. The usual path is AP: clients open a demat and
trading account with the broker through your link and trade on the broker's platform. The Stocks page is ready for this. Fill
`brokerPartner` in `client/src/config/site.js` once you have a partner.

## Production build

```bash
npm run build     # builds the React app into client/dist
npm start         # the API server also serves the built site on http://localhost:4000
```

---
Mutual Fund investments are subject to market risks, read all scheme related documents carefully.
