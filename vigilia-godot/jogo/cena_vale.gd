class_name CenaVale
extends RefCounted
## Desenho da área aberta: relva, estrada, riacho, encostas, árvores, tendas, cruzeiro e capela.

const N := Mapa.N
const T := Mapa.T
const LADO := 12  ## células por bloco de chão

var _m: Mapa
var _c: Cena


func monta(c: Cena, st: Regras) -> void:
	_c = c
	_m = st.m
	c._fogos.clear()
	_chao()
	_encostas()
	_muros()
	if st.casa:
		_mosteiro(st)
	else:
		_capela()
	_enfeites()


func _v(i: int, j: int) -> int:
	return 0 if i < 0 or j < 0 or i >= N or j >= N else _m.chao[j * N + i]


## A cor de cada canto é a média das células em volta: as bordas da estrada saem macias
func _tom(i: int, j: int) -> Color:
	var terra := 0.0
	var pedra := 0.0
	for q in [[i, j], [i - 1, j], [i, j - 1], [i - 1, j - 1]]:
		var k: int = _m.corr[q[1] * N + q[0]]
		terra += .25 if k in [1, 2] else 0.0
		pedra += .25 if k == 3 else 0.0
	var n := .5 + .28 * sin(i * .55 + sin(j * .35) * 2) + .22 * sin(j * .8 + i * .3)
	var r := Color("#3f5a34").lerp(Color("#6b8347"), n)
	r = r.lerp(Color("#8a7350").lerp(Color("#76603f"), n), terra)
	return r.lerp(Color("#7d7a78"), pedra)


func _chao() -> void:
	for bj in range(0, N, LADO):
		for bi in range(0, N, LADO):
			var vs := PackedVector3Array()
			var ns := PackedVector3Array()
			var cs := PackedColorArray()
			var quad := func(p: Array, n: Vector3, c: Array) -> void:
				for k in [0, 1, 2, 0, 2, 3]:
					vs.append(p[k])
					ns.append(n)
					cs.append(c[k])
			for j in range(maxi(1, bj), mini(N - 1, bj + LADO)):
				for i in range(maxi(1, bi), mini(N - 1, bi + LADO)):
					var v := _v(i, j)
					var agua: bool = v == 3 or _m.corr[j * N + i] == 2
					if v == 0:
						continue
					var y := -.45 if agua else 0.0
					var p := [Vector3(i * T, y, j * T), Vector3((i + 1) * T, y, j * T), Vector3((i + 1) * T, y, (j + 1) * T), Vector3(i * T, y, (j + 1) * T)]
					if not agua:
						quad.call(p, Vector3.UP, [_tom(i, j), _tom(i + 1, j), _tom(i + 1, j + 1), _tom(i, j + 1)])
						continue
					var az := Color("#3a525c").lerp(Color("#4f6b73"), .5 + .5 * sin(i * 1.3 + j * .9))
					quad.call(p, Vector3.UP, [az, az, az.lightened(.08), az])
					# barranco: só os dois lados que a câmera vê
					var b := Color("#5d4a33")
					if _v(i, j - 1) != 3 and _m.corr[(j - 1) * N + i] != 2:
						quad.call([Vector3(i * T, 0, j * T), Vector3((i + 1) * T, 0, j * T), p[1], p[0]], Vector3.BACK, [b, b, b, b])
					if _v(i - 1, j) != 3 and _m.corr[j * N + i - 1] != 2:
						quad.call([Vector3(i * T, 0, (j + 1) * T), Vector3(i * T, 0, j * T), p[0], p[3]], Vector3.RIGHT, [b, b, b, b])
			if vs.is_empty():
				continue
			var a := []
			a.resize(Mesh.ARRAY_MAX)
			a[Mesh.ARRAY_VERTEX] = vs
			a[Mesh.ARRAY_NORMAL] = ns
			a[Mesh.ARRAY_COLOR] = cs
			var malha := ArrayMesh.new()
			malha.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
			_c._mapa.add_child(Cena._malha(malha, Cena._pedra()))
	var tabuas := []
	for j in N:
		for i in N:
			if _m.corr[j * N + i] == 2:
				for k in 3:
					tabuas.append([Transform3D(Basis(), Vector3((i + (k + .5) / 3) * T, -.06, (j + .5) * T)), "#7a5a3a" if k % 2 else "#6b4d31"])
	_c._espalha(Formas.uma(Formas.caixa(T / 3 - .05, .14, T)), tabuas, false)


