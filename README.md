# Dokan Khata
Offline-first shop manager (web + Android). Data is stored on each device; there is no cloud server. Use Reports > Backup regularly.

## Features
- **Transtec catalogue:** 225 products across LED lighting, professional lighting, switches & sockets (10 series), electrical protection, accessories and home appliances, with local images, key features, specifications and official catalogue links.
- **Themes:** light/dark mode toggle (persisted on device; follows the system preference by default).
- **Shop tools:** POS, stock, sales, purchases, customers, suppliers, expenses, reports, role-based local sign-in and an optional in-browser AI assistant.
- **v6.0 Business OS (Phase 1):**
  - **Device backup:** every save is mirrored to IndexedDB with recent versions kept, so localStorage limits no longer risk losing data.
  - **Sales workflow:** returns with restocking, void invoices (kept in history, excluded from sales), and safe invoice editing with stock reconciliation.
  - **Line-item purchases:** supplier, product lines, quantity, unit cost, stock increase, weighted-average cost and payment method.
  - **Customer & supplier ledgers:** running balance, opening adjustment, printable A4 statements and CSV export.
  - **Daily cash reconciliation:** expected drawer cash from sales, collections, purchases, refunds and expenses; counted cash, variance, notes and closing history.
  - **Barcode labels:** Code 128 barcode SVG generation and printable label sheets from product cards/details.
  - **Bilingual documents:** Bangla/English thermal receipt, A4 invoice with Save-as-PDF, statements and labels.
  - **Reports & audit:** net sales, estimated profit & loss, stock valuation, top products, low-stock list, recent returns/closings and activity log.

Web source: `web/`. Android wrapper: `app/`. Pushing to `main` builds the APK and deploys the site.
