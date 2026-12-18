# Assets needed

Every asset below is currently a placeholder in the UI. Search the code for the
`data-placeholder` attribute to find where each one renders.

| Asset | File name | Size | Format | Replaces |
|---|---|---|---|---|
| Logo wordmark | `public/brand/toopay-logo.svg` | height 32px, any width | SVG | Text wordmark in `components/layout/logo.tsx` (`data-placeholder="logo"`) |
| Logo mark | `public/brand/toopay-mark.svg` | 512×512 | SVG | Used for the favicon and app icons |
| Favicon | `app/icon.png` + `app/apple-icon.png` | 512×512 and 180×180 | PNG | `icons: { icon: "data:," }` in `app/layout.tsx` (remove it once these exist) |
| OG image | `app/opengraph-image.png` | 1200×630 | PNG or JPG | Social share preview |
| Service icons (3D) | `public/icons/services/{pulsa,pln,pdam,bpjs,e-wallet,internet,game}.webp` | 192×192, transparent background | WebP (PNG fallback ok) | Lucide glyph tiles in `components/shared/service-icon.tsx` (`data-placeholder="service-icon"`) |
| Operator logos | `public/icons/operators/{telkomsel,byu,indosat,xl,axis,tri,smartfren}.svg` | height 24px | SVG | Operator chip in the phone field (`data-placeholder="operator-logo"`) |
| Payment logos | `public/icons/payments/{qris,bca,bri,mandiri,bni,gopay,ovo,dana}.svg` | height 24px | SVG | Text chips under "Bayar pakai" in the hero |
| E-wallet logos | `public/icons/wallets/{gopay,ovo,dana,shopeepay,linkaja}.svg` | height 24px | SVG | Wallet chips in the E-Wallet tab |
| Mascot (deferred) | `public/brand/mascot.webp` | 320×320, transparent background | WebP | Not placed yet |

Notes:

- Logos of operators, banks and e-wallets need permission or the partner's
  official brand kit before they go live.
- The payment method list itself is a placeholder too: confirm it against the
  contract with `[PAYMENT_PARTNER]` (see `data/payment-methods.ts`).
