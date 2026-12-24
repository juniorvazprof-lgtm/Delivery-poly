class_name Boneco
extends Node3D
## Um personagem na tela. As poses são calculadas a partir do que as regras dizem que ele está fazendo.

static var _mat_olho: StandardMaterial3D
static var mancha := false
static var _mat_mancha: StandardMaterial3D
static var _malha_mancha: ArrayMesh

var mat := StandardMaterial3D.new()
var corpo := Node3D.new()
var arma: Node3D
var pernas: Array[MeshInstance3D] = []
var base := 0.0  ## brilho fixo dos elites
var cor := Color("#ff3a1a")
var cai := 0.0  ## há quanto tempo o herói caiu
var _sombra: MeshInstance3D
var parado := false  ## dormindo, já na pose
var _passo := randf() * 7
var _bate := 0.0
var _bate_g := ""
var _gira := 0.0


static func cria(tipo: String, elite := "") -> Boneco:
	var b := Boneco.new()
	var m := Modelos.molde(tipo)
	if not _mat_olho:
		_mat_olho = StandardMaterial3D.new()
		_mat_olho.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		_mat_olho.vertex_color_use_as_albedo = true
		_mat_olho.vertex_color_is_srgb = true
	b.mat.vertex_color_use_as_albedo = true
	b.mat.vertex_color_is_srgb = true
	b.mat.roughness = .72
	b.mat.metallic = .12
	b.mat.emission_enabled = true
	b.mat.emission_energy_multiplier = 0
	b.add_child(b.corpo)
	b._poe_mancha({"chefe": 1.7, "bruto": 1.15, "diabrete": .5}.get(tipo, .7))
	b._poe(m.corpo, b.corpo)
	if m.olhos:
		b._poe(m.olhos, b.corpo, _mat_olho)
	if m.has("pernas"):
		for s in [1, -1]:
			var p := b._poe(m.pernas, b)
			p.position = Vector3(s * {"bruto": .34, "chefe": .42, "diabrete": .16}.get(tipo, .17), {"bruto": .82, "chefe": 1.0, "diabrete": .52}.get(tipo, .72), 0)
			p.scale = Vector3.ONE * {"chefe": 1.5, "bruto": 1.25, "diabrete": .8}.get(tipo, 1.0)
			b.pernas.append(p)
	if m.has("arma"):
		b.arma = Node3D.new()
		b.arma.rotation_order = EULER_ORDER_XYZ
		b.arma.position = m.mao
		b.corpo.add_child(b.arma)
		b._poe(m.arma, b.arma)
	if elite:
		b.scale = Vector3.ONE * 1.3
		b.base = .13
		b.cor = Color({"veloz": "#2a6aff", "brasa": "#ff5a1a", "escudo": "#ffd24a"}[elite])
	return b


func _poe(malha: Mesh, pai: Node3D, material: Material = mat) -> MeshInstance3D:
	var o := MeshInstance3D.new()
	o.mesh = malha
	o.material_override = material
	if material != mat:
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(o)
	return o


func _poe_mancha(raio: float) -> void:
	if not _mat_mancha:
		_mat_mancha = StandardMaterial3D.new()
		_mat_mancha.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		_mat_mancha.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		_mat_mancha.vertex_color_use_as_albedo = true
		var vs := PackedVector3Array()
		var cs := PackedColorArray()
		for i in 20:
			vs.append_array([Vector3.ZERO, Vector3(cos(i * TAU / 20), 0, sin(i * TAU / 20)), Vector3(cos((i + 1) * TAU / 20), 0, sin((i + 1) * TAU / 20))])
			cs.append_array([Color(0, 0, 0, .75), Color(0, 0, 0, 0), Color(0, 0, 0, 0)])
		var a := []
		a.resize(Mesh.ARRAY_MAX)
		a[Mesh.ARRAY_VERTEX] = vs
		a[Mesh.ARRAY_COLOR] = cs
		_malha_mancha = ArrayMesh.new()
		_malha_mancha.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	_sombra = _poe(_malha_mancha, self, _mat_mancha)
	_sombra.scale = Vector3(raio, 1, raio)


## Preparo (0 a 1) até o instante i, depois a batida (0 a 1), rápida
static func _golpe(u: float, i: float, k: float) -> Array:
	return [u / i, 0.0] if u < i else [1.0, minf(1, (u - i) * k)]


