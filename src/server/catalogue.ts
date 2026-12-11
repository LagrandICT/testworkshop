import { DETAILS } from './details.ts';
import { illustration } from './illustrations.ts';
import { variantKey } from './types.ts';
import type { Category, Product, Size } from './types.ts';

export const CLOTHING_SIZES: Size[] = ['S', 'M', 'L', 'XL', 'XXL'];

function make(id: string, name: string, category: Category, price: number, description: string, colour: string, sized = false): Product {
  const product: Product = { id, name, category, description, price, image: illustration(id, colour), ...DETAILS[id] };
  if (sized) product.sizes = [...CLOTHING_SIZES];
  return product;
}

export const products: Product[] = [
  make('jas-fjord', 'Jas Fjord', 'Jassen', 12900, 'Waterdichte jas met afgeplakte naden en een verstelbare capuchon.', '#2f5d7c', true),
  make('jas-storm', 'Jas Storm', 'Jassen', 17950, 'Winddichte softshell jas voor koude dagen langs de kust.', '#3d4f5c', true),
  make('jas-bries', 'Jas Bries', 'Jassen', 8995, 'Lichte regenjas die compact in de eigen zak past.', '#c9742f', true),
  make('trui-heide', 'Trui Heide', 'Truien en shirts', 5995, 'Warme wollen trui met ronde hals, ideaal voor koele avonden.', '#7a4e6d', true),
  make('shirt-duin', 'Shirt Duin', 'Truien en shirts', 2495, 'Ademend wandelshirt met korte mouwen en snelle droging.', '#b89b5e', true),
  make('trui-mist', 'Trui Mist', 'Truien en shirts', 6495, 'Zachte fleecetrui met rits aan de hals.', '#8a9aa5', true),
  make('shirt-strand', 'Shirt Strand', 'Truien en shirts', 2995, 'Luchtig katoenen shirt voor warme dagen op de camping.', '#4f8a8b', true),
  make('muts-ijs', 'Muts IJs', 'Accessoires', 1999, 'Gebreide muts met fleecevoering.', '#5a7fa8'),
  make('sokken-pad', 'Sokken Pad', 'Accessoires', 1250, 'Wandelsokken met versterkte hiel en teen.', '#6b8e4e'),
  make('handschoenen-vorst', 'Handschoenen Vorst', 'Accessoires', 2450, 'Warme handschoenen met grip op de handpalm.', '#444444'),
  make('buff-wind', 'Buff Wind', 'Accessoires', 1495, 'Multifunctionele nekwarmer van naadloos materiaal.', '#a34a4a'),
  make('tent-horizon', 'Tent Horizon', 'Kamperen', 24900, 'Tweepersoonstent met twee ingangen en een snelle opbouw.', '#d98e32'),
  make('slaapzak-noorderlicht', 'Slaapzak Noorderlicht', 'Kamperen', 8900, 'Drieseizoenenslaapzak, comfortabel tot vijf graden onder nul.', '#2e7d6b'),
  make('mok-kampvuur', 'Mok Kampvuur', 'Kamperen', 995, 'Emaille mok die tegen een stootje kan.', '#b8452f'),
  make('lamp-lichtpunt', 'Lamp Lichtpunt', 'Kamperen', 3499, 'Oplaadbare ledlamp voor in de tent of aan tafel.', '#e0b43a'),
  make('matje-veld', 'Matje Veld', 'Kamperen', 4450, 'Zelfopblazend slaapmatje van drie centimeter dik.', '#5f7f3a'),
  make('stoel-rustpunt', 'Stoel Rustpunt', 'Kamperen', 3995, 'Opvouwbare kampeerstoel met armleuningen en bekerhouder.', '#35607a'),
  make('pannenset-bivak', 'Pannenset Bivak', 'Kamperen', 4795, 'Driedelige pannenset van aluminium met afneembare handgreep.', '#7d7d7d'),
  make('fles-bron', 'Fles Bron', 'Kamperen', 1795, 'Geïsoleerde drinkfles van roestvrij staal, 750 ml.', '#3b8ea5'),
  make('kookstel-vlam', 'Kookstel Vlam', 'Kamperen', 5495, 'Compact gaskookstel met windscherm.', '#9a5b2a'),
  make('jas-polder', 'Jas Polder', 'Jassen', 11995, 'Waterafstotende jas voor fietstochten langs de dijk en dagen in de wind.', '#6b7f3a', true),
  make('jas-rots', 'Jas Rots', 'Jassen', 21900, 'Volledig waterdichte jas voor bergtochten, met ventilatieritsen onder de armen.', '#b5382f', true),
  make('jas-nevel', 'Jas Nevel', 'Jassen', 15995, 'Lichte gewatteerde jas die opgerold in je rugzak past.', '#6f7d8c', true),
  make('jas-berg', 'Jas Berg', 'Jassen', 18995, 'Warme winterjas met isolatie en een capuchon met trekkoord.', '#2c4a6b', true),
  make('jas-zeil', 'Jas Zeil', 'Jassen', 9495, 'Dunne winddichte jas voor aan het water.', '#2e8b8b', true),
  make('trui-veen', 'Trui Veen', 'Truien en shirts', 6995, 'Zachte wollen trui met een ruime pasvorm en geribde boorden.', '#6b4e3a', true),
  make('trui-golf', 'Trui Golf', 'Truien en shirts', 7495, 'Fleecetrui met opstaande kraag voor koele avonden aan zee.', '#3a6b8a', true),
  make('shirt-heuvel', 'Shirt Heuvel', 'Truien en shirts', 2795, 'Wandelshirt met lange mouwen van merinowol en polyester.', '#8a6b3a', true),
  make('shirt-bos', 'Shirt Bos', 'Truien en shirts', 3295, 'Luchtig katoenen shirt met knoopsluiting bij de hals.', '#4e7a4a', true),
  make('pet-zon', 'Pet Zon', 'Accessoires', 1795, 'Lichte pet met een uv-werend materiaal en een verstelbare band.', '#c9a43a'),
  make('sjaal-noord', 'Sjaal Noord', 'Accessoires', 2995, 'Lange warme sjaal van lamswol met franje.', '#8a3a4e'),
  make('riem-wandel', 'Riem Wandel', 'Accessoires', 1895, 'Verstelbare riem van geweven nylon met een metalen gesp.', '#4a4a3a'),
  make('kompas-richting', 'Kompas Richting', 'Accessoires', 1695, 'Kompas met draaibare ring en een vloeistofgedempte naald.', '#a34a2f'),
  make('hoofdlamp-straal', 'Hoofdlamp Straal', 'Accessoires', 3995, 'Oplaadbare hoofdlamp met drie standen en rood licht.', '#2f4a8a'),
  make('rugzak-dag', 'Rugzak Dag', 'Accessoires', 7995, 'Rugzak van 22 liter voor dagtochten, met regenhoes.', '#3a7a5a'),
  make('zonnebril-zeewind', 'Zonnebril Zeewind', 'Accessoires', 4495, 'Zonnebril met gepolariseerde glazen en een veerkrachtig montuur.', '#2a2a2a'),
  make('bandana-kust', 'Bandana Kust', 'Accessoires', 995, 'Zachte katoenen bandana die je op veel manieren kunt dragen.', '#c24a4a'),
  make('hangmat-boom', 'Hangmat Boom', 'Kamperen', 3995, 'Lichte hangmat voor één persoon, met boomvriendelijke banden.', '#d9803a'),
  make('pan-braad', 'Pan Braad', 'Kamperen', 2995, 'Koekenpan met antiaanleglaag en een opklapbare steel.', '#555555'),
  make('tafel-vouw', 'Tafel Vouw', 'Kamperen', 5995, 'Opvouwbare kampeertafel van aluminium met een draagtas.', '#3a7a9a'),
];

const LIMITED: Record<string, number> = { 'lamp-lichtpunt': 3, 'matje-veld': 2 };

export function initialStock(): Record<string, number> {
  const stock: Record<string, number> = {};
  for (const p of products) {
    for (const s of p.sizes ?? [undefined]) stock[variantKey(p.id, s)] = LIMITED[p.id] ?? 150;
  }
  return stock;
}
