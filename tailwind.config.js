/** @type {import('tailwindcss').Config} */
const names = [
  'bg', 'surface', 'fg', 'soft', 'muted', 'accent', 'on-accent', 'danger',
  'read', 'food', 'trip', 'sport', 'routine', 'budget',
  'mental', 'sleep', 'pets', 'couple',
  'entity-pearl', 'entity-tint', 'entity-deep',
];

module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  // Le thème passe par des variables (ThemeRoot), pas par les variantes `dark:`.
  darkMode: 'class',
  theme: {
    extend: {
      // Couleurs pilotées par des variables (clair / sombre), avec opacité : `bg-fg/10`.
      colors: Object.fromEntries(names.map((n) => [n, `rgb(var(--${n}) / <alpha-value>)`])),
      fontFamily: {
        display: ['Outfit_600SemiBold'],
        'display-bold': ['Outfit_700Bold'],
        'display-regular': ['Outfit_400Regular'],
        sans: ['Inter_400Regular'],
        medium: ['Inter_500Medium'],
        semibold: ['Inter_600SemiBold'],
      },
      borderRadius: { '4xl': '32px' },
      // Opacités hors de l'échelle par défaut de Tailwind (sinon `bg-fg/12` n'est pas généré).
      opacity: { 6: '0.06', 8: '0.08', 12: '0.12' },
    },
  },
  plugins: [],
};
