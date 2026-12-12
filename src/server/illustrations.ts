const INK = '#2a3226';

const shade = (d: string, o = 0.18): string => `<path d="${d}" fill="#000" fill-opacity="${o}" stroke="none"/>`;
const light = (d: string, o = 0.35): string => `<path d="${d}" fill="#fff" fill-opacity="${o}" stroke="none"/>`;
const line = (d: string, w = 2, extra = ''): string => `<path d="${d}" fill="none" stroke-width="${w}"${extra}/>`;
const fill = (d: string, colour: string): string => `<path d="${d}" fill="${colour}"/>`;
const dots = (points: [number, number][], r: number, colour: string): string =>
  points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${colour}" stroke="none"/>`).join('');

const HOOD = '<path d="M68 46 C62 22 76 10 90 10 C104 10 118 22 112 46 Z"/>' + shade('M78 44 C76 28 82 20 90 20 C98 20 104 28 102 44 Z', 0.4);
const LONG_SLEEVES = '<path d="M60 44 C46 46 40 54 38 68 L28 128 L46 133 L54 84 Z"/><path d="M120 44 C134 46 140 54 142 68 L152 128 L134 133 L126 84 Z"/>';
const JACKET = '<path d="M72 36 L58 44 Q52 48 52 56 L52 146 Q52 152 58 152 L122 152 Q128 152 128 146 L128 56 Q128 48 122 44 L108 36 Q90 44 72 36 Z"/>';
const CUFFS = shade('M30 116 L47 120 L46 133 L28 128 Z') + shade('M150 116 L133 120 L134 133 L152 128 Z');
const TOP = '<path d="M70 38 L56 44 Q50 48 50 56 L50 148 L130 148 L130 56 Q130 48 124 44 L110 38 Q90 50 70 38 Z"/>';
const TEE = '<path d="M70 38 L52 44 L30 66 L44 84 L54 76 L54 148 L126 148 L126 76 L136 84 L150 66 L128 44 L110 38 Q90 52 70 38 Z"/>';
const CREW = shade('M66 40 Q90 58 114 40 L110 38 Q90 50 70 38 Z', 0.3) + line('M66 40 Q90 58 114 40');

function jacket(details: string, hood: boolean): string {
  return (hood ? HOOD : '') + LONG_SLEEVES + CUFFS + JACKET + light('M58 54 Q60 48 66 46 L66 140 L58 140 Z', 0.25) + details;
}

function top(details: string): string {
  return LONG_SLEEVES + CUFFS + TOP + light('M56 56 Q56 50 62 47 L62 140 L56 140 Z', 0.25) + details;
}

function tee(details: string): string {
  return TEE + light('M60 80 L66 76 L66 140 L60 140 Z', 0.25) + details;
}

