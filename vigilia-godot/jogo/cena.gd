class_name Cena
extends Node3D
## Desenho: masmorra, personagens, efeitos e a câmera de cima. Só lê as regras, nunca as altera.

const T := Mapa.T
const N := Mapa.N
const LUZ := 1 / PI  ## converte as intensidades da versão web
const N_PART := 360
const BLOCO := 24.0  ## lado de cada bloco do mapa
const TONS := [["#4d4f5e", "#41434f", "#575968"], ["#5b4c44", "#4d403a", "#66564c"], ["#465a58", "#3a4c4b", "#506664"], ["#564559", "#48394b", "#625065"]]

var cam := Camera3D.new()
var foco := Vector3.ZERO
var zoom := 1.0
var escala := 1.0  ## pontos da imagem 3D para cada ponto da interface
var her: Boneco

var _st: Regras
var _vale: CenaVale
var _amb := Environment.new()
var _clima := -1.0  ## 0 = noite, 1 = dia claro; -1 = ainda não ajustado
var _lua := DirectionalLight3D.new()
var _lamp := OmniLight3D.new()
var _tochas: Array[OmniLight3D] = []
var _mapa: Node3D
var _cerca: Node3D
var _cands: Array = []
var _fogos: Array[Vector3] = []
var _inst := {}  ## id de árvore, pedra ou erva -> onde está desenhada
var _obras := {}
var _gente := {}
var _perto: Array = []
var _bon := {}
var _vivos := {"avisos": {}, "ondas": {}, "proj": {}, "itens": {}}
var _mortos: Array = []
var _ef: Array = []
var _portal: Node3D
var _tt := 0.0
var _quadros := 0
var _treme := 0.0
var _giro: MeshInstance3D
var _anel: MeshInstance3D
var _dest: MeshInstance3D
var _part := MultiMeshInstance3D.new()
var _pp: Array = []
var _ip := 0
var _malhas := {}
var _lamina := preload("res://jogo/lamina.gdshader")
var _amostras := Node3D.new()  ## um exemplar de cada material, sempre vivo: ver aquece()
var _aquecendo := 0


func _ready() -> void:
	var amb := WorldEnvironment.new()
	var e := _amb
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color("#07070d")
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color("#8d8fa8")
	e.ambient_light_energy = .95 * LUZ
	e.tonemap_mode = Environment.TONE_MAPPER_ACES
	e.tonemap_exposure = 1.08
	e.fog_enabled = true
	e.fog_mode = Environment.FOG_MODE_DEPTH
	e.fog_light_color = Color("#07070d")
	e.fog_density = 1
	e.fog_depth_begin = 24
	e.fog_depth_end = 42
	e.fog_depth_curve = 1
	amb.environment = e
	add_child(amb)
	cam.fov = 38
	cam.near = 1
	cam.far = 90
	add_child(cam)
	_lua.light_color = Color("#b9c4e2")
	_lua.light_energy = 1.25 * LUZ
	_lua.shadow_enabled = true
	_lua.shadow_bias = .06
	_lua.shadow_normal_bias = 1.2
	_lua.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	_lua.directional_shadow_max_distance = 46
	add_child(_lua)
	_lua.look_at_from_position(Vector3(-6, 26, 9), Vector3.ZERO)
	_lamp.light_color = Color("#ffb870")
	_lamp.omni_range = 15
	_lamp.omni_attenuation = 1.7
	add_child(_lamp)
	for i in 4:
		var l := OmniLight3D.new()
		l.light_color = Color("#ff8a3a")
		l.omni_range = 13
		l.omni_attenuation = 1.7
		add_child(l)
		_tochas.append(l)
	_giro = _malha(Formas.uma(Formas.disco(1.1, 2.7, 30, 4.4)), luz("#bcd2ff", .4))
	_anel = _malha(Formas.uma(Formas.disco(.86, 1, 32)), _liso("#ff5a4a", .85))
	_dest = _malha(Formas.uma(Formas.disco(.22, .34, 20)), _liso("#e9dcb8", .7))
	for o in [_giro, _anel, _dest]:
		o.visible = false
		add_child(o)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.mesh = Formas.uma(Formas.caixa(.13, .13, .13))
	mm.instance_count = N_PART
	for i in N_PART:
		mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * .0001), Vector3(0, -5, 0)))
		_pp.append({"v": 0.0})
	_part.multimesh = mm
	_part.material_override = _liso("#ffffff", 1)
	_part.material_override.vertex_color_use_as_albedo = true
	_part.material_override.vertex_color_is_srgb = true
	_part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_part.custom_aabb = AABB(Vector3(-10, -10, -10), Vector3(160, 40, 160))
	add_child(_part)


