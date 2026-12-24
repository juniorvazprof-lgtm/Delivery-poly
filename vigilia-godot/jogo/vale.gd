class_name Vale
extends RefCounted
## Monta a área aberta na mesma grade da masmorra: o vale, o riacho, as estradas,
## três acampamentos com candeia e as ruínas da capela. Sem desenho nem som.
## Em chao: 0 = encosta, 1 = chão, 2 = muro das ruínas, 3 = água. Em corr: 1 = estrada, 2 = ponte, 3 = piso da capela.

const N := Mapa.N
const T := Mapa.T
const MEIO := 32
## [centro, meio lado] em células. A câmera olha de (+x, +z): a chegada fica embaixo da tela e a capela em cima
const LUGARES := [[Vector2i(18, 18), 5], [Vector2i(46, 46), 4], [Vector2i(20, 41), 4], [Vector2i(43, 21), 4], [Vector2i(30, 28), 4]]


## completo: com ferro, ervas e oratórios, para as saídas do mosteiro
static func gera(rnd: Callable, completo := false) -> Mapa:
	var m := Mapa.new()
	m.aberto = true
	m._rnd = rnd
	m.chao.resize(N * N)
	m.corr.resize(N * N)
	var f1: float = rnd.call() * TAU
	var f2: float = rnd.call() * TAU
	for j in range(3, N - 3):
		for i in range(3, N - 3):
			var a := atan2(j - MEIO, i - MEIO)
			var r := 22.0 + 1.8 * sin(a * 3 + f1) + 1.2 * sin(a * 7 + f2)
			if Vector2(i - MEIO, j - MEIO).length() < r:
				m.chao[j * N + i] = 1
	# riacho: atravessa o vale de lado a lado da tela
	for k in range(-34, 35):
		var d := roundi(4 + 2.2 * sin(k * .16 + f1))
		for l in range(0, 4):
			var i := MEIO + floori((k + d + l) / 2.0)
			var j := MEIO + floori((d + l - k) / 2.0)
			if i > 1 and j > 1 and i < N - 2 and j < N - 2 and m.chao[j * N + i] == 1:
				m.chao[j * N + i] = 3
	for q in LUGARES:
		var n: int = q[1]
		var c: Vector2i = q[0]
		if m.salas.size() > 1:
			c += Vector2i(m._ri(-1, 1), m._ri(-1, 1))
		var s := {"i": m.salas.size(), "x": c.x - n, "z": c.y - n, "w": n * 2 + 1, "h": n * 2 + 1, "ci": c.x, "cj": c.y, "dist": 0, "cx": (c.x + .5) * T, "cz": (c.y + .5) * T}
		m.salas.append(s)
		for j in range(-n, n + 1):
			for i in range(-n, n + 1):
				if i * i + j * j <= (n + .5) * (n + .5):
					m.chao[(c.y + j) * N + c.x + i] = 1
	m.chefe = m.salas[0]
	m.inicio = m.salas[1]
	m.perto = m.salas[4]
	for par in [[1, 2], [1, 3], [1, 4], [2, 0], [4, 0], [3, 0]]:
		_estrada(m, m.salas[par[0]], m.salas[par[1]])
	_capela(m)
	if completo:
		_oratorios(m)
	_enche(m, completo)
	m._rnd = Callable()
	return m


## Estrada com uma curva leve. Onde cruza a água vira ponte
static func _estrada(m: Mapa, a: Dictionary, b: Dictionary) -> void:
	var p := Vector2(a.ci, a.cj)
	var q := Vector2(b.ci, b.cj)
	var lado: Vector2 = (q - p).orthogonal().normalized() * (m._rnd.call() * 6 - 3)
	var rota := []
	var n := int(p.distance_to(q) * 2)
	for k in n + 1:
		var u := float(k) / n
		var c: Vector2 = p.lerp(q, u) + lado * sin(u * PI)
		var i := roundi(c.x)
		var j := roundi(c.y)
		for v in range(-1, 2):
			for w in range(-1, 2):
				var z := (j + v) * N + i + w
				if m.chao[z] == 3 or m.corr[z] == 2:
					m.corr[z] = 2
				elif absi(v) + absi(w) < 2:
					m.corr[z] = 1
				m.chao[z] = 1
		if k % 6 == 0:
			rota.append([(i + .5) * T, (j + .5) * T])
	m.rotas.append(rota)


