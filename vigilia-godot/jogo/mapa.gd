class_name Mapa
extends RefCounted
## Masmorra gerada: salas ligadas por corredores numa grade. Sem desenho nem som.

const T := 2.0  ## tamanho da célula em metros
const N := 64  ## lado da grade

var chao := PackedByteArray()  ## 0 = parede, 1 = piso, 2 = coluna
var corr := PackedByteArray()  ## 1 = corredor
var salas: Array[Dictionary] = []
var chefe: Dictionary
var inicio: Dictionary
var perto: Dictionary  ## sala ligada à do chefe

var aberto := false  ## área ao ar livre, montada por Vale
var redondos: Array[Dictionary] = []  ## árvores, pedras e tendas: {x, z, r, tipo}
var rotas: Array = []  ## caminho das patrulhas
var passa := PackedByteArray()  ## chao para quem procura caminho: conta também tendas, pedras e fogueiras
var recursos: Array[Dictionary] = []  ## o que dá para colher: parte dos redondos e as ervas
var oratorios: Array[Dictionary] = []
var obras: Array[Dictionary] = []  ## terrenos do mosteiro
var portao := {}
var _nid := 0
var _perto_de := {}  ## célula -> redondos que alcançam a célula

var _rnd: Callable


static func cel(v: float) -> int:
	return floori(v / T)


func livre(x: float, z: float) -> bool:
	var i := floori(x / T)
	var j := floori(z / T)
	return i >= 0 and j >= 0 and i < N and j < N and chao[j * N + i] == 1


func _ri(a: int, b: int) -> int:
	return a + floori(_rnd.call() * (b - a + 1))


func _poe(w: int, h: int) -> Dictionary:
	for t in 300:
		var x := _ri(2, N - w - 3)
		var z := _ri(2, N - h - 3)
		var cabe := true
		for s in salas:
			if not (x > s.x + s.w + 2 or s.x > x + w + 2 or z > s.z + s.h + 2 or s.z > z + h + 2):
				cabe = false
				break
		if cabe:
			var s := {"i": salas.size(), "x": x, "z": z, "w": w, "h": h, "ci": x + (w >> 1), "cj": z + (h >> 1), "dist": 0}
			s.cx = (s.ci + .5) * T
			s.cz = (s.cj + .5) * T
			salas.append(s)
			return s
	return {}


static func _passos(a: Dictionary, b: Dictionary) -> int:
	return absi(a.ci - b.ci) + absi(a.cj - b.cj)


func _fura(i: int, j: int) -> void:
	for u in range(-1, 2):
		for v in range(-1, 2):
			chao[(j + v) * N + i + u] = 1
			corr[(j + v) * N + i + u] = 1


func _cava(a: Dictionary, b: Dictionary) -> void:
	var i: int = a.ci
	var j: int = a.cj
	var na_horizontal: bool = _rnd.call() < .5
	for volta in 2:
		if (volta == 0) == na_horizontal:
			while i != b.ci:
				_fura(i, j)
				i += signi(b.ci - i)
		else:
			while j != b.cj:
				_fura(i, j)
				j += signi(b.cj - j)
	_fura(i, j)


static func gera(rnd: Callable, prof := 1) -> Mapa:
	var m := Mapa.new()
	m._rnd = rnd
	m.chao.resize(N * N)
	m.corr.resize(N * N)
	var quer := 8 + mini(3, prof / 2)
	m.chefe = m._poe(15, 15)
	while m.salas.size() < quer + 1:
		var w := m._ri(7, 12)
		var h := m._ri(7, 12)
		if m._poe(w, h).is_empty():
			break
	for s in m.salas:
		for j in range(s.z, s.z + s.h):
			for i in range(s.x, s.x + s.w):
				m.chao[j * N + i] = 1
	# corredores: árvore mínima. A sala do chefe só ganha uma porta
	var liga: Array[int] = [1]
	var arestas := []
	while liga.size() < m.salas.size() - 1:
		var menor := 1000000
		var de: Dictionary
		var ate: Dictionary
		for a in liga:
			for b in m.salas:
				if b.i == 0 or liga.has(b.i):
					continue
				var d := _passos(m.salas[a], b)
				if d < menor:
					menor = d
					de = m.salas[a]
					ate = b
		arestas.append([de.i, ate.i])
		m._cava(de, ate)
		liga.append(ate.i)
	m.perto = m.salas[1]
	for s in m.salas.slice(1):
		if _passos(s, m.chefe) < _passos(m.perto, m.chefe):
			m.perto = s
	arestas.append([m.perto.i, m.chefe.i])
	m._cava(m.perto, m.chefe)
	# começo: a sala mais distante do chefe pelos corredores
	var dist := {0: 0}
	var fila := [0]
	while not fila.is_empty():
		var a: int = fila.pop_front()
		for par in arestas:
			for k in 2:
				if par[k] == a and not dist.has(par[1 - k]):
					dist[par[1 - k]] = dist[a] + 1
					fila.append(par[1 - k])
	m.inicio = m.salas[1]
	for s in m.salas.slice(1):
		if dist[s.i] > dist[m.inicio.i]:
			m.inicio = s
	for s in m.salas:
		s.dist = dist[m.inicio.i] - dist[s.i]
	# colunas soltas, nunca em cima de um corredor
	for s in m.salas:
		var px: int = (s.w >> 1) - 2
		var pz: int = (s.h >> 1) - 2
		if px < 2 or pz < 2 or s.i == m.inicio.i:
			continue
		if s.i != 0 and rnd.call() < .3:
			continue
		for u in [-px, px]:
			for v in [-pz, pz]:
				var k: int = (s.cj + v) * N + s.ci + u
				if not m.corr[k]:
					m.chao[k] = 2
	m._rnd = Callable()
	return m


