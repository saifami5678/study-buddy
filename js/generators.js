// Fresh number questions with worked answers. Each maker returns { text, num, unit?, why }.
const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (...x) => x[int(0, x.length - 1)];
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const round = (x, d = 6) => Number(x.toFixed(d));
const sg = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);
const co = (n) => (n === 1 ? '' : n === -1 ? '-' : n);

export const GENERATORS = {
  'm-frac': [
    () => { const b = pick(3, 4, 5, 6, 8), a = int(1, b - 1), k = int(4, 15), n = b * k;
      return { text: `Find $\\frac{${a}}{${b}}$ of ${n}.`, num: a * k, why: `One part is $${n}\\div ${b}=${k}$, and $${k}\\times ${a}=${a * k}$.` }; },
    () => { const b = pick(4, 5, 6, 8), a = int(1, b - 1), k = int(3, 12);
      return { text: `$\\frac{${a}}{${b}}$ of a number is ${a * k}. What is the number?`, num: b * k, why: `One part is $${a * k}\\div ${a}=${k}$, so the whole is $${k}\\times ${b}=${b * k}$.` }; },
  ],
  'm-word': [
    () => { const n = int(3, 6), avg = int(12, 40), up = int(1, 5), nw = (avg + up) * (n + 1) - avg * n;
      return { text: `The average of ${n} numbers is ${avg}. After one more number is added, the average is ${avg + up}. What is the new number?`, num: nw, why: `Old total $${n}\\times ${avg}=${n * avg}$. New total $${n + 1}\\times ${avg + up}=${(n + 1) * (avg + up)}$. The difference is ${nw}.` }; },
    () => { const c = int(4, 15), h = int(5, 18), legs = 4 * c + 2 * h;
      return { text: `A farm has ${c + h} cows and hens with ${legs} legs altogether. How many cows are there?`, num: c, unit: 'cows', why: `If all were hens there would be ${2 * (c + h)} legs. The extra ${2 * c} legs mean $${2 * c}\\div 2=${c}$ cows.` }; },
  ],
  'm-ratio': [
    () => { const p = pick(5, 10, 15, 20, 25, 30, 40), o = int(2, 20) * 20, up = pick(true, false), r = round(o * (1 + (up ? p : -p) / 100));
      return { text: `A price of \\$${o} is ${up ? 'increased' : 'reduced'} by ${p}%. What is the new price in dollars?`, num: r, unit: 'dollars', why: `Multiply by ${round(1 + (up ? p : -p) / 100)}: $${o}\\times ${round(1 + (up ? p : -p) / 100)}=${r}$.` }; },
    () => { const a = int(2, 5), b = a + int(1, 4), k = int(4, 20);
      return { text: `Two people share money in the ratio $${a}:${b}$. The larger share is \\$${b * k}. What is the total in dollars?`, num: (a + b) * k, unit: 'dollars', why: `One part is $${b * k}\\div ${b}=${k}$. There are ${a + b} parts, so the total is ${(a + b) * k}.` }; },
    () => { const p = pick(10, 20, 25, 30, 40, 50), o = int(2, 15) * 20, s = round(o * (1 - p / 100));
      return { text: `After a ${p}% discount, an item costs \\$${s}. What was its original price in dollars?`, num: o, unit: 'dollars', why: `\\$${s} is ${100 - p}% of the original: $${s}\\div ${round(1 - p / 100)}=${o}$.` }; },
  ],
  'm-speed': [
    () => { const v = int(8, 24) * 5, t = pick(0.5, 1.5, 2, 2.5, 3);
      return { text: `A car travels at ${v} km/h for ${t} hours. How far does it go, in km?`, num: round(v * t), unit: 'km', why: `Distance = speed × time $=${v}\\times ${t}=${round(v * t)}$.` }; },
    () => { const v = int(2, 12) * 5; return { text: `Change ${round(v * 3.6)} km/h to m/s.`, num: v, unit: 'm/s', why: `Divide by 3.6: $${round(v * 3.6)}\\div 3.6=${v}$.` }; },
  ],
  'm-area': [
    () => { const r = pick(7, 14, 21, 28); return { text: `Find the area of a circle of radius ${r} cm. Take $\\pi=\\frac{22}{7}$.`, num: 22 * r * r / 7, unit: 'cm²', why: `$\\frac{22}{7}\\times ${r}\\times ${r}=${22 * r * r / 7}$.` }; },
    () => { const l = int(2, 9) * 10, w = int(2, 6) * 10, h = int(1, 5) * 10; return { text: `A tank measures ${l} cm by ${w} cm by ${h} cm. How many litres does it hold when full?`, num: l * w * h / 1000, unit: 'litres', why: `$${l}\\times ${w}\\times ${h}=${l * w * h}$ cm³, and 1000 cm³ is 1 litre.` }; },
  ],
  'm-linear': [
    () => { const x = int(-9, 12), a = int(5, 9), c = int(2, 4), b = int(-15, 15) || 4, d = a * x + b - c * x;
      if (!d) return GENERATORS['m-linear'][0]();
      return { text: `Solve $${a}x ${sg(b)}=${c}x ${sg(d)}$. What is $x$?`, num: x, why: `Collect terms: $${a - c}x=${d - b}$, so $x=${x}$.` }; },
    () => { const x = int(-6, 10), a = int(2, 6), b = int(1, 7), r = a * (x - b);
      return { text: `Solve $${a}(x-${b})=${r}$. What is $x$?`, num: x, why: `Divide by ${a}: $x-${b}=${r / a}$, so $x=${x}$.` }; },
  ],
  'm-simul': [() => { const x = int(-5, 9), y = int(-5, 9), a = int(2, 5), b = int(1, 4);
    return { text: `Solve $${a}x+${co(b)}y=${a * x + b * y}$ and $x-y=${x - y}$. What is $x$?`, num: x, why: `From the second, $y=x ${sg(y - x)}$. Substitute: $${a + b}x=${(a + b) * x}$, so $x=${x}$ (and $y=${y}$).` }; }],
  'm-index': [
    () => { const [b, r, c] = pick([8, 3, 2], [27, 3, 3], [64, 3, 4], [125, 3, 5], [16, 4, 2], [81, 4, 3], [32, 5, 2]), n = pick(2, r === 3 ? 2 : 3);
      return { text: `Evaluate $${b}^{\\frac{${n}}{${r}}}$.`, num: c ** n, why: `The root is ${c}, because $${c}^${r}=${b}$. Then $${c}^${n}=${c ** n}$.` }; },
    () => { const b = pick(2, 3, 5), x = int(2, 5), k = int(1, 3); return { text: `Solve $${b}^{x-${k}}=${b ** x}$. What is $x$?`, num: x + k, why: `$${b ** x}=${b}^${x}$, so $x-${k}=${x}$.` }; },
  ],
  'm-quad': [
    () => { const p = int(-6, 4), q = p + int(1, 7), b = -(p + q), c = p * q;
      return { text: `Find the **larger** root of $x^2${b ? ` ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x` : ''}${c ? ` ${sg(c)}` : ''}=0$.`, num: q, why: `It factorises as $(x ${sg(-p)})(x ${sg(-q)})=0$, so $x=${p}$ or $x=${q}$.`.replace(/\(x \+ 0\)|\(x - 0\)/g, 'x') }; },
    () => { const h = int(1, 8), k = int(-9, 9) || 2; return { text: `What is the minimum value of $y=x^2-${2 * h}x ${sg(h * h + k)}$?`.replace(/ \+ 0\$/, '$'), num: k, why: `Complete the square: $y=(x-${h})^2 ${sg(k)}$. The smallest value is $${k}$.` }; },
  ],
  'm-coord': [
    () => { const [a, b, c] = pick([3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]), x = int(-5, 5), y = int(-5, 5);
      return { text: `Find the distance between $(${x},${y})$ and $(${x + a},${y + b})$.`, num: c, why: `$\\sqrt{${a}^2+${b}^2}=${c}$.` }; },
    () => { const m = int(-5, 5) || 2, x = int(-4, 4), y = int(-6, 6), d = int(1, 5); return { text: `Find the gradient of the line through $(${x},${y})$ and $(${x + d},${y + m * d})$.`, num: m, why: `$\\dfrac{${m * d}}{${d}}=${m}$.` }; },
  ],
  'm-trig': [
    () => { const [a, b, c] = pick([3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]), k = int(1, 3); return { text: `A right-angled triangle has hypotenuse ${c * k} cm and one side ${a * k} cm. Find the third side in cm.`, num: b * k, unit: 'cm', why: `$\\sqrt{${c * k}^2-${a * k}^2}=\\sqrt{${(b * k) ** 2}}=${b * k}$.` }; },
    () => { const a = int(3, 14), b = int(3, 14) * 2; return { text: `Two sides of a triangle are ${a} cm and ${b} cm, with $30^\\circ$ between them. Find the area in cm².`, num: a * b / 4, unit: 'cm²', why: `$\\frac{1}{2}\\times ${a}\\times ${b}\\times\\sin 30^\\circ=${a * b / 4}$.` }; },
  ],
  'm-circle': [() => { const c = int(35, 85) * 2; return { text: `The angle at the centre of a circle is $${c}^\\circ$. Find the angle at the circumference on the same arc, in degrees.`, num: c / 2, unit: '°', why: `It is half the angle at the centre: $${c}\\div 2=${c / 2}$.` }; }],
  'm-stats': [() => { const n = int(4, 8), m = int(10, 60), x = m + int(-8, 8), tot = n * m; return { text: `The mean of ${n} values is ${m}. All but one of them add up to ${tot - x}. What is the last value?`, num: x, why: `The total is $${n}\\times ${m}=${tot}$, and $${tot}-${tot - x}=${x}$.` }; }],
  'm-prob': [() => { const a = int(2, 7) / 10, b = int(2, 7) / 10, r = round(1 - (1 - a) * (1 - b)); return { text: `Independent events have $P(A)=${a}$ and $P(B)=${b}$. What is the probability that at least one happens? Give a decimal.`, num: r, why: `$1-(${round(1 - a)})(${round(1 - b)})=${r}$.` }; }],
  'm-log': [() => { const b = pick(2, 3, 5), n = int(2, 4), k = int(1, 9); return { text: `Solve $\\log_${b}(x+${k})=${n}$. What is $x$?`, num: b ** n - k, why: `$x+${k}=${b}^${n}=${b ** n}$, so $x=${b ** n - k}$.` }; }],
  'm-seq': [
    () => { const a = int(-5, 12), d = int(2, 9), n = int(10, 30); return { text: `An arithmetic sequence starts $${a}, ${a + d}, ${a + 2 * d}$. Find term ${n}.`, num: a + (n - 1) * d, why: `$a+(n-1)d=${a}+${n - 1}\\times ${d}=${a + (n - 1) * d}$.` }; },
    () => { const q = pick(2, 3, 4, 5), a = int(1, 9) * (q - 1); return { text: `A geometric series has first term ${a} and ratio $\\frac{1}{${q}}$. Find its sum to infinity.`, num: a * q / (q - 1), why: `$\\dfrac{${a}}{1-\\frac{1}{${q}}}=${a * q / (q - 1)}$.` }; },
  ],
  'm-trigf': [() => { const [d, n, k] = pick([30, 1, 6], [45, 1, 4], [60, 1, 3], [120, 2, 3], [135, 3, 4], [150, 5, 6], [210, 7, 6], [225, 5, 4], [300, 5, 3]); return { text: `Change $\\frac{${n === 1 ? '' : n}\\pi}{${k}}$ radians to degrees.`, num: d, unit: '°', why: `Replace $\\pi$ with $180^\\circ$: $\\frac{${n * 180}}{${k}}=${d}$.` }; }],
  'm-diff': [() => { const a = int(1, 4), b = int(-6, 6) || 3, c = int(1, 9), x = int(-2, 4), r = 3 * a * x * x + 2 * b * x;
    return { text: `Find the gradient of $y=${co(a)}x^3 ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x^2+${c}$ at $x=${x}$.`, num: r, why: `$\\frac{dy}{dx}=${3 * a}x^2 ${sg(2 * b)}x$. At $x=${x}$ this is ${r}.` }; }],
  'm-int': [() => { const a = int(1, 5), b = int(1, 8), k = int(1, 4), r = a * k * k + b * k; return { text: `Evaluate $\\int_0^${k}(${2 * a}x+${b})\\,dx$.`, num: r, why: `$\\left[${co(a)}x^2+${co(b)}x\\right]_0^${k}=${a * k * k}+${b * k}=${r}$.` }; }],
  'm-vec': [() => { const v = [int(-5, 6), int(-5, 6), int(-5, 6)], w = [int(-4, 5), int(-4, 5), int(-4, 5)], r = v.reduce((s, x, i) => s + x * w[i], 0); const m = (x) => `\\begin{pmatrix}${x.join('\\\\')}\\end{pmatrix}`;
    return { text: `Find $${m(v)}\\cdot${m(w)}$.`, num: r, why: `Multiply matching parts and add: $${v.map((x, i) => `(${x})(${w[i]})`).join('+')}=${r}$.` }; }],
  'm-complex': [() => { const [a, b, c] = pick([3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]), s = pick('+', '-'); return { text: `Find $|${a}${s}${b}i|$.`, num: c, why: `$\\sqrt{${a}^2+${b}^2}=\\sqrt{${a * a + b * b}}=${c}$.` }; }],
  'm-pnc': [() => { const n = int(6, 12), r = int(2, 3); let c = 1; for (let i = 0; i < r; i++) c = c * (n - i) / (i + 1); return { text: `How many ways can a team of ${r} be chosen from ${n} people?`, num: c, unit: 'ways', why: `Order does not matter: ${`$^{${n}}C_{${r}}=${c}$`}.` }; }],
  'm-dist': [() => { const m = int(8, 16) * 5, s = int(2, 10), z = pick(-2, -1, 1, 2, 3); return { text: `$X\\sim N(${m},${s * s})$. Find the $z$-value of ${m + z * s}.`, num: z, why: `$\\sigma=\\sqrt{${s * s}}=${s}$, so $z=\\frac{${z * s}}{${s}}=${z}$.` }; }],
  's-kin': [() => { const u = int(0, 8), a = int(1, 6), t = int(2, 8); return { text: `An object moving at ${u} m/s accelerates at ${a} m/s² for ${t} s. What is its final speed in m/s?`, num: u + a * t, unit: 'm/s', why: `$v=u+at=${u}+${a}\\times ${t}=${u + a * t}$.` }; }],
  's-force': [() => { const m = int(2, 12), a = int(1, 6), f = int(2, 20); return { text: `A ${m} kg box is pushed with ${m * a + f} N against ${f} N of friction. What is its acceleration in m/s²?`, num: a, unit: 'm/s²', why: `Resultant $${m * a + f}-${f}=${m * a}$ N, and $${m * a}\\div ${m}=${a}$.` }; }],
  's-energy': [() => { const m = int(1, 8) * 2, v = int(2, 12); return { text: `Find the kinetic energy of a ${m} kg object moving at ${v} m/s, in joules.`, num: m * v * v / 2, unit: 'J', why: `$\\frac{1}{2}\\times ${m}\\times ${v}^2=${m * v * v / 2}$.` }; }],
  's-wave': [() => { const f = int(2, 40) * 5, l = pick(0.2, 0.4, 0.5, 2, 3); return { text: `A wave has frequency ${f} Hz and wavelength ${l} m. What is its speed in m/s?`, num: round(f * l), unit: 'm/s', why: `$v=f\\lambda=${f}\\times ${l}=${round(f * l)}$.` }; }],
  's-elec': [
    () => { const r = int(2, 24), i = pick(0.5, 1, 1.5, 2, 3); return { text: `A current of ${i} A flows through a ${r} Ω resistor. What is the voltage across it, in volts?`, num: round(r * i), unit: 'V', why: `$V=IR=${i}\\times ${r}=${round(r * i)}$.` }; },
    () => { const [a, b, c] = pick([6, 3, 2], [12, 6, 4], [20, 5, 4], [30, 15, 10], [12, 4, 3], [8, 8, 4]); return { text: `Resistors of ${a} Ω and ${b} Ω are in parallel. What is their total resistance in ohms?`, num: c, unit: 'Ω', why: `$\\dfrac{${a}\\times ${b}}{${a}+${b}}=${c}$.` }; },
  ],
  's-heat': [() => { const m = int(1, 5), t = int(1, 9) * 5; return { text: `How many joules heat ${m} kg of water by ${t} °C? Take $c=4200$ J/(kg °C).`, num: m * 4200 * t, unit: 'J', why: `$Q=mc\\Delta T=${m}\\times 4200\\times ${t}=${m * 4200 * t}$.` }; }],
  's-quant': [() => { const n = int(2, 5), a = int(1, 9) * 10, h = int(2, 9); return { text: `A sample has activity ${a * 2 ** n} Bq and a half-life of ${h} hours. What is its activity after ${n * h} hours, in Bq?`, num: a, unit: 'Bq', why: `That is ${n} half-lives, so divide by $2^${n}=${2 ** n}$.` }; }],
  's-circ': [() => { const m = int(1, 6), v = int(2, 8), r = pick(0.5, 1, 2, 4); return { text: `A ${m} kg mass moves at ${v} m/s in a circle of radius ${r} m. What is the centripetal force in newtons?`, num: m * v * v / r, unit: 'N', why: `$\\frac{mv^2}{r}=\\frac{${m * v * v}}{${r}}=${m * v * v / r}$.` }; }],
  's-mole': [
    () => { const [f, m] = pick(['H}_2\\text{O', 18], ['CO}_2\\text{', 44], ['NaOH', 40], ['CaCO}_3\\text{', 100], ['O}_2\\text{', 32]), n = pick(0.25, 0.5, 1.5, 2, 3); return { text: `How many moles are in ${m * n} g of $\\text{${f}}$? Its molar mass is ${m} g/mol.`, num: n, unit: 'mol', why: `$${m * n}\\div ${m}=${n}$.` }; },
    () => { const v = pick(50, 100, 200, 250, 500), c = pick(0.1, 0.2, 0.5, 2); return { text: `How many moles are in ${v} cm³ of a ${c} mol/dm³ solution?`, num: round(v / 1000 * c), unit: 'mol', why: `$${v / 1000}\\text{ dm}^3\\times ${c}=${round(v / 1000 * c)}$.` }; },
  ],
  's-eco': [() => { const e = int(1, 9) * 10000; return { text: `Producers hold ${e} kJ and 10% passes on at each step. How much reaches the third trophic level, in kJ?`, num: e / 100, unit: 'kJ', why: `$${e}\\times 0.1\\times 0.1=${e / 100}$.` }; }],
  'h-pop': [() => { const d = int(2, 60) * 10, a = int(2, 40) * 1000; return { text: `A region has ${(d * a).toLocaleString('en')} people on ${a.toLocaleString('en')} km². What is its density in people per km²?`, num: d, unit: 'per km²', why: `Population ÷ area gives ${d}.` }; }],
  'h-econ': [() => { const p = pick(5, 10, 20), e = pick(0.2, 0.4, 0.5, 1.5, 2, 3); return { text: `Price rises by ${p}% and quantity demanded falls by ${round(p * e)}%. What is the size of the price elasticity of demand?`, num: e, why: `$\\frac{${round(p * e)}}{${p}}=${e}$, so demand is ${e > 1 ? 'elastic' : 'inelastic'}.` }; }],
};
let serial = 0;
export function make(topic) {
  const g = GENERATORS[topic]; if (!g) return null;
  const q = pick(...g)(); q.text = q.text.replace(/\b([Aa]) (?=(?:8|11|18|8\d)\b)/g, '$1n ');
  return { ...q, id: `${topic}:g${++serial}`, topic, made: true, wrong: [] };
}
