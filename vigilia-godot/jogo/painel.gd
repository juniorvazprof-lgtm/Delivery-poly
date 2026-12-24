class_name Painel
extends Control
## Painel durante o jogo: vida, luz, botões, mapa, direcional, números de dano e avisos.
## Tudo é desenhado aqui; as áreas de toque ficam em "alvos".

const TI: Font = preload("res://fontes/cinzel.woff2")
const TX: Font = preload("res://fontes/alegreya.woff2")
const TXF: Font = preload("res://fontes/alegreya-forte.woff2")
const OURO := Color("#d9b35c")
const LINHA := Color("#4a4232")
const TEXTO := Color("#e9e2d2")
const FRACO := Color("#a89f8c")
const FUNDO := Color("#191722e8")
const HABS := [["golpe", "Atacar", "Clique"], ["esq", "Esquivar", "Espaço"], ["pod", "Poder", "Clique direito"], ["poc", "Curar", "Q"]]
const ICONES := {
	"golpe": preload("res://icones/golpe.svg"), "esq": preload("res://icones/esq.svg"), "poc": preload("res://icones/poc.svg"), "sal": preload("res://icones/sal.svg"),
	"giro": preload("res://icones/giro.svg"), "luz": preload("res://icones/luz.svg"), "bolsa": preload("res://icones/bolsa.svg"), "pausa": preload("res://icones/pausa.svg"),
	"arma": preload("res://icones/golpe.svg"), "arm": preload("res://icones/arm.svg"), "anel": preload("res://icones/anel.svg"),
	"madeira": preload("res://icones/madeira.svg"), "pedra": preload("res://icones/pedra.svg"), "ferro": preload("res://icones/ferro.svg"), "ervas": preload("res://icones/ervas.svg"),
}

var jogo: Principal
var alvos := {}  ## nome -> Rect2 tocável
var apertados := {}
var pau_centro := Vector2.ZERO  ## onde o polegar encostou
var pau_ponta := Vector2.ZERO
var novo_item := false
var pulsa := ""
var _nums: Array = []
var _camadas := {}
var _c: CanvasItem  ## camada sendo desenhada agora
var _placas := {}
var _feito: Variant = null
var _mini: Control
var _mapa_img: Image
var _mapa_tex: ImageTexture
var _visto: PackedByteArray
var _t_mini := 0.0
var _aviso := Label.new()
var _aviso2 := Label.new()
var _t_aviso := 0.0
var _dica := PanelContainer.new()
var _dica_passo := Label.new()
var _dica_txt := RichTextLabel.new()
var _pular := Button.new()
var _texto_dica := ""
var _perigo := TextureRect.new()


func _ready() -> void:
	set_anchors_preset(PRESET_FULL_RECT)
	mouse_filter = MOUSE_FILTER_IGNORE
	var g := Gradient.new()
	g.set_color(0, Color("#b3202c00"))
	g.set_color(1, Color("#b3202c"))
	g.set_offset(0, .55)
	var gt := GradientTexture2D.new()
	gt.gradient = g
	gt.fill = GradientTexture2D.FILL_RADIAL
	gt.fill_from = Vector2(.5, .5)
	gt.fill_to = Vector2(1.05, 1.05)
	_perigo.texture = gt
	_perigo.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_perigo.set_anchors_preset(PRESET_FULL_RECT)
	_perigo.mouse_filter = MOUSE_FILTER_IGNORE
	_perigo.show_behind_parent = true
	add_child(_perigo)
	_cria_camadas()
	_mini = Control.new()
	_mini.clip_contents = true
	_mini.mouse_filter = MOUSE_FILTER_IGNORE
	_mini.texture_filter = TEXTURE_FILTER_NEAREST
	_mini.draw.connect(_desenha_mini)
	add_child(_mini)
	for l in [_aviso, _aviso2]:
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.mouse_filter = MOUSE_FILTER_IGNORE
		l.add_theme_constant_override("outline_size", 8)
		l.add_theme_color_override("font_outline_color", Color("#000000b0"))
		l.modulate.a = 0
		add_child(l)
	_aviso.add_theme_font_override("font", TI)
	_aviso2.add_theme_font_override("font", TX)
	_aviso2.add_theme_color_override("font_color", FRACO.lightened(.2))
	var est := StyleBoxFlat.new()
	est.bg_color = Color("#0d0c14e6")
	est.border_color = OURO
	est.set_border_width_all(2)
	est.set_corner_radius_all(10)
	est.set_content_margin_all(8)
	est.content_margin_left = 14
	est.content_margin_right = 14
	_dica.add_theme_stylebox_override("panel", est)
	_dica.mouse_filter = MOUSE_FILTER_IGNORE
	var linha := HBoxContainer.new()
	linha.add_theme_constant_override("separation", 12)
	linha.mouse_filter = MOUSE_FILTER_IGNORE
	var col := VBoxContainer.new()
	col.size_flags_horizontal = SIZE_EXPAND_FILL
	col.alignment = BoxContainer.ALIGNMENT_CENTER
	col.add_theme_constant_override("separation", 0)
	col.mouse_filter = MOUSE_FILTER_IGNORE
	_dica_passo.add_theme_font_override("font", TX)
	_dica_passo.add_theme_font_size_override("font_size", 14)
	_dica_passo.add_theme_color_override("font_color", OURO)
	_dica_txt.bbcode_enabled = true
	_dica_txt.fit_content = true
	_dica_txt.scroll_active = false
	_dica_txt.mouse_filter = MOUSE_FILTER_IGNORE
	_dica_txt.add_theme_font_override("normal_font", TX)
	_dica_txt.add_theme_font_override("bold_font", TXF)
	_dica_txt.add_theme_color_override("default_color", TEXTO)
	_pular.text = "Pular\ntreino"
	_pular.flat = true
	_pular.focus_mode = FOCUS_NONE
	_pular.mouse_filter = MOUSE_FILTER_IGNORE  # tratado junto com os outros botões do jogo
	_pular.add_theme_font_override("font", TX)
	_pular.add_theme_font_size_override("font_size", 14)
	_pular.add_theme_color_override("font_color", FRACO)
	col.add_child(_dica_passo)
	col.add_child(_dica_txt)
	linha.add_child(col)
	linha.add_child(_pular)
	_dica.add_child(linha)
	_dica.visible = false
	add_child(_dica)