static func _pinheiro() -> ArrayMesh:
	return Formas.junta([[Formas.cil(.12, .18, .9, 5), "#5a4028", 0, .45, 0], [Formas.cone(1.05, 1.7, 6), "#ffffff", 0, 1.5, 0], [Formas.cone(.75, 1.4, 6), "#ffffff", 0, 2.5, 0]])


## Em volta do vale: terra alta com mata atrás, e só moitas baixas do lado da câmera
func _encostas() -> void:
	var terra := []
	var mata := []
	var moita := []
	for j in range(1, N - 1):
		for i in range(1, N - 1):
			if _v(i, j):
				continue
			var viz := false
			var frente := false
			for a in range(-2, 3):
				for b in range(-2, 3):
					if _v(i + a, j + b):
						viz = true
						if a < 0 and b <= 0 or b < 0 and a <= 0:
							frente = true
			if not viz:
				continue
			var x := (i + .5) * T
			var z := (j + .5) * T
			var alt := randf_range(.3, .5) if frente else randf_range(1.0, 1.9)
			terra.append([x, z, alt / 2 - .1, alt + .2, "#3c4a33" if frente else "#4d5340"])
			var p := Vector3(x + randf_range(-.5, .5), alt, z + randf_range(-.5, .5))
			if frente:
				moita.append([Transform3D(Basis(Vector3.UP, randf() * 6).scaled(Vector3.ONE * randf_range(.7, 1.1)), p), "#3a5531"])
			elif randf() < .75:
				mata.append([Transform3D(Basis(Vector3.UP, randf() * 6).scaled(Vector3.ONE * randf_range(.9, 1.35)), p), "#35513a" if randf() < .6 else "#41603c"])
	_c._copias(Formas.caixa(T, 1, T), terra, true)
	_c._espalha(_pinheiro(), mata, false)
	_c._espalha(Formas.uma(Formas.esfera(.75, 6)), moita, false)


func _muros() -> void:
	var muro := []
	var k := 0
	for j in N:
		for i in N:
			if _v(i, j) == 2:
				var alt: float = [2.6, 3.4, 1.5, 2.9, .9, 2.2][k % 6]
				muro.append([(i + .5) * T, (j + .5) * T, alt / 2, alt, "#8b8681" if k % 2 else "#7f7a77"])
				k += 1
	_c._copias(Formas.caixa(T, 1, T), muro, true)


func _mosteiro(st: Regras) -> void:
	var o := Cena._malha(CenaMosteiro.portao(), Cena._pedra(), true)
	o.position = Vector3(_m.portao.x + .8, 0, _m.portao.z + .8)
	o.rotation.y = PI / 4
	_c._mapa.add_child(o)
	for q in _m.obras:
		_c.poe_obra(q, st.base.obras.has(q.k))


