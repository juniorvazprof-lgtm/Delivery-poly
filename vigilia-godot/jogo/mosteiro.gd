class_name Mosteiro
extends RefCounted
## O mosteiro: recursos, obras, pessoas, bênçãos e santinhos, e o mapa do pátio. Sem desenho nem som.
## "base" é o dicionário que fica salvo: estoque, obras prontas, gente resgatada e melhorias.

const N := Mapa.N
const T := Mapa.T
const MEIO := 32
const MOCHILA := 24
const REC := {
	"madeira": {"n": "Madeira", "c": "#c08a52"}, "pedra": {"n": "Pedra", "c": "#b9b6b0"},
	"ferro": {"n": "Ferro", "c": "#e08a5a"}, "ervas": {"n": "Ervas", "c": "#8fd07a"},
}
## O que cada coisa do vale dá: hp = golpes, q = quantidade
const COLHE := {
	"arvore": {"rec": "madeira", "hp": 3, "q": 2}, "pedra": {"rec": "pedra", "hp": 3, "q": 3},
	"ferro": {"rec": "ferro", "hp": 4, "q": 2}, "erva": {"rec": "ervas", "hp": 1, "q": 1},
}
const GENTE := {
	"ferreiro": {"n": "Tomé", "o": "o ferreiro", "tipo": "bruto", "elite": "escudo", "hp": .55, "livre": "Acordei... Vou na frente acender o fogo da forja."},
	"capelao": {"n": "Frei Anselmo", "o": "o capelão", "tipo": "xama", "elite": "escudo", "hp": 1.0, "livre": "Deus lhe pague. Espero você na capela."},
	"herborista": {"n": "Irmã Inês", "o": "a herborista", "tipo": "arqueiro", "elite": "veloz", "hp": 1.2, "livre": "Eu ouvia tudo e não podia parar. Vou cuidar do horto."},
}
## x, z: centro no pátio, em metros a partir do meio
const OBRAS := {
	"capela": {"n": "Capela", "a": "a capela", "quem": "capelao", "x": -11.0, "z": -11.0, "r": 3.7, "custo": {"madeira": 9, "pedra": 12}, "t": "Uma bênção para cada saída."},
	"forja": {"n": "Forja", "a": "a forja", "quem": "ferreiro", "x": -13.0, "z": 3.0, "r": 3.0, "custo": {"madeira": 9, "pedra": 9, "ferro": 4}, "t": "Arma, armadura e mochila melhores."},
	"horto": {"n": "Horto", "a": "o horto", "quem": "herborista", "x": 3.0, "z": -13.0, "r": 3.0, "custo": {"madeira": 9, "ervas": 6}, "t": "Mais poções, e mais fortes."},
}
## O custo cresce a cada nível: custo + mais * nível
const MELHORIAS := {
	"arma": {"o": "forja", "n": "Temperar a arma", "t": "+8% de dano", "max": 5, "custo": {"ferro": 3, "madeira": 3}, "mais": {"ferro": 2, "madeira": 1}},
	"armadura": {"o": "forja", "n": "Reforçar a armadura", "t": "+10% de vida", "max": 5, "custo": {"ferro": 2, "pedra": 5}, "mais": {"ferro": 1, "pedra": 3}},
	"mochila": {"o": "forja", "n": "Aumentar a mochila", "t": "Leva mais 8", "max": 3, "custo": {"madeira": 10}, "mais": {"madeira": 6}},
	"frasco": {"o": "horto", "n": "Mais um frasco", "t": "Sai com 1 poção a mais", "max": 2, "custo": {"ervas": 5, "pedra": 3}, "mais": {"ervas": 4}},
	"remedio": {"o": "horto", "n": "Remédio mais forte", "t": "Poções curam 20% mais", "max": 4, "custo": {"ervas": 4}, "mais": {"ervas": 2}},
}
const BENCAOS := {
	"fortaleza": {"n": "Fortaleza", "t": "+20% de vida", "b": {"vida": .2}}, "justica": {"n": "Justiça", "t": "+12% de dano", "b": {"dano": .12}},
	"prudencia": {"n": "Prudência", "t": "Mais 1 Esquiva", "b": {"esq": 1}}, "temperanca": {"n": "Temperança", "t": "Mais 1 poção", "b": {"poc": 1}},
}
const SANTOS := {
	"miguel": {"n": "São Miguel Arcanjo", "t": "+20% de dano", "b": {"dano": .2}}, "bento": {"n": "São Bento", "t": "Recebe 20% menos dano", "b": {"def": .2}},
	"jose": {"n": "São José", "t": "Cada coleta rende mais 1", "b": {"colhe": 1}}, "luzia": {"n": "Santa Luzia", "t": "+40% de luz por golpe", "b": {"furia": .4}},
	"cristovao": {"n": "São Cristóvão", "t": "Anda 10% mais rápido e leva mais 8", "b": {"vel": .1, "mochila": 8}},
	"rafael": {"n": "São Rafael Arcanjo", "t": "Poções curam 50% mais", "b": {"cura": .5}},
}


static func nova() -> Dictionary:
	return {"v": 1, "estoque": vazio(), "obras": [], "gente": [], "nv": {}, "bencao": "", "oferta": [], "vitorias": 0, "saidas": 0, "fim": false}


static func vazio() -> Dictionary:
	return {"madeira": 0, "pedra": 0, "ferro": 0, "ervas": 0}


