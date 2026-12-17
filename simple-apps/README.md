# Simple sales & stock apps

Two small single-page apps for counting sales, purchases and stock (no quotations or invoices):

| App | For | Tabs |
|---|---|---|
| `kedai-makan.html` | Restaurants / stalls | **Jual** (tap menu buttons, save each bill, Tunai / QR), **Belian**, **Stok**, **Ringkasan** |
| `homebaker.html` | Home bakers | **Tempahan** (customer, pick-up date, deposit / balance, WhatsApp), **Belian**, **Bahan**, **Ringkasan** |

- **Belian**: record a purchase; if it is a stock item its quantity goes up automatically, or choose *Lain-lain* for other costs (gas, boxes...).
- **Stok / Bahan**: current stock with a minimum level; *Guna* deducts what was used; low / empty items are flagged.
- **Ringkasan**: sales, purchases and gross profit (sales minus purchases) for today, 7 days, this month or last month; best sellers; daily sales; items to reorder.

Both are built from one template:

```bash
node simple-apps/build.mjs   # writes kedai-makan.html and homebaker.html
```

Hosted as Claude artifacts, data is kept in the artifact's shared database (readable and writable by the owner and people
added as Contributor). Opened as a plain file, the apps fall back to the browser's local storage.
