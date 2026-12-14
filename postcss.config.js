import postcssPresetEnv from 'postcss-preset-env';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

// Tailwind first, then down-level modern CSS (inset, :is, etc.) for old Android WebViews
export default {
  plugins: [
    tailwindcss(),
    postcssPresetEnv({
      browsers: ['chrome >= 55', 'android >= 7'],
      stage: 2,
      features: { 'cascade-layers': true, 'nesting-rules': true },
    }),
    autoprefixer(),
  ],
};