static func _capela(m: Mapa) -> void:
	var s := m.chefe
	for j in range(-4, 5):
		for i in range(-4, 5):
			var z: int = (s.cj + j) * N + s.ci + i
			m.chao[z] = 1
			m.corr[z] = 3
	# paredes do fundo quebradas; os lados da câmera ficam abertos
	for k in range(-5, 5):
		if k not in [-1, 0, 1]:
			m.chao[(s.cj - 5) * N + s.ci + k] = 2
			m.chao[(s.cj + k) * N + s.ci - 5] = 2


static func _cabe(m: Mapa, x: float, z: float, r: float, folga: float) -> bool:
	for a in 8:
		if not m.livre(x + sin(a * PI / 4) * (r + 1.5), z + cos(a * PI / 4) * (r + 1.5)):
			return false
	return m.redondos.all(func(q): return Vector2(q.x - x, q.z - z).length() > q.r + r + folga)


## Três oratórios de estrada, longe da chegada e uns dos outros
static func _oratorios(m: Mapa) -> void:
	for k in 600:
		if m.oratorios.size() == 3:
			return
		var x: float = (Mapa.cel((6 + m._rnd.call() * (N - 12)) * T) + .5) * T
		var z: float = (Mapa.cel((6 + m._rnd.call() * (N - 12)) * T) + .5) * T
		if m.corr[Mapa.cel(z) * N + Mapa.cel(x)] or not _cabe(m, x, z, .8, 3):
			continue
		if m.salas.any(func(q): return Vector2(q.cx - x, q.cz - z).length() < q.w * T / 2 + 2):
			continue
		if Vector2(m.inicio.cx - x, m.inicio.cz - z).length() < 22 or m.oratorios.any(func(q): return Vector2(q.x - x, q.z - z).length() < 20):
			continue
		m.poe_redondo(x, z, .8, "oratorio")
		m.oratorios.append({"x": x, "z": z, "usado": false})


static func _enche(m: Mapa, completo: bool) -> void:
	var s := m.inicio
	m.poe_redondo(s.cx - 5, s.cz - 5, .9, "cruzeiro")
	for k in [2, 3, 4]:
		s = m.salas[k]
		m.poe_redondo(s.cx, s.cz, .7, "fogueira")
		var giro: float = m._rnd.call() * TAU
		for a in 2:
			m.poe_redondo(s.cx + sin(giro + a * 2.1) * 6.2, s.cz + cos(giro + a * 2.1) * 6.2, 1.5, "tenda")
	for k in 420:
		var x: float = (6 + m._rnd.call() * (N - 12)) * T
		var z: float = (6 + m._rnd.call() * (N - 12)) * T
		var i := Mapa.cel(x)
		var j := Mapa.cel(z)
		# quase no centro da casa: o caminho automático contorna a casa inteira
		x = (i + .5) * T + (x - (i + .5) * T) * .3
		z = (j + .5) * T + (z - (j + .5) * T) * .3
		var sorte: float = m._rnd.call()
		var tipo := "arvore" if sorte < .74 else "pedra"
		if completo:  # nas saídas do mosteiro há mais pedra, e ferro só longe da chegada
			tipo = "arvore" if sorte < .5 else "ferro" if sorte > .8 and Vector2(m.inicio.cx - x, m.inicio.cz - z).length() > 24 else "pedra"
		var r := .45 if tipo == "arvore" else .95
		if m.corr[j * N + i] or m.salas.any(func(q): return Vector2(q.cx - x, q.cz - z).length() < q.w * T / 2 - 1):
			continue
		if m.redondos.size() < 130 and _cabe(m, x, z, r, 2.6):
			m.poe_redondo(x, z, r, tipo)
	if completo:
		for k in 300:
			var x: float = (6 + m._rnd.call() * (N - 12)) * T
			var z: float = (6 + m._rnd.call() * (N - 12)) * T
			if m.recursos.filter(func(q): return q.tipo == "erva").size() == 18:
				return
			if not m.corr[Mapa.cel(z) * N + Mapa.cel(x)] and _cabe(m, x, z, .35, .9):
				m.poe_erva(x, z)
