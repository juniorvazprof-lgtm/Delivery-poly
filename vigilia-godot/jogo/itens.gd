class_name Itens
extends RefCounted
## Equipamentos e melhorias de nível.

const RAR := [
	{"n": "Comum", "c": "#c9c4b8", "p": 55, "q": 1}, {"n": "Mágico", "c": "#6fa8ff", "p": 29, "q": 2},
	{"n": "Raro", "c": "#ffd75a", "p": 13, "q": 3}, {"n": "Lendário", "c": "#ff8a3c", "p": 3, "q": 3},
]
const ESPACOS := {"arma": "Arma", "arm": "Armadura", "anel": "Anel"}
## Poderes lendários: cada um muda como uma habilidade funciona
const ASPECTOS := {
	"vortice": {"e": "arma", "n": "do Vórtice", "t": "O Redemoinho puxa os inimigos para perto."},
	"lume": {"e": "arma", "n": "do Lume", "t": "O terceiro golpe lança uma onda de luz."},
	"eco": {"e": "arm", "n": "do Eco", "t": "O Salto estremece o chão uma segunda vez."},
	"cacador": {"e": "arm", "n": "do Caçador", "t": "Matar com o Contragolpe devolve uma Esquiva."},
	"brasa": {"e": "anel", "n": "da Brasa", "t": "A Esquiva deixa uma explosão no lugar."},
	"sentinela": {"e": "anel", "n": "da Sentinela", "t": "Beber poção solta um clarão que atordoa."},
}
const NOMES := {
	"arma": ["Espada", "Machado", "Maça", "Montante"], "arm": ["Cota", "Couraça", "Peitoral", "Gibão"],
	"anel": ["Anel", "Sinete", "Aro", "Relicário"],
}
const ADJ := ["do Vigia", "do Peregrino", "da Cripta", "do Sineiro", "da Vigília", "do Exilado", "das Cinzas"]
## a, b: valor = a + nível * b. p: peso no poder do item
const AFIXOS := {
	"dano": {"n": "+%d%% de dano", "a": 4.0, "b": 1.1, "p": 2.0}, "vida": {"n": "+%d de vida", "a": 9.0, "b": 4.0, "p": .55},
	"crit": {"n": "+%d%% de chance crítica", "a": 3.0, "b": .35, "p": 2.4}, "critd": {"n": "+%d%% de dano crítico", "a": 10.0, "b": 2.0, "p": .6},
	"velAtq": {"n": "+%d%% de velocidade de ataque", "a": 4.0, "b": .5, "p": 2.0}, "vel": {"n": "+%d%% de velocidade", "a": 3.0, "b": .25, "p": 1.6},
	"furia": {"n": "+%d%% de luz por golpe", "a": 8.0, "b": 1.0, "p": .8}, "recarga": {"n": "-%d%% de espera da Esquiva", "a": 3.0, "b": .35, "p": 2.0},
}
const MELHORIAS := {
	"forca": {"n": "Força", "t": "+12% de dano", "max": 8}, "vigor": {"n": "Vigor", "t": "+15% de vida máxima", "max": 8},
	"sede": {"n": "Zelo", "t": "Recupera 2% do dano causado como vida", "max": 4}, "pressa": {"n": "Prontidão", "t": "A Esquiva volta 10% mais rápido", "max": 4},
	"precisao": {"n": "Precisão", "t": "+6% de chance crítica", "max": 6}, "alcance": {"n": "Alcance", "t": "+12% na área dos golpes", "max": 4},
	"furia": {"n": "Ímpeto", "t": "+25% de luz por golpe", "max": 4}, "folego": {"n": "Fôlego", "t": "+1 carga de Esquiva", "max": 2},
	"espinhos": {"n": "Espinhos", "t": "Devolve metade do dano recebido de perto", "max": 3}, "passo": {"n": "Passo leve", "t": "+7% de velocidade", "max": 3},
}


static func cria(rnd: Callable, nivel: int, min_rar := 0, esp := "") -> Dictionary:
	var r: float = rnd.call() * 100
	var rar := 0
	while rar < 3:
		r -= RAR[rar].p
		if r <= 0:
			break
		rar += 1
	rar = maxi(rar, min_rar)
	var e: String = esp if esp else ESPACOS.keys()[int(rnd.call() * 3)]
	var v: float = .85 + rnd.call() * .3
	var base: float = {"arma": 6 + nivel * 2.4, "arm": 9 + nivel * 4.0, "anel": 12 + nivel * 5.0}[e]
	var it := {"e": e, "rar": rar, "nv": nivel, "st": {}, "asp": "", "base": roundi(base * v * (1 + rar * .1))}
	var soltos := AFIXOS.keys()
	for n in RAR[rar].q:
		var a: String = soltos.pop_at(int(rnd.call() * soltos.size()))
		it.st[a] = maxi(1, roundi((AFIXOS[a].a + nivel * AFIXOS[a].b) * (.75 + rnd.call() * .5)))
	if rar == 3:
		var asps := ASPECTOS.keys().filter(func(a): return ASPECTOS[a].e == e)
		it.asp = asps[int(rnd.call() * asps.size())]
	var nome: String = NOMES[e][int(rnd.call() * 4)]
	it.nome = nome + " " + (ASPECTOS[it.asp].n if it.asp else ADJ[int(rnd.call() * ADJ.size())])
	var poder: float = it.base * {"arma": 5.0, "arm": 2.4, "anel": 1.4}[e]
	for a in it.st:
		poder += it.st[a] * AFIXOS[a].p
	it.poder = roundi(poder + (25 + nivel * 3 if it.asp else 0))
	return it


static func linhas(it: Dictionary) -> Array:
	var r := [{"arma": "%d de dano", "arm": "%d de armadura", "anel": "+%d de vida"}[it.e] % it.base]
	for a in it.st:
		r.append(AFIXOS[a].n % it.st[a])
	if it.asp:
		r.append(ASPECTOS[it.asp].t)
	return r


static func valido(i: Variant) -> bool:
	if not i is Dictionary or not i.has_all(["e", "rar", "st", "asp", "base", "nome", "poder"]):
		return false
	if not ESPACOS.has(i.e) or not i.rar is int or i.rar < 0 or i.rar > 3 or not i.base is int or not i.poder is int:
		return false
	if not i.nome is String or not i.st is Dictionary or not i.asp is String or i.asp and not ASPECTOS.has(i.asp):
		return false
	return i.st.keys().all(func(a): return AFIXOS.has(a) and i.st[a] is int)
