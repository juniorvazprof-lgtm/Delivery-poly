class_name Regras
extends RefCounted
## Regras do jogo: herói, inimigos, golpes, itens. Sem desenho nem som, para poder ser testado.
## Um objeto desta classe é um andar em jogo. Chame passo() 60 vezes por segundo.

signal evento(nome: String, a: Variant, b: Variant)

const T := Mapa.T
const N := Mapa.N
const LUZ := 50.0  ## custo do poder
const RECESQ := 1.7  ## segundos para voltar uma Esquiva
const TRAVA := .34  ## segundos antes de bater em que a arma brilha e a mira trava
const CORPO := ["esqueleto", "bruto", "diabrete"]  ## quem luta corpo a corpo
const PODERES := {
	"sal": {"n": "Salto", "niv": 1, "t": "Pula no alvo e abala quem estiver em volta."},
	"giro": {"n": "Redemoinho", "niv": 3, "t": "Gira e corta tudo ao redor enquanto você anda."},
	"luz": {"n": "Clarão", "niv": 5, "t": "Afasta e atordoa todos, apaga flechas e cura um pouco."},
}
## hp vida, d dano, v velocidade, r raio, alc alcance, xp experiência
const TIPOS := {
	"esqueleto": {"n": "Ossada", "hp": 52.0, "d": 21.0, "v": 4.4, "r": .5, "alc": 1.5, "xp": 8},
	"arqueiro": {"n": "Arqueiro", "hp": 34.0, "d": 15.0, "v": 3.2, "r": .5, "alc": 10.0, "xp": 9},
	"diabrete": {"n": "Diabrete", "hp": 22.0, "d": 30.0, "v": 5.8, "r": .4, "alc": 1.6, "xp": 6},
	"bruto": {"n": "Bruto", "hp": 190.0, "d": 52.0, "v": 3.0, "r": .95, "alc": 2.7, "xp": 22},
	"xama": {"n": "Herege", "hp": 58.0, "d": 26.0, "v": 2.8, "r": .5, "alc": 11.0, "xp": 14},
	"chefe": {"n": "Guardião", "hp": 4300.0, "d": 56.0, "v": 3.6, "r": 1.6, "alc": 4.0, "xp": 160},
}
const ELITES := {"veloz": "Veloz", "brasa": "Flamejante", "escudo": "Blindado"}
const CHEFES := ["Mórbius, o Carcereiro", "A Sombra do Claustro", "Azarel, Rei das Cinzas", "O Colosso Esquecido"]
const COMANDO := {
	"mx": 0.0, "mz": 0.0, "auto": false, "atacar": false, "parado": false, "esq": false, "pod": false, "poc": false,
	"alvo": null, "mira": null, "destino": null, "foco": null,
}

var m: Mapa
var prof := 1
var sem := 0
var t := 0.0
var h: Dictionary  ## o herói
var ini: Array = []  ## inimigos
var proj: Array = []
var avisos: Array = []  ## explosões do próprio herói
var ondas: Array = []
var itens: Array = []
var cand: Array = []  ## candeias
var ponto := 0  ## última candeia acesa
var portal: Variant = null
var vistas := {}
var ids_mortos := {}
var mortos := 0
var treino := false
var vale := false  ## área aberta
var base: Variant = null  ## o mosteiro (ver Mosteiro), ou null fora dele
var casa := false  ## no pátio do mosteiro, sem inimigos
var mochila := Mosteiro.vazio()
var santos: Array = []  ## santinhos desta saída
var gente: Array = []  ## pessoas livres à vista
var acao: Variant = null  ## o que o botão de ação faz aqui: {k, t}
var _tac := 0.0
var _cheia := 0.0
var sorte_livre := false  ## depois de montar o andar, o acaso deixa de seguir a semente

var _s := 0
var _nid := 0
var _campo: PackedInt32Array
var _tc := 0.0


# ---------- utilidades ----------
static func dist(a: Dictionary, b: Dictionary) -> float:
	var x: float = a.x - b.x
	var z: float = a.z - b.z
	return sqrt(x * x + z * z)


static func para(a: Dictionary, b: Dictionary) -> float:
	return atan2(b.x - a.x, b.z - a.z)


## Traz um ângulo para o intervalo de -PI a PI
static func volta(a: float) -> float:
	a = fmod(a + PI, 2 * PI)
	return a + PI if a < 0 else a - PI


