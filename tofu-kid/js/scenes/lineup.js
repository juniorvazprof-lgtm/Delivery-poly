// Vitrine dos personagens lado a lado.
import * as Ch from '../models/characters.js';
import { group, box, PAL } from '../models/util.js';
import { upgradeComGLB } from '../models/glb.js';

export const sky = ['#2B1055', '#D53A9D', '#FF9E5E'];

export function buildLineup() {
  const g = group(box(12, 0.2, 3, PAL.grass, 0, -0.1, 0)), anim = [];
  const items = [Ch.createOni, Ch.createDaruma, Ch.createTofuKid, Ch.createOrigamiNinja, Ch.createLanternGhost, Ch.createKawarimiLog];
  const nomes = ['oni', 'daruma', 'tofu', 'ninja', 'lanterna', 'tora'];
  items.forEach((f, i) => {
    const o = f(); o.position.x = (i - 2.5) * 1.8;
    if (f === Ch.createTofuKid) o.scale.setScalar(1.4);
    g.add(o); if (o.userData.update) anim.push(o);
    upgradeComGLB(o, nomes[i]); // usa o modelo de IA se existir em assets/modelos/
  });
  const coin = Ch.createCoin(); coin.position.set(0, 2.3, 0); g.add(coin); anim.push(coin);
  return { group: g, anim, focus: [0, 0.7, 0] };
}
