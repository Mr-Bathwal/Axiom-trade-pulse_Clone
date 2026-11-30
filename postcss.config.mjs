// FILE: postcss.config.mjs - PostCSS pipeline config. The only plugin is Tailwind v4's PostCSS
// plugin, which turns Tailwind classes into CSS at build time.
const config = {
  // '@tailwindcss/postcss': the Tailwind v4 integration; the empty object means default options.
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
