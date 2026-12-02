import { defineConfig, type Plugin } from 'vite';

function devHtmlRewrite(): Plugin {
  return {
    name: 'tailstorm-dev-html',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          req.url = '/dev.html';
        }
        next();
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [devHtmlRewrite()],
  server: {
    port: 5173,
  },
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  build: {
    outDir: 'assets',
    emptyOutDir: true,
    lib: {
      entry: 'src/main.ts',
      name: 'Tailstorm',
      formats: ['iife'],
      fileName: () => 'tailstorm.js',
      cssFileName: 'tailstorm',
    },
  },
});
