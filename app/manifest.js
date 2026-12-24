export default function manifest() {
  return { name: 'Ronin Share', short_name: 'Ronin', start_url: '/', display: 'standalone', background_color: '#121316', theme_color: '#121316',
    icons: [192, 512].map(n => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) };
}
