// Axis Agro product catalogue, read from catalogue.txt (the product list supplied by Axis Agro).
// Product names and varieties come straight from that list; descriptions only restate it plus how
// Axis Agro works (specifications agreed in writing, origin confirmed per consignment).
import fs from 'node:fs';

export const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Category label, card caption and intro (index = section number in catalogue.txt)
const CAT_META = [
  ['fresh-fruits', 'Fresh fruits', 'Tropical and citrus fruit from Uganda', 'Avocados, pineapples, mangoes, bananas, passion fruit, citrus and other tropical fruit, graded and packed to agreed specifications.'],
  ['fresh-vegetables', 'Fresh vegetables', 'Peppers, beans, gourds and more', 'Chillies, peppers, beans, okra, aubergines, gourds and everyday vegetables for wholesale, retail and foodservice buyers.'],
  ['roots-and-tubers', 'Roots & tubers', 'African traditional produce', 'Matooke, plantains, sweet potatoes, cassava, yams, cocoyams, taro and other traditional East African produce.'],
  ['leafy-vegetables', 'Leafy vegetables', 'Traditional and everyday greens', 'Amaranth (doodo), sukuma wiki, nakati, spider plant, cassava and pumpkin leaves, moringa and banana leaves.'],
  ['coffee', 'Coffee', 'Robusta and Arabica from Uganda', 'Natural and washed Robusta, Bugisu, Rwenzori and specialty Arabica, plus parchment, roasted, ground and instant coffee.'],
  ['cocoa', 'Cocoa', 'Beans and cocoa products', 'Fermented and dried cocoa beans, nibs, powder, butter, liquor and shells, subject to origin verification.'],
  ['herbs-and-spices', 'Herbs & spices', 'Vanilla, ginger, turmeric and more', 'Vanilla, ginger, turmeric, peppers, cardamom, cinnamon, cloves, chillies and fresh and dried culinary herbs.'],
  ['grains-and-cereals', 'Grains & cereals', 'Maize, rice, sorghum and millet', 'Maize, rice, sorghum, millet, wheat, barley, amaranth grain and oats in food and feed grades.'],
  ['beans-and-pulses', 'Beans & pulses', 'Beans, peas and lentils', 'Kidney, sugar, black, white and Rosecoco beans, green grams, cowpeas, pigeon peas, chickpeas, lentils and more.'],
  ['oilseeds', 'Oilseeds', 'Sesame, sunflower, soy and more', 'Sesame (simsim), chia, sunflower, groundnuts, soybeans, pumpkin seeds, flax, castor, cottonseed and rapeseed.'],
  ['nuts', 'Nuts', 'Macadamia, cashew, shea and coconut', 'Macadamia and cashew nuts by style and grade, groundnuts, shea nuts, coconuts and coconut kernels.'],
  ['tea', 'Tea & infusions', 'Black, green and herbal teas', 'CTC and orthodox black tea, green, white and purple tea, and herbal infusions such as moringa, hibiscus and lemongrass.'],
  ['dried-fruits', 'Dried fruits', 'Dried and dehydrated fruit', 'Dried mango, pineapple, banana, jackfruit, papaya, coconut, guava and tamarind in slices, chips, cubes and powders.'],
  ['flours-and-powders', 'Flours & powders', 'Flours and dehydrated powders', 'Cassava, banana, sweet potato, maize, millet and sorghum flours, and moringa, baobab, vegetable and fruit powders.'],
  ['oils', 'Natural oils', 'Edible, cosmetic and essential oils', 'Avocado, sunflower, sesame, groundnut, soybean and coconut oils, shea butter, and castor, moringa and essential oils.'],
  ['frozen', 'Frozen products', 'Frozen fruit and vegetables', 'Frozen mango, pineapple, avocado, passion fruit pulp, bananas, matooke, cassava, okra, beans, chillies and greens.'],
  ['purees-and-juices', 'Purées & juices', 'Purées, juices and concentrates', 'Mango, pineapple, passion fruit, guava, papaya and other fruit purées, pulps, juices and concentrates.'],
  ['honey', 'Honey & bee products', 'Honey, beeswax and propolis', 'Natural, forest, acacia and creamed honey, beeswax, propolis and bee pollen.'],
  ['animal-feed', 'Animal feed', 'Feed and agricultural by-products', 'Brans, oilseed cakes and meals, cassava chips, coffee and cocoa husks, molasses and alfalfa.'],
];

