// Builds the two simple sales & stock apps from template.html:
//   node simple-apps/build.mjs  ->  simple-apps/kedai-makan.html, simple-apps/homebaker.html
import fs from 'node:fs';

const dir = new URL('./', import.meta.url);
const tpl = fs.readFileSync(new URL('template.html', dir), 'utf8');

const APPS = {
  'kedai-makan': {
    title: 'Kedai Makan - Jualan & Stok',
    heading: 'Kedai Makan',
    sub: 'Jualan, belian & stok bahan',
    search:
      'App ringkas untuk kedai makan atau warung: tekan menu untuk kira jualan setiap bil, rekod belian bahan, semak stok bahan dan lihat untung kasar harian atau bulanan. Butang menu besar seperti mesin kaunter (POS) berwarna merah cili dan kuning. Juga dikenali sebagai buku jualan kedai makan atau rekod jualan warung.',
    fonts: 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=swap',
    theme: `:root{color-scheme:light dark;--bg:light-dark(#ffffff,#141110);--card:light-dark(#ffffff,#1f1a18);--ink:light-dark(#1d1b1a,#f4efe9);--muted:light-dark(#6b6460,#b5aca5);--line:light-dark(#e8e2dc,#3a322e);--soft:light-dark(#fff4d1,#2e2618);--main:#c8102e;--on-main:#ffffff;--accent:#ffc72c;--on-accent:#1d1b1a;--head:"Archivo",system-ui,sans-serif;--body:"Archivo",system-ui,sans-serif}
h1,h2,h3,.tot,.kpi b,.amt{font-stretch:112%;font-weight:800}`,
    icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 24h36a18 14 0 0 1-36 0z" fill="#ffc72c"/><path d="M4 24h40" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M17 8c-2 3 2 5 0 9M24 6c-2 3 2 5 0 9M31 8c-2 3 2 5 0 9" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>',
    config: {
      kind: 'kedai',
      tabs: [['jual', 'Jual'], ['belian', 'Belian'], ['stok', 'Stok'], ['ringkasan', 'Ringkasan']],
      cara: ['Tunai', 'QR / DuitNow', 'Lain'],
      sampleProduk: [['Nasi Lemak Biasa', 3], ['Nasi Lemak Ayam', 8], ['Nasi Goreng Kampung', 7], ['Mee Goreng Mamak', 6.5], ['Roti Canai', 1.5], ['Teh Tarik', 2.2], ['Kopi O', 1.8], ['Air Sirap Limau', 2.5]],
      sampleBahan: [['Beras', 'kg', 25, 10], ['Minyak masak', 'botol 5kg', 4, 2], ['Telur', 'biji', 120, 60], ['Ayam', 'kg', 10, 5], ['Gula', 'kg', 6, 3], ['Susu pekat', 'tin', 12, 6], ['Santan', 'kotak', 10, 5]],
    },
  },
  homebaker: {
    title: 'Homebaker - Tempahan & Stok',
    heading: 'Homebaker',
    sub: 'Tempahan, belian & stok bahan',
    search:
      'App ringkas untuk homebaker atau peniaga kek dari rumah: rekod tempahan pelanggan dengan tarikh ambil, deposit dan baki, hantar WhatsApp, rekod belian bahan, semak stok bahan dan lihat jualan serta untung kasar. Warna merah jambu raspberi dan coklat. Juga dikenali sebagai buku tempahan kek atau rekod jualan bakeri rumah.',
    fonts: 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600..800&family=Nunito+Sans:wght@400;600;700;800&display=swap',
    theme: `:root{color-scheme:light dark;--bg:light-dark(#fff7f9,#1b1216);--card:light-dark(#ffffff,#271a20);--ink:light-dark(#3b2418,#f7e9ee);--muted:light-dark(#7d6258,#c4a9b3);--line:light-dark(#f0d9e0,#46303a);--soft:light-dark(#fde4ec,#3a2330);--main:#b5306a;--on-main:#ffffff;--accent:#5b3a29;--on-accent:#ffffff;--head:"Fraunces",Georgia,serif;--body:"Nunito Sans",system-ui,sans-serif}`,
    icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="24" width="32" height="16" rx="3" fill="#fde4ec"/><path d="M8 30c4 3 8-3 12 0s8-3 12 0 6 1 8-1" stroke="#5b3a29" stroke-width="3" fill="none"/><rect x="14" y="14" width="20" height="10" rx="2" fill="#fff"/><path d="M24 4v8" stroke="#ffd36b" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="5" r="2.5" fill="#ffd36b"/></svg>',
    config: {
      kind: 'bakery',
      tabs: [['tempahan', 'Tempahan'], ['belian', 'Belian'], ['stok', 'Bahan'], ['ringkasan', 'Ringkasan']],
      cara: [],
      sampleProduk: [['Kek Coklat Moist 1kg', 85], ['Burnt Cheesecake 6"', 75], ['Brownies 16 keping', 45], ['Biskut Chocolate Chip (balang)', 25], ['Cupcake 6 biji', 30], ['Kek Pisang (loaf)', 28]],
      sampleBahan: [['Tepung gandum', 'kg', 5, 3], ['Gula kastor', 'kg', 4, 2], ['Mentega', 'blok 250g', 8, 4], ['Telur', 'biji', 60, 30], ['Serbuk koko', 'pek 500g', 2, 1], ['Cream cheese', 'blok', 3, 4], ['Coklat masakan', 'kg', 1, 1]],
    },
  },
};

const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
for (const [file, a] of Object.entries(APPS)) {
  const html = tpl
    .replace('__TITLE__', a.title)
    .replace('__SEARCH__', attr(a.search))
    .replace('__FONTS__', a.fonts)
    .replace('__THEME__', a.theme)
    .replace('__ICON__', a.icon)
    .replace('__HEADING__', a.heading)
    .replace('__SUB__', a.sub)
    .replace('/*CONFIG*/', JSON.stringify(a.config).replace(/</g, '\\u003c'));
  fs.writeFileSync(new URL(`${file}.html`, dir), html);
  console.log(`simple-apps/${file}.html`, html.length, 'bytes');
}
