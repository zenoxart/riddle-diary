import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Strenge Content-Security-Policy, nur im gebauten Stand (der Entwicklungsserver braucht Inline-Code).
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
  "font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; media-src blob:; base-uri 'none'";

const csp = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', injectTo: 'head-prepend', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP } }],
};

// Relative Pfade, damit die Seite auch unter /riddle-diary/ auf GitHub Pages läuft.
export default defineConfig({ base: './', plugins: [react(), csp] });
