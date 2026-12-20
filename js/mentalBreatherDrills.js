/**
 * MentalBreatherDrills — Gerador de questões rápidas de Respiro Mental
 * (matemática e álgebra básica resolvíveis de cabeça, úteis em Topografia).
 */

const rndInt = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const fmtBR = (n, dec = 2) => {
  const s = Number(n).toFixed(dec).replace('.', ',');
  return dec > 0 ? s.replace(/,00$/, '').replace(/,(\d)0$/, ',$1') : s;
};

let lastFamily = null;

/** 1. Álgebra básica: isolar x (x+a=90, 180-x=a, 2x=b, x/2=a, x-a=b). */
function genAlgebra() {
  const kind = pick(['add90', 'sub180', 'double', 'half', 'minus']);
  if (kind === 'add90') {
    const a = pick([15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70]);
    const ans = 90 - a;
    return {
      title: 'Respiro Mental — Isolar x',
      promptText: 'Resolva de cabeça (sem calculadora):',
      equationHtml: `x + ${a}° = 90°`,
      askLabel: 'x =',
      unit: '°',
      answer: ans,
      tolerance: 0.01,
      feedback: `x = 90° − ${a}° = ${ans}° (reflexo de ângulos complementares!).`,
    };
  }
  if (kind === 'sub180') {
    const a = pick([30, 40, 45, 50, 60, 75, 110, 120, 125, 135, 140, 150]);
    const ans = 180 - a;
    return {
      title: 'Respiro Mental — Isolar x',
      promptText: 'Resolva de cabeça (sem calculadora):',
      equationHtml: `180° − x = ${a}°`,
      askLabel: 'x =',
      unit: '°',
      answer: ans,
      tolerance: 0.01,
      feedback: `x = 180° − ${a}° = ${ans}° (reflexo de reta rasa!).`,
    };
  }
  if (kind === 'double') {
    const ans = rndInt(12, 48);
    const b = ans * 2;
    return {
      title: 'Respiro Mental — Equação Simples',
      promptText: 'Resolva de cabeça (sem calculadora):',
      equationHtml: `2x = ${b}`,
      askLabel: 'x =',
      unit: '',
      answer: ans,
      tolerance: 0.01,
      feedback: `x = ${b} ÷ 2 = ${ans}.`,
    };
  }
  if (kind === 'half') {
    const a = pick([12, 15, 18, 22, 25, 30, 35, 40, 45]);
    const ans = a * 2;
    return {
      title: 'Respiro Mental — Equação Simples',
      promptText: 'Resolva de cabeça (sem calculadora):',
      equationHtml: `x ÷ 2 = ${a}`,
      askLabel: 'x =',
      unit: '',
      answer: ans,
      tolerance: 0.01,
      feedback: `x = ${a} × 2 = ${ans}.`,
    };
  }
  const a = pick([10, 15, 20, 25, 30, 40]);
  const b = pick([15, 20, 25, 35, 45, 50, 60]);
  const ans = a + b;
  return {
    title: 'Respiro Mental — Isolar x',
    promptText: 'Resolva de cabeça (sem calculadora):',
    equationHtml: `x − ${a} = ${b}`,
    askLabel: 'x =',
    unit: '',
    answer: ans,
    tolerance: 0.01,
    feedback: `x = ${b} + ${a} = ${ans}.`,
  };
}