## Gerador com semente: o mesmo número refaz o mesmo andar, com os mesmos inimigos
func rnd() -> float:
	if sorte_livre:
		return randf()
	_s = (_s + 0x6D2B79F5) & 0xFFFFFFFF
	var v := ((_s ^ (_s >> 15)) * (1 | _s)) & 0xFFFFFFFF
	v = ((v + (((v ^ (v >> 7)) * (61 | v)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ v
	return ((v ^ (v >> 14)) & 0xFFFFFFFF) / 4294967296.0


func _ev(nome: String, a: Variant = null, b: Variant = null) -> void:
	evento.emit(nome, a, b)


func _id() -> int:
	_nid += 1
	return _nid


# ---------- herói: ficha ----------
static func xp_para(n: int) -> int:
	return roundi(55 * pow(1.27, n - 1))


static func novo_heroi() -> Dictionary:
	return {"nivel": 1, "xp": 0.0, "pontos": 0, "mel": {}, "eq": {"arma": null, "arm": null, "anel": null}, "bolsa": [], "poc": 3, "poder": "sal", "dicas": {}}


static func atributos(her: Dictionary) -> Dictionary:
	var s := {"dano": 0, "vida": 0, "crit": 0, "critd": 0, "velAtq": 0, "vel": 0, "furia": 0, "recarga": 0}
	var base := {"arma": 0, "arm": 0, "anel": 0}
	var asp := {}
	for k in her.eq:
		var i: Variant = her.eq[k]
		if i:
			base[k] = i.base
			if i.asp:
				asp[i.asp] = true
			for a in i.st:
				s[a] += i.st[a]
	var mel := func(k: String) -> int: return her.mel.get(k, 0)
	var A := {
		"dano": (9 + her.nivel * 1.7 + base.arma) * (1 + s.dano / 100.0) * (1 + mel.call("forca") * .12),
		"vida": roundi((105 + her.nivel * 13 + s.vida + base.anel) * (1 + mel.call("vigor") * .15)),
		"arm": base.arm,
		"crit": minf(.75, .06 + s.crit / 100.0 + mel.call("precisao") * .06),
		"critd": 1.6 + s.critd / 100.0,
		"velAtq": 1 + s.velAtq / 100.0,
		"vel": 6.6 * (1 + s.vel / 100.0 + mel.call("passo") * .07),
		"furia": 1 + s.furia / 100.0 + mel.call("furia") * .25,
		"rec": maxf(.4, (1 - minf(.4, s.recarga / 100.0)) * pow(.9, mel.call("pressa"))),
		"area": 1 + mel.call("alcance") * .12,
		"sede": mel.call("sede") * .02,
		"esp": mel.call("espinhos") * .5,
		"esq": 1 + mel.call("folego"),
		"asp": asp, "def": 0.0, "cura": 0.0,
	}
	if her.has("bon"):  # o que o mosteiro dá
		var b: Dictionary = her.bon
		A.dano *= 1 + b.dano
		A.vida = roundi(A.vida * (1 + b.vida))
		A.vel *= 1 + b.vel
		A.furia += b.furia
		A.esq += b.esq
		A.def = b.def
		A.cura = b.cura
	return A


static func recalcula(her: Dictionary) -> void:
	var antes: float = her.A.vida if her.has("A") else 0
	her.A = atributos(her)
	if antes and her.hp:
		her.hp = minf(her.A.vida, her.hp * her.A.vida / antes)
	her.esq = mini(her.esq, her.A.esq)


static func poderes(her: Dictionary) -> Array:
	return PODERES.keys().filter(func(k): return her.nivel >= PODERES[k].niv)


static func guarda(her: Dictionary) -> Dictionary:
	var r := {}
	for k in ["nivel", "xp", "pontos", "mel", "eq", "bolsa", "poc", "poder", "dicas"]:
		r[k] = her[k]
	return r.duplicate(true)


# ---------- montar o andar ----------
static func nova_fase(her: Dictionary, profundidade: int, semente: int, salvo: Variant = null, vale := false, mosteiro: Variant = null, em_casa := false) -> Regras:
	var st := Regras.new()
	st.vale = vale
	st.base = mosteiro
	st.casa = em_casa
	st._monta(her, profundidade, semente, salvo)
	return st


func _monta(her: Dictionary, profundidade: int, semente: int, salvo: Variant) -> void:
	prof = profundidade
	sem = semente
	_s = semente & 0xFFFFFFFF
	m = Mosteiro.gera() if casa else Vale.gera(rnd, base != null) if vale else Mapa.gera(rnd, prof)
	vistas = {m.inicio.i: true}
	h = guarda(her)
	h.merge({
		"x": m.inicio.cx, "z": m.inicio.cz, "a": PI * .75, "alt": 0.0, "fur": 0.0, "contra": 0.0, "contraId": null, "janela": 0.0, "esqDe": null,
		"buf": 0.0, "bufA": 0.0, "esq": 1, "esqT": 0.0, "acao": null, "invul": 0.0, "combo": 0, "comboT": 0.0, "fila": null, "dor": 0.0,
		"cura": 0.0, "morto": false, "anda": 0.0, "ultDano": 9.0, "alvoId": null, "g1": {}, "g2": {}, "hp": 0.0, "bx": null, "bz": null,
	}, true)
	if base != null:
		h.bon = Mosteiro.bonus(base, santos)
		h.poc = _pocoes()
	recalcula(h)
	h.hp = float(h.A.vida)
	h.esq = h.A.esq
	if vale:
		if casa:
			cand.append({"i": 0, "x": m.inicio.cx - 2.5, "z": m.inicio.cz - 2.5, "acesa": true, "dentro": true, "fechada": true, "av": 0.0})
			for k in base.gente:
				poe_gente(k)
		else:
			_povoa_vale()
		h.merge(no_ponto(), true)
		cand[ponto].dentro = true
		return
	for s in m.salas:
		if s.i == m.inicio.i:
			continue
		if s.i == 0:
			poe_inimigo("chefe", s.cx, s.cz, s.i)
			continue
		var n := int(5 + mini(5, prof) * .5 + rnd() * 3 + minf(2, s.w * s.h / 60.0))
		var fundo: bool = prof > 1 or s.dist > 1
		var pesos := [["esqueleto", 5.0], ["arqueiro", 2.2], ["diabrete", 2.0 if fundo else 0.0], ["bruto", 1.0 if fundo else 0.0], ["xama", 1.2 if prof > 1 or s.dist > 2 else 0.0]]
		var tot := 0.0
		for p in pesos:
			tot += p[1]
		var limite := {"arqueiro": 2, "xama": 1, "bruto": 1, "diabrete": 3}
		for k in n:
			var r := rnd() * tot
			var tipo := "esqueleto"
			for p in pesos:
				r -= p[1]
				if r < 0:
					tipo = p[0]
					break
			if limite.has(tipo):
				limite[tipo] -= 1
				if limite[tipo] < 0:
					tipo = "esqueleto"
			var q := _lugar(s)
			poe_inimigo(tipo, q.x, q.z, s.i)
		if rnd() < .38 + prof * .04:
			var q := _lugar(s)
			var tipo := "bruto" if rnd() < .5 else "esqueleto"
			poe_inimigo(tipo, q.x, q.z, s.i, ELITES.keys()[int(rnd() * 3)])
	_poe_candeias()
	if salvo:
		for i in salvo.mortos:
			ids_mortos[i] = true
		ini = ini.filter(func(e): return not ids_mortos.has(e.id))
		for c in cand:
			c.acesa = c.i == 0 or salvo.acesas.has(c.i)
		if salvo.ponto >= 0 and salvo.ponto < cand.size() and cand[salvo.ponto].acesa:
			ponto = salvo.ponto
		for i in salvo.vistas:
			vistas[i] = true
		for i in salvo.itens:
			itens.append({"id": _id(), "t": 1.0, "x": i.x, "z": i.z, "poc": i.poc, "it": i.it, "fora": false})
		if not ini.any(func(e): return e.tipo == "chefe"):
			_abre_portal()
	h.merge(no_ponto(), true)
	cand[ponto].dentro = true


# ---------- área aberta ----------
const BANDOS := [
	["esqueleto", "esqueleto", "esqueleto", "esqueleto", "esqueleto", "+esqueleto"],
	["arqueiro", "arqueiro", "arqueiro", "esqueleto", "esqueleto", "bruto"],
	["diabrete", "diabrete", "diabrete", "diabrete", "xama", "esqueleto", "+diabrete"],
]


## Um bando diferente em cada acampamento, sorteado, e patrulhas de três nas estradas
func _povoa_vale() -> void:
	var gira := int(rnd() * 3)
	for k in 3:
		var s: Dictionary = m.salas[2 + k]
		var bando: Array = BANDOS[(k + gira) % 3]
		var quem: String = Mosteiro.GENTE.keys()[(k + gira) % 3]
		if base != null and not base.gente.has(quem):  # alguém do mosteiro, preso pela sombra, no lugar do elite
			var g: Dictionary = Mosteiro.GENTE[quem]
			bando = bando.filter(func(t): return t[0] != "+" and t != g.tipo)
			var e := poe_inimigo(g.tipo, s.cx + 2.6, s.cz + 2.6, s.i, g.elite)
			e.hp *= g.hp
			e.hpM = e.hp
			e.nome = "%s, preso pela sombra" % g.n if quem != "herborista" else "%s, presa pela sombra" % g.n
			e.pessoa = quem
		for n in bando.size():
			var a := (n + rnd() * .5) * TAU / bando.size()
			var tipo: String = bando[n]
			poe_inimigo(tipo.trim_prefix("+"), s.cx + sin(a) * 3.6, s.cz + cos(a) * 3.6, s.i, ELITES.keys()[int(rnd() * 3)] if tipo[0] == "+" else "")
	for k in m.rotas.size():
		if k in [0, 2]:  # as duas primeiras saídas ficam livres para respirar no começo
			continue
		var rota: Array = m.rotas[k]
		var meio := rota.size() / 2
		for n in 3:
			var e := poe_inimigo(["esqueleto", "arqueiro" if k % 2 else "diabrete", "esqueleto"][n], rota[meio][0], rota[meio][1] + n * 1.4 - 1.4, 10 + k)
			e.merge({"rota": rota, "vai": meio, "sent": 1, "desvio": n * 1.5 - 1.5}, true)
	for s in [m.inicio, m.salas[2], m.salas[3], m.salas[4]]:
		var i := cand.size()
		var x: float = s.cx - 5
		var z: float = s.cz + 2
		if i:  # no acampamento, o canto mais longe das tendas
			var melhor := -1.0
			for k in 8:
				var a := k * TAU / 8
				var p := Vector2(s.cx + sin(a) * 5.4, s.cz + cos(a) * 5.4)
				var folga := 99.0
				for q in m.redondos:
					folga = minf(folga, p.distance_to(Vector2(q.x, q.z)) - q.r)
				if folga > melhor and m.livre(p.x, p.y):
					melhor = folga
					x = p.x
					z = p.y
		cand.append({"i": i, "x": x, "z": z, "acesa": i == 0, "dentro": false, "fechada": false, "av": 0.0})


func faltam() -> int:
	return cand.filter(func(c): return not c.acesa).size()


## Quem está de patrulha anda pela estrada até ver o herói
func _patrulha(e: Dictionary, dt: float) -> void:
	var p: Array = e.rota[e.vai]
	var alvo := {"x": p[0] + e.desvio, "z": p[1] - e.desvio}
	if dist(e, alvo) < 1:
		if e.vai + e.sent < 1 or e.vai + e.sent > e.rota.size() - 2:
			e.sent = -e.sent
		e.vai += e.sent
	var a := para(e, alvo)
	e.a = volta(e.a + volta(a - e.a) * (1 - exp(-dt * 5)))
	_anda(e, sin(a), cos(a), .36, dt)
	m.colide(e, e.r)


## No vale, quem perde o herói de vista desiste e volta ao que fazia
func _desiste(e: Dictionary) -> void:
	e.est = "dorme"
	e.anda = 0.0
	if e.has("rota"):
		var b := 0
		for i in e.rota.size():
			if Vector2(e.rota[i][0] - e.x, e.rota[i][1] - e.z).length() < Vector2(e.rota[b][0] - e.x, e.rota[b][1] - e.z).length():
				b = i
		e.vai = clampi(b, 1, e.rota.size() - 2)
		e.x = e.rota[e.vai][0]
		e.z = e.rota[e.vai][1]


# ---------- mosteiro: gente, coleta e ação ----------
func _pocoes() -> int:
	return mini(5, 3 + h.bon.poc) if base != null else 3


func cabe() -> int:
	return Mosteiro.MOCHILA + h.bon.mochila


func leva() -> int:
	return mochila.values().reduce(func(a, b): return a + b, 0)


func sorteia_santinhos() -> Array:
	var L := Mosteiro.SANTOS.keys().filter(func(k): return not santos.has(k))
	L.shuffle()
	return L.slice(0, 2)


func ganha_santinho(k: String, oratorio: Dictionary) -> void:
	oratorio.usado = true
	acao = null
	santos.append(k)
	h.bon = Mosteiro.bonus(base, santos)
	recalcula(h)


## Refaz os números do herói depois de uma melhoria ou bênção
func atualiza_base() -> void:
	h.bon = Mosteiro.bonus(base, santos)
	h.poc = _pocoes()
	recalcula(h)
	h.hp = float(h.A.vida)
	h.esq = h.A.esq


func poe_gente(quem: String, onde: Variant = null) -> void:
	var g := {"id": _id(), "tipo": quem, "x": 0.0, "z": 0.0, "a": PI / 4, "anda": 0.0, "v": 2.0, "est": "calmo", "r": .5, "queb": 0.0, "tonto": 0.0,
		"pausa": 0.0, "postM": 0.0, "esc": 0.0, "dor": 0.0, "t": 0.0, "tr": false, "cd": rnd() * 3, "vai": null, "some": onde != null}
	if onde:
		g.x = onde.x
		g.z = onde.z
	else:
		for o in m.obras:
			if Mosteiro.OBRAS[o.k].quem == quem:
				g.casa = {"x": o.x + o.r * .75 + 1.1, "z": o.z + o.r * .75 + 1.1}
				g.x = g.casa.x
				g.z = g.casa.z
	gente.append(g)


## No pátio, cada um anda em volta do seu trabalho e para quando você chega. No vale, despede-se e vai na frente
func _move_gente(dt: float) -> void:
	for g in gente:
		g.t += dt
		g.anda = 0.0
		var p := 1.0 - dist(g, h)
		if p > 0 and p < 1:  # dá passagem
			var f := para(h, g)
			g.x += sin(f) * p
			g.z += cos(f) * p
			m.colide(g, .5)
		if dist(g, h) < 4.5:
			g.a = volta(g.a + volta(para(g, h) - g.a) * (1 - exp(-dt * 6)))
			continue
		if g.some:
			continue
		g.cd -= dt
		if g.cd > 0:
			continue
		if not g.vai:
			g.vai = {"x": g.casa.x + (rnd() - .5) * 5, "z": g.casa.z + (rnd() - .5) * 5}
		var a := para(g, g.vai)
		g.a = volta(g.a + volta(a - g.a) * (1 - exp(-dt * 6)))
		_anda(g, sin(a), cos(a), .55, dt)
		if m.colide(g, .5) or dist(g, g.vai) < .3:
			g.vai = null
			g.cd = 2 + rnd() * 4
	gente = gente.filter(func(g): return not g.some or g.t < 5)


## O recurso mais perto, de preferência na direção do ângulo
func recurso_perto(r: float, ang: float) -> Variant:
	if base == null or casa or leva() >= cabe():
		return null
	var b: Variant = null
	var menor := 1e9
	for q in m.recursos:
		var d: float = dist(h, q) - q.r
		if d < r:
			d += absf(volta(para(h, q) - ang)) * .8
			if d < menor:
				menor = d
				b = q
	return b


func _colhe(alc: float, forca: int) -> void:
	for q in m.recursos.duplicate():
		var d: float = dist(h, q) - q.r
		if d > alc * .8 or absf(volta(para(h, q) - h.a)) > 1.1 and d > .7:
			continue
		if leva() >= cabe():
			if t > _cheia:
				_cheia = t + 4
				_ev("cheia", q)
			return
		q.hp -= forca
		if q.hp > 0:
			_ev("bate", q)
			continue
		var c: Dictionary = Mosteiro.COLHE[q.tipo]
		var n := mini(c.q + h.bon.colhe, cabe() - leva())
		mochila[c.rec] += n
		m.tira(q)
		_ev("colhe", q, {"rec": c.rec, "n": n})


func _ve_acao() -> void:
	acao = null
	if h.morto:
		return
	if casa:
		for o in m.obras:
			if dist(h, o) < o.r + 2.4:
				var q: Dictionary = Mosteiro.OBRAS[o.k]
				acao = {"k": "obra", "q": o.k, "t": ("Entrar n" if base.obras.has(o.k) else "Reconstruir ") + q.a}
		if dist(h, m.portao) < 3.6:
			acao = {"k": "parte", "t": "Sair para o vale"}
		return
	if ini.any(func(e): return e.hp > 0 and e.est != "dorme" and dist(e, h) < 13):
		return
	for o in m.oratorios:
		if not o.usado and dist(h, o) < 3:
			acao = {"k": "oratorio", "q": o, "t": "Abrir o oratório"}
			return
	for c in cand:
		if c.acesa and dist(h, c) < 3.4:
			acao = {"k": "volta", "t": "Voltar ao mosteiro"}


func _abre_portal() -> void:
	portal = {"x": m.chefe.cx, "z": m.chefe.cz, "t": 0.0, "usado": false}


func _lugar(s: Dictionary) -> Dictionary:
	for k in 40:
		var x: float = (s.x + 1.2 + rnd() * (s.w - 2.4)) * T
		var z: float = (s.z + 1.2 + rnd() * (s.h - 2.4)) * T
		if m.livre(x, z):
			return {"x": x, "z": z}
	return {"x": s.cx, "z": s.cz}


## Candeias: uma no começo, uma antes do chefe e algumas no caminho, sempre num canto fora dos corredores
func _poe_candeias() -> void:
	var resto := m.salas.filter(func(s): return s.i != 0 and s.i != m.inicio.i and s.i != m.perto.i)
	resto.sort_custom(func(a, b): return a.dist < b.dist if a.dist != b.dist else a.i < b.i)
	var quer := [m.inicio]
	if m.perto.i != m.inicio.i:
		quer.append(m.perto)
	var n := maxi(1, floori(resto.size() / 3.0 + .5))
	for k in n:
		var s: Dictionary = resto[mini(resto.size() - 1, int((k + rnd()) * resto.size() / n))]
		if not quer.any(func(q): return q.i == s.i):
			quer.append(s)
	for s in quer:
		var cantos := []
		for c in [[1, 1], [s.w - 2, 1], [1, s.h - 2], [s.w - 2, s.h - 2]]:
			var a: int = s.x + c[0]
			var b: int = s.z + c[1]
			if m.chao[b * N + a] == 1:
				cantos.append([a, b])
		var fora := cantos.filter(func(c): return not m.corr[c[1] * N + c[0]])
		if fora.is_empty():
			fora = cantos
		var sorteio := rnd()
		var c: Array = [s.ci, s.cj] if fora.is_empty() else fora[int(sorteio * fora.size())]
		var i := cand.size()
		cand.append({"i": i, "x": (c[0] + .5) * T, "z": (c[1] + .5) * T, "acesa": i == 0, "dentro": false, "fechada": false, "av": 0.0})


## Onde o herói reaparece: ao lado da última candeia, olhando para a sala
func no_ponto() -> Dictionary:
	var c: Dictionary = cand[ponto]
	var s := m.sala_de(c.x, c.z)
	var a := para(c, {"x": s.cx, "z": s.cz})
	return {"x": c.x + sin(a) * 1.7, "z": c.z + cos(a) * 1.7, "a": a}


func guarda_fase() -> Dictionary:
	return {
		"v": 1, "sem": sem, "mortos": ids_mortos.keys(), "ponto": ponto, "vistas": vistas.keys(),
		"acesas": cand.filter(func(c): return c.acesa).map(func(c): return c.i),
		"itens": itens.map(func(i): return {"x": i.x, "z": i.z, "it": i.it, "poc": i.poc}),
	}


static func fase_valida(f: Variant) -> bool:
	if not f is Dictionary or f.get("v") != 1 or not f.get("sem") is int or not f.get("ponto") is int:
		return false
	for k in ["mortos", "acesas", "vistas", "itens"]:
		if not f.get(k) is Array:
			return false
	return f.itens.all(func(i): return i is Dictionary and i.has_all(["x", "z", "it", "poc"]) and i.x is float and i.z is float and (i.poc or Itens.valido(i.it)))


func poe_inimigo(tipo: String, x: float, z: float, sala: int, elite := "", acordado := false) -> Dictionary:
	var f: Dictionary = TIPOS[tipo]
	var forte := 1.3 if elite else 1.0
	var e := {
		"id": _id(), "tipo": tipo, "elite": elite, "x": x, "z": z, "a": rnd() * 7, "r": f.r * forte,
		"hp": f.hp * pow(1.95, prof - 1) * (4.2 if elite else 1.0), "d": f.d * pow(1.85, prof - 1) * forte,
		"v": f.v * (1.45 if elite == "veloz" else 1.0) * (.92 + rnd() * .16), "est": "segue" if acordado else "dorme",
		"t": 0.0, "dur": 1.0, "g": "", "tr": false, "cd": rnd() * 1.2, "tonto": 0.0, "dor": 0.0, "vx": 0.0, "vz": 0.0, "sala": sala, "esc": 0.0, "cdE": 3.0,
		"fase": 0, "nasce": .5 if acordado else 0.0, "lado": -1.0 if rnd() < .5 else 1.0, "queb": 0.0, "pausa": 0.0, "anda": 0.0, "post": 0.0,
		"pego": false, "ult": "", "n": 0, "imortal": false, "treino": false, "bx": null, "bz": null,
	}
	e.hpM = e.hp
	e.postM = 150.0 if tipo == "chefe" else 75.0 if elite else 50.0 if tipo == "bruto" else 0.0
	e.nome = "O Gigante do Vale" if vale and tipo == "chefe" else CHEFES[(prof - 1) % 4] if tipo == "chefe" else "%s %s" % [f.n, ELITES[elite]] if elite else f.n
	ini.append(e)
	return e


# ---------- dano ----------
## o: emp empurrão, a ângulo, tonto, hab habilidade, furia luz ganha, post postura
func fere(e: Dictionary, base: float, o := {}) -> bool:
	if e.hp <= 0 or e.nasce > 0:
		return false
	var A: Dictionary = h.A
	var crit: bool = rnd() < A.crit
	var d: float = base * (.9 + rnd() * .2) * (A.critd if crit else 1.0)
	if e.esc > 0:
		d *= .25
	if e.queb > 0:
		d *= 1.35
	e.hp -= d
	if e.imortal:
		e.hp = maxf(1, e.hp)
	e.dor = .14
	var leve := 0.0 if e.tipo == "chefe" else .35 if e.elite or e.tipo == "bruto" else 1.0
	var ang: float = o.a if o.has("a") else para(h, e)
	var emp: float = o.get("emp", 0) * leve
	e.vx += sin(ang) * emp
	e.vz += cos(ang) * emp
	var tonto: float = o.get("tonto", 0)
	if tonto and e.tipo != "chefe" and not (e.est == "arma" and tonto < .4):
		e.tonto = maxf(e.tonto, tonto * (.5 if e.elite else 1.0))
		if e.est == "arma" and not e.postM:
			e.est = "segue"
			e.cd = .5
	if e.postM and not e.queb and e.est != "dorme":
		e.post += o.get("post", 0)
		if e.post >= e.postM and e.hp > 0:
			e.post = 0.0
			e.queb = 3.4 if e.tipo == "chefe" else 2.6
			e.est = "segue"
			e.cd = .5
			_ev("quebra", e)
	_acorda(e)
	if A.sede:
		h.hp = minf(A.vida, h.hp + d * A.sede)
	if o.get("furia", 0):
		h.fur = minf(100, h.fur + o.furia * A.furia)
	_ev("acerta", e, {"d": maxi(1, roundi(d)), "crit": crit, "bloq": e.esc > 0})
	if e.hp <= 0:
		_morre(e, o.get("hab", ""))
	return true


func _acorda(e: Dictionary) -> void:
	if e.est != "dorme":
		return
	if e.tipo == "chefe":
		_ev("chefe", e)
	for q in ini:
		if q.sala == e.sala and q.est == "dorme":
			q.est = "segue"
			q.cd = .3 + rnd() * .9


func _cai(e: Dictionary, it: Variant) -> void:
	var a := rnd() * 7
	var d := .6 + rnd() * 1.2
	var p := {"x": e.x + sin(a) * d, "z": e.z + cos(a) * d}
	m.colide(p, .5)
	if not m.livre(p.x, p.z) or not m.visao(e.x, e.z, p.x, p.z):
		p.x = e.x
		p.z = e.z
	itens.append({"id": _id(), "x": p.x, "z": p.z, "t": 0.0, "it": it, "poc": it == null, "fora": false})


func _morre(e: Dictionary, hab: String) -> void:
	e.hp = 0.0
	mortos += 1
	ids_mortos[e.id] = true
	if e.has("pessoa"):
		base.gente.append(e.pessoa)
		poe_gente(e.pessoa, e)
		_ev("livre", e, e.pessoa)
	else:
		_ev("morre", e, hab)
	if e.treino:
		return
	if hab == "contra" and h.A.asp.has("cacador"):
		h.esq = mini(h.A.esq, h.esq + 1)
	h.xp += TIPOS[e.tipo].xp * pow(1.22, prof - 1) * (4 if e.elite else 1)
	while h.xp >= xp_para(h.nivel):
		h.xp -= xp_para(h.nivel)
		h.nivel += 1
		h.pontos += 1
		recalcula(h)
		h.hp = float(h.A.vida)
		_ev("nivel", h)
	var nv: int = prof * 2 - 1 + (h.nivel >> 2)
	if e.tipo == "chefe":
		_cai(e, Itens.cria(rnd, nv + 1, 3))
		_cai(e, Itens.cria(rnd, nv, 1))
		_cai(e, Itens.cria(rnd, nv, 1))
		_cai(e, null)
		for q in ini:
			if q.hp > 0 and q.sala == e.sala:
				q.hp = 0.0
				ids_mortos[q.id] = true
				_ev("morre", q, "")
		if base != null:
			mochila.ferro += 6
		_abre_portal()
		for p in proj:
			if not p.meu:
				p.fora = true
		ondas = []
		_ev("portal", portal)
	elif e.elite:
		_cai(e, Itens.cria(rnd, nv, 1))
		if rnd() < .5:
			_cai(e, null)
	else:
		if rnd() < .085:
			_cai(e, Itens.cria(rnd, nv))
		if rnd() < .07:
			_cai(e, null)
	if e.elite == "brasa":
		for i in 8:
			_fogo(e, i / 8.0 * PI * 2, 5.5)


func _fere_heroi(d: float, de: Variant) -> void:
	if h.morto:
		return
	if h.invul > 0:
		_perfeita(de)
		return
	var A: Dictionary = h.A
	d *= (1 - A.arm / (A.arm + 60.0 + prof * 22)) * (1 - A.def)
	if h.acao and h.acao.tipo == "giro":
		d *= .75
	h.hp -= d
	if treino:
		h.hp = maxf(h.hp, A.vida * .4)
	h.dor = .25
	h.ultDano = 0.0
	_ev("ferido", h, roundi(d))
	if A.esp and de and dist(de, h) < 3.5:
		fere(de, d * A.esp * 2)
	if h.hp <= 0:
		h.hp = 0.0
		h.morto = true
		h.acao = null
		_ev("morreu", h)


## Inimigos vivos dentro de um círculo
func _area(x: float, z: float, r: float) -> Array:
	var L := []
	for e in ini:
		if e.hp > 0:
			var dx: float = e.x - x
			var dz: float = e.z - z
			if sqrt(dx * dx + dz * dz) < r + e.r:
				L.append(e)
	return L


func _acha(id: Variant) -> Variant:
	if id == null:
		return null
	for e in ini:
		if e.id == id and e.hp > 0:
			return e
	return null


## O inimigo visível mais perto; com um ângulo, prefere quem está naquela direção
func mais_perto(r: float, ang: Variant = null) -> Variant:
	var b: Variant = null
	var menor := 1e9
	for e in ini:
		if e.hp <= 0 or e.nasce > 0:
			continue
		var d: float = dist(h, e) - e.r
		if d >= r:
			continue
		var c := d
		if ang != null:
			c += absf(volta(para(h, e) - ang)) * 1.2
		if c < menor and m.visao(h.x, h.z, e.x, e.z):
			menor = c
			b = e
	return b


func _rumo(o: Dictionary, x: float, z: float, r: float, cache: Dictionary) -> Array:
	if m.visao(o.x, o.z, x, z, r * .9):
		var dx: float = x - o.x
		var dz: float = z - o.z
		var d := sqrt(dx * dx + dz * dz)
		return [dx / d, dz / d] if d else [0.0, 0.0]
	var k := Mapa.cel(z) * N + Mapa.cel(x)
	if cache.get("k") != k:
		cache.k = k
		cache.D = m.campo(x, z, 999)
	return m.desce(cache.D, o.x, o.z)


# ---------- herói ----------
## Esquivar no instante do golpe: ganha luz e abre o contragolpe
func _perfeita(de: Variant) -> void:
	if not h.janela > 0:
		return
	h.janela = 0.0
	h.contra = 2.0
	h.contraId = de.id if de else null
	h.fur = minf(100, h.fur + 15 * h.A.furia)
	_ev("perfeita", h, de)


func _heroi(inp: Dictionary, dt: float) -> void:
	var A: Dictionary = h.A
	for k in ["invul", "dor", "comboT", "contra", "buf", "janela"]:
		h[k] = maxf(0, h[k] - dt)
	if not h.comboT:
		h.combo = 0
	h.ultDano += dt
	if h.esq < A.esq:
		h.esqT += dt
		if h.esqT >= RECESQ * A.rec:
			h.esqT = 0.0
			h.esq += 1
	if h.cura > 0:
		var q := minf(h.cura, A.vida * .4 * dt)
		h.cura -= q
		h.hp = minf(A.vida, h.hp + q)
	# um comando dado um pouco cedo espera a vez
	for k in ["esq", "pod", "poc"]:
		if inp[k]:
			h.fila = {"k": k, "t": .25}
	if h.fila:
		h.fila.t -= dt
		if h.fila.t < 0:
			h.fila = null
	# mira: no toque, gruda no alvo atual até ele cair, fugir ou o polegar apontar para outro lado
	var anda: bool = inp.mx or inp.mz
	var vira_p: float = atan2(inp.mx, inp.mz) if anda else h.a
	var ac: Variant = h.acao
	var alvo: Variant = null
	if inp.auto:
		alvo = _acha(h.alvoId)
		if not alvo or dist(h, alvo) - alvo.r > 5 or anda and absf(volta(para(h, alvo) - vira_p)) > 1.2 or not m.visao(h.x, h.z, alvo.x, alvo.z):
			alvo = mais_perto(9, vira_p)
		h.alvoId = alvo.id if alvo else null
	else:
		alvo = _acha(inp.alvo)
	var mira: float = h.a
	var rec: Variant = null
	if inp.auto:
		if not alvo and inp.atacar and base != null:  # sem inimigo por perto, atacar serve para colher
			rec = recurso_perto(2.2 if anda else 5.0, vira_p)
		mira = para(h, alvo) if alvo else para(h, rec) if rec else vira_p
	elif inp.mira:
		mira = para(h, inp.mira)
	if inp.atacar:
		h.buf = .22
		h.bufA = mira
	elif h.buf > 0 and not inp.auto:
		mira = h.bufA
	if h.fila and h.fila.k == "poc":
		h.fila = null
		_bebe()
	var preso: bool = ac != null and ac.tipo in ["sal", "final", "contra", "luz"]
	if h.fila and not preso:
		if h.fila.k == "esq":
			if not ac or ac.tipo != "esq":
				h.fila = null
				if h.esq > 0:
					_esquiva(vira_p if anda else h.a if inp.auto else mira)
		elif not ac or ac.tipo == "golpe" and ac.feito:
			h.fila = null
			_usa_poder(inp, alvo, mira)
	var mx: float = inp.mx
	var mz: float = inp.mz
	var quer: bool = h.buf > 0
	var alc: float = 2.5 * A.area
	if not anda:
		var d: Array = []
		if alvo and inp.atacar and not inp.parado and dist(h, alvo) > (7.0 if h.contra > 0 else alc + alvo.r - .5):
			d = _rumo(h, alvo.x, alvo.z, .5, h.g1)
			quer = false
		elif rec and dist(h, rec) - rec.r > 1.5:
			d = _rumo(h, rec.x, rec.z, .5, h.g1)
			if not d[0] and not d[1]:
				d = [sin(mira), cos(mira)]
			quer = false
		elif inp.destino and not inp.atacar and dist(inp.destino, h) > .35:
			d = _rumo(h, inp.destino.x, inp.destino.z, .5, h.g2)
		if d:
			mx = d[0]
			mz = d[1]
	if not h.acao and quer:
		_comeca_golpe(mira)
	var mov := [mx, mz, A.vel, 0.0, 0.0]  # direção x e z, velocidade, impulso x e z
	if h.acao:
		_age(h.acao, mov, alc, dt)
	mx = mov[0]
	mz = mov[1]
	if vale:
		var p := m.contorna(h, mx, mz, .5)
		mx = p[0]
		mz = p[1]
	var n := sqrt(mx * mx + mz * mz)
	if n > 0:
		var k := maxf(1, n)
		mx /= k
		mz /= k
		if not h.acao or h.acao.tipo == "giro":
			h.a = volta(h.a + volta(atan2(mx, mz) - h.a) * (1 - exp(-dt * 18)))
	h.anda += (minf(1, n) - h.anda) * (1 - exp(-dt * 14))
	if not h.acao or h.acao.tipo != "sal":
		for i in 2:
			h.x += (mx * mov[2] + mov[3]) * dt / 2
			h.z += (mz * mov[2] + mov[4]) * dt / 2
			m.colide(h, .5)


func _bebe() -> void:
	var A: Dictionary = h.A
	if h.poc <= 0 or h.hp >= A.vida:
		return
	h.poc -= 1
	h.cura += A.vida * .45 * (1 + A.cura)
	_ev("pocao", h)
	if A.asp.has("sentinela"):
		for e in _area(h.x, h.z, 5):
			fere(e, A.dano * .6, {"emp": 6, "tonto": 1.2, "post": 20})
		_ev("onda", h, {"r": 5.0, "c": "#ffe9b0"})


func _esquiva(a: float) -> void:
	h.esq -= 1
	h.janela = .45
	h.esqDe = {"x": h.x, "z": h.z}
	h.acao = {"tipo": "esq", "t": 0.0, "dur": .3, "a": a, "feito": false}
	h.a = a
	h.invul = maxf(h.invul, .36)
	if h.A.asp.has("brasa"):
		avisos.append({"id": _id(), "x": h.x, "z": h.z, "r": 3 * h.A.area, "t": 0.0, "dur": .55, "d": h.A.dano * 1.6, "fora": false})
	_ev("esquiva", h)


func _usa_poder(inp: Dictionary, alvo: Variant, mira: float) -> void:
	var p: String = h.poder if h.nivel >= PODERES[h.poder].niv else "sal"
	if h.fur < LUZ:
		_ev("semLuz", h)
		return
	h.fur -= LUZ
	h.a = mira
	_ev("poder", h, p)
	match p:
		"giro":
			h.acao = {"tipo": "giro", "t": 0.0, "tic": 0.0, "dur": 1.5, "feito": false}
		"luz":
			h.acao = {"tipo": "luz", "t": 0.0, "dur": .6, "feito": false}
			h.invul = maxf(h.invul, .6)
		"sal":
			var o: Dictionary = h
			if inp.auto:
				o = alvo if alvo else {"x": h.x + sin(h.a) * 4, "z": h.z + cos(h.a) * 4}
			elif inp.mira:
				o = inp.mira
			var q := {"x": h.x, "z": h.z}
			var u := minf(9.5, dist(h, o))
			while u > 0:
				var x: float = h.x + sin(mira) * u
				var z: float = h.z + cos(mira) * u
				if m.livre(x, z):
					q = {"x": x, "z": z}
					break
				u -= .4
			m.colide(q, .55)
			h.acao = {"tipo": "sal", "t": 0.0, "dur": .52, "de": {"x": h.x, "z": h.z}, "ate": q, "feito": false}
			h.invul = maxf(h.invul, .56)


## Decide entre golpe final, contragolpe e o combo de três golpes
func _comeca_golpe(mira: float) -> void:
	h.buf = 0.0
	for e in ini:
		if e.hp > 0 and e.queb > .3 and dist(h, e) - e.r < 3.6:
			h.a = para(h, e)
			h.acao = {"tipo": "final", "t": 0.0, "dur": .85, "id": e.id, "feito": false}
			h.invul = maxf(h.invul, .9)
			_ev("preFinal", h, e)
			return
	if h.contra > 0:
		var ca: Variant = _acha(h.contraId)
		if not ca or dist(h, ca) - ca.r >= 7 or not m.visao(h.x, h.z, ca.x, ca.z):
			ca = mais_perto(7, mira)
		if ca:
			h.contra = 0.0
			h.a = para(h, ca)
			h.acao = {"tipo": "contra", "t": 0.0, "dur": .34, "v": maxf(0, dist(h, ca) - ca.r - 1.1) / .17, "feito": false}
			h.invul = maxf(h.invul, .34)
			_ev("contra", h)
			return
	h.combo = h.combo % 3 + 1 if h.comboT > 0 else 1
	h.a = mira
	h.acao = {"tipo": "golpe", "t": 0.0, "dur": [0, .38, .38, .62][h.combo] / h.A.velAtq, "n": h.combo, "feito": false}
	h.comboT = 1.1
	_ev("golpe", h, h.combo)


## Um instante da ação em curso. mov = [direção x, z, velocidade, impulso x, z]
func _age(q: Dictionary, mov: Array, alc: float, dt: float) -> void:
	var A: Dictionary = h.A
	q.t += dt
	var u: float = q.t / q.dur
	match q.tipo:
		"golpe":  # 1 e 2: cortes largos, um para cada lado. 3: pancada reta, estreita, longa e pesada
			var f: bool = q.n == 3
			mov[2] *= .12 if f else .3
			if u < .45:
				var e: Variant = mais_perto(3.4, h.a)
				if not e or dist(h, e) - e.r > .9:
					_vai(mov, 6.5 if f else 4.0)
			if not q.feito and u >= .45:
				q.feito = true
				var n := 0
				var lado: float = [0, .8, -.8, 0][q.n]
				for e in _area(h.x, h.z, alc * 1.35 if f else alc):
					if absf(volta(para(h, e) - h.a)) < (.55 if f else 1.1) or dist(h, e) < e.r + .7:
						n += int(fere(e, A.dano * (2 if f else 1), {"emp": 13 if f else 4, "tonto": .5 if f else .2, "furia": 9 if f else 6, "a": h.a + lado, "post": 8.0 if f else 2.5, "hab": "golpe"}))
				if base != null and not casa:
					_colhe(alc, 2 if f else 1)
				_ev("corte", h, {"n": n, "f": f})
				if f and A.asp.has("lume"):
					proj.append({"id": _id(), "meu": true, "luz": true, "fogo": false, "x": h.x, "z": h.z, "a": h.a, "v": 17.0, "r": 1.1, "d": A.dano * 1.2, "t": 0.0, "vida": .6, "pegos": {}, "fora": false})
		"contra":
			mov[0] = 0.0
			mov[1] = 0.0
			if q.t < .17:
				_vai(mov, q.v)
			if not q.feito and q.t >= .17:
				q.feito = true
				var n := 0
				for e in _area(h.x, h.z, alc * 1.2):
					if absf(volta(para(h, e) - h.a)) < 1.2:
						n += int(fere(e, A.dano * 2.8, {"emp": 9, "tonto": 1.0, "furia": 8, "post": 42, "hab": "contra"}))
				_ev("corteContra", h, {"n": n})
		"final":
			mov[0] = 0.0
			mov[1] = 0.0
			var e: Variant = null
			for i in ini:
				if i.id == q.id:
					e = i
			if e and u < .5 and dist(h, e) - e.r > 1:
				_vai(mov, 9)
			if not q.feito and u >= .55:
				q.feito = true
				if e and e.hp > 0:
					fere(e, A.dano * 6, {"emp": 12, "hab": "final", "furia": 25})
					e.queb = minf(e.queb, .25)
				_ev("final", h, e)
		"giro":
			mov[2] *= .9
			q.tic -= dt
			if q.tic <= 0:
				q.tic = .22
				var n := 0
				for e in _area(h.x, h.z, 2.8 * A.area):
					n += int(fere(e, A.dano * .75, {"emp": 0.0 if A.asp.has("vortice") else 1.5, "tonto": .15, "post": 3, "hab": "giro"}))
				_ev("gira", h, n)
			if A.asp.has("vortice"):
				for e in _area(h.x, h.z, 6.5):
					if e.tipo != "chefe" and dist(h, e) > 1.6:
						var a := para(e, h)
						e.vx += sin(a) * 26 * dt
						e.vz += cos(a) * 26 * dt
		"esq":
			mov[0] = 0.0
			mov[1] = 0.0
			var k := 20 * (1.25 - .5 * u)
			mov[3] = sin(q.a) * k
			mov[4] = cos(q.a) * k
		"sal":
			mov[0] = 0.0
			mov[1] = 0.0
			var k := minf(1, u)
			h.x = q.de.x + (q.ate.x - q.de.x) * k
			h.z = q.de.z + (q.ate.z - q.de.z) * k
			h.alt = sin(k * PI) * 3
			if u >= 1:
				h.alt = 0.0
				var r: float = 3.7 * A.area
				for e in _area(h.x, h.z, r):
					fere(e, A.dano * 2.6, {"emp": 8, "tonto": 1.0, "post": 24, "hab": "sal"})
				_ev("impacto", h, {"r": r})
				if A.asp.has("eco"):
					avisos.append({"id": _id(), "x": h.x, "z": h.z, "r": r * 1.15, "t": 0.0, "dur": .7, "d": A.dano * 1.7, "fora": false})
		"luz":
			mov[2] = 0.0
			if not q.feito and u > .45:
				q.feito = true
				var r: float = 7.5 * A.area
				for e in _area(h.x, h.z, r):
					fere(e, A.dano * 1.9, {"emp": 11, "tonto": 1.8, "post": 28, "hab": "luz"})
				h.hp = minf(A.vida, h.hp + A.vida * .15)
				proj = proj.filter(func(p): return p.meu)
				_ev("clarao", h, {"r": r})
	if q.t >= q.dur:
		h.acao = null


func _vai(mov: Array, v: float) -> void:
	mov[3] = sin(h.a) * v
	mov[4] = cos(h.a) * v


# ---------- inimigos ----------
## Todo golpe tem preparo; TRAVA segundos antes de bater a arma brilha e a direção não muda mais
func _arma(e: Dictionary, tempo: float, g: String) -> void:
	e.est = "arma"
	e.t = 0.0
	e.dur = tempo
	e.g = g
	e.tr = false


## Poucos atacam ao mesmo tempo; os outros rondam
func _vaga(e: Dictionary) -> bool:
	var c: bool = e.tipo in CORPO
	var n := 0
	for q in ini:
		if q.hp > 0 and q.est == "arma" and q.tipo != "chefe" and (q.tipo in CORPO) == c:
			n += 1
	return n < (3 if prof > 2 else 2)


func _golpeia(e: Dictionary, r: float, ab: float, d: float) -> void:
	var q := dist(e, h)
	if q < r + .45 and (absf(volta(para(e, h) - e.a)) < ab or q < e.r + .6):
		_fere_heroi(d, e)
	elif h.janela > 0 and dist(e, h.esqDe) < r + 1:
		_perfeita(e)


func _fogo(e: Dictionary, a: float, v := 7.0) -> void:
	proj.append({"id": _id(), "meu": false, "luz": false, "fogo": true, "x": e.x, "z": e.z, "a": a, "v": v, "r": .38, "d": e.d * .7, "t": 0.0, "vida": 2.4, "fora": false})


func _vira(e: Dictionary, dt: float, q := 9.0) -> void:
	e.a = volta(e.a + volta(para(e, h) - e.a) * (1 - exp(-dt * q)))


func _anda(e: Dictionary, x: float, z: float, k: float, dt: float) -> void:
	if vale:
		var p := m.contorna(e, x, z, e.r)
		x = p[0]
		z = p[1]
	e.x += x * e.v * k * dt
	e.z += z * e.v * k * dt
	e.anda = k


func _segue(e: Dictionary, ve: bool, d: float, dt: float) -> void:
	var p: Array = [(h.x - e.x) / d, (h.z - e.z) / d] if ve else m.desce(_campo, e.x, e.z)
	_anda(e, p[0], p[1], 1, dt)
	e.a = volta(e.a + volta(atan2(p[0], p[1]) - e.a) * (1 - exp(-dt * 9)))


func _ronda(e: Dictionary, rec: float, dt: float) -> void:
	_vira(e, dt)
	_anda(e, cos(e.a) * e.lado * .6 - sin(e.a) * rec, -sin(e.a) * e.lado * .6 - cos(e.a) * rec, .45, dt)
	if rnd() < dt * .6:
		e.lado *= -1


## Depois de uma queda, quem voltou a dormir ainda tem contagens correndo; até lá ninguém é pulado
var _agitado := -1.0


func _inimigo(e: Dictionary, dt: float) -> void:
	if vale:
		if e.est == "dorme" and e.has("rota"):
			_patrulha(e, dt)
		elif e.est == "segue" and e.tipo != "chefe" and (absf(e.x - h.x) > 27 or absf(e.z - h.z) > 27):
			_desiste(e)
	if t > _agitado and e.est == "dorme" and (absf(e.x - h.x) > 12 or absf(e.z - h.z) > 12):
		return
	for k in ["dor", "tonto", "esc", "nasce", "queb", "pausa"]:
		if e[k] > 0:
			e[k] = maxf(0, e[k] - dt)
	e.post = maxf(0, e.post - 3 * dt)
	var d := dist(e, h)
	if e.est == "dorme":
		if not treino and d < 11.5 and not h.morto and m.visao(e.x, e.z, h.x, h.z):
			_acorda(e)
		return
	var at := exp(-dt * 9)
	e.x += e.vx * dt
	e.z += e.vz * dt
	e.vx *= at
	e.vz *= at
	e.anda = 0.0
	if e.tonto > 0 or e.nasce > 0 or e.queb > 0 or e.pausa > 0:
		m.colide(e, e.r)
		return
	e.cd -= dt
	var ve := m.visao(e.x, e.z, h.x, h.z)
	if e.elite and e.est != "arma":
		e.cdE -= dt
		if e.cdE <= 0 and d < 12 and ve:
			if e.elite == "escudo":
				e.cdE = 8.0
				e.esc = 2.6
				_ev("blinda", e)
			if e.elite == "brasa":
				e.cdE = 4.0
				for o in [-.35, 0.0, .35]:
					_fogo(e, para(e, h) + o)
				_ev("flecha", e)
	if h.morto:
		e.est = "segue"
		m.colide(e, e.r)
		return
	if e.est == "arma":
		e.t += dt
		if not e.tr:
			_vira(e, dt, 5.0 if e.tipo == "chefe" else 8.0)
			if e.t >= e.dur - TRAVA and e.g != "corre" and e.g != "chama":
				e.tr = true
				_ev("brilho", e)
	if e.tipo == "chefe":
		_chefe(e, dt, d, ve)
	elif e.est == "arma":
		if e.t >= e.dur:
			_solta_golpe(e)
	else:
		var tipo: String = e.tipo
		var pode: bool = e.cd <= 0 and ve and _vaga(e)
		if tipo in CORPO:
			var al: float = e.r + {"esqueleto": 1.35, "bruto": 2.1, "diabrete": 1.3}[tipo]
			if d < al and ve:
				if pode:
					_arma(e, {"esqueleto": .7 if e.elite else .6, "bruto": .95, "diabrete": .62}[tipo], {"esqueleto": "corte", "bruto": "pancada", "diabrete": "explode"}[tipo])
					_ev("prepAtaque", e)
				else:
					_ronda(e, .8 if e.cd <= 0 else .15, dt)
			elif ve and d < 3.6 and e.cd <= 0 and not _vaga(e):
				_ronda(e, 0, dt)
			else:
				_segue(e, ve, d, dt)
		else:
			_vira(e, dt)
			if not ve or d > TIPOS[tipo].alc:
				_segue(e, ve, d, dt)
			elif pode:
				_arma(e, .7, "flecha" if tipo == "arqueiro" else "fogo")
				_ev("prepAtaque", e)
			else:
				_ronda(e, .8 if d < 5.5 else 0.0, dt)
	if m.colide(e, e.r) and rnd() < dt * 4:
		e.lado *= -1


func _solta_golpe(e: Dictionary) -> void:
	e.est = "segue"
	match e.g:
		"corte":
			_golpeia(e, e.r + 1.7, 1, e.d)
			_ev("ataca", e)
			e.cd = .6 + rnd() * .6
			e.pausa = .3
		"pancada":
			_golpeia(e, e.r + 2.9, .75, e.d)
			_ev("pancada", e)
			e.cd = 1.2
			e.pausa = .9
		"flecha":
			proj.append({"id": _id(), "meu": false, "luz": false, "fogo": false, "x": e.x, "z": e.z, "a": e.a, "v": 13.5, "r": .3, "d": e.d, "t": 0.0, "vida": 1.6, "fora": false})
			_ev("flecha", e)
			e.cd = 1.7 + rnd()
		"fogo":
			for o in ([-.3, 0.0, .3] if prof > 1 else [0.0]):
				_fogo(e, e.a + o, 7.5)
			_ev("flecha", e)
			e.cd = 2 + rnd()
		"explode":
			_golpeia(e, 2.4, 7, e.d)
			e.hp = 0.0
			ids_mortos[e.id] = true
			_ev("morre", e, "explode")
			mortos += 1


func _fim_chefe(e: Dictionary, pausa: float, fase: int) -> void:
	e.est = "segue"
	e.pausa = pausa
	e.cd = [.7, .45, .25][fase]


func _onda_chefe(e: Dictionary) -> void:
	ondas.append({"id": _id(), "x": e.x, "z": e.z, "r": 1.5, "v": 8.5, "max": 15.0, "d": e.d * .7, "de": e.id, "pego": false})
	_ev("ondaChefe", e)


func _prepara_chefe(e: Dictionary, g: String, tempo: float, fase: int) -> void:
	_arma(e, tempo * (.9 + rnd() * .35 if fase else 1.0), g)
	_ev("prepAtaque", e)


## O chefe se lê pelo corpo: espada de lado = varrida, no alto = pancada reta, agachado = investida, cravada = onda
func _chefe(e: Dictionary, dt: float, d: float, ve: bool) -> void:
	var fase := 2 if e.hp < e.hpM * .33 else 1 if e.hp < e.hpM * .66 else 0
	if fase > e.fase and e.est == "segue":
		e.fase = fase
		_arma(e, 1, "chama")
		_ev("fase", e)
		var n := mini(6, 1 + prof + fase)
		for i in n:
			var a := float(i) / n * PI * 2
			var p := {"x": e.x + sin(a) * 6, "z": e.z + cos(a) * 6}
			m.colide(p, .6)
			if not m.livre(p.x, p.z):
				p.x = e.x
				p.z = e.z
			poe_inimigo("esqueleto", p.x, p.z, e.sala, "", true)
		return
	if e.est == "arma":
		if e.g == "corre":
			e.x += sin(e.a) * 23 * dt
			e.z += cos(e.a) * 23 * dt
			if not e.pego and d < e.r + 1.3:
				e.pego = true
				_fere_heroi(e.d, e)
			if m.colide(e, e.r):
				_ev("pancada", e)
				_fim_chefe(e, 1.7, fase)
				return
		if e.t < e.dur:
			return
		match e.g:
			"varre", "volta":
				var g: String = e.g
				_golpeia(e, 5.3, 1.25, e.d * .85)
				_ev("varrida", e, g)
				if g == "varre" and fase and rnd() < .7:
					_arma(e, .55, "volta")
				elif g == "volta" and fase == 2 and rnd() < .5:
					_prepara_chefe(e, "esmaga", .8, fase)
				else:
					_fim_chefe(e, .6, fase)
			"esmaga":
				_golpeia(e, 6.6, .42, e.d * 1.25)
				_ev("pancada", e)
				if fase:
					_onda_chefe(e)
				_fim_chefe(e, 1.3, fase)
			"agacha":
				_arma(e, .55, "corre")
				e.tr = true
				e.pego = false
				_ev("corre", e)
			"crava":
				_onda_chefe(e)
				e.n -= 1
				if e.n >= 0:
					e.t = e.dur - .6
					e.tr = false
				else:
					_fim_chefe(e, 1, fase)
			"corre":
				_fim_chefe(e, 1.1, fase)
			_:
				_fim_chefe(e, .2, fase)
		return
	if e.cd > 0:
		if d > 3.8:
			_segue(e, ve, d, dt)
		else:
			_vira(e, dt, 4)
		return
	if d > 13:
		_segue(e, ve, d, dt)
		return
	var op := ["varre", "varre", "esmaga", "crava"] if d < 6 else ["agacha", "agacha", "crava", "chega"]
	var g: String = op[int(rnd() * 4)]
	if g == e.ult:
		g = op[int(rnd() * 4)]
	e.ult = g
	if g == "chega":
		e.cd = .8
		return
	e.n = fase
	_prepara_chefe(e, g, {"varre": .85, "esmaga": 1.1, "agacha": .85, "crava": 1.0}[g], fase)


# ---------- um passo ----------
func passo(comando: Dictionary, dt: float) -> void:
	var inp := COMANDO.duplicate()
	inp.merge(comando, true)
	t += dt
	if not h.morto:
		_heroi(inp, dt)
	_tc -= dt
	if _tc <= 0:
		_tc = .25
		_campo = m.campo(h.x, h.z, 45)
		var s := m.sala_de(h.x, h.z)
		if s and not vistas.has(s.i):
			vistas[s.i] = true
			_ev("sala", s)
	var i := 0
	while i < ini.size():  # a lista pode crescer: o guardião chama ajudantes
		if ini[i].hp > 0:
			_inimigo(ini[i], dt)
		i += 1
	_separa()
	_move_perigos(dt)
	_pega_itens(dt)
	if treino:
		var s := m.inicio
		h.x = clampf(h.x, s.x * T + .6, (s.x + s.w) * T - .6)
		h.z = clampf(h.z, s.z * T + .6, (s.z + s.h) * T - .6)
	if base != null:
		_move_gente(dt)
		_tac -= dt
		if _tac <= 0:
			_tac = .15
			_ve_acao()
	if not h.morto:
		_ve_candeias(dt)
	if portal:
		portal.t += dt
		if not h.morto and not portal.usado and portal.t > 2 and dist(portal, h) < 1.4:
			portal.usado = true
			_ev("desce", h)
	if ini.size() > 90:
		ini = ini.filter(func(e): return e.hp > 0)


## Corpos não se atravessam, e ninguém fica preso dentro da parede
func _separa() -> void:
	var V := ini.filter(func(e): return e.hp > 0 and e.est != "dorme")
	var atravessa: bool = h.acao != null and h.acao.tipo in ["esq", "sal", "contra"]
	for i in V.size():
		var a: Dictionary = V[i]
		for j in range(i + 1, V.size()):
			var b: Dictionary = V[j]
			var dx: float = b.x - a.x
			var dz: float = b.z - a.z
			if absf(dx) > 4 or absf(dz) > 4:
				continue
			var d := sqrt(dx * dx + dz * dz)
			var f: float = a.r + b.r - d
			if f <= 0 or d < .001:
				continue
			var q: float = 0.0 if a.tipo == "chefe" else 1.0 if b.tipo == "chefe" else b.r * b.r / (a.r * a.r + b.r * b.r)
			a.x -= dx / d * f * q
			a.z -= dz / d * f * q
			b.x += dx / d * f * (1 - q)
			b.z += dz / d * f * (1 - q)
		if not atravessa:
			var dx: float = a.x - h.x
			var dz: float = a.z - h.z
			var d := sqrt(dx * dx + dz * dz)
			var f: float = a.r + .45 - d
			if f > 0 and d > .001:
				var q := 0.0 if a.tipo == "chefe" else .7
				a.x += dx / d * f * q
				a.z += dz / d * f * q
				h.x -= dx / d * f * (1 - q)
				h.z -= dz / d * f * (1 - q)
		m.colide(a, a.r)
	m.colide(h, .5)
	V.push_front(h)
	for o in V:
		if m.livre(o.x, o.z):
			o.bx = o.x
			o.bz = o.z
		elif o.bx != null:
			o.x = o.bx
			o.z = o.bz


func _move_perigos(dt: float) -> void:
	for q in avisos:
		q.t += dt
		if q.t < q.dur:
			continue
		q.fora = true
		for e in _area(q.x, q.z, q.r):
			fere(e, q.d, {"emp": 7, "tonto": .4, "post": 10, "a": atan2(e.x - q.x, e.z - q.z)})
		_ev("estoura", q)
	avisos = avisos.filter(func(q): return not q.fora)
	for w in ondas.duplicate():
		w.r += w.v * dt
		if not w.pego and not h.alt > .8 and absf(dist(w, h) - w.r) < .45:
			w.pego = true
			_fere_heroi(w.d, _acha(w.de))
	ondas = ondas.filter(func(w): return w.r < w.max)
	var i := 0
	while i < proj.size():
		var p: Dictionary = proj[i]
		i += 1
		p.t += dt
		p.x += sin(p.a) * p.v * dt
		p.z += cos(p.a) * p.v * dt
		if p.t > p.vida or (not m.livre(p.x, p.z) if p.meu else m.tapa(p.x, p.z)):
			p.fora = true
			continue
		if p.meu:
			for e in _area(p.x, p.z, p.r):
				if not p.pegos.has(e.id):
					p.pegos[e.id] = true
					fere(e, p.d, {"emp": 4, "a": p.a})
		elif dist(p, h) < p.r + .45 and not h.alt > .8:
			var protegido: bool = h.invul > 0
			_fere_heroi(p.d, null)
			if not protegido:
				p.fora = true
	proj = proj.filter(func(p): return not p.fora)


func _pega_itens(dt: float) -> void:
	for i in itens:
		i.t += dt
		if i.t < .45 or h.morto or dist(i, h) > 1.5:
			continue
		if i.poc:
			if h.poc >= 5:
				continue
			h.poc += 1
		else:
			if h.bolsa.size() >= 20:  # cheia: sai o item mais fraco
				var pior := 0
				for k in h.bolsa.size():
					if h.bolsa[k].poder <= h.bolsa[pior].poder:
						pior = k
				h.bolsa.remove_at(pior)
			h.bolsa.append(i.it)
		i.fora = true
		_ev("pega", h, i)
	itens = itens.filter(func(i): return not i.fora)


func _ve_candeias(dt: float) -> void:
	for c in cand:
		var d := dist(c, h)
		c.av = maxf(0, c.av - dt)
		if d > 3:
			c.dentro = false
		elif d < 1.7 and not c.dentro and not c.fechada:
			if ini.any(func(e): return e.hp > 0 and e.est != "dorme" and dist(e, h) < 13):
				if not c.av:
					c.av = 3.0
					_ev("candPerigo", c)
				continue
			var nova: bool = not c.acesa
			c.acesa = true
			c.dentro = true
			ponto = c.i
			h.hp = float(h.A.vida)
			h.cura = 0.0
			h.poc = maxi(h.poc, _pocoes())
			_ev("candeia", c, nova)
			if vale and nova and not faltam():
				var e := poe_inimigo("chefe", m.chefe.cx, m.chefe.cz, 0)
				e.hp *= .7
				e.hpM = e.hp
				_ev("desperta", e)


# ---------- escolhas do jogador ----------
static func equipa(her: Dictionary, i: int) -> void:
	if i < 0 or i >= her.bolsa.size():
		return
	var novo: Dictionary = her.bolsa.pop_at(i)
	var velho: Variant = her.eq[novo.e]
	if velho:
		her.bolsa.insert(i, velho)
	her.eq[novo.e] = novo
	recalcula(her)


func sorteia_melhorias() -> Array:
	var L := Itens.MELHORIAS.keys().filter(func(k): return h.mel.get(k, 0) < Itens.MELHORIAS[k].max)
	var o := []
	while o.size() < 3 and not L.is_empty():
		o.append(L.pop_at(int(rnd() * L.size())))
	return o


static func escolhe(her: Dictionary, k: String) -> void:
	if her.pontos < 1:
		return
	her.pontos -= 1
	her.mel[k] = her.mel.get(k, 0) + 1
	recalcula(her)
	if k == "folego":
		her.esq = mini(her.A.esq, her.esq + 1)


## Volta à última candeia; os inimigos vivos adormecem e o guardião recupera as forças
func renasce() -> void:
	_agitado = t + 60
	h.merge(no_ponto(), true)
	h.merge({"hp": float(h.A.vida), "morto": false, "acao": null, "invul": 2.0, "cura": 0.0, "alt": 0.0, "poc": maxi(h.poc, 2)}, true)
	proj = []
	avisos = []
	ondas = []
	for e in ini:
		if e.hp > 0:
			_desiste(e)
			if e.tipo == "chefe":
				e.hp = e.hpM
				e.fase = 0
				e.post = 0.0
				e.queb = 0.0