func comeca() -> void:
	_nums.clear()
	_perigo.modulate.a = 0
	apertados.clear()
	_t_aviso = 0
	_visto = PackedByteArray()
	_visto.resize(Mapa.N * Mapa.N)
	_mapa_img = Image.create_empty(Mapa.N, Mapa.N, false, Image.FORMAT_RGBA8)
	_mapa_tex = ImageTexture.create_from_image(_mapa_img)
	_t_mini = 0
	_arruma()


# ---------- avisos e dicas ----------
func fala(t: String, s := "", dur := 2.2) -> void:
	_aviso.text = t
	_aviso2.text = s
	_t_aviso = dur


func numero(x: float, y: float, z: float, t: String, c: String, e := 1.0) -> void:
	_nums.append({"id": -1, "x": x + randf_range(-.35, .35), "y": y, "z": z + randf_range(-.35, .35), "t": t, "c": Color(c), "e": e, "v": 0.0, "soma": 0})
	if _nums.size() > 60:
		_nums.pop_front()


## Golpes seguidos no mesmo inimigo somam num número só
func dano(e: Dictionary, d: int, crit: bool) -> void:
	for n in _nums:
		if n.id == e.id and n.v < .45:
			n.soma += d
			n.t = str(n.soma)
			n.v = minf(n.v, .08)
			n.x = e.x
			n.z = e.z
			if crit:
				n.c = Color("#ffc23a")
				n.e = 1.5
			return
	_nums.append({"id": e.id, "soma": d, "x": e.x, "y": {"chefe": 4.2, "bruto": 2.8}.get(e.tipo, 2.1), "z": e.z, "t": str(d), "c": Color("#ffc23a" if crit else "#ffffff"), "e": 1.5 if crit else 1.0, "v": 0.0})


## Texto com [b]destaque[/b]. passo > 0 mostra "Treino x de 7" e o botão de pular
func dica(t: String, botao := "", passo := 0) -> void:
	pulsa = botao
	_dica.visible = t != ""
	_texto_dica = t
	if not t:
		return
	_t_aviso = 0
	_dica_passo.visible = passo > 0
	_dica_passo.text = "Treino %d de 7" % passo
	_pular.visible = passo > 0
	_dica_txt.text = t.replace("[b]", "[b][color=#d9b35c]").replace("[/b]", "[/color][/b]")
	_arruma_dica()


