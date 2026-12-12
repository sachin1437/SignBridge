/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#172D29', 800: '#1F3A35', 700: '#2A4A44', 600: '#3A5E57' },
        ivory: '#E8E5DC',
        terracotta: { DEFAULT: '#C47B55', dark: '#A8613D' },
        sage: { DEFAULT: '#A8B8A0', dark: '#5E7A57' },
        paper: '#F8F5ED',
        muted: '#69736B',
        line: '#D8D6CC',
        danger: '#A8402F',
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
      },
      borderRadius: { DEFAULT: '6px', md: '8px', lg: '10px' },
    },
  },
  plugins: [],
};
