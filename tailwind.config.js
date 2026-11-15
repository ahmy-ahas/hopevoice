export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: { DEFAULT: '#F6F3EC', deep: '#EFEADC' },
        ink: '#1D2421',
        line: '#CFC8B8',
        navy: {
          DEFAULT: '#12294A',
          dark: '#0B1B33',
          tint: '#E1E8F2',
          line: '#9FB1CC'
        },
        forest: { DEFAULT: '#1F4D3F', dark: '#143528', tint: '#E3EBE5' },
        amber: { DEFAULT: '#E0A53A', tint: '#F5E6C8', text: '#7A4E0C' },
        alert: { DEFAULT: '#B3402A', tint: '#F6DDD6' }
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        display: ['"Young Serif"', 'Georgia', 'serif'],
        urdu: ['"Noto Nastaliq Urdu"', 'serif']
      },
      borderRadius: { dev: '6px' },
      boxShadow: {
        dev: '0 4px 0 #1D2421',
        'dev-sm': '0 2px 0 #1D2421',
        'dev-navy': '0 4px 0 #0B1B33',
        'dev-amber': '0 4px 0 #7A4E0C',
        'dev-alert': '0 4px 0 #7A2312'
      }
    }
  },
  plugins: []
}