// How each kind of product is handled (one paragraph shown on every product page of the category)
const HANDLING = {
  fresh: 'Grades, count sizes, packing and labelling are agreed in writing for each programme, and produce is checked before loading. Perishable lines usually travel by air from Entebbe; volumes and seasonal availability are confirmed per enquiry.',
  dry: 'Grade, moisture, cleanliness and packing are agreed in writing, and samples can be arranged before contracting. Bagged commodities usually travel by sea via Mombasa; volumes and timing are confirmed per enquiry.',
  processed: 'Specifications, processing method, packing and shelf life are agreed in writing for each order, with documents prepared to match the destination requirements.',
  frozen: 'Cut, pack size and freezing method are agreed in writing, and frozen cargo is planned in reefer containers with temperature records kept for each consignment.',
};
const KIND = { 'fresh-fruits': 'fresh', 'fresh-vegetables': 'fresh', 'roots-and-tubers': 'fresh', 'leafy-vegetables': 'fresh', frozen: 'frozen', 'dried-fruits': 'processed', 'flours-and-powders': 'processed', oils: 'processed', 'purees-and-juices': 'processed', honey: 'processed', tea: 'processed' };

// Photo search terms (Wikimedia Commons) where the product name alone would not find the right picture.
// Products with the same term share one photo.
export const PHOTO_QUERY = {
  'fresh-fruits/apple-bananas': 'lady finger bananas', 'fresh-fruits/dessert-bananas': 'bananas', 'fresh-fruits/tree-tomatoes': 'tamarillo',
  'fresh-fruits/cape-gooseberries': 'physalis fruit', 'fresh-fruits/dragon-fruits': 'pitaya fruit', 'fresh-fruits/tamarind': 'tamarind pods', 'fresh-fruits/melons': 'cantaloupe melon',
  'fresh-vegetables/hot-peppers': 'chili peppers', 'fresh-vegetables/eggplants': 'eggplant', 'fresh-vegetables/courgettes': 'zucchini', 'fresh-vegetables/pumpkins': 'pumpkin',
  'fresh-vegetables/bitter-gourd': 'bitter melon', 'fresh-vegetables/bottle-gourd': 'calabash bottle gourd', 'fresh-vegetables/ivy-gourd': 'coccinia grandis fruit',
  'fresh-vegetables/ridge-gourd': 'luffa acutangula', 'fresh-vegetables/hyacinth-beans': 'lablab beans', 'fresh-vegetables/long-beans': 'yardlong bean', 'fresh-vegetables/green-peas': 'pea pods',
  'roots-and-tubers/matooke': 'green cooking bananas', 'roots-and-tubers/plantains': 'plantain', 'roots-and-tubers/cassava': 'cassava root', 'roots-and-tubers/yams': 'yam tuber',
  'roots-and-tubers/cocoyams': 'xanthosoma tuber', 'roots-and-tubers/taro': 'taro root', 'roots-and-tubers/irish-potatoes': 'potatoes', 'roots-and-tubers/arrowroots': 'arrowroot tuber',
  'leafy-vegetables/amaranth-doodo': 'amaranth leaves', 'leafy-vegetables/sukuma-wiki': 'collard greens', 'leafy-vegetables/african-nightshade': 'solanum scabrum',
  'leafy-vegetables/spider-plant': 'cleome gynandra', 'leafy-vegetables/cassava-leaves': 'cassava leaves', 'leafy-vegetables/pumpkin-leaves': 'pumpkin leaves',
  'leafy-vegetables/sweet-potato-leaves': 'sweet potato leaves', 'leafy-vegetables/cowpea-leaves': 'cowpea leaves', 'leafy-vegetables/moringa-leaves': 'moringa leaves',
  'leafy-vegetables/banana-leaves': 'banana leaf', 'leafy-vegetables/coffee-leaves': 'coffee leaves',
  'coffee/natural-robusta': 'green coffee beans', 'coffee/washed-robusta': 'green coffee beans', 'coffee/robusta-faq': 'green coffee beans', 'coffee/robusta-undergrades': 'green coffee beans',
  'coffee/fine-robusta': 'green coffee beans', 'coffee/fully-washed-arabica': 'green coffee beans', 'coffee/bugisu-arabica': 'green coffee beans', 'coffee/wugar': 'green coffee beans',
  'coffee/drugar': 'green coffee beans', 'coffee/rwenzori-arabica': 'green coffee beans', 'coffee/specialty-arabica': 'green coffee beans', 'coffee/parchment-coffee': 'parchment coffee',
  'coffee/roasted-coffee': 'roasted coffee beans', 'coffee/ground-coffee': 'ground coffee', 'coffee/coffee-blends': 'roasted coffee beans', 'coffee/instant-coffee': 'instant coffee', 'coffee/cascara': 'cascara coffee cherry',
  'cocoa/cocoa-beans': 'cocoa beans', 'cocoa/fermented-cocoa-beans': 'cocoa beans', 'cocoa/dried-cocoa-beans': 'cocoa beans', 'cocoa/cocoa-liquor': 'cocoa mass', 'cocoa/cocoa-shells': 'cocoa bean shells',
  'herbs-and-spices/vanilla': 'vanilla beans', 'herbs-and-spices/ginger': 'ginger root', 'herbs-and-spices/turmeric': 'turmeric root', 'herbs-and-spices/black-pepper': 'black peppercorns',
  'herbs-and-spices/white-pepper': 'white peppercorns', 'herbs-and-spices/cinnamon': 'cinnamon sticks', 'herbs-and-spices/chillies': 'dried chili peppers', 'herbs-and-spices/coriander': 'coriander leaves',
  'herbs-and-spices/fennel': 'fennel seeds', 'herbs-and-spices/hibiscus': 'dried hibiscus flowers', 'herbs-and-spices/curry-leaves': 'curry leaves', 'herbs-and-spices/bay-leaves': 'bay leaves',
  'grains-and-cereals/maize': 'maize kernels', 'grains-and-cereals/millet': 'finger millet', 'grains-and-cereals/wheat': 'wheat grains', 'grains-and-cereals/barley': 'barley grains', 'grains-and-cereals/amaranth-grain': 'amaranth seeds', 'grains-and-cereals/oats': 'rolled oats',
  'beans-and-pulses/sugar-beans': 'cranberry beans', 'beans-and-pulses/yellow-beans': 'yellow beans dry', 'beans-and-pulses/rosecoco-beans': 'cranberry beans', 'beans-and-pulses/mung-beans': 'mung beans',
  'beans-and-pulses/cowpeas': 'black-eyed peas', 'beans-and-pulses/bambara-groundnuts': 'bambara groundnut', 'beans-and-pulses/field-peas': 'dried peas', 'beans-and-pulses/fava-beans': 'fava beans dried', 'beans-and-pulses/soybeans': 'soybeans',
  'oilseeds/sesame-seeds-simsim': 'sesame seeds', 'oilseeds/groundnuts': 'peanuts', 'oilseeds/flaxseeds': 'flax seeds', 'oilseeds/cottonseed': 'cotton seeds', 'oilseeds/rapeseed': 'rapeseed seeds',
  'nuts/groundnuts': 'peanuts in shell', 'nuts/shea-nuts': 'shea nuts', 'nuts/coconut-kernels': 'coconut meat', 'nuts/macadamia-nuts': 'macadamia nuts', 'nuts/cashew-nuts': 'cashew nuts',
  'tea/black-tea': 'black tea leaves', 'tea/orthodox-tea': 'black tea leaves', 'tea/green-tea': 'green tea leaves', 'tea/white-tea': 'white tea leaves', 'tea/purple-tea': 'tea leaves',
  'tea/moringa-tea': 'moringa powder', 'tea/hibiscus-tea': 'dried hibiscus flowers', 'tea/lemongrass-tea': 'lemongrass', 'tea/ginger-tea': 'dried ginger slices', 'tea/coffee-leaf-tea': 'coffee leaves',
  'dried-fruits/dried-banana': 'banana chips', 'dried-fruits/dried-coconut': 'desiccated coconut', 'dried-fruits/dried-avocado': 'avocado', 'frozen/frozen-bananas': 'bananas', 'frozen/frozen-cassava': 'cassava root', 'frozen/frozen-sweet-potatoes': 'sweet potato', 'frozen/frozen-french-beans': 'french bean', 'frozen/frozen-passion-fruit': 'passion fruit', 'dried-fruits/dried-passion-fruit': 'passion fruit', 'dried-fruits/dried-tamarind': 'tamarind pods',
  'flours-and-powders/fruit-powders': 'mango powder', 'flours-and-powders/baobab-powder': 'baobab fruit', 'flours-and-powders/groundnut-flour': 'peanut flour', 'flours-and-powders/soy-flour': 'soy flour',
  'oils/shea-butter': 'shea butter', 'oils/lemongrass-oil': 'essential oil bottle', 'oils/eucalyptus-oil': 'essential oil bottle', 'oils/citronella-oil': 'essential oil bottle', 'oils/castor-oil': 'castor oil', 'oils/moringa-oil': 'moringa oil',
  'frozen/frozen-vegetables': 'frozen vegetables', 'frozen/frozen-cassava-leaves': 'cassava leaves', 'frozen/frozen-matooke': 'green cooking bananas', 'frozen/frozen-chillies': 'chili peppers',
  'purees-and-juices/lemon-and-lime': 'lemon', 'purees-and-juices/sugarcane': 'sugarcane', 'purees-and-juices/tamarind': 'tamarind pods', 'purees-and-juices/banana': 'bananas', 'purees-and-juices/passion-fruit': 'passion fruit',
  'honey/natural-honey': 'honey jar', 'honey/forest-honey': 'honey jar', 'honey/acacia-honey': 'acacia honey', 'honey/creamed-honey': 'creamed honey', 'honey/beeswax': 'beeswax', 'honey/propolis': 'propolis', 'honey/bee-pollen': 'bee pollen',
  'animal-feed/maize-bran': 'bran', 'animal-feed/wheat-bran': 'wheat bran', 'animal-feed/rice-bran': 'rice bran', 'animal-feed/soybean-meal': 'soybean meal', 'animal-feed/sunflower-cake': 'oilseed cake',
  'animal-feed/cottonseed-cake': 'cottonseed meal', 'animal-feed/groundnut-cake': 'peanut cake', 'animal-feed/cassava-chips': 'dried cassava chips', 'animal-feed/coffee-husks': 'coffee husk',
  'animal-feed/cocoa-husks': 'cocoa bean shells', 'animal-feed/sugarcane-molasses': 'molasses', 'animal-feed/alfalfa': 'alfalfa pellets',
};