func sala_de(x: float, z: float) -> Dictionary:
	var i := cel(x)
	var j := cel(z)
	for s in salas:
		if i >= s.x and i < s.x + s.w and j >= s.z and j < s.z + s.h:
			return s
	return {}


## Linha reta livre para um corpo de raio r?
func visao(ax: float, az: float, bx: float, bz: float, r := 0.0) -> bool:
	var dx := bx - ax
	var dz := bz - az
	var d := sqrt(dx * dx + dz * dz)
	if d < .01:
		return true
	var n := ceili(d / .4)
	if r == 0:  # o caso comum, chamado o tempo todo
		for k in n + 1:
			var i := floori((ax + dx * k / n) / T)
			var j := floori((az + dz * k / n) / T)
			if i < 0 or j < 0 or i >= N or j >= N or chao[j * N + i] != 1:
				return false
		return true
	var nx := -dz / d * r
	var nz := dx / d * r
	for k in n + 1:
		var x := ax + dx * k / n
		var z := az + dz * k / n
		if not livre(x + nx, z + nz) or r > 0 and not livre(x - nx, z - nz):
			return false
		if aberto:
			var c := cel(z) * N + cel(x)
			if passa[c] != 1 and c != cel(bz) * N + cel(bx) and c != cel(az) * N + cel(ax):
				return false
	return true


## Distância em passos até um ponto, para quem precisa contornar paredes
func campo(x: float, z: float, alcance := 60) -> PackedInt32Array:
	if passa.is_empty():
		passa = chao
	var dist := PackedInt32Array()
	dist.resize(N * N)
	dist.fill(-1)
	var k0 := cel(z) * N + cel(x)
	if chao[k0] != 1:  # o alvo pode estar encostado numa tenda: aí vale assim mesmo
		return dist
	dist[k0] = 0
	var f := PackedInt32Array([k0])
	var ini := 0
	while ini < f.size():
		var k := f[ini]
		ini += 1
		var d := dist[k] + 1
		if d > alcance:
			break
		if passa[k - 1] == 1 and dist[k - 1] < 0:
			dist[k - 1] = d
			f.append(k - 1)
		if passa[k + 1] == 1 and dist[k + 1] < 0:
			dist[k + 1] = d
			f.append(k + 1)
		if passa[k - N] == 1 and dist[k - N] < 0:
			dist[k - N] = d
			f.append(k - N)
		if passa[k + N] == 1 and dist[k + N] < 0:
			dist[k + N] = d
			f.append(k + N)
	return dist


const VIZINHOS := [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]


## Direção para o vizinho mais perto do alvo, sem cortar quina
func desce(dist: PackedInt32Array, x: float, z: float) -> Array:
	var i := cel(x)
	var j := cel(z)
	var k := j * N + i
	var b := 1000000 if dist[k] < 0 else dist[k]
	var q := []
	for p in VIZINHOS:
		var u: int = p[0]
		var v: int = p[1]
		var n := dist[(j + v) * N + i + u]
		if n < 0 or n >= b or u and v and (passa[j * N + i + u] != 1 or passa[(j + v) * N + i] != 1):
			continue
		b = n
		q = p
	if q.is_empty():
		return [0.0, 0.0]
	var dx: float = (i + q[0] + .5) * T - x
	var dz: float = (j + q[1] + .5) * T - z
	var h := sqrt(dx * dx + dz * dz)
	if h == 0:
		h = 1
	return [dx / h, dz / h]


