import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run build:site` makes the copy that visitors open from the main website. It differs in two things:
// room for the website's message at the top of the window, and a way back to the page that links here.
// To update it, build, then replace hub/orbital/ on main with what is in dist/.
const website = {
  name: 'website',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => ({
      html: html.replace('<html', '<!-- สร้างจากซอร์สใน branch orbital (โฟลเดอร์ orbital/) ด้วย npm run build:site — อย่าแก้ไฟล์ในโฟลเดอร์นี้ตรง ๆ -->\n<html'),
      tags: [{ tag: 'script', attrs: { src: '../../js/mourning.js' }, injectTo: 'head' }],
    }),
  },
};

export default defineConfig(({ mode }) => {
  const forWebsite = mode.startsWith('site');
  return {
    base: './', // the build can be dropped into any folder of a static host
    define: { __WEBSITE__: forWebsite },
    plugins: [react(), forWebsite && website],
    server: { port: 5620, strictPort: false },
    build: { chunkSizeWarningLimit: 1400 },
  };
});
