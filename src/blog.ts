export type BlogPart = { kind: 'text'; text: string } | { kind: 'product'; productId: string; text: string } | { kind: 'break' };

export interface BlogPost { id: string; title: string; intro: string; body: BlogPart[] }

const t = (text: string): BlogPart => ({ kind: 'text', text });
const p = (productId: string, text: string): BlogPart => ({ kind: 'product', productId, text });
const br: BlogPart = { kind: 'break' };

export const posts: BlogPost[] = [
  {
    id: 'blog-1',
    title: 'Kamperen aan de Oostveense plassen',
    intro: 'Een grasveld voor je tent en een steiger om vanaf te springen. Veel meer heb je aan de Oostveense plassen niet nodig. Maar een paar dingen mag je echt niet vergeten.',
    body: [
      t('Aan de Oostveense plassen ligt een klein grasveld, net groot genoeg voor een handvol tenten. Aan de rand van het water staat een houten zwemsteiger. ’s Ochtends is het er stil. Je hoort de eenden en af en toe een plons van iemand die al vroeg het water in gaat.'),
      br,
      t('Zo’n plek vraagt om goede spullen. Niet veel, wel de juiste. Dit is ons lijstje.'),
      br,
      t('Om te beginnen een dak boven je hoofd. '), p('tent-horizon', 'Tent Horizon'), t(' staat zo, dus je ligt eerder in het water dan je buren. Dankzij de twee ingangen hoef je ’s nachts niet over je reisgenoot heen te klimmen.'),
      br,
      t('Het gras is zacht, maar na een nacht voel je toch elk bobbeltje. Leg daarom '), p('matje-veld', 'Matje Veld'), t(' onder je '), p('slaapzak-noorderlicht', 'Slaapzak Noorderlicht'), t('. Zo slaap je warm, ook als het na een zonnige dag flink afkoelt.'),
      br,
      t('Na het zwemmen wil je iets warms. Zet water op met '), p('kookstel-vlam', 'Kookstel Vlam'), t('. Het windscherm komt goed van pas, want aan het water waait het vaak een beetje. Schenk de thee in '), p('mok-kampvuur', 'Mok Kampvuur'), t('. Die kan tegen een stootje, en op een volle steiger is dat geen overbodige luxe.'),
      br,
      t('Als de zon zakt, wordt het aan het water snel fris. Trek dan '), p('jas-zeil', 'Jas Zeil'), t(' aan. Hij is dun en houdt de wind tegen. Precies wat je nodig hebt op de steiger.'),
      br,
      t('Op het grasveld wil je ook gewoon zitten. Vanuit '), p('stoel-rustpunt', 'Stoel Rustpunt'), t(' kijk je zo over het water. In de bekerhouder past je thee. Of iets anders, dat laten we aan jou over.'),
      br,
      t('Als het donker wordt, hang je '), p('lamp-lichtpunt', 'Lamp Lichtpunt'), t(' in de tent. Of je zet hem op tafel voor nog een potje kaarten.'),
      br,
      t('En dan de sokken. Die vergeet iedereen. Na een dag op blote voeten over het natte gras ben je blij met een droog paar '), p('sokken-pad', 'Sokken Pad'), t('. Neem er gerust meer mee dan je denkt nodig te hebben.'),
      br,
      t('Alles ingepakt? Dan blijft er nog één ding over: als eerste van de steiger springen.'),
    ],
  },
];
