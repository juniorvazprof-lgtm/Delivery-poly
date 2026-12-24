// Exporta para a web e monta a pasta da página, com o motor compactado (35 MB viram 8).
// node ferramentas/pagina.mjs <executável da Godot> <pasta de saída>
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const [, , godot, saida] = process.argv;
const raiz = path.resolve(import.meta.dirname, '..');
const pasta = path.resolve(saida);
fs.mkdirSync(pasta, { recursive: true });
execFileSync(godot, ['--headless', '--path', raiz, '--export-release', 'Web', path.join(pasta, 'index.html')], { stdio: ['ignore', 'ignore', 'inherit'] });

const wasm = path.join(pasta, 'index.wasm');
fs.writeFileSync(path.join(pasta, 'motor.bin'), zlib.gzipSync(fs.readFileSync(wasm), { level: 9 }));
fs.rmSync(wasm);

const arq = path.join(pasta, 'index.html');
let h = fs.readFileSync(arq, 'utf8');
const troca = (a, b) => {
	if (h.split(a).length !== 2) throw new Error('não achei uma única vez: ' + a);
	h = h.replace(a, () => b);
};
troca('<html lang="en">', '<html lang="pt-BR">');
troca('</title>', `</title>
<meta name="claude:search" content="Vigília nas Catacumbas, versão feita na engine Godot: RPG de ação visto de cima, com catacumbas geradas, combate de esquiva e contragolpe, itens, poderes, candeias que salvam o jogo e um guardião por andar. Joga no computador e no celular.">`);
troca('</style>', `
body, #status { background: #07070d; }
#status-splash { display: none !important; }
#status-progress { accent-color: #d9b35c; }
#nota { position: fixed; z-index: 2; inset: 0 16px auto; top: 40%; margin: 0; text-align: center; color: #d9b35c; font: 600 20px/1.5 Georgia, serif; }
#nota small { color: #a89f8c; font-weight: 400; }
		</style>`);
troca('<div id="status">', '<p id="nota">Vigília nas Catacumbas<br><small>Carregando…</small></p>\n<div id="status">');
// telas de celular têm até 4 pontos por pixel: 2 já ficam nítidos e pesam bem menos
// o navegador recebe o motor compactado e abre na hora
troca('<script src="index.js"></script>', `<script src="index.js"></script>
<script>{Object.defineProperty(window,'devicePixelRatio',{configurable:true,value:Math.min(2,window.devicePixelRatio||1)});const f=window.fetch;window.fetch=async(u,o)=>{if(!String(u.url||u).includes('index.wasm'))return f(u,o);const r=await f('motor.bin');if(!r.ok)throw new Error('o motor do jogo não foi encontrado');return new Response(r.body.pipeThrough(new DecompressionStream('gzip')),{headers:{'Content-Type':'application/wasm'}})}}</script>`);
troca("setStatusMode('hidden');\n		}, displayFailureNotice);", "setStatusMode('hidden');\n			document.getElementById('nota').remove();\n		}, e => {\n			document.querySelector('#nota small').textContent = 'O jogo não abriu neste navegador. Tente atualizá-lo ou usar outro.';\n			displayFailureNotice(e);\n		});");
fs.writeFileSync(arq, h);
for (const f of fs.readdirSync(pasta)) console.log(f, (fs.statSync(path.join(pasta, f)).size / 1e6).toFixed(2) + ' MB');
