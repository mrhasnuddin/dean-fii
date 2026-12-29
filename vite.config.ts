import { defineConfig, type Plugin } from 'vite';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Dev-only: lets lab/wallet.html save review renders (PNG) into .img2threejs/renders for the
// img2threejs review gates. Names are sanitised; nothing else on disk is writable (bar the baked
// environment file, lab/bake-env.html).
function reviewCapture(): Plugin {
  const outDir = resolve(import.meta.dirname, '.img2threejs/renders');
  return {
    name: 'review-capture',
    apply: 'serve',
    configureServer(server) {
      // lab/bake-env.html posts the pre-filtered studio environment here; one fixed file name.
      server.middlewares.use('/__bake-env', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end();
          return;
        }
        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', () => {
          writeFileSync(resolve(import.meta.dirname, 'src/device/generated/studio-env.dat'), Buffer.concat(chunks));
          res.end('ok');
        });
      });
      server.middlewares.use('/__capture', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end();
          return;
        }
        const name = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? '';
        if (!/^[a-z0-9-]{1,64}$/.test(name)) {
          res.statusCode = 400;
          res.end('bad name');
          return;
        }
        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', () => {
          const b64 = Buffer.concat(chunks).toString('utf8').replace(/^data:image\/png;base64,/, '');
          mkdirSync(outDir, { recursive: true });
          writeFileSync(resolve(outDir, `${name}.png`), Buffer.from(b64, 'base64'));
          res.end('ok');
        });
      });
    },
  };
}

// Emits dist/404.html from dist/index.html so Cloudflare Workers (not_found_handling: "404-page")
// and Vercel return a real HTTP 404 status while still launching the Lost blocks client view.
function emit404Page(): Plugin {
  return {
    name: 'emit-404-page',
    apply: 'build',
    closeBundle() {
      const distDir = resolve(import.meta.dirname, 'dist');
      const indexHtml = readFileSync(resolve(distDir, 'index.html'), 'utf8');
      const html404 = indexHtml
        .replace(/<meta name="robots" content="[^"]*"\s*\/>/, '<meta name="robots" content="noindex" />')
        .replace(/\s*<link rel="canonical" href="[^"]*"\s*\/>/, '');
      writeFileSync(resolve(distDir, '404.html'), html404);
    },
  };
}

// 5173 is DeanFi2's dev server; DeanFi3 gets its own port.
export default defineConfig({
  // classic.html: the site before 2027, for browsers without 3D (see createStage in src/lab/desk.ts).
  build: { rolldownOptions: { input: ['index.html', 'classic.html'] } },
  plugins: [reviewCapture(), emit404Page()],
  server: { port: 5180, strictPort: true },
  // Preview (the production build) may be shared through a Cloudflare quick tunnel. The dev server
  // is never tunnelled: its /__capture endpoint writes files.
  preview: { port: 5181, strictPort: true, allowedHosts: ['.trycloudflare.com'] },
});