// Frozen products and juices show the fresh product (search the fresh form)
const FROM_FRESH = (cat, name) => (cat === 'frozen' ? name.replace(/^Frozen /i, '') : name);

const singular = (s) => s.replace(/ies$/, 'y').replace(/(oes)$/, 'o').replace(/([^s])s$/, '$1');

export function loadCatalogue(file = new URL('./catalogue.txt', import.meta.url)) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const cats = [];
  let cur = null;
  for (const line of lines) {
    const h = line.match(/^(\d+)\.\s+(.+)$/);
    if (h) {
      const m = CAT_META[+h[1] - 1];
      cur = { slug: m[0], label: m[1], name: h[2].trim(), caption: m[2], intro: m[3], note: '', products: [] };
      cats.push(cur);
      continue;
    }
    if (!cur || !line.includes('\t')) continue;
    const [name, rest] = line.split('\t').map((s) => s.trim());
    if (/^Product$/.test(name)) continue;
    if (name === 'Note') { cur.note = rest; continue; }
    // "Washed Uganda Arabica — A, B, C" / "Cocoa beans ... — subject to origin verification"
    let [list, note] = rest.split(/\s+—\s+/);
    let varieties = list.split(/,\s*/).map((s) => s.trim()).filter(Boolean);
    if (note && /^[A-Z](, [A-Z])+$/.test(note)) { varieties = note.split(/,\s*/); note = list; } // WUGAR / DRUGAR
    const slug = slugify(name);
    cur.products.push({ cat: cur.slug, slug, key: `${cur.slug}/${slug}`, name, varieties, note: note ? note.charAt(0).toUpperCase() + note.slice(1) : '' });
  }
  for (const c of cats) {
    const handling = HANDLING[KIND[c.slug] || 'dry'];
    for (const p of c.products) {
      const forms = /forms/i.test(c.name) || ['dried-fruits', 'flours-and-powders', 'oils', 'frozen', 'purees-and-juices', 'animal-feed'].includes(c.slug);
      p.caption = p.varieties.slice(0, 3).join(', ') + (p.varieties.length > 3 ? '…' : '');
      p.listTitle = forms ? 'Available forms' : c.slug === 'coffee' || c.slug === 'nuts' || c.slug === 'tea' ? 'Varieties & grades' : 'Varieties & types';
      p.desc = `${p.name} from Uganda and East Africa. ${p.listTitle}: ${p.varieties.join(', ')}.`;
      p.more = [p.note, c.note, handling].filter(Boolean);
      p.query = PHOTO_QUERY[p.key] || singular(FROM_FRESH(c.slug, p.name)).toLowerCase();
      p.photo = slugify(p.query); // shared photo file name
    }
  }
  return cats;
}