func anima(o: Dictionary, dt: float, heroi: bool, tt: float) -> void:
	var q: Variant = o.acao if heroi else null
	var an: float = o.anda
	_passo += dt * an * (12.0 if heroi else 4 + o.v * 1.7)
	position = Vector3(o.x, o.alt if heroi else 0.0, o.z)
	var ry: float = o.a
	var rx := an * .12  # corpo inclinado
	var rz := 0.0
	var ax := -.5  # arma: sobe e desce
	var ay := .25  # arma: vai de um lado a outro
	var y := absf(sin(_passo)) * .07 * an
	var vel := minf(1, dt * 24)
	var est: String = "" if heroi else o.est
	if q:
		var u := clampf(q.t / q.dur, 0, 1)
		match q.tipo:
			"golpe":
				var pg := _golpe(u, .4, 7 if q.n == 3 else 6)
				var p: float = pg[0]
				var g: float = pg[1]
				if q.n == 3:
					ax = -2.7 * p + g * 3.05
					ay = 0
					rx = -.25 * p + g * .75
					y = 0.0 if g else p * .18
				else:
					var s := 1 if q.n == 2 else -1
					ax = -.15 if q.n == 2 else .1
					ay = s * (1.8 * p - g * 3.5)
					ry += s * (.55 * p - g * 1.1)
					rx = .12
			"contra":
				var pg := _golpe(u, .45, 5)
				ax = 0
				ay = -2 * pg[0] + pg[1] * 3.8
				ry += -.5 * pg[0] + pg[1]
				rx = .35
			"final":
				var pg := _golpe(u, .52, 8)
				ax = -2.9 * pg[0] + pg[1] * 3.4
				ay = 0
				rx = -.35 * pg[0] + pg[1] * .95
				y = sin(minf(1, u / .55) * PI) * 1.3
			"giro":
				_gira += dt * 19
				ry = _gira
				ax = 0
				ay = -1.2
			"esq":
				rx = u * TAU
				y = sin(u * PI) * .25
			"sal":
				rx = -.3 if u < .6 else .5
				ax = -2.7 if u < .7 else .5
			"luz":
				ax = -1.6
				ay = 0
				y = sin(u * PI) * .5
	if heroi:
		pass
	elif o.queb > 0:
		rx = .55
		ax = .9
		ay = .8
		y = -.28 * o.r
		rz = sin(tt * 3) * .06
		_bate = 0
	elif est == "arma":
		var u := clampf(o.t / (o.dur * .7), 0, 1)
		var k := 1 - (1 - u) * (1 - u)
		_bate_g = o.g
		_bate = .3
		ax = 0
		ay = 0
		match o.g:
			"varre":
				ay = -2.3 * k
				ry -= .55 * k
				ax = -.05
			"volta":
				ay = 2.1 * k
				ry += .5 * k
				ax = -.05
			"corte":
				ax = -2.1 * k
				rx = -.22 * k
			"esmaga", "pancada":
				ax = -2.8 * k
				rx = -.32 * k
				y = .12 * k
			"agacha":
				rx = .5 * k
				y = -.3 * k * o.r
				ax = .1
				ay = -.9 * k
			"corre":
				rx = .6
				ax = -.1
			"crava":
				ax = 1.45 * k
				ay = -.35 * k
				rx = -.25 * k
				y = .7 * k
				if o.t > o.dur - .12:
					rx = .3
					y = -.1
			"flecha":
				rx = -.12 * u
			"explode":
				corpo.scale = Vector3.ONE * (1 + u * .55 + sin(u * 45) * .08)
			_:
				ax = -1.4
				y = .25 * u
	elif _bate > 0:
		_bate -= dt
		if _bate_g == "varre":
			ay = 1.7
			ry += .6
			ax = 0
		elif _bate_g == "volta":
			ay = -1.7
			ry -= .6
			ax = 0
		else:
			ax = .5
			ay = 0
			rx = .4
	elif o.pausa > 0 and o.postM:
		rx = .3
		ax = .6
		y = -.06
	if not heroi and o.tonto > 0:
		rz = sin(tt * 18) * .12
		rx = -.15
	var rola: bool = q != null and q.tipo == "esq"
	rotation.y = ry
	_sombra.visible = mancha
	_sombra.position.y = .04 - position.y
	corpo.rotation.x = rx if rola else lerpf(corpo.rotation.x, rx, vel)
	corpo.rotation.z = lerpf(corpo.rotation.z, rz, vel)
	corpo.position.y = y
	if arma:
		arma.rotation.x = lerpf(arma.rotation.x, ax, vel)
		arma.rotation.y = lerpf(arma.rotation.y, ay, vel)
	for i in pernas.size():
		pernas[i].rotation.x = sin(_passo + i * PI) * .75 * an
		pernas[i].visible = not rola
	_acende(o, heroi, est, tt)


## Cor do corpo: branco ao apanhar, azul com a postura quebrada, dourado com o contragolpe pronto
func _acende(o: Dictionary, heroi: bool, est: String, tt: float) -> void:
	var c := cor
	var v := base
	if o.dor > 0:
		v = .5 if heroi else .14 if o.postM else .34
		c = Color("#ff2a2a") if heroi else Color.WHITE
	elif heroi:
		if o.contra > 0:
			v = .35 + .15 * sin(tt * 16)
			c = Color("#ffb830")
	elif o.esc > 0:
		v = .7
		c = Color("#ffd24a")
	elif o.queb > 0:
		v = .35
		c = Color("#5a8aff")
	elif est == "arma":
		v = .2 if o.tr else .05
		c = Color("#ff3a1a")
	if mat.emission_energy_multiplier != v:
		mat.emission_energy_multiplier = v
		mat.emission = c
