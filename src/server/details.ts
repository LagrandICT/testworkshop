import type { ProductDetails } from './types.ts';

export const DETAILS: Record<string, ProductDetails> = {
  'jas-fjord': {
    features: ['Waterdicht en ademend', 'Afgeplakte naden', 'Verstelbare capuchon', 'Twee borstzakken met rits'],
    specs: { material: 'Drielaags polyester met waterdicht membraan', weight: '480 g (maat M)' },
    labels: [],
    reviews: [
      { name: 'Sanne V.', rating: 5, text: 'Een hele dag in de regen gelopen en droog gebleven. De capuchon blijft goed zitten.' },
      { name: 'Joris B.', rating: 4, text: 'Goede jas voor de herfst. Onder een dikke trui wordt hij wel wat warm.' },
    ],
  },
  'jas-storm': {
    features: ['Winddicht en waterafstotend', 'Rekbaar materiaal dat meebeweegt', 'Hoge kraag', 'Twee steekzakken met rits'],
    specs: { material: 'Polyester met elastaan en een winddicht membraan', weight: '560 g (maat M)' },
    labels: ['populair'],
    reviews: [
      { name: 'Noor H.', rating: 5, text: 'Op het strand in de wind merk je echt verschil met mijn oude jas.' },
      { name: 'Pieter K.', rating: 4, text: 'Prettig zacht materiaal en de kraag houdt de wind uit je nek.' },
    ],
  },
  'jas-bries': {
    features: ['Waterdicht', 'Past opgevouwen in de eigen zak', 'Capuchon met elastische rand', 'Licht van gewicht'],
    specs: { material: 'Nylon met waterdichte coating', weight: '290 g (maat M)' },
    labels: ['nieuw'],
    reviews: [
      { name: 'Lotte D.', rating: 4, text: 'Zit altijd in mijn rugzak, je merkt hem bijna niet.' },
      { name: 'Ruben M.', rating: 3, text: 'Doet wat hij moet doen, maar bij flink doorlopen word je er een beetje warm in.' },
    ],
  },
  'trui-heide': {
    features: ['Warme merinowol', 'Ronde hals', 'Kabelpatroon op de voorkant', 'Geribde boorden'],
    specs: { material: '100% merinowol', weight: '520 g (maat M)' },
    labels: ['populair'],
    reviews: [
      { name: 'Iris L.', rating: 5, text: 'Heerlijk warm bij het kampvuur en hij kriebelt niet.' },
      { name: 'Daan W.', rating: 4, text: 'Mooie kleur en goed afgewerkt. Was hem wel op het wolprogramma.' },
    ],
  },
  'shirt-duin': {
    features: ['Korte mouwen', 'Droogt snel', 'Ademend materiaal', 'V-hals'],
    specs: { material: 'Gerecycled polyester', weight: '140 g (maat M)' },
    labels: [],
    reviews: [
      { name: 'Bram S.', rating: 5, text: 'Licht en na een regenbui binnen een uur weer droog.' },
      { name: 'Eva T.', rating: 4, text: 'Draagt prettig op warme wandeldagen.' },
    ],
  },
  'trui-mist': {
    features: ['Rits aan de hals', 'Zachte fleece', 'Opstaande kraag', 'Borstzak met rits'],
    specs: { material: 'Polyester fleece', weight: '340 g (maat M)' },
    labels: [],
    reviews: [
      { name: 'Femke R.', rating: 4, text: 'Zacht en warm. De rits loopt soepel.' },
      { name: 'Thijs O.', rating: 5, text: 'Mijn vaste trui voor koele ochtenden op de camping.' },
    ],
  },
  'shirt-strand': {
    features: ['Luchtig katoen', 'Ronde hals', 'Borstzakje', 'Korte mouwen'],
    specs: { material: '100% katoen', weight: '170 g (maat M)' },
    labels: ['nieuw'],
    reviews: [
      { name: 'Yara E.', rating: 4, text: 'Lekker luchtig shirt voor op de camping.' },
      { name: 'Kees N.', rating: 4, text: 'Fijn katoen, ook na een paar keer wassen nog mooi.' },
    ],
  },
  'muts-ijs': {
    features: ['Gebreide buitenkant', 'Zachte fleecevoering', 'Omgeslagen rand', 'Pompon'],
    specs: { material: 'Acryl, voering van polyester fleece', weight: '80 g' },
    labels: ['nieuw'],
    reviews: [
      { name: 'Wouter G.', rating: 5, text: 'Warm en de voering is heel zacht.' },
      { name: 'Lisa P.', rating: 4, text: 'Mooie muts, de pompon is wel groot.' },
    ],
  },
  'sokken-pad': {
    features: ['Versterkte hiel en teen', 'Wol voor warme voeten', 'Platte teennaad'],
    specs: { material: 'Merinowol met nylon en elastaan', weight: '70 g per paar' },
    labels: ['populair'],
    reviews: [
      { name: 'Sem J.', rating: 5, text: 'Na een week wandelen nog geen blaar gehad.' },
      { name: 'Ilse Z.', rating: 4, text: 'Fijne sokken, de hiel blijft goed op zijn plek.' },
    ],
  },
  'handschoenen-vorst': {
    features: ['Grip op de handpalm', 'Warme voering', 'Gebreide boord'],
    specs: { material: 'Polyester met siliconen grip', weight: '110 g per paar' },
    labels: [],
    reviews: [
      { name: 'Mehmet A.', rating: 4, text: 'Warm en je houdt goed grip op je wandelstokken.' },
      { name: 'Fatma Y.', rating: 3, text: 'Lekker warm, maar met handschoenen aan een rits openen blijft lastig.' },
    ],
  },
  'buff-wind': {
    features: ['Naadloos', 'Te dragen als nekwarmer, muts of haarband', 'Droogt snel'],
    specs: { material: 'Naadloos polyester', weight: '40 g' },
    labels: [],
    reviews: [
      { name: 'Ruben M.', rating: 5, text: 'Ik draag hem als nekwarmer en als muts. Erg handig.' },
      { name: 'Noor H.', rating: 4, text: 'Prettig dun materiaal dat snel droogt.' },
    ],
  },
  'tent-horizon': {
    features: ['Voor twee personen', 'Twee ingangen', 'Snel op te zetten', 'Met haringen en scheerlijnen'],
    specs: { material: 'Polyester tentdoek met aluminium stokken', weight: '2,4 kg' },
    labels: ['populair'],
    reviews: [
      { name: 'Pieter K.', rating: 5, text: 'In een kwartier opgezet, ook de eerste keer.' },
      { name: 'Lotte D.', rating: 4, text: 'Twee ingangen is fijn: niemand hoeft over de ander heen te klimmen.' },
      { name: 'Bram S.', rating: 5, text: 'Bleef droog tijdens een flinke onweersbui.' },
    ],
  },
  'slaapzak-noorderlicht': {
    features: ['Mummymodel met capuchon', 'Comfortabel tot -5 °C', 'Voor drie seizoenen', 'Rits over de volle lengte'],
    specs: { material: 'Nylon met synthetische vulling', weight: '1,3 kg' },
    labels: [],
    reviews: [
      { name: 'Iris L.', rating: 5, text: 'Lekker warm geslapen tijdens een nacht met vorst.' },
      { name: 'Daan W.', rating: 4, text: 'Warm en ruim genoeg, maar het oprollen kost even moeite.' },
    ],
  },
  'mok-kampvuur': {
    features: ['Emaille op staal', 'Inhoud 350 ml', 'Kan tegen een stootje', 'Licht van gewicht'],
    specs: { material: 'Geëmailleerd staal', weight: '200 g' },
    labels: ['populair'],
    reviews: [
      { name: 'Eva T.', rating: 5, text: 'Al een paar keer gevallen en nog steeds heel.' },
      { name: 'Thijs O.', rating: 4, text: 'Mooie mok. Het oor wordt wel warm met hete thee.' },
      { name: 'Kees N.', rating: 5, text: 'Koffie bij zonsopgang smaakt hier gewoon beter uit.' },
    ],
  },
  'lamp-lichtpunt': {
    features: ['Oplaadbaar via usb', 'Drie lichtstanden', 'Hengsel om op te hangen'],
    specs: { material: 'Kunststof met ledverlichting', weight: '180 g' },
    labels: ['nieuw'],
    reviews: [
      { name: 'Femke R.', rating: 5, text: 'Gaat drie avonden mee zonder opladen.' },
      { name: 'Wouter G.', rating: 4, text: 'Fijn licht in de tent, niet te fel op de laagste stand.' },
    ],
  },
  'matje-veld': {
    features: ['Zelfopblazend', 'Drie centimeter dik', 'Rolt compact op', 'Met opbergzak'],
    specs: { material: 'Polyester met schuimvulling', weight: '950 g' },
    labels: [],
    reviews: [
      { name: 'Yara E.', rating: 4, text: 'Blaast zichzelf bijna helemaal op. Met twee keer blazen is hij stevig genoeg.' },
      { name: 'Sem J.', rating: 5, text: 'Ik voel geen steentjes meer onder me.' },
    ],
  },
  'stoel-rustpunt': {
    features: ['Opvouwbaar', 'Armleuningen', 'Bekerhouder', 'Met draagtas'],
    specs: { material: 'Polyester zitting met stalen frame', weight: '2,1 kg' },
    labels: [],
    reviews: [
      { name: 'Mehmet A.', rating: 5, text: 'Zit beter dan mijn tuinstoel thuis.' },
      { name: 'Ilse Z.', rating: 4, text: 'Stevig, en de bekerhouder is handiger dan gedacht.' },
    ],
  },
  'pannenset-bivak': {
    features: ['Kookpot, koekenpan en deksel', 'Afneembare handgreep', 'Past in elkaar'],
    specs: { material: 'Aluminium', weight: '520 g' },
    labels: [],
    reviews: [
      { name: 'Lisa P.', rating: 4, text: 'Alles past in elkaar en neemt weinig ruimte in.' },
      { name: 'Joris B.', rating: 4, text: 'Licht, en de handgreep klikt stevig vast.' },
    ],
  },
  'fles-bron': {
    features: ['Dubbelwandig en geïsoleerd', 'Inhoud 750 ml', 'Lekvrije dop met lus'],
    specs: { material: 'Roestvrij staal', weight: '380 g' },
    labels: ['nieuw'],
    reviews: [
      { name: 'Fatma Y.', rating: 5, text: 'Mijn thee is aan het eind van de dag nog warm.' },
      { name: 'Sanne V.', rating: 4, text: 'Lekt niet, ook niet in mijn tas. Wel wat zwaar als hij vol is.' },
    ],
  },
  'kookstel-vlam': {
    features: ['Voor gasbussen met schroefdraad', 'Windscherm', 'Klein op te bergen'],
    specs: { material: 'Roestvrij staal en aluminium', weight: '310 g zonder gasbus' },
    labels: [],
    reviews: [
      { name: 'Ruben M.', rating: 5, text: 'Het water kookt snel, ook met wind dankzij het scherm.' },
      { name: 'Noor H.', rating: 4, text: 'Klein en makkelijk aan te steken.' },
    ],
  },
  'jas-polder': {
    features: ['Waterafstotend en ademend', 'Binnenzak met rits', 'Elastische manchetten', 'Twee grote opgestikte zakken'],
    specs: { material: 'Katoen-polyestermengsel met waterafstotende coating', weight: '620 g (maat M)' },
    labels: ['populair'],
    reviews: [
      { name: 'Mara J.', rating: 4, text: 'Mooie jas voor de fietstocht langs de dijk. De zakken zijn lekker diep.' },
      { name: 'Thijs O.', rating: 5, text: 'Zit ruim en blijft toch netjes in model.' },
    ],
  },
  'jas-rots': {
    features: ['Drielaags en volledig waterdicht', 'Verstelbare capuchon met klep', 'Ventilatieritsen onder de armen', 'Afgeplakte naden'],
    specs: { material: 'Drielaags nylon met waterdicht membraan', weight: '710 g (maat M)' },
    labels: ['nieuw', 'populair'],
    reviews: [
      { name: 'Kees P.', rating: 5, text: 'Tijdens een bergtocht in de stortregen bleef alles droog. De ventilatieritsen werken goed.' },
      { name: 'Anouk G.', rating: 4, text: 'Stevig materiaal, maar hij ritselt wel behoorlijk.' },
    ],
  },
  'jas-nevel': {
    features: ['Gewatteerd en licht', 'Hoge opstaande kraag', 'Twee steekzakken met rits', 'Past opgerold in de rugzak'],
    specs: { material: 'Gerecycled polyester met synthetische vulling', weight: '430 g (maat M)' },
    labels: ['nieuw'],
    reviews: [
      { name: 'Lisa W.', rating: 4, text: 'Warm genoeg voor een koude ochtend en dun genoeg om onder een regenjas te dragen.' },
      { name: 'Stijn V.', rating: 4, text: 'Zit prettig en de kraag houdt de kou uit je nek.' },
    ],
  },
  'jas-berg': {
    features: ['Warme synthetische isolatie', 'Capuchon met trekkoord', 'Zakken met voering van fleece', 'Gewatteerd in horizontale banen'],
    specs: { material: 'Nylon met polyester vulling', weight: '780 g (maat M)' },
    labels: ['populair'],
    reviews: [
      { name: 'Hans B.', rating: 5, text: 'Op een winterse wandeling bleef ik de hele dag warm.' },
      { name: 'Yara S.', rating: 4, text: 'Een tikje zwaar, maar de capuchon zit heerlijk.' },
    ],
  },
  'jas-zeil': {
    features: ['Winddicht', 'Elastische zoom', 'Zakken met rits', 'Ritssluiting tot aan de kin'],
    specs: { material: 'Dun nylon met winddichte coating', weight: '240 g (maat M)' },
    labels: [],
    reviews: [
      { name: 'Ellen D.', rating: 4, text: 'Handig voor aan het water, vouwt klein op.' },
      { name: 'Marco T.', rating: 3, text: 'Houdt de wind tegen, maar echt waterdicht is hij niet.' },
    ],
  },
  'trui-veen': {
    features: ['Zachte wol met stretch', 'Geribde boorden', 'Ronde hals', 'Valt iets ruim'],
    specs: { material: 'Wolmengsel met elastaan', weight: '480 g (maat M)' },
    labels: ['nieuw'],
    reviews: [
      { name: 'Sophie A.', rating: 5, text: 'Prettig zacht op de huid en hij blijft mooi na het wassen.' },
      { name: 'Ruud N.', rating: 4, text: 'Mooie kleur, de mouwen zijn lekker lang.' },
    ],
  },
  'trui-golf': {
    features: ['Opstaande kraag', 'Zachte binnenkant', 'Geribde boorden', 'Borstzak met rits'],
    specs: { material: 'Polyester fleece met ribstructuur', weight: '390 g (maat M)' },
    labels: [],
    reviews: [
      { name: 'Karin E.', rating: 4, text: 'Warm en zacht, ideaal voor koude avonden aan zee.' },
      { name: 'Bas L.', rating: 5, text: 'Wordt snel droog en blijft mooi in model.' },
    ],
  },
  'shirt-heuvel': {
    features: ['Lange mouwen', 'Droogt snel', 'Zachte naden', 'Ronde hals'],
    specs: { material: 'Merinowol en polyester', weight: '190 g (maat M)' },
    labels: [],
    reviews: [
      { name: 'Jelle H.', rating: 5, text: 'Ik draag het onder een trui en het ruikt zelfs na drie dagen nog fris.' },
      { name: 'Marit C.', rating: 4, text: 'Dun en prettig. De maat valt normaal.' },
    ],
  },
  'shirt-bos': {
    features: ['Korte mouwen', 'Knoopsluiting bij de hals', 'Ademend katoen', 'Borstzakje'],
    specs: { material: 'Biologisch katoen', weight: '170 g (maat M)' },
    labels: [],
    reviews: [
      { name: 'Tom R.', rating: 4, text: 'Lekker luchtig voor een warme dag op de camping.' },
      { name: 'Hanna F.', rating: 5, text: 'Mooi gesneden en het katoen is lekker zacht.' },
    ],
  },
  'pet-zon': {
    features: ['Verstelbare band achter', 'Uv-werend materiaal', 'Zweetband aan de binnenkant', 'Lichte klep'],
    specs: { material: 'Gerecycled polyester', weight: '60 g' },
    labels: ['nieuw', 'populair'],
    reviews: [
      { name: 'Wim K.', rating: 5, text: 'Zit comfortabel en houdt de zon uit mijn ogen.' },
      { name: 'Aniek M.', rating: 4, text: 'Past goed en is zo weer droog.' },
    ],
  },
  'sjaal-noord': {
    features: ['Zacht en warm', 'Franje aan de uiteinden', 'Lang genoeg om twee keer om te slaan', 'Wasbaar op 30 graden'],
    specs: { material: 'Lamswol en acryl', weight: '230 g' },
    labels: ['populair'],
    reviews: [
      { name: 'Evi Z.', rating: 5, text: 'Mooie sjaal, kriebelt niet en is lekker lang.' },
      { name: 'Gijs R.', rating: 4, text: 'Warm genoeg voor de winter aan de kust.' },
    ],
  },
  'riem-wandel': {
    features: ['Verstelbaar zonder gaatjes', 'Metalen gesp', 'Rekbaar band', 'Past tot taille 120 cm'],
    specs: { material: 'Geweven nylon met metalen gesp', weight: '90 g' },
    labels: [],
    reviews: [
      { name: 'Dirk S.', rating: 4, text: 'Zit comfortabel en schuift niet.' },
      { name: 'Nina P.', rating: 4, text: 'Handige riem, ook onder een jas goed te dragen.' },
    ],
  },
  'kompas-richting': {
    features: ['Draaibare kompasring', 'Vloeistofgedempte naald', 'Liniaal in de rand', 'Met draagkoord'],
    specs: { material: 'Kunststof met glazen kap', weight: '45 g' },
    labels: ['nieuw'],
    reviews: [
      { name: 'Frank J.', rating: 5, text: 'De naald staat snel stil en de ring draait soepel.' },
      { name: 'Mieke B.', rating: 4, text: 'Klein en duidelijk, precies wat ik zocht.' },
    ],
  },
  'hoofdlamp-straal': {
    features: ['Oplaadbaar via usb', 'Drie standen en rood licht', 'Verstelbare hoofdband', 'Waterbestendig'],
    specs: { material: 'Kunststof met siliconen band', weight: '95 g' },
    labels: ['nieuw', 'populair'],
    reviews: [
      { name: 'Rob A.', rating: 5, text: 'Licht genoeg om hem niet te voelen en de accu houdt het uren vol.' },
      { name: 'Saskia D.', rating: 4, text: 'Fijn dat er een rode stand is voor in de tent.' },
    ],
  },
  'rugzak-dag': {
    features: ['Inhoud 22 liter', 'Vak voor een drinkblaas', 'Heupriem met zakje', 'Regenhoes inbegrepen'],
    specs: { material: 'Gerecycled nylon', weight: '780 g' },
    labels: ['populair'],
    reviews: [
      { name: 'Olaf V.', rating: 4, text: 'Genoeg ruimte voor een dagtocht en hij zit prettig op mijn rug.' },
      { name: 'Linda G.', rating: 5, text: 'Goede verdeling van het gewicht en veel vakken.' },
    ],
  },
  'zonnebril-zeewind': {
    features: ['Gepolariseerde glazen', 'Uv-bescherming categorie 3', 'Veerkrachtig montuur', 'Met hoesje'],
    specs: { material: 'Kunststof montuur met gepolariseerd glas', weight: '28 g' },
    labels: ['nieuw'],
    reviews: [
      { name: 'Roos T.', rating: 5, text: 'Scherp zicht op het water, zonder gedoe met reflecties.' },
      { name: 'Peter H.', rating: 4, text: 'Zit stevig op mijn neus en is licht van gewicht.' },
    ],
  },
  'bandana-kust': {
    features: ['Zacht katoen', 'Driehoekige vorm', 'Veelzijdig te dragen', 'Wasbaar op 40 graden'],
    specs: { material: 'Biologisch katoen', weight: '40 g' },
    labels: [],
    reviews: [
      { name: 'Merel C.', rating: 4, text: 'Gebruik hem als haarband en als nekdoek.' },
      { name: 'Joost E.', rating: 5, text: 'Dun en zacht, precies wat ik zocht voor warme dagen.' },
    ],
  },
  'hangmat-boom': {
    features: ['Voor een persoon', 'Met boomvriendelijke banden', 'Draagvermogen 150 kg', 'Opgevouwen in een eigen zak'],
    specs: { material: 'Ripstop nylon met polyester banden', weight: '560 g' },
    labels: ['nieuw', 'populair'],
    reviews: [
      { name: 'Nick F.', rating: 5, text: 'Binnen vijf minuten opgehangen en de banden beschadigen de boom niet.' },
      { name: 'Bo K.', rating: 4, text: 'Heerlijk om in te liggen, de zak is wel klein om weer in te krijgen.' },
    ],
  },
  'pan-braad': {
    features: ['Antiaanleg laag', 'Opklapbare steel', 'Geschikt voor gas en vuur', 'Diameter 24 cm'],
    specs: { material: 'Aluminium met antiaanleglaag', weight: '420 g' },
    labels: ['populair'],
    reviews: [
      { name: 'Vera L.', rating: 4, text: 'Bakt gelijkmatig en de steel klapt stevig op.' },
      { name: 'Henk Z.', rating: 4, text: 'Alles laat makkelijk los, ook na een weekend kamperen.' },
    ],
  },
  'tafel-vouw': {
    features: ['Opvouwbaar tot een compact pakket', 'Stabiele poten', 'Draagvermogen 30 kg', 'Met draagtas'],
    specs: { material: 'Aluminium frame met kunststof blad', weight: '2,1 kg' },
    labels: ['nieuw'],
    reviews: [
      { name: 'Gerda N.', rating: 5, text: 'Staat stevig op gras en past precies in de kofferbak.' },
      { name: 'Arjan P.', rating: 4, text: 'Handig formaat voor twee personen, het blad is makkelijk schoon te maken.' },
    ],
  },
};