func _arruma_dica() -> void:
	var w := size.x
	var baixo := size.y <= 440
	var fonte := 19 if not jogo.toque else 16 if baixo else 17
	_dica_txt.add_theme_font_size_override("normal_font_size", fonte)
	_dica_txt.add_theme_font_size_override("bold_font_size", fonte)
	var puro := _texto_dica.replace("[b]", "").replace("[/b]", "")
	var extra := 32.0 + (64 if _pular.visible else 0)
	var maximo := minf(560, w * .9)
	if jogo.toque and baixo:
		maximo = w - 172 - 246
	var larg := minf(maximo - extra, TXF.get_string_size(puro, HORIZONTAL_ALIGNMENT_LEFT, -1, fonte).x + 6)
	_dica_txt.custom_minimum_size.x = larg
	_dica.reset_size()
	var tam := _dica.get_combined_minimum_size()
	var x := (w - tam.x) / 2
	var y := size.y - 156 - tam.y
	if jogo.toque:
		y = 200.0 if w <= 640 else 150.0
		if baixo:  # celular deitado: no rodapé, entre o direcional e os botões
			x = 172 + (maximo - tam.x) / 2
			y = size.y - 10 - tam.y
	_dica.position = Vector2(x, y)


# ---------- lugar de cada coisa ----------
func _arruma_se_preciso() -> void:
	var h := jogo.st.h
	var k := [size, jogo.toque, h.dicas.size(), h.pontos, _aviso.text, _dica.visible, _texto_dica, _pular.visible, _texto_acao()]
	if k != _feito:
		_feito = k
		_arruma()


func _arruma() -> void:
	var w := size.x
	var h := size.y
	var toque := jogo.toque
	var D: Dictionary = jogo.st.h.dicas
	alvos.clear()
	var mapa := 150.0
	if toque:
		mapa = 96
		var r := w - (10 if w <= 480 else 16)
		var b := h - 20
		var c := func(k: String, dir: float, baixo: float, t: float) -> void: alvos[k] = Rect2(r - dir - t, b - baixo - t, t, t)
		c.call("golpe", 0, 4, 104)
		c.call("esq", 120, 4, 74)
		c.call("pod", 88, 98, 74)
		c.call("poc", 0, 130, 62)
		alvos.bolsa = Rect2(w - 60, 12, 46, 46)
		alvos.pausa = Rect2(w - 60, 66, 46, 46)
		_mini.position = Vector2(w - 68 - mapa, 12)
	else:
		var n := 0
		for q in HABS:
			if q[0] in ["golpe"] or D.has(q[0]):
				n += 1
		var larg := n * 72.0 + (n - 1) * 12
		var x := (w - larg) / 2
		for q in HABS:
			if q[0] in ["golpe"] or D.has(q[0]):
				alvos[q[0]] = Rect2(x, h - 108, 72, 64)
				x += 84
		_mini.position = Vector2(w - 14 - mapa, 12)
		alvos.bolsa = Rect2(w - 14 - 100, 170, 46, 46)
		alvos.pausa = Rect2(w - 14 - 46, 170, 46, 46)
	for k in ["esq", "pod", "poc"]:
		if not D.has(k):
			alvos.erase(k)
	_mini.size = Vector2(mapa, mapa)
	if jogo.st.h.pontos:
		var t := _texto_sobe()
		var l := TI.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x + 32
		alvos.sobe = Rect2((w - l) / 2, h - 194, l, 42)
		if toque:
			alvos.sobe.position = Vector2(16, 112 + (22 if jogo.base != null else 0)) if h <= 440 else Vector2(16, 126 + (22 if jogo.base != null else 0))
	var ta := _texto_acao()
	if ta:  # sempre no mesmo lugar, entre o direcional e os botões
		var l := TI.get_string_size(ta, HORIZONTAL_ALIGNMENT_LEFT, -1, 17).x + 40
		var y := h - 250 if not toque and jogo.st.h.pontos else h - 198 if not toque else h - 62 if h <= 440 else h - 282
		alvos.acao = Rect2((172 + w - 246 - l) / 2 if toque and h <= 440 else (w - l) / 2, y, l, 46)
	_mini.visible = not jogo.st.casa
	pau_base = Vector2(70 if w <= 480 else 96, h - 34 - 62)
	var topo := 58.0 if h <= 440 else h * (.27 if w <= 480 else .15)
	var fonte := 20 if h <= 440 and toque else int(clampf(w * .05, 24, 42))
	var borda := 230.0 if h <= 440 and toque else 16.0
	_aviso.add_theme_font_size_override("font_size", fonte)
	_aviso2.add_theme_font_size_override("font_size", int(clampf(w * .024, 15, 20)))
	_aviso.position = Vector2(borda, topo)
	_aviso.size = Vector2(w - borda * 2, 0)
	_aviso2.position = Vector2(borda, topo + _aviso.get_minimum_size().y)
	_aviso2.size = Vector2(w - borda * 2, 0)
	if _dica.visible:
		_arruma_dica()


