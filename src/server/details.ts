import type { ProductDetails } from './types.ts';

export const DETAILS: Record<string, ProductDetails> = {
  'jas-fjord': {
    features: ['Waterdicht en ademend', 'Afgeplakte naden', 'Verstelbare capuchon', 'Twee borstzakken met rits'],
    specs: { material: 'Drielaags polyester met waterdicht membraan', weight: '480 g (maat M)' },
    reviews: [
      { name: 'Sanne V.', rating: 5, text: 'Een hele dag in de regen gelopen en droog gebleven. De capuchon blijft goed zitten.' },
      { name: 'Joris B.', rating: 4, text: 'Goede jas voor de herfst. Onder een dikke trui wordt hij wel wat warm.' },
    ],
  },
  'jas-storm': {
    features: ['Winddicht en waterafstotend', 'Rekbaar materiaal dat meebeweegt', 'Hoge kraag', 'Twee steekzakken met rits'],
    specs: { material: 'Polyester met elastaan en een winddicht membraan', weight: '560 g (maat M)' },
    reviews: [
      { name: 'Noor H.', rating: 5, text: 'Op het strand in de wind merk je echt verschil met mijn oude jas.' },
      { name: 'Pieter K.', rating: 4, text: 'Prettig zacht materiaal en de kraag houdt de wind uit je nek.' },
    ],
  },
  'jas-bries': {
    features: ['Waterdicht', 'Past opgevouwen in de eigen zak', 'Capuchon met elastische rand', 'Licht van gewicht'],
    specs: { material: 'Nylon met waterdichte coating', weight: '290 g (maat M)' },
    badge: 'new',
    reviews: [
      { name: 'Lotte D.', rating: 4, text: 'Zit altijd in mijn rugzak, je merkt hem bijna niet.' },
      { name: 'Ruben M.', rating: 3, text: 'Doet wat hij moet doen, maar bij flink doorlopen word je er een beetje warm in.' },
    ],
  },
  'trui-heide': {
    features: ['Warme merinowol', 'Ronde hals', 'Kabelpatroon op de voorkant', 'Geribde boorden'],
    specs: { material: '100% merinowol', weight: '520 g (maat M)' },
    badge: 'popular',
    reviews: [
      { name: 'Iris L.', rating: 5, text: 'Heerlijk warm bij het kampvuur en hij kriebelt niet.' },
      { name: 'Daan W.', rating: 4, text: 'Mooie kleur en goed afgewerkt. Was hem wel op het wolprogramma.' },
    ],
  },
  'shirt-duin': {
    features: ['Korte mouwen', 'Droogt snel', 'Ademend materiaal', 'V-hals'],
    specs: { material: 'Gerecycled polyester', weight: '140 g (maat M)' },
    reviews: [
      { name: 'Bram S.', rating: 5, text: 'Licht en na een regenbui binnen een uur weer droog.' },
      { name: 'Eva T.', rating: 4, text: 'Draagt prettig op warme wandeldagen.' },
    ],
  },
  'trui-mist': {
    features: ['Rits aan de hals', 'Zachte fleece', 'Opstaande kraag', 'Borstzak met rits'],
    specs: { material: 'Polyester fleece', weight: '340 g (maat M)' },
    reviews: [
      { name: 'Femke R.', rating: 4, text: 'Zacht en warm. De rits loopt soepel.' },
      { name: 'Thijs O.', rating: 5, text: 'Mijn vaste trui voor koele ochtenden op de camping.' },
    ],
  },
  'shirt-strand': {
    features: ['Luchtig katoen', 'Ronde hals', 'Borstzakje', 'Korte mouwen'],
    specs: { material: '100% katoen', weight: '170 g (maat M)' },
    reviews: [
      { name: 'Yara E.', rating: 4, text: 'Lekker luchtig shirt voor op de camping.' },
      { name: 'Kees N.', rating: 4, text: 'Fijn katoen, ook na een paar keer wassen nog mooi.' },
    ],
  },
  'muts-ijs': {
    features: ['Gebreide buitenkant', 'Zachte fleecevoering', 'Omgeslagen rand', 'Pompon'],
    specs: { material: 'Acryl, voering van polyester fleece', weight: '80 g' },
    reviews: [
      { name: 'Wouter G.', rating: 5, text: 'Warm en de voering is heel zacht.' },
      { name: 'Lisa P.', rating: 4, text: 'Mooie muts, de pompon is wel groot.' },
    ],
  },
  'sokken-pad': {
    features: ['Versterkte hiel en teen', 'Wol voor warme voeten', 'Platte teennaad'],
    specs: { material: 'Merinowol met nylon en elastaan', weight: '70 g per paar' },
    reviews: [
      { name: 'Sem J.', rating: 5, text: 'Na een week wandelen nog geen blaar gehad.' },
      { name: 'Ilse Z.', rating: 4, text: 'Fijne sokken, de hiel blijft goed op zijn plek.' },
    ],
  },
  'handschoenen-vorst': {
    features: ['Grip op de handpalm', 'Warme voering', 'Gebreide boord'],
    specs: { material: 'Polyester met siliconen grip', weight: '110 g per paar' },
    reviews: [
      { name: 'Mehmet A.', rating: 4, text: 'Warm en je houdt goed grip op je wandelstokken.' },
      { name: 'Fatma Y.', rating: 3, text: 'Lekker warm, maar met handschoenen aan een rits openen blijft lastig.' },
    ],
  },
  'buff-wind': {
    features: ['Naadloos', 'Te dragen als nekwarmer, muts of haarband', 'Droogt snel'],
    specs: { material: 'Naadloos polyester', weight: '40 g' },
    reviews: [
      { name: 'Ruben M.', rating: 5, text: 'Ik draag hem als nekwarmer en als muts. Erg handig.' },
      { name: 'Noor H.', rating: 4, text: 'Prettig dun materiaal dat snel droogt.' },
    ],
  },
  'tent-horizon': {
    features: ['Voor twee personen', 'Twee ingangen', 'Snel op te zetten', 'Met haringen en scheerlijnen'],
    specs: { material: 'Polyester tentdoek met aluminium stokken', weight: '2,4 kg' },
    badge: 'popular',
    reviews: [
      { name: 'Pieter K.', rating: 5, text: 'In een kwartier opgezet, ook de eerste keer.' },
      { name: 'Lotte D.', rating: 4, text: 'Twee ingangen is fijn: niemand hoeft over de ander heen te klimmen.' },
      { name: 'Bram S.', rating: 5, text: 'Bleef droog tijdens een flinke onweersbui.' },
    ],
  },
  'slaapzak-noorderlicht': {
    features: ['Mummymodel met capuchon', 'Comfortabel tot -5 °C', 'Voor drie seizoenen', 'Rits over de volle lengte'],
    specs: { material: 'Nylon met synthetische vulling', weight: '1,3 kg' },
    reviews: [
      { name: 'Iris L.', rating: 5, text: 'Lekker warm geslapen tijdens een nacht met vorst.' },
      { name: 'Daan W.', rating: 4, text: 'Warm en ruim genoeg, maar het oprollen kost even moeite.' },
    ],
  },
  'mok-kampvuur': {
    features: ['Emaille op staal', 'Inhoud 350 ml', 'Kan tegen een stootje', 'Licht van gewicht'],
    specs: { material: 'Geëmailleerd staal', weight: '200 g' },
    reviews: [
      { name: 'Eva T.', rating: 5, text: 'Al een paar keer gevallen en nog steeds heel.' },
      { name: 'Thijs O.', rating: 4, text: 'Mooie mok. Het oor wordt wel warm met hete thee.' },
      { name: 'Kees N.', rating: 5, text: 'Koffie bij zonsopgang smaakt hier gewoon beter uit.' },
    ],
  },
  'lamp-lichtpunt': {
    features: ['Oplaadbaar via usb', 'Drie lichtstanden', 'Hengsel om op te hangen'],
    specs: { material: 'Kunststof met ledverlichting', weight: '180 g' },
    reviews: [
      { name: 'Femke R.', rating: 5, text: 'Gaat drie avonden mee zonder opladen.' },
      { name: 'Wouter G.', rating: 4, text: 'Fijn licht in de tent, niet te fel op de laagste stand.' },
    ],
  },
  'matje-veld': {
    features: ['Zelfopblazend', 'Drie centimeter dik', 'Rolt compact op', 'Met opbergzak'],
    specs: { material: 'Polyester met schuimvulling', weight: '950 g' },
    reviews: [
      { name: 'Yara E.', rating: 4, text: 'Blaast zichzelf bijna helemaal op. Met twee keer blazen is hij stevig genoeg.' },
      { name: 'Sem J.', rating: 5, text: 'Ik voel geen steentjes meer onder me.' },
    ],
  },
  'stoel-rustpunt': {
    features: ['Opvouwbaar', 'Armleuningen', 'Bekerhouder', 'Met draagtas'],
    specs: { material: 'Polyester zitting met stalen frame', weight: '2,1 kg' },
    reviews: [
      { name: 'Mehmet A.', rating: 5, text: 'Zit beter dan mijn tuinstoel thuis.' },
      { name: 'Ilse Z.', rating: 4, text: 'Stevig, en de bekerhouder is handiger dan gedacht.' },
    ],
  },
  'pannenset-bivak': {
    features: ['Kookpot, koekenpan en deksel', 'Afneembare handgreep', 'Past in elkaar'],
    specs: { material: 'Aluminium', weight: '520 g' },
    reviews: [
      { name: 'Lisa P.', rating: 4, text: 'Alles past in elkaar en neemt weinig ruimte in.' },
      { name: 'Joris B.', rating: 4, text: 'Licht, en de handgreep klikt stevig vast.' },
    ],
  },
  'fles-bron': {
    features: ['Dubbelwandig en geïsoleerd', 'Inhoud 750 ml', 'Lekvrije dop met lus'],
    specs: { material: 'Roestvrij staal', weight: '380 g' },
    badge: 'new',
    reviews: [
      { name: 'Fatma Y.', rating: 5, text: 'Mijn thee is aan het eind van de dag nog warm.' },
      { name: 'Sanne V.', rating: 4, text: 'Lekt niet, ook niet in mijn tas. Wel wat zwaar als hij vol is.' },
    ],
  },
  'kookstel-vlam': {
    features: ['Voor gasbussen met schroefdraad', 'Windscherm', 'Klein op te bergen'],
    specs: { material: 'Roestvrij staal en aluminium', weight: '310 g zonder gasbus' },
    reviews: [
      { name: 'Ruben M.', rating: 5, text: 'Het water kookt snel, ook met wind dankzij het scherm.' },
      { name: 'Noor H.', rating: 4, text: 'Klein en makkelijk aan te steken.' },
    ],
  },
};
