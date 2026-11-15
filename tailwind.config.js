export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F6F3EC', ink: '#1D2421', line: '#CFC8B8',
        forest: { DEFAULT: '#1F4D3F', dark: '#143528', tint: '#E3EBE5' },
        amber: { DEFAULT: '#E0A53A', tint: '#F5E6C8', text: '#7A4E0C' },
        alert: { DEFAULT: '#B3402A', tint: '#F6DDD6' }
      },
      fontFamily: { sans: ['Manrope', 'system-ui', 'sans-serif'], urdu: ['"Noto Nastaliq Urdu"', 'serif'] },
      borderRadius: { dev: '6px' }
    }
  },
  plugins: []
}
