# PWA installation
Deploy the repository root to Vercel. Check /manifest.json, /sw.js and both /icons/ files return HTTP 200. Open the deployed site in Chrome and use Install app. No in-app install button. Service worker is network-only; offline use is not supported. Check DevTools Application > Manifest and Service Workers if installation fails.