var pau_base := Vector2.ZERO


## Que botão está sob este ponto? (com folga para o dedo)
func acha(p: Vector2) -> String:
	for k in alvos:
		var r: Rect2 = alvos[k]
		if jogo.toque and r.size.x == r.size.y:
			if p.distance_to(r.get_center()) < r.size.x / 2 + 6:
				return k
		elif r.has_point(p):
			return k
	return ""


func _texto_acao() -> String:
	var a: Variant = jogo.st.acao
	return "" if not a or jogo.modo != "jogo" else a.t if jogo.toque else a.t + "  (F)"


func _texto_sobe() -> String:
	return "Escolher melhorias (%d)" % jogo.st.h.pontos if jogo.st.h.pontos > 1 else "Escolher melhoria"


func atualiza(dt: float, dt_jogo: float) -> void:
	_arruma_se_preciso()
	if _dica.visible and _pular.visible:  # a caixa se ajeita sozinha depois; vale sempre o lugar atual
		alvos.pula = _pular.get_global_rect().grow(8)
	else:
		alvos.erase("pula")
	for n in _nums:
		n.v += dt_jogo
	_nums = _nums.filter(func(n): return n.v < .85)
	_t_aviso -= dt
	for l in [_aviso, _aviso2]:
		l.modulate.a = move_toward(l.modulate.a, 1.0 if _t_aviso > 0 else 0.0, dt * 3.5)
	var h: Dictionary = jogo.st.h
	var alvo := .75 if h.dor > 0 else .45 + .2 * sin(jogo.tempo * 6) if h.hp < h.A.vida * .3 else 0.0
	_perigo.modulate.a = move_toward(_perigo.modulate.a, alvo, dt * 4)
	_t_mini -= dt
	if _t_mini < 0:
		_t_mini = .12
		_ve_mapa()
		_mini.queue_redraw()
	_perigo.visible = _perigo.modulate.a > 0
	_ve_camadas()


# ---------- desenho ----------
func _txt(f: Font, p: Vector2, t: String, tam: int, c: Color, borda := 4, alinha := 0) -> void:
	var l := f.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, tam).x
	var o := p - Vector2(l / 2 if alinha == 0 else 0.0, 0)
	if borda:
		_c.draw_string_outline(f, o, t, HORIZONTAL_ALIGNMENT_LEFT, -1, tam, borda * 2, Color(0, 0, 0, .8 * c.a))
	_c.draw_string(f, o, t, HORIZONTAL_ALIGNMENT_LEFT, -1, tam, c)


func _caixa(r: Rect2, fundo: Color, borda: Color, raio := 9, grossa := 2) -> void:
	var k := [fundo, borda, raio, grossa]
	var s: StyleBoxFlat = _placas.get(k)
	if not s:
		s = StyleBoxFlat.new()
		s.bg_color = fundo
		s.border_color = borda
		s.set_border_width_all(grossa)
		s.set_corner_radius_all(raio)
		s.corner_detail = 16 if raio > 20 else 6
		_placas[k] = s
	_c.draw_style_box(s, r)


func _barra(r: Rect2, u: float, c: Color, borda := 2) -> void:
	_caixa(r, Color("#0b0a10"), LINHA, 4, borda)
	var d := r.grow(-borda)
	_c.draw_rect(Rect2(d.position, Vector2(d.size.x * clampf(u, 0, 1), d.size.y)), c)


func _orbe(c: Vector2, raio: float, u: float, cor: Color, t: String) -> void:
	_c.draw_circle(c, raio, LINHA)
	_c.draw_circle(c, raio - 3, Color("#0b0a10"))
	var r := raio - 3
	var a := acos(clampf(u * 2 - 1, -1, 1))
	if u > .01:
		var p := PackedVector2Array()
		for i in 41:
			var g := PI / 2 - (PI - a) + i / 40.0 * 2 * (PI - a)
			p.append(c + Vector2(cos(g), sin(g)) * r)
		_c.draw_colored_polygon(p, cor) if u < .995 else _c.draw_circle(c, r, cor)
	_txt(TXF, c + Vector2(0, 6), t, 16, TEXTO, 3)


## O painel é dividido em camadas. Cada uma só é redesenhada quando o que ela mostra muda
class Camada extends Control:
	var faz: Callable
	var chave: Variant = null
	func _draw() -> void:
		faz.call(self)


