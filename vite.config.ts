import fs from 'fs';
import path from 'path';
import { createServer, defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// An article's opening screen covers the window, and the article under it is twenty screens tall: laying that out before
// the first paint held the paint up by half a second on a phone. So the article stays out (display: none) until
// the opening screen is on the glass, or the reader touches anything. Not when the page opens at a place inside the
// article (a #section, or coming back to where one left off): there the article is what has to be shown.
const openingFirst = (): Plugin => ({
  name: 'opening-first',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => (!html.includes('<article class="sheet"') ? html : html.replace('</head>', () => `<style>html.is-opening .sheet { display: none; }</style>
<script>
(function () {
  var root = document.documentElement, nav = performance.getEntriesByType('navigation')[0];
  if (location.hash || document.prerendering || document.hidden || (nav && nav.type !== 'navigate')) return;
  root.classList.add('is-opening');
  var events = ['pointerdown', 'click', 'keydown', 'wheel', 'touchstart', 'scroll', 'beforeprint', 'visibilitychange'];
  var show = function () { root.classList.remove('is-opening'); events.forEach(function (e) { removeEventListener(e, show, true); }); };
  events.forEach(function (e) { addEventListener(e, show, { capture: true, passive: true }); });
  addEventListener('DOMContentLoaded', function () { requestAnimationFrame(function () { setTimeout(function () { window.requestIdleCallback ? requestIdleCallback(show, { timeout: 800 }) : show(); }, 60); }); });
  setTimeout(show, 5000);
})();
</script>
</head>`)),
  },
});

// The homepage, drawn once while building and put into index.html, so its words are there with the HTML instead of after
// React and everything else has arrived and run (index.tsx takes the drawn page over). Anything the first render
// depends on must therefore be the same for everyone: no window, no localStorage, no clock outside effects.
const prerender = (): Plugin => ({
  name: 'prerender-home',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: async (html, ctx) => {
      if (!html.includes('<div id="root"></div>')) return html;
      const server = await createServer({ root: __dirname, configFile: false, plugins: [react()], server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] }, ssr: { noExternal: ['gsap'] } });
      try {
        const [{ default: App }, { renderToString }, { createElement, StrictMode }] = await Promise.all([server.ssrLoadModule('/App.tsx'), import('react-dom/server'), import('react')]);
        const drawn = renderToString(createElement(StrictMode, null, createElement(App)));
        if (!drawn.includes('<h1')) throw new Error(`prerender drew nothing for ${ctx.path}`);
        return html.replace('<div id="root"></div>', () => `<div id="root" data-drawn>${drawn}</div>`);
      } finally {
        await server.close();
      }
    },
  },
});

// Cloudflare Pages answers any address that doesn't exist with 404.html. Ours is the homepage itself, which puts its own
// address in the bar (index.html): a mistyped link lands on the homepage in one step. With no 404.html at all it would
// send the homepage too, but with a 200, also for a missing script or picture.
const wrongAddress = (): Plugin => {
  let out = '';
  return {
    name: 'wrong-address',
    apply: 'build',
    configResolved: (config) => { out = path.resolve(config.root, config.build.outDir); },
    closeBundle: () => { if (fs.existsSync(path.join(out, 'index.html'))) fs.copyFileSync(path.join(out, 'index.html'), path.join(out, '404.html')); },
  };
};

export default defineConfig({
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
  plugins: [
    react(),
    openingFirst(),
    prerender(),
    wrongAddress(),
  ],
  build: {
    sourcemap: false,
    rollupOptions: {
      // Lab pages are plain static HTML with their own URLs, built next to the homepage.
      input: {
        main: path.resolve(__dirname, 'index.html'),
        lab: path.resolve(__dirname, 'lab/index.html'),
        'lab-voice-input-six-apps': path.resolve(__dirname, 'lab/voice-input-six-apps/index.html'),
        'lab-world-labs-atlas': path.resolve(__dirname, 'lab/world-labs-atlas/index.html'),
        'lab-wechat-xiaowei': path.resolve(__dirname, 'lab/wechat-xiaowei/index.html'),
        'lab-douyin-interest-cards': path.resolve(__dirname, 'lab/douyin-interest-cards/index.html'),
        'lab-agent-harness-evals': path.resolve(__dirname, 'lab/agent-harness-evals/index.html'),
        'lab-three-personal-agents': path.resolve(__dirname, 'lab/three-personal-agents/index.html'),
        'lab-opus-video-making': path.resolve(__dirname, 'lab/opus-video-making/index.html'),
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    }
  }
});