func poe_redondo(x: float, z: float, r: float, tipo: String) -> Dictionary:
	_nid += 1
	var q := {"id": _nid, "x": x, "z": z, "r": r, "tipo": tipo, "hp": 0}
	redondos.append(q)
	if Mosteiro.COLHE.has(tipo):
		q.hp = Mosteiro.COLHE[tipo].hp
		recursos.append(q)
	var a := r + 1.7  # 1,7 = o maior corpo que anda por aí
	for j in range(cel(z - a), cel(z + a) + 1):
		for i in range(cel(x - a), cel(x + a) + 1):
			_perto_de.get_or_add(j * N + i, []).append(q)
	if passa.is_empty():
		passa = chao.duplicate()
	_marca(q)
	return q


func _marca(q: Dictionary) -> void:
	passa[cel(q.z) * N + cel(q.x)] = 2
	if q.r > .6:
		for j in range(cel(q.z - q.r), cel(q.z + q.r) + 1):
			for i in range(cel(q.x - q.r), cel(q.x + q.r) + 1):
				if Vector2((i + .5) * T - q.x, (j + .5) * T - q.z).length() < q.r + .5:
					passa[j * N + i] = 2


## Moita rasteira: dá para colher e não atrapalha a passagem
func poe_erva(x: float, z: float) -> void:
	_nid += 1
	recursos.append({"id": _nid, "x": x, "z": z, "r": .35, "tipo": "erva", "hp": Mosteiro.COLHE.erva.hp})


## Árvore cortada ou pedra quebrada: o caminho fica livre
func tira(q: Dictionary) -> void:
	recursos.erase(q)
	if q.tipo == "erva":
		return
	redondos.erase(q)
	for j in range(cel(q.z) - 2, cel(q.z) + 3):
		for i in range(cel(q.x) - 2, cel(q.x) + 3):
			if _perto_de.has(j * N + i):
				_perto_de[j * N + i].erase(q)
	passa = chao.duplicate()
	for o in redondos:
		_marca(o)


## Indo de frente contra um obstáculo redondo, passa a andar em volta dele
func contorna(o: Dictionary, x: float, z: float, r: float) -> Array:
	var v := sqrt(x * x + z * z)
	if v < .01:
		return [x, z]
	for q in _perto_de.get(cel(o.z) * N + cel(o.x), []):
		var ax: float = q.x - o.x
		var az: float = q.z - o.z
		var d := sqrt(ax * ax + az * az)
		if d > q.r + r + .25 or d < .01 or (ax * x + az * z) / (d * v) < .35:
			continue
		var s := 1.0 if ax * z - az * x >= 0 else -1.0
		return [-az / d * v * s, ax / d * v * s]
	return [x, z]


## Uma flecha bate aqui?
func tapa(x: float, z: float) -> bool:
	if not livre(x, z):
		return true
	for q in _perto_de.get(cel(z) * N + cel(x), []):
		if (x - q.x) * (x - q.x) + (z - q.z) * (z - q.z) < q.r * q.r:
			return true
	return false


## Empurra o círculo para fora das paredes e dos obstáculos redondos
func colide(o: Dictionary, r: float) -> bool:
	var tronco := false
	if aberto:
		for q in _perto_de.get(cel(o.z) * N + cel(o.x), []):
			var ax: float = o.x - q.x
			var az: float = o.z - q.z
			var d := sqrt(ax * ax + az * az)
			if d < q.r + r and d > .001:
				o.x = q.x + ax / d * (q.r + r)
				o.z = q.z + az / d * (q.r + r)
				tronco = true
	return _paredes(o, r) or tronco


func _paredes(o: Dictionary, r: float) -> bool:
	var ox: float = o.x
	var oz: float = o.z
	var bateu := false
	var i0 := cel(ox - r)
	var i1 := cel(ox + r)
	for j in range(cel(oz - r), cel(oz + r) + 1):
		for i in range(i0, i1 + 1):
			if chao[j * N + i] == 1:
				continue
			var px := maxf(i * T, minf(ox, (i + 1) * T))
			var pz := maxf(j * T, minf(oz, (j + 1) * T))
			var dx := ox - px
			var dz := oz - pz
			var d := dx * dx + dz * dz
			if d >= r * r:
				continue
			bateu = true
			if d > 1e-8:
				var h := sqrt(d)
				ox = px + dx / h * r
				oz = pz + dz / h * r
			else:
				var e := [ox - i * T, -1, 0]
				for f in [[(i + 1) * T - ox, 1, 0], [oz - j * T, 0, -1], [(j + 1) * T - oz, 0, 1]]:
					if f[0] < e[0]:
						e = f
				ox += e[1] * (e[0] + r)
				oz += e[2] * (e[0] + r)
	if bateu:
		o.x = ox
		o.z = oz
	return bateu