func _cria_camadas() -> void:
	for q in [["mundo", _desenha_mundo], ["topo", _desenha_topo], ["pau", _desenha_pau], ["botoes", _desenha_botoes], ["chefe", _desenha_chefes]]:
		var c := Camada.new()
		var f: Callable = q[1]
		c.set_anchors_preset(PRESET_FULL_RECT)
		c.mouse_filter = MOUSE_FILTER_IGNORE
		c.faz = func(quem: Camada):
			if jogo and jogo.st and not alvos.is_empty():
				_c = quem
				f.call()
		_camadas[q[0]] = c
		add_child(c)


func _se_mudou(nome: String, chave: Array) -> void:
	var c: Camada = _camadas[nome]
	if chave != c.chave:
		c.chave = chave
		c.queue_redraw()


func _ve_camadas() -> void:
	var h := jogo.st.h
	var pisca := int(jogo.tempo * 15) if pulsa or h.contra > 0 or h.pontos else 0
	_camadas.mundo.queue_redraw()
	_se_mudou("topo", [size, jogo.toque, jogo.st.prof, h.nivel, ceili(h.hp), h.A.vida, int(h.fur), h.xp, alvos.size(), _segunda_linha(), st_recursos().values()])
	_se_mudou("pau", [size, jogo.toque, jogo.pau_id, pau_centro, pau_ponta] if jogo.pau_id != -1 else [size, jogo.toque])
	_se_mudou("botoes", [size, jogo.toque, alvos.size(), apertados.keys(), novo_item, _texto_acao(), h.pontos, h.fur >= Regras.LUZ, h.esq, h.poc, h.poder, h.contra > 0, pulsa, pisca, 0 if h.esq else int(h.esqT * 12)])
	var g := []
	for e in jogo.st.ini:
		if e.tipo == "chefe" and e.hp > 0 and e.est != "dorme":
			g = [size, alvos.has("sobe"), ceili(e.hp), int(e.post), e.queb > 0]
	_se_mudou("chefe", g)


func _segunda_linha() -> String:
	var st := jogo.st
	var n := "Nível %d" % st.h.nivel
	if st.casa:
		return "%s · Casas %d de 3" % [n, st.base.obras.size()]
	if st.base != null:
		return "%s · Mochila %d/%d" % [n, st.leva(), st.cabe()]
	return n if not st.vale else "%s · %s" % [n, "Candeias %d de 3" % (3 - st.faltam()) if st.faltam() else "Vale em paz" if st.portal else "Vá à capela"]


func st_recursos() -> Dictionary:
	return {} if jogo.base == null else jogo.base.estoque if jogo.st.casa else jogo.st.mochila


func _desenha_topo() -> void:
	var st := jogo.st
	var h := st.h
	var w := size.x
	var vida: float = h.hp / h.A.vida
	var pode: bool = h.fur >= Regras.LUZ
	_txt(TI, Vector2(16, 30), "Mosteiro" if st.casa else "Vale do Mosteiro" if st.vale else "Andar %d" % st.prof, 17, TEXTO, 3, 1)
	_txt(TX, Vector2(16, 49), _segunda_linha(), 15, FRACO, 3, 1)
	var tv := "%d/%d" % [ceili(h.hp), h.A.vida]
	if jogo.toque:
		var l := minf(200, w * .38)
		_barra(Rect2(16, 60, l, 19), vida, Color("#c02a36"))
		_txt(TXF, Vector2(16 + l / 2, 74), tv, 13, TEXTO, 2)
		if h.dicas.has("pod"):
			_barra(Rect2(16, 83, l, 13), h.fur / 100, Color("#f0a43c") if pode else Color("#a8651f"))
			_c.draw_rect(Rect2(16 + l / 2 - 1, 85, 2, 9), Color("#0b0a10"))
	else:
		var esq: float = alvos.golpe.position.x
		var ult: float = esq
		for k in ["golpe", "esq", "pod", "poc"]:
			if alvos.has(k):
				ult = alvos[k].end.x
		_orbe(Vector2(esq - 66, size.y - 66), 52, vida, Color("#b3202c"), tv)
		if h.dicas.has("pod"):
			_orbe(Vector2(ult + 66, size.y - 66), 52, h.fur / 100, Color("#f0a43c") if pode else Color("#a8651f"), str(int(h.fur)))
	var rx := 16.0
	var ry := 102.0 if jogo.toque else 62.0
	var rec := st_recursos()
	for k in rec:
		_c.draw_texture_rect(ICONES[k], Rect2(rx, ry, 18, 18), false, Color(Mosteiro.REC[k].c))
		_txt(TXF, Vector2(rx + 22, ry + 15), str(rec[k]), 15, TEXTO, 3, 1)
		rx += 50
	_c.draw_rect(Rect2(0, size.y - 4, w, 4), Color("#1a1722"))
	_c.draw_rect(Rect2(0, size.y - 4, w * h.xp / Regras.xp_para(h.nivel), 4), OURO)


