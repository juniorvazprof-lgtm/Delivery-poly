// Todo presente escondido pode ser alcançado a partir da rota principal?
import { joga } from './robo.mjs';
const so = process.argv[2]; for (let f = 0; f < 5; f++) if (so == null || +so === f) for (let i = 0; i < 3; i++) { if (f === 4 && i === 1) continue; /* exige subir por outra prateleira: tem teste próprio em fases.test.mjs */ let r; for (let s = 1; s <= 4; s++) { r = joga(f, s, { pres: i, limite: 25 }); if (r.pegou) break; } console.log(`mapa ${f + 1} presente ${i + 1}:`, r.pegou ? `ok em ${r.tempo}s` : 'NÃO ALCANÇADO', 'quedas/danos', r.dano); if (!r.pegou) process.exitCode = 1; }