static func valida(b: Variant) -> bool:
	if not b is Dictionary or b.get("v") != 1 or not b.has_all(nova().keys()):
		return false
	if not b.estoque is Dictionary or not b.obras is Array or not b.gente is Array or not b.nv is Dictionary or not b.oferta is Array:
		return false
	return REC.keys().all(func(k): return b.estoque.get(k) is int and b.estoque[k] >= 0) \
		and b.obras.all(func(k): return OBRAS.has(k)) and b.gente.all(func(k): return GENTE.has(k)) \
		and b.nv.keys().all(func(k): return MELHORIAS.has(k) and b.nv[k] is int) \
		and b.oferta.all(func(k): return BENCAOS.has(k)) and (b.bencao is String and (b.bencao == "" or BENCAOS.has(b.bencao))) \
		and b.vitorias is int and b.saidas is int and b.fim is bool


# ---------- obras e melhorias ----------
static func pode(b: Dictionary, custo: Dictionary) -> bool:
	return custo.keys().all(func(k): return b.estoque[k] >= custo[k])


static func _paga(b: Dictionary, custo: Dictionary) -> bool:
	if not pode(b, custo):
		return false
	for k in custo:
		b.estoque[k] -= custo[k]
	return true


static func constroi(b: Dictionary, k: String) -> bool:
	if b.obras.has(k) or not _paga(b, OBRAS[k].custo):
		return false
	b.obras.append(k)
	return true


## Uma obra só funciona com a pessoa dela de volta
static func funciona(b: Dictionary, k: String) -> bool:
	return b.obras.has(k) and b.gente.has(OBRAS[k].quem)


static func custo(b: Dictionary, k: String) -> Dictionary:
	var c: Dictionary = MELHORIAS[k].custo.duplicate()
	for r in MELHORIAS[k].mais:
		c[r] += MELHORIAS[k].mais[r] * b.nv.get(k, 0)
	return c


static func melhora(b: Dictionary, k: String) -> bool:
	if not funciona(b, MELHORIAS[k].o) or b.nv.get(k, 0) >= MELHORIAS[k].max or not _paga(b, custo(b, k)):
		return false
	b.nv[k] = b.nv.get(k, 0) + 1
	return true


## Duas bênçãos por saída; a dupla só muda na volta
static func bencaos(b: Dictionary) -> Array:
	if b.oferta.is_empty():
		var L := BENCAOS.keys()
		L.shuffle()
		b.oferta = L.slice(0, 2)
	return b.oferta


## Há algo a fazer aqui agora? Vira um aviso em cima da construção
static func chama(b: Dictionary, k: String) -> bool:
	if not b.obras.has(k):
		return pode(b, OBRAS[k].custo)
	if not funciona(b, k):
		return false
	if k == "capela":
		return b.bencao == ""
	return MELHORIAS.keys().any(func(q): return MELHORIAS[q].o == k and b.nv.get(q, 0) < MELHORIAS[q].max and pode(b, custo(b, q)))


## Soma do que as obras, a bênção e os santinhos dão ao herói
static func bonus(b: Dictionary, santos: Array) -> Dictionary:
	var n := func(k: String) -> int: return b.nv.get(k, 0)
	var r := {"dano": .08 * n.call("arma"), "vida": .1 * n.call("armadura"), "cura": .2 * n.call("remedio"), "poc": n.call("frasco"),
		"mochila": 8 * n.call("mochila"), "def": 0.0, "vel": 0.0, "furia": 0.0, "esq": 0, "colhe": 0}
	for q in ([BENCAOS[b.bencao]] if b.bencao else []) + santos.map(func(k): return SANTOS[k]):
		for k in q.b:
			r[k] += q.b[k]
	return r


# ---------- o pátio ----------
static func gera() -> Mapa:
	var m := Mapa.new()
	m.aberto = true
	m.chao.resize(N * N)
	m.corr.resize(N * N)
	var L := 9
	for j in range(-L, L + 1):
		for i in range(-L, L + 1):
			if i + j < 14:
				m.chao[(MEIO + j) * N + MEIO + i] = 2 if i == -L or j == -L else 1
	var c := (MEIO + .5) * T
	var trilha := func(x: float, z: float) -> void:
		var n := int(Vector2(x, z).length())
		for k in n + 1:
			for q in [[0, 0], [1, 0], [0, 1]]:
				m.corr[(Mapa.cel(c + z * k / n) + q[1]) * N + Mapa.cel(c + x * k / n) + q[0]] = 1
	for k in OBRAS:
		var o: Dictionary = OBRAS[k]
		trilha.call(o.x, o.z)
		m.poe_redondo(c + o.x, c + o.z, o.r, "obra")
		m.obras.append({"k": k, "x": c + o.x, "z": c + o.z, "r": o.r})
	m.portao = {"x": c + 11.5, "z": c + 11.5}
	trilha.call(12, 12)
	for j in range(-2, 3):
		for i in range(-2, 3):
			m.corr[(MEIO + j) * N + MEIO + i] = 3
	for q in [[-16, -5], [-5, -16], [-15, 12], [12, -15], [15, -9], [-9, 15], [15, 2], [2, 15]]:
		m.poe_redondo(c + q[0], c + q[1], .45, "arvore")
	for q in [[-15, 9], [10, -15], [14, -2]]:
		m.poe_redondo(c + q[0], c + q[1], .95, "pedra")
	var s := {"i": 0, "x": MEIO - L + 1, "z": MEIO - L + 1, "w": L * 2, "h": L * 2, "ci": MEIO, "cj": MEIO, "dist": 0, "cx": c, "cz": c}
	m.salas.append(s)
	m.chefe = s
	m.inicio = s
	m.perto = s
	return m
