const locomotive = `<g transform="translate(-24 -14)" stroke="#302e25" stroke-width="1.6" stroke-linejoin="round">
  <path d="M4 17h31l9 5H3Z" fill="#b85639"/>
  <path d="M5 10h11v9H5Z" fill="#c4824d"/>
  <path d="M16 7h18q5 0 5 5v7H15Z" fill="#47534a"/>
  <path d="M30 2h6v8h-6Z" fill="#39413a"/>
  <path d="M4 5h13v14H4Z" fill="#3b4237"/>
  <path d="M2 5h17V3H2Z" fill="#282d27"/>
  <path d="M8 8h6v5H8Z" fill="#f2d394"/>
  <circle cx="10" cy="22" r="4" fill="#34362d"/>
  <circle cx="22" cy="22" r="4" fill="#34362d"/>
  <circle cx="33" cy="22" r="4" fill="#34362d"/>
  <path d="M9 22h25" stroke="#d5a075"/>
</g>`

function shinkansen(green: boolean) {
  const shell = green ? 'M-25-8H5Q14-8 26 3L29 6Q29 8 24 9H-25Z' : 'M-25-8H4Q16-8 23-1L27 5Q29 8 23 9H-25Z'
  return `<path d="${shell}" fill="#f7f6ee" stroke="#253c36" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="${green ? 'M-24-7H5Q14-7 26 4H-24Z' : 'M-24-7H4Q16-7 23 0L27 5H-24Z'}" fill="${green ? '#108772' : '#bd2e42'}"/>
    <path d="M-24 4H25" stroke="${green ? '#ef72a4' : '#b28a51'}" stroke-width="1.9"/>
    <path d="M8-5Q13-5 18-1H10Z" fill="#233b43"/>
    <path d="M-20-3h4m3 0h4m3 0h4m3 0h4" stroke="#dbf0e9" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M-21 9h6m21 0h6" stroke="#303d38" stroke-width="2" stroke-linecap="round"/>`
}

const commuter = `<rect x="-24" y="-9" width="49" height="19" rx="4" fill="#dce3e1" stroke="#354237" stroke-width="1.5"/>
  <path d="M-23 4H24V7H-23Z" fill="#90be3e"/>
  <rect x="17" y="-8" width="8" height="17" rx="2.5" fill="#a7cc47"/>
  <rect x="18.5" y="-6" width="5" height="9" rx="1" fill="#314549"/>
  <path d="M-17-5h7v7h-7zm11 0h7v7h-7zm11 0h7v7H5z" fill="#466268"/>
  <path d="M-17 10h7m19 0h7" stroke="#354237" stroke-width="2.1" stroke-linecap="round"/>`

export function vehicleArt(id: string) {
  const art = id === 'hayabusa' ? shinkansen(true) : id === 'komachi' ? shinkansen(false) :
    id === 'yamanote' ? commuter : locomotive
  return `<ellipse rx="${id === 'oigawa' ? 25 : 31}" ry="${id === 'oigawa' ? 21 : 15}" fill="#fff9e7" opacity=".87"/>${art}`
}
