# Despliegue estático y dominio propio

El build (`npm run build`) genera un sitio 100 % estático en `dist/`, listo para **Cloudflare Pages** o **Vercel**.

## Cloudflare Pages
1. Conecta el repositorio en **Workers & Pages → Create → Pages → Connect to Git**.
2. Configura **Build command:** `npm run build` y **Output directory:** `dist`.
3. El archivo `public/_redirects` habilita el fallback SPA (`/* /index.html 200`).
4. En **Custom domains → Set up a custom domain**, añade tu dominio (p. ej. `campus.tudominio.es`) y acepta el registro `CNAME` automático hacia `*.pages.dev`.

## Vercel
1. Importa el repositorio desde **Add New → Project** (preset **Vite**, output `dist`).
2. `vercel.json` configura el rewrite SPA y caché `immutable` de 1 año para `/models/*.glb` y `/assets/*`.
3. En **Settings → Domains**, añade tu dominio y crea en tu proveedor DNS el registro `CNAME` (subdominio) o `A` (`76.76.21.21` para apex) indicado por Vercel.