func _capela() -> void:
	var s := _m.chefe
	# o arco do fundo ficou de pé, com a cruz no alto
	var arco := Formas.junta([
		[Formas.caixa(.9, 4.6, 1), "#928c86", -2.6, 2.3, 0], [Formas.caixa(.9, 4.6, 1), "#928c86", 2.6, 2.3, 0], [Formas.caixa(6.1, .8, 1.1), "#9b958e", 0, 4.9, 0],
		[Formas.cone(2.3, 1.5, 4), "#8b8681", 0, 6.0, 0, 0, PI / 4], [Formas.caixa(.18, 1.6, .18), "#d9b35c", 0, 7.4, 0], [Formas.caixa(.9, .18, .18), "#d9b35c", 0, 7.7, 0]])
	var o := Cena._malha(arco, Cena._pedra(), true)
	o.position = Vector3(s.cx, 0, (s.cj - 5 + .5) * T)
	_c._mapa.add_child(o)
	for q in [[-7, -7], [7, -7], [-7, 7], [-7, 0]]:
		_c._fogos.append(Vector3(s.cx + q[0], 1.7, s.cz + q[1]))


func _enfeites() -> void:
	var por := {"arvore": [], "pedra": [], "tenda": [], "fogueira": [], "cruzeiro": [], "ferro": [], "oratorio": [], "erva": [], "obra": []}
	for q in _m.redondos + _m.recursos.filter(func(e): return e.tipo == "erva"):
		var b := Basis(Vector3.UP, randf() * TAU)
		var cor := "#ffffff"
		match q.tipo:
			"arvore":
				b = b.scaled(Vector3.ONE * randf_range(.85, 1.15))
				cor = ["#4d7440", "#5d8246", "#3f6a45"][randi() % 3]
			"pedra":
				b = b.scaled(Vector3(1, randf_range(.7, 1.1), 1))
				cor = "#84827f"
			"tenda":
				var s := _m.sala_de(q.x, q.z)
				b = Basis(Vector3.UP, atan2(s.cx - q.x, s.cz - q.z) if s else 0.0)
				cor = "#a08058" if randf() < .5 else "#8a5a4a"
			"cruzeiro", "oratorio":
				b = Basis(Vector3.UP, PI / 4)  # de frente para a câmera
			"fogueira":
				_c._fogos.append(Vector3(q.x, .45, q.z))
		por[q.tipo].append([Transform3D(b, Vector3(q.x, 0, q.z)), cor, q.id])
	var lenha := []
	for a in 5:
		lenha.append([Formas.cil(.1, .1, 1.2, 5), "#5a3a26", 0, .14, 0, PI / 2, a * PI / 5])
	for a in 9:
		lenha.append([Formas.esfera(.17, 5), "#77736f", sin(a * TAU / 9) * .8, .08, cos(a * TAU / 9) * .8])
	_c._espalha(_pinheiro(), por.arvore, true)
	_c._espalha(Formas.junta([[Formas.esfera(.95, 6), "#ffffff", 0, .35, 0], [Formas.esfera(.5, 5), "#dddddd", .7, .15, .3]]), por.pedra, true)
	_c._espalha(Formas.junta([[Formas.cone(1.75, 2.5, 6), "#ffffff", 0, 1.25, 0], [Formas.caixa(.75, 1.2, .1), "#2a2028", 0, .55, 1.28, -.5], [Formas.cil(.05, .05, .7, 5), "#5a3a26", 0, 2.7, 0]]), por.tenda, true)
	_c._espalha(Formas.junta(lenha), por.fogueira, false)
	_c._espalha(Formas.junta([[Formas.caixa(1.7, .3, 1.7), "#8b8681", 0, .15, 0], [Formas.caixa(1.1, .4, 1.1), "#9b958e", 0, .5, 0], [Formas.caixa(.26, 3.4, .26), "#8a6238", 0, 2.4, 0], [Formas.caixa(1.7, .26, .26), "#8a6238", 0, 3.2, 0]]), por.cruzeiro, true)
	_c._espalha(CenaMosteiro.ferro(), por.ferro, true)
	_c._espalha(CenaMosteiro.erva(), por.erva, false)
	_c._espalha(CenaMosteiro.oratorio(), por.oratorio, true)
	for q in _m.oratorios:
		_c._fogos.append(Vector3(q.x + .35, 1.6, q.z + .35))