func _desenha_botoes() -> void:
	for q in HABS:
		if alvos.has(q[0]):
			_desenha_botao(q[0], q[1], q[2])
	for k in ["bolsa", "pausa"]:
		_caixa(alvos[k], FUNDO, Color.WHITE if apertados.has(k) else LINHA)
		_c.draw_texture_rect(ICONES[k], alvos[k].grow(-11), false, OURO)
	if novo_item:
		_c.draw_circle(Vector2(alvos.bolsa.end.x - 2, alvos.bolsa.position.y + 2), 6.5, Color("#ff8a3c"))
	if alvos.has("acao"):
		_caixa(alvos.acao, Color("#2a2314f2") if not apertados.has("acao") else Color("#5a4a24"), OURO, 10)
		_txt(TI, alvos.acao.get_center() + Vector2(0, 6), _texto_acao(), 17, Color("#ffe2a0"), 0)
	if alvos.has("sobe"):
		_caixa(alvos.sobe.grow(3 + roundf(2 * sin(jogo.tempo * 5))), Color("#d9b35c44"), Color("#d9b35c00"), 11)
		_caixa(alvos.sobe, OURO, OURO)
		_txt(TI, alvos.sobe.get_center() + Vector2(0, 6), _texto_sobe(), 16, Color("#241a08"), 0)


func _desenha_chefes() -> void:
	for e in jogo.st.ini:
		if e.tipo == "chefe" and e.hp > 0 and e.est != "dorme":
			_desenha_chefe(e)


func _desenha_chefe(e: Dictionary) -> void:
	var w := size.x
	var l := w * .7 if w <= 640 else w * .34 if size.y <= 440 else minf(480, w * .46)
	var y := (180.0 if alvos.has("sobe") else 150.0) if w <= 640 else 14.0
	_txt(TI, Vector2(w / 2, y + 16), e.nome, 18 if l > 260 else 15, TEXTO, 4)
	_barra(Rect2((w - l) / 2, y + 24, l, 13), e.hp / e.hpM, Color("#c02a36"))
	_barra(Rect2((w - l) / 2, y + 40, l, 7), 1.0 if e.queb > 0 else e.post / e.postM, Color.WHITE if e.queb > 0 else Color("#6fa8ff"), 1)


func _desenha_pau() -> void:
	if not jogo.toque:
		return
	var c := pau_centro if jogo.pau_id != -1 else pau_base
	var r := 52.0 if size.x <= 480 else 62.0
	_c.draw_circle(c, r, Color("#e9e2d20f"))
	_c.draw_arc(c, r, 0, TAU, 48, Color("#e9e2d255"), 2, true)
	_c.draw_circle(c + (pau_ponta if jogo.pau_id != -1 else Vector2.ZERO), 27, Color("#e9e2d266"))


