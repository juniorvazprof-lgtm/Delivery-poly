// Escreve um nome brasileiro em hangul, de forma aproximada (pelo som).
const INI = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', MEI = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', FIM = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
const bloco = (i, m, f = ' ') => String.fromCharCode(0xAC00 + (INI.indexOf(i) * 21 + MEI.indexOf(m)) * 28 + FIM.indexOf(f)); const VOG = { a: 'ㅏ', e: 'ㅔ', i: 'ㅣ', o: 'ㅗ', u: 'ㅜ' }, IOT = { a: 'ㅑ', e: 'ㅖ', i: 'ㅣ', o: 'ㅛ', u: 'ㅠ' };
const CONS = { b: 'ㅂ', d: 'ㄷ', f: 'ㅍ', g: 'ㄱ', j: 'ㅈ', k: 'ㅋ', l: 'ㄹ', m: 'ㅁ', n: 'ㄴ', p: 'ㅍ', r: 'ㄹ', s: 'ㅅ', t: 'ㅌ', v: 'ㅂ', z: 'ㅈ' };
function palavra(w) {
  w = w.toLowerCase().replace(/ão|ã/g, 'a7').replace(/õ/g, 'o7').replace(/ç/g, 's').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  w = w.replace(/ch|sh|x/g, 'S').replace(/lh/g, 'L').replace(/nh/g, 'N').replace(/ph/g, 'f').replace(/qu(?=[ei])/g, 'k').replace(/gu(?=[ei])/g, 'G').replace(/q/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/g(?=[eiy])/g, 'j').replace(/G/g, 'g').replace(/h/g, '').replace(/w/g, 'u').replace(/y/g, 'i').replace(/([a-zSLN])\1+/g, '$1').replace(/z$/, 's').replace(/[^a-z7SLN]/g, '');
  let s = '', i = 0; const vog = c => c && 'aeiou'.includes(c);
  while (i < w.length) {
    let c = w[i], ini = 'ㅇ', mapa = VOG; if (!vog(c)) { if (c === '7') { i++; continue; } i++;
      if (c === 'S') { ini = 'ㅅ'; mapa = IOT; if (!vog(w[i])) { s += '시'; continue; } } else if (c === 'L' || c === 'N') { ini = c === 'L' ? 'ㄹ' : 'ㄴ'; mapa = IOT; if (!vog(w[i])) { s += bloco(ini, 'ㅣ'); continue; } }
      else { ini = CONS[c] || 'ㅇ'; if (!vog(w[i])) { s += bloco(ini, 'ㅡ', w[i] === 'l' ? 'ㄹ' : ' '); continue; } } }
    const m = mapa[w[i++]]; let f = ' '; if (w[i] === '7') { f = 'ㅇ'; i++; } else if ((w[i] === 'm' || w[i] === 'n') && !vog(w[i + 1])) { f = CONS[w[i++]]; } else if (w[i] === 'l') { f = 'ㄹ'; if (!vog(w[i + 1])) i++; } s += bloco(ini, m, f);
  }
  return s;
}
export const hangul = nome => /[\uac00-\ud7a3]/.test(nome) ? nome : nome.split(/\s+/).map(palavra).filter(Boolean).join(' ') || '당신';
