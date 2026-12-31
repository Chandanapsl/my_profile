# my_profile
This is my public profile

A static website: HTML, CSS and one small script for the page search, with no dependencies, cookies or third-party requests.

## Preview locally

Requires Node.js 18 or later. There is nothing to install.

```
node server.mjs
```

Open http://localhost:8888.

## Deploy

Upload the contents of `public/` to any static host. `server.mjs` is for local preview only.

Serve the site over HTTPS. The page includes its own Content Security Policy, but these protections only work as response headers, so set them on the host:

```
Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Strict-Transport-Security: max-age=31536000
```

## Edit

Page text is in `public/index.html` styling is in `public/styles.css`, and the search is in `public/search.js`. The search reads the page itself, so new text is included automatically.
