// A blank line inside a text part starts a new paragraph.
export type BlogPart = { kind: 'text'; text: string } | { kind: 'product'; productId: string; text: string };

export interface BlogPost { id: string; title: string; intro: string; body: BlogPart[] }

const t = (text: string): BlogPart => ({ kind: 'text', text });
const p = (productId: string, text: string): BlogPart => ({ kind: 'product', productId, text });

export const posts: BlogPost[] = [
  {
    id: 'blog-1',
    title: 'Kamperen aan de Oostveense plassen',
    intro: 'Het bij kampeerders beroemde grasveld van de Oostveense plassen is een gewilde locatie. Aan de rand van het water staat de bekende houten zwemsteiger.',
    body: [
      t('’s Ochtends hoor je alleen de eenden, en af en toe een plons van iemand die al vroeg het water in gaat. Heb jij hier een plekje weten te bemachtigen? Dan verdien je de beste spullen om je reis onvergetelijk te maken. Dit is ons lijstje.'),
      t('\n\nOm te beginnen een dak boven je hoofd. '), p('tent-horizon', 'Tent Horizon'), t(' staat zo, dus je ligt eerder in het water dan je buren. En dankzij de twee ingangen hoef je ’s nachts niet over je reisgenoot heen te klimmen.'),
      t('\n\nHet gras is zacht, maar na een nacht voel je toch elk bobbeltje. Leg daarom '), p('matje-veld', 'Matje Veld'), t(' onder je '), p('slaapzak-noorderlicht', 'Slaapzak Noorderlicht'), t('. Zo slaap je warm en comfortabel, ook als het na een zonnige dag flink afkoelt.'),
      t('\n\nNa het zwemmen wil je iets warms. Zet water op met '), p('kookstel-vlam', 'Kookstel Vlam'), t(' en schenk je thee in '), p('mok-kampvuur', 'Mok Kampvuur'), t('. Die kan wel tegen een stootje.'),
      t('\n\nAls de zon zakt, wordt het aan het water snel fris. Trek dan '), p('jas-zeil', 'Jas Zeil'), t(' aan. Hij is licht en dun en houdt de wind tegen.'),
      t('\n\nOp het grasveld wil je ook gewoon zitten. Vanuit '), p('stoel-rustpunt', 'Stoel Rustpunt'), t(' kijk je zo over het water. In de bekerhouder past je thee of je '), p('fles-bron', 'Fles Bron'), t('!'),
      t('\n\nAls het donker wordt, hang je '), p('lamp-lichtpunt', 'Lamp Lichtpunt'), t(' in de tent. En vergeet niet de timer te zetten... dan gaat de lamp vanzelf uit als jij na een geslaagde dag ligt te dromen.'),
      t('\n\nEn na deze prettige nachtrust kun jij fris en uitgerust als eerste van de steiger springen!'),
    ],
  },
];
