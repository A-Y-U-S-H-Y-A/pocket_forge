import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.resolve(__dirname, 'src');

const MIME_TYPES: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.css': 'text/css',
};

interface BrandConfig {
  title?: string;
  appleTitle?: string;
  description?: string;
  themeColor?: string;
  rotateText?: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toPosix(p: string): string {
  return p.replace(/\\/g, '/');
}

function variantOverlayPlugin(variantName: string, overlayRoot: string): Plugin {
  const overlaySrc = path.join(overlayRoot, 'src');
  const overlayPublic = path.join(overlayRoot, 'public');
  const brandFile = path.join(overlayRoot, 'brand.json');

  function findSrcOverride(absFile: string): string | null {
    const normFile = path.resolve(absFile);
    if (!normFile.startsWith(SRC_DIR + path.sep)) return null;
    const rel = path.relative(SRC_DIR, normFile);
    const candidate = path.join(overlaySrc, rel);
    return fs.existsSync(candidate) && fs.statSync(candidate).isFile() ? candidate : null;
  }

  return {
    name: `pocketforge-variant-overlay:${variantName}`,
    enforce: 'pre',

    async resolveId(source, importer, options) {
      // Handle absolute root imports like /src/styles/tokens.css
      if (source.startsWith('/src/')) {
        const abs = path.join(__dirname, source.slice(1));
        const override = findSrcOverride(abs);
        if (override) return toPosix(override);
        return null;
      }

      // Only redirect data/config/audio/style files, never engine/system/ui TS
      if (!/\.(json|css)(\?|$)/i.test(source)) return null;

      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!resolved || resolved.id.startsWith('\0')) return null;

      const cleanId = resolved.id.split('?')[0];
      const suffix = resolved.id.slice(cleanId.length);
      const override = findSrcOverride(cleanId);
      if (override) {
        return toPosix(override) + suffix;
      }
      return null;
    },

    transformIndexHtml(html) {
      if (!fs.existsSync(brandFile)) return html;
      try {
        const brand = JSON.parse(fs.readFileSync(brandFile, 'utf8')) as BrandConfig;
        let out = html;
        if (brand.title) {
          out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(brand.title)}</title>`);
        }
        if (brand.appleTitle) {
          out = out.replace(
            /(<meta\s+name="apple-mobile-web-app-title"\s+content=")[^"]*(")/i,
            `$1${escapeHtml(brand.appleTitle)}$2`,
          );
        }
        if (brand.description) {
          out = out.replace(
            /(<meta\s+name="description"\s+content=")[^"]*(")/i,
            `$1${escapeHtml(brand.description)}$2`,
          );
        }
        if (brand.themeColor) {
          out = out.replace(
            /(<meta\s+name="theme-color"\s+content=")[^"]*(")/i,
            `$1${escapeHtml(brand.themeColor)}$2`,
          );
        }
        if (brand.rotateText) {
          out = out.replace(
            /(<div class="rotate-card">[\s\S]*?<p>)[\s\S]*?(<\/p>)/i,
            `$1${escapeHtml(brand.rotateText)}$2`,
          );
        }
        return out;
      } catch {
        return html;
      }
    },

    configureServer(server) {
      server.watcher.add(overlayRoot);

      server.middlewares.use((req, res, next) => {
        if (!req.url || !fs.existsSync(overlayPublic)) return next();
        const urlPath = decodeURIComponent(req.url.split('?')[0]);
        if (urlPath === '/' || urlPath.startsWith('/src/') || urlPath.startsWith('/@')) {
          return next();
        }
        const relPath = urlPath.replace(/^\/+/, '');
        const candidate = path.resolve(overlayPublic, relPath);
        if (!candidate.startsWith(overlayPublic + path.sep)) return next();
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const ext = path.extname(candidate).toLowerCase();
          if (MIME_TYPES[ext]) {
            res.setHeader('Content-Type', MIME_TYPES[ext]);
          }
          fs.createReadStream(candidate).pipe(res);
          return;
        }
        next();
      });

      const onOverlayChange = (file: string) => {
        const norm = path.resolve(file);
        if (!norm.startsWith(overlayRoot + path.sep)) return;
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', onOverlayChange);
      server.watcher.on('change', onOverlayChange);
      server.watcher.on('unlink', onOverlayChange);
    },

    closeBundle() {
      if (!fs.existsSync(overlayPublic)) return;
      const outDir = path.resolve(__dirname, `dist-${variantName}`);
      if (!fs.existsSync(outDir)) return;
      fs.cpSync(overlayPublic, outDir, { recursive: true, force: true });
    },
  };
}

export default defineConfig(({ mode }) => {
  const isDefaultMode = mode === 'development' || mode === 'production';
  const overlayRoot = path.resolve(__dirname, 'variants', mode);
  const useOverlay = !isDefaultMode && fs.existsSync(overlayRoot);

  return {
    base: './',
    plugins: useOverlay ? [variantOverlayPlugin(mode, overlayRoot)] : [],
    server: {
      port: useOverlay ? 5174 : 5173,
      open: false,
      fs: {
        allow: useOverlay ? [__dirname, overlayRoot] : [__dirname],
      },
    },
    build: {
      target: 'es2022',
      outDir: useOverlay ? `dist-${mode}` : 'dist',
    },
  };
});