const ART: Record<string, (c: string) => string> = {
  'jas-fjord': () =>
    jacket(
      line('M90 42 V152', 3) + line('M84 42 V152') + line('M62 74 L78 68') + line('M118 74 L102 68') +
        shade('M52 140 H128 V146 Q128 152 122 152 H58 Q52 152 52 146 Z') + `<circle cx="62" cy="146" r="3.5" fill="${INK}"/><circle cx="118" cy="146" r="3.5" fill="${INK}"/>`,
      true,
    ),
  'jas-storm': (c) =>
    jacket(
      shade('M58 44 L72 36 Q90 44 108 36 L122 44 Q128 48 128 56 L128 64 Q90 74 52 64 L52 56 Q52 48 58 44 Z') +
        fill('M74 38 L73 20 Q90 14 107 20 L106 38 Q90 46 74 38 Z', c) + line('M90 19 V152', 3) + line('M62 104 L68 132') + line('M118 104 L112 132'),
      false,
    ),
  'jas-bries': (c) =>
    jacket(
      line('M90 42 V152', 3) + fill('M96 62 H118 V84 H96 Z', c) + line('M96 68 H118') +
        dots([[84, 60], [84, 82], [84, 104], [84, 126]], 2.5, INK),
      true,
    ) + fill('M126 124 Q126 114 136 114 H154 Q162 114 162 124 V148 Q162 154 154 154 H134 Q126 154 126 148 Z', c) + line('M126 122 H162') + shade('M126 132 H162 V148 Q162 154 154 154 H134 Q126 154 126 148 Z', 0.15),
  'trui-heide': () =>
    top(
      CREW +
        line('M82 54 Q76 64 82 74 Q88 84 82 94 Q76 104 82 114 Q88 124 82 134') + line('M98 54 Q104 64 98 74 Q92 84 98 94 Q104 104 98 114 Q92 124 98 134') +
        shade('M50 136 H130 V148 H50 Z') + line('M58 137 V147 M66 137 V147 M74 137 V147 M82 137 V147 M90 137 V147 M98 137 V147 M106 137 V147 M114 137 V147 M122 137 V147', 1.5),
    ),
  'shirt-duin': () =>
    tee(
      shade('M66 40 L90 72 L114 40 L110 38 L90 64 L70 38 Z', 0.3) + line('M66 40 L90 72 L114 40') + line('M72 40 L54 76 M108 40 L126 76') +
        shade('M54 96 H66 V148 H54 Z M126 96 H114 V148 H126 Z', 0.14) + line('M66 96 V148 M114 96 V148'),
    ),
  'trui-mist': (c) =>
    top(
      fill('M72 38 L71 22 Q90 16 109 22 L108 38 Q90 46 72 38 Z', c) + line('M90 20 V92', 3) + `<rect x="86" y="90" width="8" height="12" rx="2" fill="${INK}"/>` +
        shade('M50 138 H130 V148 H50 Z') + line('M110 62 V84', 2.5),
    ),
  'shirt-strand': () =>
    tee(
      light('M54 70 H126 V78 H54 Z M54 92 H126 V100 H54 Z M54 114 H126 V122 H54 Z M54 136 H126 V144 H54 Z', 0.5) + CREW + line('M100 66 H118 V88 Q109 92 100 88 Z'),
    ),
  'muts-ijs': () =>
    '<path d="M46 118 C46 68 64 50 90 50 C116 50 134 68 134 118 Z"/>' +
    line('M70 56 Q64 84 66 116 M90 50 V116 M110 56 Q116 84 114 116') +
    light('M56 108 C56 78 66 62 78 56 C68 70 64 88 64 108 Z', 0.3) +
    '<rect x="40" y="106" width="100" height="34" rx="10"/>' +
    shade('M40 126 H140 V130 Q140 140 130 140 H50 Q40 140 40 130 Z') +
    line('M52 110 V136 M62 110 V136 M72 110 V136 M82 110 V136 M92 110 V136 M102 110 V136 M112 110 V136 M122 110 V136 M132 110 V136', 1.5) +
    '<circle cx="90" cy="38" r="15"/>' + light('M80 34 Q84 26 92 26 Q86 30 84 38 Z', 0.45),
  'sokken-pad': () => {
    const sock = 'M62 28 L94 28 L94 98 Q94 106 102 108 L134 118 Q148 123 145 137 Q141 151 126 148 L78 138 Q62 134 62 116 Z';
    const parts =
      `<path d="${sock}"/>` + shade('M62 28 H94 V44 H62 Z', 0.12) + line('M68 30 V42 M74 30 V42 M80 30 V42 M86 30 V42', 1.5) +
      shade('M62 110 Q62 134 78 138 L84 139 Q74 124 82 106 L62 104 Z', 0.28) + shade('M128 118 L134 118 Q148 123 145 137 Q141 151 126 148 Q136 134 128 118 Z', 0.28);
    return `<g transform="translate(-24 -10)">${parts}${shade(sock, 0.12)}</g>${parts}`;
  },
  'handschoenen-vorst': () =>
    '<rect x="60" y="28" width="14" height="56" rx="7"/><rect x="74" y="20" width="14" height="62" rx="7"/><rect x="88" y="22" width="14" height="60" rx="7"/><rect x="102" y="32" width="13" height="52" rx="6.5"/>' +
    '<path d="M62 70 L60 120 Q60 128 68 128 L108 128 Q116 128 116 120 L115 70 Z"/>' +
    '<path d="M64 96 L40 74 Q32 68 38 60 Q44 54 52 60 L72 82 Z"/>' +
    '<rect x="56" y="122" width="64" height="26" rx="6"/>' + line('M64 126 V144 M72 126 V144 M80 126 V144 M88 126 V144 M96 126 V144 M104 126 V144 M112 126 V144', 1.5) +
    dots([[78, 92], [90, 92], [102, 92], [72, 104], [84, 104], [96, 104], [108, 104], [78, 116], [90, 116], [102, 116]], 2.6, '#c8d0c4') +
    light('M63 36 Q63 30 67 30 L67 76 L63 76 Z', 0.3),
  'buff-wind': () =>
    '<path d="M28 160 Q32 128 66 120 L114 120 Q148 128 152 160 Z" fill="#cfd6cc"/><ellipse cx="90" cy="62" rx="27" ry="33" fill="#cfd6cc"/>' +
    light('M70 46 Q74 34 86 31 Q76 40 74 52 Z', 0.6) +
    '<path d="M60 84 Q90 94 120 84 Q124 108 128 134 Q90 146 52 134 Q56 108 60 84 Z"/>' +
    shade('M60 84 Q90 94 120 84 L121 92 Q90 102 59 92 Z', 0.25) +
    light('M56 108 Q73 100 90 108 T124 108 L125 116 Q107 108 90 116 T55 116 Z', 0.45) +
    line('M70 96 Q72 112 68 136 M110 96 Q108 112 112 136', 1.5),
  'tent-horizon': () =>
    '<ellipse cx="90" cy="144" rx="80" ry="12" fill="#c9d8c2" stroke="none"/>' +
    '<path d="M24 142 Q46 54 90 44 Q134 54 156 142 Z"/>' +
    shade('M90 44 Q134 54 156 142 L118 142 Q114 82 90 44 Z', 0.18) + line('M90 44 Q66 82 62 142 M90 44 Q114 82 118 142') +
    '<path d="M68 142 Q74 96 90 82 Q106 96 112 142 Z" fill="#3b2f22"/>' +
    light('M90 82 Q82 104 82 142 L76 142 Q78 104 90 82 Z', 0.35) + line('M39 96 L12 146 M141 96 L168 146', 1.5) + line('M12 146 L9 139 M168 146 L171 139', 3),
  'slaapzak-noorderlicht': () =>
    '<path d="M90 20 C124 20 134 44 130 72 L122 142 Q120 158 90 158 Q60 158 58 142 L50 72 C46 44 56 20 90 20 Z"/>' +
    '<ellipse cx="90" cy="52" rx="22" ry="17" fill="#3b2f22"/>' + light('M90 37 C104 37 110 46 110 52 C102 42 78 42 70 52 C70 46 76 37 90 37 Z', 0.4) +
    line('M54 92 Q90 102 128 92 M56 114 Q90 124 126 114 M58 136 Q90 146 123 136') +
    line('M112 66 L104 154', 2.5) + `<rect x="106" y="62" width="10" height="7" rx="2" fill="${INK}"/>` +
    shade('M130 72 L122 142 Q120 158 104 157 L112 72 Z', 0.15),
  'mok-kampvuur': (c) =>
    `<path d="M114 76 C146 74 146 126 114 124 L114 112 C130 112 130 88 114 88 Z" fill="${c}"/>` +
    '<path d="M50 62 L50 136 Q50 148 62 148 L102 148 Q114 148 114 136 L114 62 Z"/>' +
    `<ellipse cx="82" cy="62" rx="32" ry="9" fill="#f4f1ea"/>` + shade('M56 63 Q82 74 108 63 Q82 56 56 63 Z', 0.35) +
    light('M58 74 Q58 70 62 70 L62 138 Q58 138 58 134 Z', 0.4) + shade('M96 70 L114 66 L114 136 Q114 148 102 148 L96 148 Z', 0.12) +
    dots([[72, 96], [88, 118], [100, 90], [68, 128], [92, 80]], 1.6, '#fff') +
    line('M70 46 Q64 38 70 30 Q76 22 70 14 M84 46 Q78 38 84 30 Q90 22 84 14 M98 46 Q92 38 98 30', 2, ' stroke-opacity=".45"'),
  'lamp-lichtpunt': (c) =>
    line('M66 40 Q66 14 90 14 Q114 14 114 40', 4) +
    `<path d="M60 40 H120 L112 56 H68 Z" fill="${c}"/>` +
    '<rect x="70" y="56" width="40" height="64" rx="6" fill="#fff3c4"/>' +
    '<circle cx="90" cy="86" r="12" fill="#ffe27a" stroke="none"/><circle cx="90" cy="86" r="5" fill="#fff" stroke="none"/>' +
    line('M78 56 V120 M102 56 V120', 1.5) +
    `<path d="M64 120 H116 L120 146 Q120 152 114 152 H66 Q60 152 60 146 Z" fill="${c}"/>` + shade('M60 140 H120 V146 Q120 152 114 152 H66 Q60 152 60 146 Z', 0.2) +
    `<rect x="84" y="128" width="12" height="8" rx="2" fill="${INK}"/>` +
    line('M50 86 H38 M130 86 H142 M56 62 L46 54 M124 62 L134 54 M56 110 L46 118 M124 110 L134 118', 2.5, ' stroke="#e0a91a"'),
  'matje-veld': () =>
    '<g transform="translate(4 -14)">' +
    '<path d="M66 112 L150 104 Q158 104 160 112 L166 132 Q166 138 160 138 L66 146 Z"/>' +
    shade('M66 140 L166 132 Q166 138 160 138 L66 146 Z', 0.3) +
    line('M82 112 L88 144 M100 110 L106 142 M118 108 L124 140 M136 106 L142 138') +
    '<rect x="156" y="120" width="10" height="8" rx="2" fill="#2a3226"/>' +
    '<circle cx="58" cy="118" r="30"/>' + '<path d="M58 118 m-4 0 a4 4 0 1 1 8 0 a10 10 0 1 1 -20 0 a16 16 0 1 1 32 0 a22 22 0 1 1 -44 0" fill="none" stroke-width="2"/>' +
    light('M36 104 Q44 92 56 90 Q46 96 40 108 Z', 0.4) + '</g>',
  'stoel-rustpunt': (c) =>
    line('M52 112 L44 156 M128 112 L136 156 M52 118 L130 156 M128 118 L50 156', 4, ' stroke="#5b6159"') +
    '<path d="M60 30 L120 30 L116 100 L64 100 Z"/>' + shade('M60 30 L120 30 L119 46 L61 46 Z', 0.2) +
    '<path d="M50 98 L130 98 L136 118 L44 118 Z"/>' + shade('M44 112 H136 L136 118 H44 Z', 0.2) +
    `<rect x="36" y="80" width="30" height="9" rx="4.5" fill="${c}"/><rect x="114" y="80" width="30" height="9" rx="4.5" fill="${c}"/>` +
    line('M42 89 L48 112 M138 89 L132 112', 3, ' stroke="#5b6159"') +
    '<path d="M134 89 H152 L150 108 Q150 112 146 112 H140 Q136 112 136 108 Z"/>' + line('M138 96 H150 M137 103 H149', 1.5) +
    light('M66 34 H74 L71 96 H66 Z', 0.3),
  'pannenset-bivak': () =>
    '<path d="M36 62 L36 126 Q36 138 48 138 L96 138 Q108 138 108 126 L108 62 Z"/><rect x="30" y="56" width="84" height="9" rx="3"/>' +
    '<path d="M36 56 Q72 30 108 56 Z"/><rect x="64" y="34" width="16" height="8" rx="3"/>' +
    light('M42 70 H50 V128 Q42 128 42 120 Z', 0.35) + shade('M92 66 H108 V126 Q108 138 96 138 H92 Z', 0.15) +
    '<path d="M72 128 L76 146 Q78 152 86 152 L128 152 Q136 152 138 146 L142 128 Z"/><rect x="68" y="122" width="78" height="8" rx="3"/>' +
    shade('M74 138 H140 L138 146 Q136 152 128 152 L86 152 Q78 152 76 146 Z', 0.25) +
    `<path d="M146 123 H166 Q171 123 171 128 Q171 133 166 133 H146 Z" fill="${INK}"/>`,
  'fles-bron': () =>
    '<path d="M76 46 Q66 52 66 64 L66 146 Q66 156 76 156 L104 156 Q114 156 114 146 L114 64 Q114 52 104 46 Z"/>' +
    shade('M66 138 H114 V146 Q114 156 104 156 H76 Q66 156 66 146 Z', 0.22) +
    `<rect x="74" y="22" width="32" height="26" rx="5" fill="#4a5048"/>` + line('M78 24 V46 M84 24 V46 M90 24 V46 M96 24 V46 M102 24 V46', 1.5, ' stroke="#6f766c"') +
    `<path d="M106 28 Q122 28 122 36 Q122 44 106 44" fill="none" stroke-width="4"/>` +
    light('M72 62 Q72 56 77 54 L77 132 L72 132 Z', 0.45) + shade('M100 54 Q114 56 114 66 L114 136 L100 136 Z', 0.12) +
    '<path d="M90 76 Q101 90 101 97 A11 11 0 0 1 79 97 Q79 90 90 76 Z" fill="#fff" fill-opacity=".85" stroke="none"/>',
  'kookstel-vlam': (c) =>
    `<path d="M24 66 L44 60 L44 136 L24 140 Z M44 60 L64 66 L64 140 L44 136 Z M116 66 L136 60 L136 136 L116 140 Z M136 60 L156 66 L156 140 L136 136 Z" fill="${c}"/>` +
    shade('M44 60 L64 66 L64 140 L44 136 Z M136 60 L156 66 L156 140 L136 136 Z', 0.25) +
    '<path d="M64 112 Q64 104 72 104 L108 104 Q116 104 116 112 L116 146 Q116 154 108 154 L72 154 Q64 154 64 146 Z" fill="#d7dcd3"/>' +
    `<rect x="64" y="118" width="52" height="12" fill="${c}"/>` +
    '<rect x="82" y="90" width="16" height="14" rx="2" fill="#9aa196"/><path d="M98 96 H112" fill="none" stroke-width="4"/>' +
    '<path d="M70 78 H110 L104 90 H76 Z" fill="#9aa196"/>' +
    line('M64 78 L58 68 M116 78 L122 68 M90 78 V70', 3) +
    '<path d="M90 30 Q106 48 98 66 Q96 74 90 76 Q84 74 82 66 Q74 48 90 30 Z" fill="#f0a23a"/>' + '<path d="M90 48 Q98 60 94 70 Q90 74 86 70 Q82 60 90 48 Z" fill="#ffe27a" stroke="none"/>',
  'jas-polder': (c) =>
    jacket(
      line('M90 42 V152', 3) + fill('M60 96 H84 V120 H60 Z', c) + fill('M96 96 H120 V120 H96 Z', c) + line('M60 104 H84 M96 104 H120') +
        shade('M52 140 H128 V146 Q128 152 122 152 H58 Q52 152 52 146 Z'),
      false,
    ),
  'jas-rots': (c) =>
    jacket(
      fill('M52 56 L128 56 L128 78 L52 78 Z', c) + line('M90 42 V152', 3) + line('M62 100 L80 100 M100 100 L118 100', 3) +
        dots([[58, 66], [122, 66]], 2.5, INK) + shade('M52 140 H128 V146 Q128 152 122 152 H58 Q52 152 52 146 Z'),
      true,
    ),
  'jas-nevel': (c) =>
    jacket(
      line('M90 42 V152', 3) + line('M52 74 H128 M52 98 H128 M52 122 H128', 2.5) + fill('M62 60 H78 V70 H62 Z', c) +
        shade('M58 44 L72 36 Q90 44 108 36 L122 44 L122 52 Q90 62 58 52 Z', 0.25),
      false,
    ),
  'jas-berg': (c) =>
    jacket(
      line('M90 42 V152', 3) + line('M52 66 Q90 76 128 66 M52 88 Q90 98 128 88 M52 110 Q90 120 128 110 M52 132 Q90 142 128 132', 2.5) +
        fill('M118 62 L118 78 L106 78 Z', c) + shade('M58 44 L72 36 Q90 44 108 36 L122 44 Q128 48 128 56 L128 62 Q90 72 52 62 L52 56 Q52 48 58 44 Z', 0.3),
      true,
    ),
  'jas-zeil': (c) =>
    jacket(
      line('M90 42 V152', 3) + fill('M52 118 L128 118 L128 134 L52 134 Z', c) + line('M62 118 V134 M118 118 V134', 2) +
        line('M64 66 L80 60 M116 66 L100 60') + `<circle cx="90" cy="86" r="4" fill="${INK}"/>`,
      false,
    ),
  'trui-veen': (c) =>
    top(
      CREW + fill('M50 100 H130 V114 H50 Z', c) + line('M50 100 H130 M50 114 H130', 2) +
        shade('M50 136 H130 V148 H50 Z') + line('M58 137 V147 M72 137 V147 M86 137 V147 M100 137 V147 M114 137 V147 M124 137 V147', 1.5),
    ),
  'trui-golf': (c) =>
    top(
      fill('M70 38 Q90 50 110 38 L110 28 Q90 36 70 28 Z', c) + line('M70 28 Q90 36 110 28') +
        line('M60 70 Q72 62 84 70 T108 70 T120 70 M60 90 Q72 82 84 90 T108 90 T120 90 M60 110 Q72 102 84 110 T108 110 T120 110', 2) +
        shade('M50 136 H130 V148 H50 Z'),
    ),
  'shirt-heuvel': (c) =>
    top(
      CREW + fill('M50 92 H130 V104 H50 Z', c) + fill('M50 118 H130 V130 H50 Z', c) +
        light('M56 56 Q56 50 62 47 L62 140 L56 140 Z', 0.1),
    ),
  'shirt-bos': (c) =>
    tee(
      shade('M70 38 Q90 52 110 38 L110 50 Q90 64 70 50 Z', 0.3) + line('M90 52 V76', 2.5) + dots([[90, 60], [90, 70]], 2, INK) +
        fill('M64 100 H82 V120 H64 Z', c) + line('M64 106 H82'),
    ),
  'pet-zon': (c) =>
    '<g transform="translate(-19 4)">' +
    `<path d="M128 98 Q166 95 181 110 Q185 121 171 122 Q152 117 136 112 Z" fill="${c}"/>` +
    light('M148 101 Q166 101 175 110 Q164 106 148 105 Z', 0.3) +
    '<path d="M40 112 C40 70 62 50 92 50 C122 50 144 70 144 112 Z"/>' +
    light('M50 104 C50 80 60 66 72 60 C64 74 60 88 60 104 Z', 0.35) + shade('M40.5 104 H143.5 V112 H40 Z', 0.25) +
    line('M92 50 Q72 74 70 112') + line('M92 50 Q112 74 114 112') + '<circle cx="92" cy="48" r="5"/>' +
    '</g>',
  'sjaal-noord': (c) =>
    '<path d="M44 52 Q90 32 136 52 L136 74 Q90 56 44 74 Z"/>' + '<path d="M100 66 L134 70 L138 142 L106 146 Z"/>' +
    fill('M104 120 L137 116 L138 142 L106 146 Z', c) + line('M110 142 V154 M118 142 V156 M126 141 V154 M134 140 V152', 2) +
    line('M52 62 Q90 44 128 62 M110 84 L128 82 M110 100 L128 98', 2),
  'riem-wandel': (c) =>
    `<rect x="24" y="76" width="132" height="22" rx="4" fill="${c}"/>` + '<rect x="100" y="70" width="30" height="34" rx="5" fill="#d7dcd3"/>' +
    '<rect x="108" y="78" width="14" height="18" rx="3" fill="none"/>' + dots([[44, 87], [56, 87], [68, 87], [80, 87]], 2.5, INK) +
    light('M28 80 H96 V84 H28 Z', 0.35) + shade('M24 92 H156 V98 H24 Z', 0.2),
  'kompas-richting': (c) =>
    '<circle cx="90" cy="92" r="54"/>' + `<circle cx="90" cy="92" r="42" fill="#f4f1ea"/>` +
    `<path d="M90 56 L100 92 L90 128 L80 92 Z" fill="${c}"/>` + '<path d="M90 56 L100 92 L80 92 Z" fill="#fff"/>' +
    line('M90 48 V54 M90 130 V136 M44 92 H50 M130 92 H136', 3) + '<rect x="80" y="28" width="20" height="10" rx="3"/>' +
    light('M56 74 Q62 58 78 50 Q64 62 60 78 Z', 0.5),
  'hoofdlamp-straal': (c) =>
    `<path d="M20 70 Q90 50 160 70 L160 88 Q90 70 20 88 Z" fill="${c}"/>` + line('M20 80 Q90 62 160 80', 2) +
    '<rect x="64" y="64" width="52" height="44" rx="10"/>' + '<circle cx="90" cy="86" r="14" fill="#fff3c4"/><circle cx="90" cy="86" r="6" fill="#ffe27a" stroke="none"/>' +
    line('M52 86 H38 M128 86 H142 M60 62 L52 50 M120 62 L128 50', 2.5, ' stroke="#e0a91a"') + light('M70 70 H84 V76 H70 Z', 0.45),
  'rugzak-dag': (c) =>
    '<path d="M54 56 Q54 34 90 34 Q126 34 126 56 L132 142 Q132 154 120 154 L60 154 Q48 154 48 142 Z"/>' +
    fill('M60 104 H120 V140 Q120 146 114 146 H66 Q60 146 60 140 Z', c) + line('M60 104 H120 M90 104 V146', 2) +
    line('M70 62 H110', 3) + line('M54 70 Q40 90 44 126 M126 70 Q140 90 136 126', 4) + light('M56 60 Q60 44 76 40 Q64 52 62 70 Z', 0.35) +
    '<rect x="84" y="24" width="12" height="12" rx="6"/>',
  'zonnebril-zeewind': (c) =>
    `<rect x="26" y="68" width="56" height="42" rx="18" fill="${c}"/><rect x="98" y="68" width="56" height="42" rx="18" fill="${c}"/>` +
    line('M82 82 Q90 74 98 82', 4) + line('M26 80 L10 72 M154 80 L170 72', 4) + light('M34 76 Q42 70 54 72 Q44 76 40 90 Z', 0.5) + light('M106 76 Q114 70 126 72 Q116 76 112 90 Z', 0.5),
  'bandana-kust': (c) =>
    '<path d="M24 52 Q90 40 156 52 L98 146 Q90 156 82 146 Z"/>' + fill('M48 56 Q90 48 132 56 L128 64 Q90 56 52 64 Z', c) +
    dots([[90, 84], [74, 70], [106, 70], [90, 108]], 4, '#f4f1ea') + light('M32 54 Q50 50 66 50 L88 140 Z', 0.25) + line('M24 52 L8 44 M156 52 L172 44', 3),
  'hangmat-boom': (c) =>
    line('M18 24 V152 M162 24 V152', 6, ' stroke="#6b4a2a"') + '<path d="M20 50 Q90 150 160 50 Q90 110 20 50 Z"/>' +
    fill('M20 50 Q90 150 160 50 Q90 128 20 50 Z', c) + line('M20 50 Q90 118 160 50', 2) + line('M22 40 L24 52 M158 40 L156 52', 3) +
    light('M44 62 Q64 90 90 96 Q60 86 40 60 Z', 0.35),
  'pan-braad': (c) =>
    '<ellipse cx="78" cy="96" rx="52" ry="14" fill="#9aa196"/>' + '<path d="M28 96 L32 126 Q36 140 78 140 Q120 140 124 126 L128 96 Z"/>' +
    '<ellipse cx="78" cy="96" rx="46" ry="11" fill="#3b2f22"/>' + `<path d="M126 90 L168 78 Q174 78 174 84 L126 102 Z" fill="${c}"/>` +
    light('M36 104 L38 124 Q42 132 54 134 Q44 126 42 104 Z', 0.35) + shade('M100 120 Q124 126 128 98 L124 128 Q112 140 90 140 Z', 0.2) +
    dots([[64, 94], [86, 98], [100, 92]], 3, '#e0a91a'),
  'tafel-vouw': (c) =>
    `<rect x="22" y="62" width="136" height="14" rx="4" fill="${c}"/>` + shade('M22 70 H158 V76 H22 Z', 0.25) +
    line('M44 76 L36 148 M136 76 L144 148 M44 76 L130 148 M136 76 L50 148', 4, ' stroke="#5b6159"') +
    light('M28 64 H88 V68 H28 Z', 0.4) + '<rect x="58" y="44" width="28" height="18" rx="4"/>' + line('M62 50 H82', 1.5),
};

const BACKDROP = '<rect width="180" height="180" fill="#eef2ee"/><circle cx="90" cy="88" r="70" fill="#e2e9e1"/><ellipse cx="90" cy="158" rx="58" ry="6" fill="#000" fill-opacity=".08"/>';

export function illustration(id: string, colour: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" aria-hidden="true" focusable="false">${BACKDROP}<g fill="${colour}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${ART[id](colour)}</g></svg>`;
}