# ---------- materiais e malhas ----------
static func luz(c: Variant, o := 1.0) -> StandardMaterial3D:
	var m := _liso(c, minf(o, .999))
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	return m


static func _liso(c: Variant, o: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = Color(Color(c), o)
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	if o < 1:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	return m


static func _pedra(c := "#ffffff") -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(c)
	m.vertex_color_use_as_albedo = true
	m.vertex_color_is_srgb = true
	m.roughness = .92
	return m


static func _malha(m: Mesh, mat: Material, sombra := false) -> MeshInstance3D:
	var o := MeshInstance3D.new()
	o.mesh = m
	o.material_override = mat
	if not sombra:
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return o


## Guarda malhas repetidas para não montar de novo a cada efeito
func _guarda(chave: String, faz: Callable) -> Mesh:
	if not _malhas.has(chave):
		_malhas[chave] = faz.call()
	return _malhas[chave]


# ---------- masmorra ----------
func fase(st: Regras) -> void:
	_st = st
	if _mapa:
		_mapa.queue_free()
	for k in _vivos:
		for o in _vivos[k].values():
			o.queue_free()
		_vivos[k].clear()
	for o in _bon.values() + _mortos.map(func(q): return q.b) + _ef.map(func(q): return q.o):
		o.queue_free()
	for o in _gente.values():
		o.queue_free()
	_gente.clear()
	_inst.clear()
	_obras.clear()
	_bon.clear()
	_mortos.clear()
	_ef.clear()
	if _portal:
		_portal.queue_free()
		_portal = null
	if her:
		her.queue_free()
	_mapa = Node3D.new()
	add_child(_mapa)
	_vale = null
	if st.vale:
		_vale = CenaVale.new()
		_vale.monta(self, st)
		_monta_fogos()
	else:
		_monta_mapa(st)
	_clima = -1.0
	_monta_candeias(st)
	var s := st.m.inicio
	var g := Formas.junta([[Formas.disco(2.2, 2.6, 32), "#8a7a52"], [Formas.disco(.5, .8, 24), "#8a7a52"]])
	var mc := _malha(g, _pedra())
	mc.material_override.cull_mode = BaseMaterial3D.CULL_DISABLED
	mc.position = Vector3(s.cx, .03, s.cz)
	mc.visible = not st.casa
	_mapa.add_child(mc)
	# paredes de luz do treino
	_cerca = Node3D.new()
	var w: float = s.w * T - .1
	var d: float = s.h * T - .1
	for p in [[Vector3(w, 1.1, .02), Vector3(0, 0, d / 2)], [Vector3(w, 1.1, .02), Vector3(0, 0, -d / 2)], [Vector3(.02, 1.1, d), Vector3(w / 2, 0, 0)], [Vector3(.02, 1.1, d), Vector3(-w / 2, 0, 0)]]:
		var o := _malha(Formas.uma(Formas.caixa(p[0].x, p[0].y, p[0].z)), luz("#ffd27a", .07))
		o.position = p[1]
		_cerca.add_child(o)
	_cerca.position = Vector3((s.x + s.w / 2.0) * T, .55, (s.z + s.h / 2.0) * T)
	_mapa.add_child(_cerca)
	her = Boneco.cria("heroi")
	add_child(her)
	centra(st.h.x, st.h.z)
	_quadros = 0


func _novo(e: Dictionary) -> Boneco:
	var b := Boneco.cria(e.tipo, e.elite)
	_bon[e.id] = b
	add_child(b)
	return b


## Muitas cópias da mesma forma. L tem [x, z, y do centro, escala vertical, cor]
func _copias(forma: PackedVector3Array, L: Array, sombra_: bool) -> void:
	_espalha(Formas.uma(forma), L.map(func(q): return [Transform3D(Basis.from_scale(Vector3(1, q[3], 1)), Vector3(q[0], q[2], q[1])), q[4]]), sombra_)


## Um objeto por bloco do mapa: o que está longe nem é desenhado. L tem [posição, cor]
func _espalha(malha: Mesh, L: Array, sombra_: bool) -> void:
	var mat := _pedra()
	var blocos := {}
	for q in L:
		var o: Vector3 = q[0].origin
		blocos.get_or_add(Vector2i(int(o.x / BLOCO), int(o.z / BLOCO)), []).append(q)
	for B: Array in blocos.values():
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true
		mm.mesh = malha
		mm.instance_count = B.size()
		for i in B.size():
			mm.set_instance_transform(i, B[i][0])
			if B[i].size() > 2:
				_inst[B[i][2]] = [mm, i, B[i][0]]
			mm.set_instance_color(i, Color(Color(B[i][1]) * randf_range(.95, 1.05), 1))
		var o := MultiMeshInstance3D.new()
		o.multimesh = mm
		o.material_override = mat
		if not sombra_:
			o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		_mapa.add_child(o)


## Golpe numa árvore ou pedra: ela balança; no último, cai
func balanca(q: Dictionary, acabou: bool) -> void:
	if not _inst.has(q.id):
		return
	var mm: MultiMesh = _inst[q.id][0]
	var i: int = _inst[q.id][1]
	var t: Transform3D = _inst[q.id][2]
	var eixo := Vector3(cos(_st.h.a), 0, -sin(_st.h.a))
	_efeito(Node3D.new(), .5 if acabou else .2, func(u: float):
		if not acabou:
			mm.set_instance_transform(i, Transform3D(Basis(eixo, sin(u * PI) * .12) * t.basis, t.origin))
		elif q.tipo == "arvore":
			mm.set_instance_transform(i, Transform3D(Basis(eixo, minf(1, u * 1.3) * minf(1, u * 1.3) * 1.5) * t.basis.scaled(Vector3.ONE * (1.0 if u < .8 else .001)), t.origin))
		else:
			mm.set_instance_transform(i, Transform3D(t.basis.scaled(Vector3.ONE * maxf(.001, 1 - u * 3)), t.origin)))
	_ef[-1].fim = 1.0  # termina sempre na pose final


## Uma obra do mosteiro, em ruínas ou de pé. Com festa, ela sobe do chão
func poe_obra(q: Dictionary, pronta: bool, festa := false) -> void:
	if _obras.has(q.k):
		_obras[q.k].queue_free()
	var o := _malha(CenaMosteiro.obra(q.k, pronta), _pedra(), true)
	o.position = Vector3(q.x, 0, q.z)
	o.rotation.y = PI / 4
	_mapa.add_child(o)
	_obras[q.k] = o
	if pronta:
		var l: Vector2 = {"capela": Vector2(1.5, 2.6), "forja": Vector2(-2.2, 1.85), "horto": Vector2(.35, -.35)}[q.k]
		_fogos.append(Vector3(q.x + (l.x + l.y) * sqrt(.5), 1.9, q.z + (l.y - l.x) * sqrt(.5)))
	if festa:
		_monta_fogos([_fogos[-1]])
		_efeito(Node3D.new(), .9, func(u: float): o.scale = Vector3(1, maxf(.02, 1 - pow(1 - u, 3)), 1))
		_ef[-1].fim = 1.0
		onda(q.x, q.z, q.r + 3, "#ffe2a0", .9)
		for k in 5:
			solta(q.x + randf_range(-2, 2), .4, q.z + randf_range(-2, 2), "#c9bfa8", 12, 5, .9, 1.7)


func _ve_gente(st: Regras, dt: float) -> void:
	for g in st.gente:
		if not _gente.has(g.id):
			_gente[g.id] = Boneco.cria(g.tipo)
			add_child(_gente[g.id])
			if g.some:
				onda(g.x, g.z, 4, "#ffe9b0", .8)
				solta(g.x, 1.2, g.z, "#ffe9b0", 34, 6, 1, 1.3)
		_gente[g.id].anima(g, dt, false, _tt)
	for k in _gente.keys():
		if not st.gente.any(func(g): return g.id == k):
			var p: Vector3 = _gente[k].position
			solta(p.x, 1, p.z, "#ffe9b0", 24, 4, .9, 1.1)
			_gente[k].queue_free()
			_gente.erase(k)


func _monta_mapa(st: Regras) -> void:
	var chao := st.m.chao
	var tom: Array = TONS[(st.prof - 1) % 4]
	var val := func(i: int, j: int) -> int: return 0 if i < 0 or j < 0 or i >= N or j >= N else chao[j * N + i]
	var piso := []
	var parede := []
	var coluna := []
	var pe := []
	_fogos.clear()
	var np := 0
	for j in N:
		for i in N:
			var v: int = val.call(i, j)
			var x := (i + .5) * T
			var z := (j + .5) * T
			if v:
				piso.append([x, z, -.15 - randf() * .05, 1.0, tom[1 if st.m.corr[j * N + i] else 0 if (i + j) % 2 else 2]])
				if v == 2:
					coluna.append([x, z, 1.4, 3.2, "#6d6866"])
					pe.append([x, z, .1, .5, "#57534f"])
					_fogos.append(Vector3(x + .95, 2, z + .95))
				continue
			var viz := false
			var frente := false  # entre a câmera e o piso: fica baixa
			for a in range(-1, 2):
				for b in range(-1, 2):
					if val.call(i + a, j + b):
						viz = true
						if a < 0 and b <= 0 or b < 0 and a <= 0:
							frente = true
			if not viz:
				continue
			var h := .55 if frente else randf_range(2.7, 3.1)
			parede.append([x, z, h / 2 - .2, h, "#33323a" if frente else "#5a5659"])
			if not frente and np % 3 == 0:
				if val.call(i, j + 1) == 1 and i % 4 == 1:
					_fogos.append(Vector3(x, 1.9, (j + 1) * T + .2))
				elif val.call(i + 1, j) == 1 and j % 4 == 1:
					_fogos.append(Vector3((i + 1) * T + .2, 1.9, z))
			np += 1
	_copias(Formas.caixa(T - .07, .3, T - .07), piso, false)
	_copias(Formas.caixa(T, 1, T), parede, true)
	_copias(Formas.cil(.72, .8, 1, 8), coluna, true)
	_copias(Formas.caixa(2, 1, 2), pe, true)
	_monta_fogos()
	var fundo := _malha(Formas.uma(Formas.caixa(N * T, .02, N * T)), _pedra("#15141c"))
	fundo.position = Vector3(N, -.35, N)
	_mapa.add_child(fundo)


## A chama e o suporte de cada tocha em _fogos
func _monta_fogos(L: Array = _fogos) -> void:
	for q in [[Formas.junta([[Formas.cone(.16, .5, 6), "#ffb84a", 0, .2, 0], [Formas.esfera(.15, 6), "#ff7a2a", 0, 0, 0]]), true], [Formas.junta([[Formas.cone(.13, .5, 6), "#4a3324", 0, -.3, 0, PI]]), false]]:
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = q[0]
		mm.instance_count = L.size()
		for k in L.size():
			mm.set_instance_transform(k, Transform3D(Basis(), L[k]))
		var o := MultiMeshInstance3D.new()
		o.multimesh = mm
		o.material_override = _pedra()
		if q[1]:
			o.material_override.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		_mapa.add_child(o)


func _monta_candeias(st: Regras) -> void:
	_cands.clear()
	var pe := Formas.junta([[Formas.cil(.5, .62, .22, 8), "#6d6866", 0, .11, 0], [Formas.cil(.1, .15, 1.1, 8), "#b8912f", 0, .75, 0], [Formas.cil(.36, .16, .24, 10), "#d9b35c", 0, 1.36, 0],
		[Formas.caixa(.07, .34, .07), "#d9b35c", 0, .82, .16], [Formas.caixa(.24, .07, .07), "#d9b35c", 0, .87, .16]])
	var chama := Formas.junta([[Formas.cone(.2, .62, 7), "#ffe09a", 0, .3, 0], [Formas.esfera(.2, 7), "#ffb040", 0, .02, 0]])
	for c in st.cand:
		var r := Node3D.new()
		var b := _malha(pe, _pedra(), true)
		b.material_override.roughness = .5
		b.material_override.metallic = .3
		var f := _malha(chama, _pedra())
		f.material_override.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		f.position.y = 1.52
		var halo := _malha(Formas.uma(Formas.disco(0, 1.7, 32)), luz("#ffc460", .16))
		halo.position.y = .05
		for o in [b, f, halo]:
			r.add_child(o)
		r.rotation.y = PI / 4
		r.position = Vector3(c.x, 0, c.z)
		_mapa.add_child(r)
		_cands.append({"c": c, "fogo": f, "halo": halo})


# ---------- partículas e efeitos ----------
func solta(x: float, y: float, z: float, c: String, n: int, f := 4.0, vida := .5, tam := 1.0) -> void:
	for k in n:
		_ip = (_ip + 1) % N_PART
		var a := randf() * 7
		var q := randf() * f
		_pp[_ip] = {"v": vida * randf_range(.6, 1.2), "d": vida, "p": Vector3(x, y, z), "u": Vector3(sin(a) * q, randf_range(1, maxf(1, f * 1.1)), cos(a) * q), "e": tam * randf_range(.6, 1.3)}
		_part.multimesh.set_instance_color(_ip, Color(c))


func _efeito(o: Node3D, dur: float, f: Callable) -> void:
	add_child(o)
	_ef.append({"o": o, "t": 0.0, "dur": dur, "f": f})
	f.call(0.0)


func onda(x: float, z: float, r: float, c: String, dur := .45, y := .12) -> void:
	var m := luz(c)
	var o := _malha(_guarda("onda", func(): return Formas.uma(Formas.disco(.93, 1))), m)
	o.position = Vector3(x, y, z)
	_efeito(o, dur, func(u: float):
		o.scale = Vector3.ONE * (r * (.2 + .8 * (1 - pow(1 - u, 3))))
		m.albedo_color.a = (1 - u) * .8)


## Rastro da lâmina: meia-lua fina que corre junto com a espada
func _rastro(h: Dictionary, r: float, ab: float, c: String, dur: float, lado := 1.0, y := 1.0, fino := .6, op := .75) -> void:
	var m := ShaderMaterial.new()
	m.shader = _lamina
	m.set_shader_parameter("cor", Color(c))
	var o := _malha(_guarda("lamina%.2f,%.2f" % [ab, fino], func(): return Formas.lamina(1, ab, fino)), m)
	var giro: float = h.a
	_efeito(o, dur, func(u: float):
		o.transform = Transform3D(Basis(Vector3.UP, giro) * Basis.from_scale(Vector3(r * lado, 1, r)), Vector3(h.x, y, h.z))
		m.set_shader_parameter("fim", minf(1, u * 2.6))
		m.set_shader_parameter("ini", maxf(0, u * 1.7 - .7))
		m.set_shader_parameter("opaco", op * (1 - u * u)))


func corte(h: Dictionary, n: int) -> void:
	var r: float = 2.7 * h.A.area
	if n < 3:
		_rastro(h, r, 2.5, "#d6e4ff", .2, -1 if n == 2 else 1, 1.25 if n == 2 else .9)
		return
	var q := r * 1.25
	var m := luz("#ffd27a")
	var o := _malha(_guarda("reta", func(): return Formas.uma(PackedVector3Array([Vector3(-.25, 0, 0), Vector3(.25, 0, 0), Vector3(.25, 0, 1), Vector3(-.25, 0, 0), Vector3(.25, 0, 1), Vector3(-.25, 0, 1)]))), m)
	o.position = Vector3(h.x, .12, h.z)
	o.rotation.y = h.a
	_efeito(o, .3, func(u: float):
		o.scale = Vector3(maxf(.01, 1 - u), 1, q)
		m.albedo_color.a = .8 * (1 - u))
	onda(h.x + sin(h.a) * q * .75, h.z + cos(h.a) * q * .75, 1.5, "#ffd27a", .3)


func corte_contra(h: Dictionary) -> void:
	_rastro(h, 3.4 * h.A.area, 2.9, "#ffcf5a", .34, 1, 1, .45, .95)
	_rastro(h, 2.8 * h.A.area, 2.6, "#ffffff", .24, -1, 1.3)


func varrida(e: Dictionary, g: String) -> void:
	_rastro(e, 5.6, 2.6, "#ff8a5a", .34, -1 if g == "volta" else 1, 1.4, .55, .9)


## Brilho na arma: o aviso de "esquive agora"
func brilho(e: Dictionary) -> void:
	var b: Boneco = _bon.get(e.id)
	if not b:
		return
	var ponta := Vector3(0, .1, 2.6 if e.tipo == "chefe" else 1.4 if e.tipo == "bruto" else 1.0)
	var k := 2.3 if e.tipo == "chefe" else 1.6 if e.postM else .55 if e.tipo in ["arqueiro", "xama"] else .95
	var m := luz("#fff3c4")
	m.no_depth_test = true
	m.render_priority = 9
	var deitado := func(p: PackedVector3Array) -> PackedVector3Array: return Transform3D(Basis(Vector3.RIGHT, PI / 2)) * p
	var o := _malha(_guarda("brilho", func(): return Formas.junta([[Formas.caixa(.12, 2.2, .001), "#fff"], [Formas.caixa(2.2, .12, .001), "#fff"], [deitado.call(Formas.disco(0, .24, 12)), "#fff"]])), m)
	_efeito(o, .34, func(u: float):
		var p := Vector3(e.x, 1.1, e.z)
		if is_instance_valid(b) and b.arma:
			p = b.arma.to_global(ponta)
		var s := k * (u * 4 if u < .25 else 1.15 - u * .6)
		o.global_transform = Transform3D(cam.global_basis * Basis.from_scale(Vector3.ONE * maxf(.01, s)), p)
		m.albedo_color.a = 1 - u * u)


func sombra(v: bool) -> void:
	_lua.shadow_enabled = v
	Boneco.mancha = not v  # sem sombra de verdade, uma mancha suave sob cada um


func treme(v: float) -> void:
	_treme = maxf(_treme, v)


func muda_zoom(v: float) -> void:
	zoom = clampf(zoom * v, .7, 1.25)


func centra(x: float, z: float) -> void:
	foco = Vector3(x, 0, z)


## Mostra por instantes um exemplar minúsculo de cada material, para o aparelho preparar tudo no menu.
## Os exemplares continuam existindo, escondidos: sem isso o motor joga fora o que preparou
## assim que o último efeito some, e engasga de novo no golpe seguinte.
func aquece() -> void:
	if _amostras.get_child_count():
		return
	add_child(_amostras)
	var m := Formas.uma(Formas.caixa(.01, .01, .01))
	var br := luz("#ffffff")
	br.no_depth_test = true
	var la := ShaderMaterial.new()
	la.shader = _lamina
	for q in [luz("#ffffff"), br, _liso("#ffffff", .5), _liso("#ffffff", 1), la, _brilhante("#ffffff"), _pedra()]:
		_amostras.add_child(_malha(m, q, true))
	for t in ["esqueleto", "arqueiro", "diabrete", "bruto", "xama", "chefe"]:  # e deixa os modelos montados
		var b := Boneco.cria(t)
		b.scale = Vector3.ONE * .01
		_amostras.add_child(b)
	_amostras.position = foco + Vector3(0, .3, 0)
	_aquecendo = 4


static func _brilhante(c: String) -> StandardMaterial3D:
	var m := _pedra(c)
	m.metallic = .12
	m.roughness = .4
	m.emission_enabled = true
	m.emission = Color(c)
	m.emission_energy_multiplier = .6
	return m


# ---------- objetos que vêm e vão ----------
func _sinc(chave: String, L: Array, cria: Callable, mexe: Callable) -> void:
	var M: Dictionary = _vivos[chave]
	var vistos := {}
	for o in L:
		vistos[o.id] = true
		if not M.has(o.id):
			M[o.id] = cria.call(o)
			add_child(M[o.id])
		mexe.call(M[o.id], o)
	for k in M.keys():
		if not vistos.has(k):
			M[k].queue_free()
			M.erase(k)


func _cria_aviso(q: Dictionary) -> Node3D:
	var r := Node3D.new()
	r.add_child(_malha(_guarda("cheio%.1f" % q.r, func(): return Formas.uma(Formas.disco(0, q.r, 40))), _liso("#ffd27a", .25)))
	r.add_child(_malha(_guarda("borda%.1f" % q.r, func(): return Formas.uma(Formas.disco(q.r - .08, q.r, 44))), _liso("#ffd27a", .7)))
	r.position = Vector3(q.x, .05, q.z)
	return r


func _cria_onda(w: Dictionary) -> Node3D:
	var r := Node3D.new()
	var faixa := func() -> Mesh:
		var v := PackedVector3Array()
		for i in 56:
			var a := Vector3(cos(i * TAU / 56), 0, sin(i * TAU / 56))
			var b := Vector3(cos((i + 1) * TAU / 56), 0, sin((i + 1) * TAU / 56))
			v.append_array([a, b, b + Vector3.UP, a, b + Vector3.UP, a + Vector3.UP])
		return Formas.uma(v)
	r.add_child(_malha(_guarda("faixa", faixa), luz("#ff6a2a", .5)))
	var c := _malha(_guarda("onda2", func(): return Formas.uma(Formas.disco(.94, 1, 56))), luz("#ffb060", .9))
	c.position.y = .06
	r.add_child(c)
	r.position = Vector3(w.x, 0, w.z)
	return r


func _mexe_onda(r: Node3D, w: Dictionary) -> void:
	var s: float = 1 - w.r / w.max
	r.scale = Vector3(w.r, 1, w.r)
	r.get_child(0).scale.y = .25 + .8 * s
	r.get_child(0).material_override.albedo_color.a = .15 + .4 * s


func _cria_proj(p: Dictionary) -> Node3D:
	if p.luz:
		return _malha(_guarda("meia", func(): return Formas.lamina(1.6, PI, .56)), luz("#ffe2a0", .9))
	if p.fogo:
		return _malha(_guarda("fogo", func(): return Formas.uma(Formas.esfera(.34, 8))), _liso("#ff7a3a", 1))
	return _malha(_guarda("flecha", func(): return Formas.uma(Formas.caixa(.09, .09, 1.1))), _liso("#e8ffb0", 1))


func _cria_item(i: Dictionary) -> Node3D:
	var r := Node3D.new()
	var c: String = "#ff4a5a" if i.poc else Itens.RAR[i.it.rar].c
	var tipo: String = "poc" if i.poc else i.it.e
	var forma := func() -> Mesh:
		match tipo:
			"arma": return Formas.uma(Formas.caixa(.14, .14, 1.0))
			"arm": return Formas.uma(Formas.caixa(.55, .5, .3))
			"anel": return Formas.uma(Formas.aro(.22, .07))
		return Formas.uma(Formas.esfera(.24, 10))
	r.add_child(_malha(_guarda("item-" + tipo, forma), _brilhante(c), true))
	if not i.poc:
		var h: float = [1.2, 2.4, 4.2, 6.5][i.it.rar]
		r.add_child(_malha(_guarda("facho%.1f" % h, func(): return Formas.uma(Formas.cil(.09, .16, h, 8), h / 2)), luz(c, .3 + i.it.rar * .1)))
	r.position = Vector3(i.x, 0, i.z)
	return r


func _mexe_item(r: Node3D, i: Dictionary) -> void:
	var m: Node3D = r.get_child(0)
	m.rotation.y = _tt * 1.6
	m.position.y = .5 + sin(_tt * 3 + i.x) * .08 + maxf(0, .4 - i.t) * 4


func _ve_portal(st: Regras) -> void:
	if st.portal and not _portal:
		_portal = Node3D.new()
		var a := _malha(Formas.uma(Formas.aro(1.3, .13)), _liso("#ffe2a0", 1))
		a.rotation.x = PI / 2
		a.position.y = .1
		_portal.add_child(_malha(Formas.uma(Formas.cil(1.2, 1.2, 7, 24), 3.5), luz("#ffd890", .22)))
		_portal.add_child(a)
		_portal.position = Vector3(st.portal.x, 0, st.portal.z)
		add_child(_portal)
	if _portal:
		_portal.get_child(0).material_override.albedo_color.a = .2 + .06 * sin(_tt * 3)


# ---------- um quadro ----------
func quadro(st: Regras, dt: float, inp: Dictionary) -> void:
	_tt += dt
	var h := st.h
	her.anima(h, dt, true, _tt)
	if h.morto:
		her.cai += dt
		her.corpo.rotation.x = -minf(PI / 2, her.cai * 5)
	else:
		her.cai = 0
	for e in st.ini:
		var b: Boneco = _bon.get(e.id)
		if e.hp <= 0:
			if b:
				_bon.erase(e.id)
				if e.has("pessoa"):  # não morre: a sombra se desfaz e a pessoa aparece no lugar
					b.queue_free()
				else:
					_mortos.append({"b": b, "t": 0.0})
			continue
		var perto := Vector2(e.x - foco.x, e.z - foco.z).length_squared() < 30 * 30
		if not b:
			if not perto:
				continue
			b = _novo(e)
		b.visible = perto
		if perto and (e.est != "dorme" or not b.parado or e.has("rota")):  # quem dorme não se mexe
			b.anima(e, dt, false, _tt)
			b.parado = e.est == "dorme" and e.dor <= 0
			if e.nasce > 0:
				b.position.y = -e.nasce * 3
	for q in _mortos:
		q.t += dt
		q.b.corpo.rotation.x = -minf(PI / 2, q.t * 6)
		q.b.mat.emission_energy_multiplier = 0
		q.b.position.y = 0.0 if q.t < .5 else -(q.t - .5) * 1.6
		if q.t > 1.3:
			q.b.queue_free()
	_mortos = _mortos.filter(func(q): return q.t <= 1.3)
	_sinc("avisos", st.avisos, _cria_aviso, func(r, q): r.get_child(0).scale = Vector3.ONE * clampf(q.t / q.dur, .02, 1))
	_sinc("ondas", st.ondas, _cria_onda, _mexe_onda)
	_sinc("proj", st.proj, _cria_proj, func(o, p):
		o.position = Vector3(p.x, 1, p.z)
		o.rotation.y = p.a)
	_sinc("itens", st.itens, _cria_item, _mexe_item)
	_ve_portal(st)
	_ve_gente(st, dt)
	_giro.visible = h.acao != null and h.acao.tipo == "giro"
	if _giro.visible:
		_giro.transform = Transform3D(Basis(Vector3.UP, her.rotation.y).scaled(Vector3.ONE * h.A.area), Vector3(h.x, .95, h.z))
	_anel.visible = false
	if inp.get("foco") != null:
		for e in st.ini:
			if e.id == inp.foco and e.hp > 0:
				_anel.visible = true
				_anel.position = Vector3(e.x, .06, e.z)
				_anel.scale = Vector3.ONE * (e.r + .35)
	var d: Variant = inp.get("destino")
	_dest.visible = d != null and Regras.dist(d, h) > .6
	if _dest.visible:
		_dest.position = Vector3(d.x, .06, d.z)
	for q in _ef:
		q.t += dt
		if q.t >= q.dur:
			if q.has("fim"):
				q.f.call(1.0)
			q.o.queue_free()
		else:
			q.f.call(q.t / q.dur)
	_ef = _ef.filter(func(q): return q.t < q.dur)
	_move_particulas(dt)
	_move_camera(h, dt)
	_ve_clima(st, dt)
	_move_luzes(st, h)
	_quadros += 1
	if _aquecendo:
		_aquecendo -= 1
		_amostras.visible = _aquecendo > 0


func _move_particulas(dt: float) -> void:
	for i in N_PART:
		var p: Dictionary = _pp[i]
		if p.v <= 0:
			continue
		p.v -= dt
		p.u.y -= 14 * dt
		p.p += p.u * dt
		if p.p.y < .06:
			p.p.y = .06
			p.u *= Vector3(.7, -.4, .7)
		var e := maxf(.0001, minf(1, p.v / p.d * 1.6) * p.e)
		_part.multimesh.set_instance_transform(i, Transform3D(Basis(Vector3.UP, p.v * 12).scaled(Vector3.ONE * e), p.p))


## Mesma direção sempre; segue com folga e olha um pouco à frente
func _move_camera(h: Dictionary, dt: float) -> void:
	var k := 1 - exp(-dt * 7)
	foco.x += (h.x + sin(h.a) * h.anda * .7 - foco.x) * k
	foco.z += (h.z + cos(h.a) * h.anda * .7 - foco.z) * k
	var tela := Vector2(get_viewport().size)
	var asp := tela.x / maxf(1, tela.y)
	var dist := (25.0 if asp < .8 else 22.0 if asp < 1.3 else 19.5) * zoom * (1.18 if _vale else 1.0)
	_treme = maxf(0, _treme - dt * 2.6)
	var s := _treme * _treme * .55
	var lado := sqrt(.5) * cos(.92) * dist
	var p := foco + Vector3(lado, sin(.92) * dist, lado) + Vector3(randf_range(-s, s), randf_range(-s, s), randf_range(-s, s))
	cam.look_at_from_position(p, Vector3(foco.x, .6, foco.z))


## Na masmorra a luz é fixa. No vale, cada candeia acesa traz um pouco do dia
func _ve_clima(st: Regras, dt: float) -> void:
	var quer := 0.0
	if st.vale:
		quer = .15 + .18 * st.base.obras.size() if st.casa else 1.0 if st.portal else .8 * (1 - st.faltam() / 3.0)
	if _clima == quer:
		return
	_clima = quer if _clima < 0 else move_toward(_clima, quer, dt * .16)
	var c := _clima
	var fundo := Color("#07070d")
	if st.vale:
		fundo = Color("#121a2e").lerp(Color("#c98f62"), c * c)
		_amb.ambient_light_color = Color("#7f92c4").lerp(Color("#ffe6c8"), c)
		_amb.ambient_light_energy = lerpf(.5, .42, c)
		_lua.light_color = Color("#a9bcf0").lerp(Color("#ffd9a0"), c)
		_lua.light_energy = lerpf(.6, .85, c)
	else:
		_amb.ambient_light_color = Color("#8d8fa8")
		_amb.ambient_light_energy = .95 * LUZ
		_lua.light_color = Color("#b9c4e2")
		_lua.light_energy = 1.25 * LUZ
	_amb.background_color = fundo
	_amb.fog_light_color = fundo
	_amb.fog_depth_begin = 30 if st.vale else 24
	_amb.fog_depth_end = 58 if st.vale else 42


func _move_luzes(st: Regras, h: Dictionary) -> void:
	_lamp.position = Vector3(h.x + .4, 3.4, h.z + .4)
	_lamp.light_energy = (42 + sin(_tt * 11) * 3 + sin(_tt * 17) * 3) * LUZ * ((.8 - .68 * _clima) if st.vale else 1.0)
	_cerca.visible = st.treino
	for r in _cands:
		r.fogo.visible = r.c.acesa
		r.halo.visible = r.c.acesa
		if r.c.acesa:
			r.fogo.scale.y = 1 + .12 * sin(_tt * 9 + r.c.x)
			r.halo.material_override.albedo_color.a = .13 + .04 * sin(_tt * 3)
	if _quadros % 6 == 0:  # as quatro chamas mais perto iluminam de verdade
		_perto = []
		for p in _fogos + _cands.filter(func(r): return r.c.acesa).map(func(r): return Vector3(r.c.x + .5, 2.3, r.c.z + .5)):
			var d := Vector2(p.x - foco.x, p.z - foco.z).length()
			if d < 17:
				_perto.append([d, p])
		_perto.sort_custom(func(a, b): return a[0] < b[0])
	for i in 4:
		var l := _tochas[i]
		l.visible = i < _perto.size()
		if l.visible:
			var p: Vector3 = _perto[i][1]
			l.position = p
			l.light_energy = 34 * LUZ * ((.8 - .6 * _clima) if st.vale else 1.0) * clampf((17 - Vector2(p.x - foco.x, p.z - foco.z).length()) / 6, 0, 1) * (1 + .14 * sin(_tt * (9 + i * 2) + i))


# ---------- da tela para o chão e de volta ----------
func na_tela(x: float, y: float, z: float) -> Vector2:
	return cam.unproject_position(Vector3(x, y, z)) / escala


func no_chao(p: Vector2, y := 0.0) -> Dictionary:
	var o := cam.project_ray_origin(p * escala)
	var d := cam.project_ray_normal(p * escala)
	var k := (y - o.y) / d.y
	return {"x": o.x + d.x * k, "z": o.z + d.z * k}