/** 2. Decimais e sinais (reflexo de Ré/Vante e projeções ΔX/ΔY). */
function genDecimalsAndSigns() {
  const kind = pick(['re_vante', 'cota_sub', 'signed_add', 'dec_add']);
  if (kind === 're_vante') {
    const a = rndInt(12, 34) / 10; // 1.2..3.4
    const b = rndInt(4, Math.min(24, Math.round(a * 10 - 2))) / 10;
    const ans = Number((a - b).toFixed(2));
    return {
      title: 'Respiro Mental — Decimais (Ré − Vante)',
      promptText: 'Resolva de cabeça (sem calculadora):',
      equationHtml: `${a.toFixed(2).replace('.', ',')} − ${b.toFixed(2).replace('.', ',')} = ?`,
      askLabel: '? =',
      unit: 'm',
      answer: ans,
      tolerance: 0.01,
      feedback: `${a.toFixed(2).replace('.', ',')} − ${b.toFixed(2).replace('.', ',')} = ${ans.toFixed(2).replace('.', ',')} m.`,
    };
  }
  if (kind === 'cota_sub') {
    const sub = pick([0.4, 0.5, 0.6, 0.8, 1.2, 1.4, 1.5, 1.6, 2.2, 2.5]);
    const ans = Number((100 - sub).toFixed(2));
    return {
      title: 'Respiro Mental — Cota em Declive',
      promptText: 'Resolva de cabeça (sem calculadora):',
      equationHtml: `100 − ${sub.toFixed(2).replace('.', ',')} = ?`,
      askLabel: '? =',
      unit: 'm',
      answer: ans,
      tolerance: 0.01,
      feedback: `100 − ${sub.toFixed(2).replace('.', ',')} = ${ans.toFixed(2).replace('.', ',')} m.`,
    };
  }
  if (kind === 'signed_add') {
    const neg = pick([10, 15, 20, 25, 30, 35]);
    const pos = pick([20, 30, 40, 45, 50, 60]);
    const ans = pos - neg;
    return {
      title: 'Respiro Mental — Sinais (+/−)',
      promptText: 'Resolva de cabeça (sem calculadora):',
      equationHtml: `−${neg} + ${pos} = ?`,
      askLabel: '? =',
      unit: '',
      answer: ans,
      tolerance: 0.01,
      feedback: `−${neg} + ${pos} = ${ans >= 0 ? `+${ans}` : ans}.`,
    };
  }
  const a = pick([1.5, 2.5, 3.5, 4.5, 2.2, 1.8]);
  const b = pick([1.5, 2.5, 0.5, 1.2, 0.8]);
  const ans = Number((a + b).toFixed(2));
  return {
    title: 'Respiro Mental — Soma de Decimais',
    promptText: 'Resolva de cabeça (sem calculadora):',
    equationHtml: `${fmtBR(a, 1)} + ${fmtBR(b, 1)} = ?`,
    askLabel: '? =',
    unit: '',
    answer: ans,
    tolerance: 0.01,
    feedback: `${fmtBR(a, 1)} + ${fmtBR(b, 1)} = ${fmtBR(ans, 1)}.`,
  };
}

/** 3. Multiplicação por 100 e metade (reflexo de K = 100 e Fio Médio). */
function genK100AndHalf() {
  if (Math.random() < 0.6) {
    const dec = pick([0.18, 0.24, 0.35, 0.42, 0.56, 0.65, 0.78, 0.85, 1.15, 1.24, 1.45]);
    const ans = Math.round(dec * 100);
    return {
      title: 'Respiro Mental — Constante K = 100',
      promptText: 'Resolva de cabeça (sem calculadora):',
      equationHtml: `100 × ${dec.toFixed(2).replace('.', ',')} = ?`,
      askLabel: '? =',
      unit: 'm',
      answer: ans,
      tolerance: 0.01,
      feedback: `Multiplicar por 100 desloca a vírgula 2 casas: ${ans} m!`,
    };
  }
  const val = pick([1.4, 1.8, 2.2, 2.4, 2.6, 2.8, 3.2, 3.6, 4.2, 4.8]);
  const ans = Number((val / 2).toFixed(2));
  return {
    title: 'Respiro Mental — Metade (Fio Médio)',
    promptText: 'Resolva de cabeça (sem calculadora):',
    equationHtml: `${fmtBR(val, 1)} ÷ 2 = ?`,
    askLabel: '? =',
    unit: '',
    answer: ans,
    tolerance: 0.01,
    feedback: `A metade de ${fmtBR(val, 1)} é ${fmtBR(ans, 2)}.`,
  };
}

const FAMILIES = [
  { id: 'algebra', fn: genAlgebra },
  { id: 'decimals', fn: genDecimalsAndSigns },
  { id: 'k100', fn: genK100AndHalf },
];

export function generateMentalBreather() {
  const pool = FAMILIES.filter((f) => f.id !== lastFamily);
  const chosen = pick(pool.length ? pool : FAMILIES);
  lastFamily = chosen.id;
  return {
    isBreather: true,
    isChallenge: false,
    inputMode: 'single',
    type: `breather_${chosen.id}`,
    ...chosen.fn(),
  };
}