func _desenha_botao(k: String, nome: String, tecla: String) -> void:
	var h := jogo.st.h
	var r: Rect2 = alvos[k]
	var c := r.get_center()
	var toque := jogo.toque
	var sem: bool = k == "pod" and h.fur < Regras.LUZ or k == "esq" and not h.esq or k == "poc" and not h.poc
	var pronto: bool = k == "pod" and not sem
	var contra: bool = k == "golpe" and h.contra > 0
	var borda := Color.WHITE if apertados.has(k) else Color("#ffd27a") if contra else Color("#f0a43c") if pronto else LINHA
	var fundo := Color("#6b4a12") if contra else FUNDO
	var raio := int(r.size.x / 2) if toque else 9
	if contra or pulsa == k:
		var g := roundf(4 + 4 * absf(sin(jogo.tempo * 5)))
		_caixa(r.grow(g), Color("#ffd27a55"), Color("#ffd27a99"), raio + int(g))
	_caixa(r, fundo, borda, raio)
	var ic: Texture2D = ICONES[h.poder if k == "pod" else k]
	var t := 50.0 if k == "golpe" and toque else 36.0 if toque else 30.0
	_c.draw_texture_rect(ic, Rect2(c - Vector2(t, t) / 2, Vector2(t, t)), false, Color("#77705f") if sem else Color("#ffd27a") if pronto or contra else OURO)
	if k == "esq" and not h.esq:
		var u: float = 1 - h.esqT / (Regras.RECESQ * h.A.rec)
		var p := PackedVector2Array([c])
		for i in 25:
			var a := -PI / 2 + TAU * u * i / 24
			p.append(c + Vector2(cos(a), sin(a)) * (r.size.x / 2 - 2 if toque else 30.0))
		if u > .02:
			_c.draw_colored_polygon(p, Color(0, 0, 0, .65))
	var rotulo: String = Regras.PODERES[h.poder].n if k == "pod" else nome
	var larg := maxf(TXF.get_string_size(rotulo, HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x, 0.0 if toque else TX.get_string_size(tecla, HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x) + 12
	var alto := 18.0 if toque else 32.0
	var y := r.end.y - 9 if toque else r.end.y + 1
	_caixa(Rect2(c.x - larg / 2, y, larg, alto), Color("#0b0a10"), LINHA, 4, 1)
	_txt(TXF, Vector2(c.x, y + 13), rotulo, 12, TEXTO, 0)
	if not toque:
		_txt(TX, Vector2(c.x, y + 27), tecla, 12, TEXTO, 0)
	if k in ["esq", "poc"]:
		var p := Vector2(r.end.x - 6, r.position.y + 4)
		_c.draw_circle(p, 10.5, Color("#b3202c"))
		_txt(TXF, p + Vector2(0, 5), str(h[k]), 13, Color.WHITE, 0)


## Barras de vida dos inimigos, nomes de itens e números de dano
func _desenha_mundo() -> void:
	var st := jogo.st
	var cena := jogo.cena
	for e in st.ini:
		if e.hp <= 0 or e.tipo == "chefe" or e.est == "dorme" or e.hp >= e.hpM and not e.elite:
			continue
		var alt: float = {"bruto": 3.0, "diabrete": 1.5}.get(e.tipo, 2.3) * (1.3 if e.elite else 1.0)
		var p := cena.na_tela(e.x, alt, e.z)
		if not Rect2(-50, -30, size.x + 100, size.y + 30).has_point(p):
			continue
		var l := 74.0 if e.elite else 42.0
		_c.draw_rect(Rect2(p.x - l / 2 - 1, p.y - 1, l + 2, 7), Color(0, 0, 0, .73))
		_c.draw_rect(Rect2(p.x - l / 2, p.y, l * e.hp / e.hpM, 5), Color("#ffd24a") if e.esc > 0 else Color("#ff8a3c") if e.elite else Color("#d8323e"))
		if e.postM:
			_c.draw_rect(Rect2(p.x - l / 2 - 1, p.y + 6, l + 2, 5), Color(0, 0, 0, .73))
			_c.draw_rect(Rect2(p.x - l / 2, p.y + 7, l * (1.0 if e.queb > 0 else e.post / e.postM), 3), Color.WHITE if e.queb > 0 else Color("#6fa8ff"))
		if e.elite:
			_txt(TXF, p + Vector2(0, -7), e.nome, 14, Color("#ffb070"))
	if st.casa:  # nome de cada casa; dourado quando há algo a fazer nela
		for o in st.m.obras:
			var pronta: bool = st.base.obras.has(o.k)
			var chama := Mosteiro.chama(st.base, o.k)
			var alt := 2.6 if not pronta else 8.6 if o.k == "capela" else 4.6 if o.k == "forja" else 3.4
			_txt(TI, cena.na_tela(o.x, alt, o.z), Mosteiro.OBRAS[o.k].n + (" !" if chama else ""), 17, OURO if chama else TEXTO if pronta else FRACO)
	for i in st.itens:
		if not i.poc and i.it.rar > 1:
			_txt(TXF, cena.na_tela(i.x, 1.3, i.z), i.it.nome, 15, Color(Itens.RAR[i.it.rar].c))
	for n in _nums:  # sempre a mesma letra, só esticada: mudar o tamanho da letra custa caro
		var k: float = .6 + n.v * 6 if n.v < .1 else 1.2 - minf(.2, n.v)
		_c.draw_set_transform(cena.na_tela(n.x, n.y + n.v * 1.6, n.z), 0, Vector2.ONE * n.e * k)
		_txt(TXF, Vector2.ZERO, n.t, 19, Color(n.c, clampf((.85 - n.v) * 4, 0, 1)))


# ---------- mapa pequeno: só mostra o que já foi visto ----------
func _ve_mapa() -> void:
	var st := jogo.st
	var N := Mapa.N
	var hi := Mapa.cel(st.h.x)
	var hj := Mapa.cel(st.h.z)
	var mudou := [false]
	var marca := func(i: int, j: int) -> void:
		if i < 0 or j < 0 or i >= N or j >= N or _visto[j * N + i]:
			return
		_visto[j * N + i] = 1
		var v := st.m.chao[j * N + i]
		if v == 1 or v == 3:
			_mapa_img.set_pixel(i, j, Color("#8d8671") if not st.vale else Color("#3f6f94") if v == 3 else Color("#b09a6c") if st.m.corr[j * N + i] else Color("#5f7247"))
			mudou[0] = true
	var raio := 9 if st.vale else 6
	for v in range(-raio, raio + 1):
		for u in range(-raio, raio + 1):
			marca.call(hi + u, hj + v)
	for s in st.m.salas:
		if st.vistas.has(s.i) and not _visto[s.z * N + s.x]:
			for j in range(s.z, s.z + s.h):
				for i in range(s.x, s.x + s.w):
					marca.call(i, j)
	if mudou[0]:
		_mapa_tex.update(_mapa_img)


func _desenha_mini() -> void:
	var st := jogo.st
	var t := _mini.size.x
	var e := 5.2 * t / 192
	var s := StyleBoxFlat.new()
	s.bg_color = Color("#0b0a10a8")
	s.border_color = LINHA
	s.set_border_width_all(2)
	s.set_corner_radius_all(8)
	_mini.draw_style_box(s, Rect2(Vector2.ZERO, _mini.size))
	var c := Vector2(st.h.x, st.h.z) / Mapa.T
	_mini.draw_set_transform_matrix(Transform2D(0, Vector2(t, t) / 2) * Transform2D(PI / 4, Vector2.ZERO).scaled(Vector2(e, e)) * Transform2D(0, -c))
	_mini.draw_texture(_mapa_tex, Vector2.ZERO)
	var pt := func(x: float, z: float, r: float, cor: String) -> void: _mini.draw_circle(Vector2(x, z) / Mapa.T, r, Color(cor))
	for q in st.ini:
		if q.hp > 0 and q.est != "dorme":
			pt.call(q.x, q.z, 1.5 if q.tipo == "chefe" else .7, "#ff4a3a")
	for i in st.itens:
		if not i.poc:
			pt.call(i.x, i.z, .8, Itens.RAR[i.it.rar].c)
	if st.portal:
		pt.call(st.portal.x, st.portal.z, 1.4, "#ffe2a0")
	if st.vale:  # o que falta fazer aparece sempre; se estiver longe, encosta na borda
		var longe := func(x: float, z: float) -> Array:
			var d := (Vector2(x, z) - Vector2(st.h.x, st.h.z)) / Mapa.T
			var g := d.rotated(PI / 4)
			var k := maxf(absf(g.x), absf(g.y)) / (t / 2 / e - 1.6)
			d /= maxf(1, k)
			return [st.h.x + d.x * Mapa.T, st.h.z + d.y * Mapa.T]
		for q in st.cand:
			var p: Array = longe.call(q.x, q.z)
			if not q.acesa:
				pt.call(p[0], p[1], 1.7, "#1a1410")
				pt.call(p[0], p[1], 1.2, "#e9e2d2")
		for q in st.ini:
			if q.hp > 0 and q.has("pessoa"):
				var p: Array = longe.call(q.x, q.z)
				pt.call(p[0], p[1], 1.9, "#1a1410")
				pt.call(p[0], p[1], 1.4, "#7fc4ff")
		for q in st.m.oratorios:
			if not q.usado and _visto[Mapa.cel(q.z) * Mapa.N + Mapa.cel(q.x)]:
				pt.call(q.x, q.z, 1.3, "#1a1410")
				pt.call(q.x, q.z, .95, "#d9b3ff")
		if not st.faltam() and not st.portal:
			var p: Array = longe.call(st.m.chefe.cx, st.m.chefe.cz)
			pt.call(p[0], p[1], 1.9, "#1a1410")
			pt.call(p[0], p[1], 1.4, "#ff4a3a")
	for q in st.cand:
		if q.acesa or not st.vale and _visto[Mapa.cel(q.z) * Mapa.N + Mapa.cel(q.x)]:
			pt.call(q.x, q.z, 1.3, "#1a1410")
			pt.call(q.x, q.z, .95, "#ffc23a" if q.acesa else "#6b6048")
	pt.call(st.h.x, st.h.z, 1.1, "#ffffff")
