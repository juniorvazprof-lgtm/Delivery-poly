class_name Telas
extends Control
## Menu, pausa, bolsa, melhorias e as outras telas por cima do jogo.

var jogo: Principal
var sel := ""  ## item escolhido na bolsa: "e-arma" (em uso) ou "3" (posição)
var _rolo: ScrollContainer
var _atual := Callable()  ## refaz a tela aberta quando a janela muda de tamanho
var _tam := Vector2.ZERO


func _ready() -> void:
	set_anchors_preset(PRESET_FULL_RECT)
	theme = _tema()
	visible = false


# ---------- aparência ----------
static func _placa(fundo: Color, borda: Color, raio := 9, mx := 22.0, my := 9.0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = fundo
	s.border_color = borda
	s.set_border_width_all(2)
	s.set_corner_radius_all(raio)
	s.content_margin_left = mx
	s.content_margin_right = mx
	s.content_margin_top = my
	s.content_margin_bottom = my
	return s


static func _tema() -> Theme:
	var t := Theme.new()
	t.default_font = Painel.TX
	t.default_font_size = 17
	t.set_color("font_color", "Label", Painel.TEXTO)
	t.set_font("font", "Button", Painel.TI)
	t.set_font_size("font_size", "Button", 17)
	t.set_stylebox("normal", "Button", _placa(Color("#23202e"), Painel.LINHA))
	t.set_stylebox("hover", "Button", _placa(Color("#2f2b3d"), Painel.OURO))
	t.set_stylebox("pressed", "Button", _placa(Color("#3a3448"), Color.WHITE))
	t.set_stylebox("focus", "Button", _placa(Color(0, 0, 0, 0), Color(1, 1, 1, .7)))
	t.set_stylebox("disabled", "Button", _placa(Color("#17151e"), Color("#2c2736")))
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		t.set_color(c, "Button", Painel.TEXTO)
	return t


func _bt(texto: String, acao: Callable, forte := false) -> Button:
	var b := Button.new()
	b.text = texto
	b.custom_minimum_size.y = 46
	b.mouse_filter = MOUSE_FILTER_PASS
	if forte:
		b.add_theme_stylebox_override("normal", _placa(Painel.OURO, Painel.OURO))
		b.add_theme_stylebox_override("hover", _placa(Painel.OURO.lightened(.15), Painel.OURO))
		b.add_theme_stylebox_override("pressed", _placa(Painel.OURO.darkened(.15), Color.WHITE))
		for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
			b.add_theme_color_override(c, Color("#241a08"))
	b.pressed.connect(func():
		jogo.som.liga()
		jogo.som.fx("ui")
		acao.call())
	return b


func _lb(texto: String, tam := 17, cor := Painel.TEXTO, fonte: Font = Painel.TX, centro := true) -> Label:
	var l := Label.new()
	l.text = texto
	l.add_theme_font_override("font", fonte)
	l.add_theme_font_size_override("font_size", tam)
	l.add_theme_color_override("font_color", cor)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if centro:
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	return l


func _linha(itens: Array) -> HFlowContainer:
	var f := HFlowContainer.new()
	f.alignment = FlowContainer.ALIGNMENT_CENTER
	f.add_theme_constant_override("h_separation", 8)
	f.add_theme_constant_override("v_separation", 8)
	for i in itens:
		f.add_child(i)
	return f


func ajusta() -> void:
	if visible and _atual.is_valid() and size != _tam:
		_atual.call()


func _limpa() -> void:
	_tam = size
	for c in get_children():
		c.queue_free()
	visible = true


func fecha() -> void:
	visible = false
	for c in get_children():
		c.queue_free()


func _baixo() -> bool:
	return size.y <= 440


## Uma janela no centro, com rolagem quando não couber
func _janela(titulo: String, conteudo: Array, larg := 860.0) -> void:
	_limpa()
	var veu := ColorRect.new()
	veu.color = Color("#050509b8")
	veu.set_anchors_preset(PRESET_FULL_RECT)
	add_child(veu)
	var meio := CenterContainer.new()
	meio.set_anchors_preset(PRESET_FULL_RECT)
	add_child(meio)
	var cx := PanelContainer.new()
	var my := 10.0 if _baixo() else 16.0
	cx.add_theme_stylebox_override("panel", _placa(Color("#0d0c14f2"), Painel.LINHA, 12, 14.0 if size.x < 640 else 20.0, my))
	meio.add_child(cx)
	_rolo = ScrollContainer.new()
	_rolo.scroll_deadzone = 8
	_rolo.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	cx.add_child(_rolo)
	var col := VBoxContainer.new()
	col.size_flags_horizontal = SIZE_EXPAND_FILL
	col.add_theme_constant_override("separation", 8 if _baixo() else 12)
	_rolo.add_child(col)
	col.add_child(_lb(titulo, 21 if _baixo() else 26, Painel.OURO, Painel.TI))
	for c in conteudo:
		col.add_child(c)
	_rolo.custom_minimum_size.x = minf(larg, size.x - 32) - (28 if size.x < 640 else 40)
	var rolo := _rolo
	var ajusta := func(): rolo.custom_minimum_size.y = minf(col.get_combined_minimum_size().y, size.y - 28 - my * 2)
	col.minimum_size_changed.connect(ajusta)
	col.resized.connect(ajusta)
	ajusta.call()


# ---------- telas ----------
func menu() -> void:
	_limpa()
	_atual = menu
	var g := Gradient.new()
	g.set_color(0, Color("#07070d40"))
	g.set_color(1, Color("#07070df0"))
	var gt := GradientTexture2D.new()
	gt.gradient = g
	gt.fill_from = Vector2(0, 0)
	gt.fill_to = Vector2(0, .8)
	var veu := TextureRect.new()
	veu.texture = gt
	veu.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	veu.set_anchors_preset(PRESET_FULL_RECT)
	add_child(veu)
	var col := VBoxContainer.new()
	col.set_anchors_preset(PRESET_FULL_RECT)
	col.offset_left = 16
	col.offset_right = -16
	col.offset_bottom = -size.y * .06
	col.alignment = BoxContainer.ALIGNMENT_END
	col.add_theme_constant_override("separation", 8 if _baixo() else 14)
	add_child(col)
	var t := int(clampf(size.x * .075, 36, 76))
	var tit := _lb("Vigília", t, Painel.OURO, Painel.TI)
	var sub := _lb("nas Catacumbas", int(t * .44), Painel.TEXTO, Painel.TI)
	for l in [tit, sub]:
		l.add_theme_constant_override("outline_size", 10)
		l.add_theme_color_override("font_outline_color", Color("#00000090"))
		l.add_theme_constant_override("line_spacing", 0)
		col.add_child(l)
	col.add_child(_lb("Algo acordou debaixo do mosteiro. Desça com a sua luz, limpe as criptas e não deixe a escuridão subir."))
	var s: Variant = jogo.salvo
	var L := []
	if s:
		L = [_bt("Continuar · Andar %d, nível %d" % [s.prof, s.her.nivel], jogo.continua, true), _bt("Novo herói", confirma_novo)]
	else:
		L = [_bt("Descer", jogo.novo_jogo, true)]
	L.append(_bt("Mosteiro (teste)", jogo.vai_ao_mosteiro))
	L.append(_bt("Como jogar", ajuda))
	col.add_child(_linha(L))


func confirma_novo() -> void:
	_atual = confirma_novo
	_janela("Novo herói", [_lb("O herói atual e os itens dele serão apagados.", 17, Painel.FRACO), _linha([_bt("Manter o atual", menu, true), _bt("Apagar e começar", jogo.novo_jogo)])], 560)


func pausa() -> void:
	_atual = pausa
	jogo.modo = "pausa"
	var L := [_bt("Continuar", jogo.volta, true), _bt("Som: " + ("ligado" if jogo.som.ligado else "desligado"), func():
		jogo.som.muda(not jogo.som.ligado)
		pausa()), _bt("Como jogar", ajuda)]
	if not jogo.treino.passo and not jogo.st.vale:
		L.append(_bt("Refazer o treino", jogo.refaz_treino))
	if jogo.base == null or jogo.st.casa:
		L.append(_bt("Salvar e sair", jogo.sai))
		if jogo.base != null:
			L.append(_bt("Recomeçar o mosteiro", confirma_recomeco))
		_janela("Pausa", [_linha(L)], 640)
		return
	L.append(_bt("Sair do jogo", jogo.sai))
	_janela("Pausa", [_linha(L), _lb("Se sair agora, só metade da mochila chega ao mosteiro. Para levar tudo, volte por uma candeia acesa.", 15, Painel.FRACO)], 640)


func morto() -> void:
	_atual = morto
	jogo.modo = "morto"
	if jogo.base != null:
		_janela("Você caiu", [_lb("Você acorda no mosteiro, com metade do que juntou. Quem você libertou já está lá.", 17, Painel.FRACO),
			_linha([_bt("Voltar ao mosteiro", jogo.volta_casa.bind(true), true)])], 560)
		return
	_janela("Você caiu", [_lb("Você volta à última candeia acesa. Os inimigos vencidos continuam vencidos, mas o guardião recupera as forças.", 17, Painel.FRACO),
		_linha([_bt("Levantar", jogo.levanta, true), _bt("Sair", jogo.sai)])], 560)


# ---------- mosteiro ----------
func abertura() -> void:
	_atual = abertura
	jogo.modo = "pausa"
	_janela("O mosteiro", [
		_lb("A sombra levou os que viviam aqui, e das casas sobraram as paredes. Só a candeia do pátio continuou acesa."),
		_lb("Saia pelo portão e junte madeira, pedra, ferro e ervas no vale."),
		_lb("Três dos nossos estão presos nos acampamentos. Vença a sombra que os prende e eles voltam para casa."),
		_linha([_bt("Começar", jogo.volta, true)])], 600)


func proximo_passo() -> String:
	var b: Dictionary = jogo.base
	for k in Mosteiro.OBRAS:
		if not b.obras.has(k) and Mosteiro.pode(b, Mosteiro.OBRAS[k].custo):
			return "Você já pode reconstruir %s." % Mosteiro.OBRAS[k].a
	for k in Mosteiro.OBRAS:
		if b.obras.has(k) and not b.gente.has(Mosteiro.OBRAS[k].quem):
			return "Falta trazer %s de volta." % Mosteiro.GENTE[Mosteiro.OBRAS[k].quem].o
	return "Saia pelo portão para juntar recursos." if b.obras.size() < 3 else "O vale ainda precisa de você."


func confirma_recomeco() -> void:
	_atual = confirma_recomeco
	_janela("Recomeçar o mosteiro", [_lb("As obras, os recursos e o herói do mosteiro serão apagados. As catacumbas não mudam.", 17, Painel.FRACO),
		_linha([_bt("Manter", pausa, true), _bt("Apagar e recomeçar", jogo.recomeca_mosteiro)])], 560)


func confirma_volta() -> void:
	_atual = confirma_volta
	jogo.modo = "pausa"
	var st := jogo.st
	_janela("Voltar ao mosteiro?", [_lb("Você leva tudo o que está na mochila. O vale muda a cada saída.", 17, Painel.FRACO), _recursos(st.mochila),
		_linha([_bt("Voltar", jogo.volta_casa, true), _bt("Continuar no vale", jogo.volta)])], 560)


func fim_do_teste() -> void:
	_atual = fim_do_teste
	jogo.modo = "pausa"
	_janela("O mosteiro vive de novo", [_lb("As três casas estão de pé e os três voltaram. Este é o fim do teste."),
		_lb("Dá para continuar: melhore a forja e o horto, acenda as três candeias numa mesma saída e enfrente o Gigante do Vale." if not jogo.base.vitorias else "Dá para continuar saindo: o vale fica mais perigoso a cada Gigante vencido.", 17, Painel.FRACO),
		_linha([_bt("Continuar", jogo.volta, true)])], 600)


## Fila de recursos. Com custo, mostra "tenho / preciso" e o que falta em vermelho
func _recursos(q: Dictionary, preco := false) -> Control:
	var L := []
	for k in q:
		var l := HBoxContainer.new()
		l.add_theme_constant_override("separation", 4)
		l.mouse_filter = MOUSE_FILTER_IGNORE
		var ic := TextureRect.new()
		ic.texture = Painel.ICONES[k]
		ic.modulate = Color(Mosteiro.REC[k].c)
		ic.custom_minimum_size = Vector2(20, 20)
		ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		ic.mouse_filter = MOUSE_FILTER_IGNORE
		l.add_child(ic)
		var tem: int = jogo.base.estoque[k]
		var t := _lb("%s %d/%d" % [Mosteiro.REC[k].n, tem, q[k]] if preco else "%s %d" % [Mosteiro.REC[k].n, q[k]], 15, Color("#ff8a7a") if preco and tem < q[k] else Painel.TEXTO)
		t.autowrap_mode = TextServer.AUTOWRAP_OFF
		t.mouse_filter = MOUSE_FILTER_IGNORE
		l.add_child(t)
		L.append(l)
	var f := _linha(L)
	f.add_theme_constant_override("h_separation", 14)
	f.mouse_filter = MOUSE_FILTER_IGNORE
	return f


func obra(k: String) -> void:
	_atual = obra.bind(k)
	jogo.modo = "pausa"
	var b: Dictionary = jogo.base
	var q: Dictionary = Mosteiro.OBRAS[k]
	var g: Dictionary = Mosteiro.GENTE[q.quem]
	if not b.obras.has(k):
		var bt := _bt("Reconstruir", jogo.constroi.bind(k), true)
		bt.disabled = not Mosteiro.pode(b, q.custo)
		if bt.disabled:
			bt.add_theme_color_override("font_disabled_color", Painel.FRACO)
		var L := [_lb(q.t), _recursos(q.custo, true)]
		if not b.gente.has(q.quem):
			L.append(_lb("Para funcionar, precisa de %s, que está num acampamento do vale." % g.o, 15, Painel.FRACO))
		_janela(q.n, L + [_linha([bt, _bt("Fechar", jogo.volta)])], 560)
	elif not Mosteiro.funciona(b, k):
		_janela(q.n, [_lb("A casa está pronta, mas vazia. Falta %s, que está num acampamento do vale." % g.o), _linha([_bt("Fechar", jogo.volta, true)])], 560)
	elif k == "capela":
		if b.bencao:
			_janela(q.n, [_lb("%s: “Vá em paz.”" % g.n, 17, Painel.FRACO), _lb("%s: %s na próxima saída." % [Mosteiro.BENCAOS[b.bencao].n, Mosteiro.BENCAOS[b.bencao].t]), _linha([_bt("Fechar", jogo.volta, true)])], 560)
		else:
			_janela(q.n, [_lb("%s: “Reze conosco antes de sair. O que você pede hoje?”" % g.n, 17, Painel.FRACO), _cartas(Mosteiro.bencaos(b), Mosteiro.BENCAOS, jogo.abencoa), _linha([_bt("Depois", jogo.volta)])], 640)
	else:
		var L := [_lb("%s: “%s”" % [g.n, {"forja": "Traga ferro que eu dou um jeito.", "horto": "Com boas ervas, quase tudo tem remédio."}[k]], 17, Painel.FRACO), _recursos(b.estoque)]
		for m in Mosteiro.MELHORIAS:
			if Mosteiro.MELHORIAS[m].o == k:
				L.append(_carta_obra(m))
		_janela(q.n, L + [_linha([_bt("Fechar", jogo.volta, true)])], 640)


func _carta_obra(m: String) -> Button:
	var b: Dictionary = jogo.base
	var q: Dictionary = Mosteiro.MELHORIAS[m]
	var nv: int = b.nv.get(m, 0)
	var custo := Mosteiro.custo(b, m)
	var bt := _bt("", jogo.melhora.bind(m))
	bt.custom_minimum_size.y = 84
	var L := [_lb("%s · %s" % [q.n, q.t], 17, Painel.OURO, Painel.TXF)]
	if nv < q.max:
		L.append(_recursos(custo, true))
	L.append(_lb("%d de %d" % [nv, q.max] if nv < q.max else "Completo", 14, Painel.FRACO))
	bt.disabled = nv >= q.max or not Mosteiro.pode(b, custo)
	_dentro(bt, L)
	return bt


func _cartas(L: Array, fonte: Dictionary, escolhe: Callable) -> GridContainer:
	var g := GridContainer.new()
	g.columns = 1 if size.x < 520 else 2
	g.add_theme_constant_override("h_separation", 12)
	g.add_theme_constant_override("v_separation", 10)
	for k in L:
		var b := _bt("", escolhe.bind(k))
		b.size_flags_horizontal = SIZE_EXPAND_FILL
		b.custom_minimum_size.y = 96
		_dentro(b, [_lb(fonte[k].n, 19, Painel.OURO, Painel.TI), _lb(fonte[k].t)])
		g.add_child(b)
	return g


var _dupla := []  ## os santinhos do oratório aberto
var _de: Variant = null


func oratorio(q: Dictionary) -> void:
	_atual = oratorio.bind(q)
	jogo.modo = "pausa"
	if not is_same(_de, q):
		_de = q
		_dupla = jogo.st.sorteia_santinhos()
	_janela("Oratório", [_lb("Dois santinhos foram deixados aqui. Leve um: ele acompanha você até o fim desta saída.", 17, Painel.FRACO),
		_cartas(_dupla, Mosteiro.SANTOS, func(k): jogo.santinho(k, q)), _linha([_bt("Depois", jogo.volta)])], 640)


func ajuda() -> void:
	_atual = ajuda
	var t := jogo.toque
	var no_menu := jogo.modo == "menu"
	var g := GridContainer.new()
	g.columns = 1 if size.x < 640 else 2
	g.add_theme_constant_override("h_separation", 18)
	g.add_theme_constant_override("v_separation", 6)
	for q in [
		["Andar" if t else "Andar (clique ou WASD)", "Arraste o polegar no lado esquerdo." if t else "Clique no chão ou use as teclas."],
		["Atacar" if t else "Atacar (clique)", "Segure. São três golpes: dois cortes largos e uma pancada pesada."],
		["Esquivar" if t else "Esquivar (Espaço)", "A arma do inimigo brilha antes de bater. Esquive nesse instante e ataque em seguida: sai um contragolpe forte."],
		["Barra azul", "É a postura de brutos, elites e chefes. Contragolpes a enchem. Cheia, o inimigo cai: ataque para o golpe final."],
		["Poder" if t else "Poder (botão direito)", "Gasta metade da luz, que vem dos golpes. Troque de poder na bolsa."],
		["Curar" if t else "Curar (Q)", "Bebe uma poção."],
		["Candeias", "Chegue perto para acender. Curam, enchem as poções até 3 e salvam o jogo. Ao cair ou sair, você volta à última."] if jogo.base == null else ["Candeias", "Chegue perto para acender. Curam, enchem as poções e levam você de volta ao mosteiro."],
	] + ([] if jogo.base == null else [["Colher", "Segure Atacar perto de árvores, pedras, ferro e ervas." if t else "Clique em árvores, pedras, ferro e ervas."], ["Agir" if t else "Agir (F)", "O botão dourado aparece perto das casas, do portão, dos oratórios e das candeias."]]):
		var a := _lb(q[0], 17, Painel.OURO, Painel.TXF, false)
		if g.columns == 2:
			a.custom_minimum_size.x = 190
		var b := _lb(q[1], 17, Painel.TEXTO, Painel.TX, false)
		b.size_flags_horizontal = SIZE_EXPAND_FILL
		g.add_child(a)
		g.add_child(b)
	_janela("Como lutar", [g, _linha([_bt("Entendi", menu if no_menu else pausa, true)])])


func melhorias() -> void:
	var h := jogo.st.h
	if not h.pontos or not jogo.modo in ["jogo", "mel"]:
		return
	if jogo.oferta.is_empty():
		jogo.oferta = jogo.st.sorteia_melhorias()
	if jogo.oferta.is_empty():
		h.pontos = 0
		jogo.volta()
		return
	jogo.modo = "mel"
	_atual = melhorias
	var g := GridContainer.new()
	g.columns = 1 if size.x < 640 else 3
	g.add_theme_constant_override("h_separation", 12)
	g.add_theme_constant_override("v_separation", 10)
	for k in jogo.oferta:
		var q: Dictionary = Itens.MELHORIAS[k]
		var b := _bt("", func(): jogo.escolhe(k))
		b.size_flags_horizontal = SIZE_EXPAND_FILL
		b.custom_minimum_size.y = 92 if size.x < 640 or _baixo() else 140
		_dentro(b, [_lb(q.n, 20, Painel.OURO, Painel.TI), _lb(q.t), _lb("%d de %d" % [h.mel.get(k, 0), q.max], 15, Painel.FRACO)])
		g.add_child(b)
	_janela("Nível %d" % h.nivel, [_lb("Escolha uma melhoria.", 17, Painel.FRACO), g, _linha([_bt("Depois", jogo.volta)])])


## Põe conteúdo dentro de um botão, sem atrapalhar o clique
func _dentro(b: Button, L: Array) -> void:
	var v := VBoxContainer.new()
	v.set_anchors_preset(PRESET_FULL_RECT)
	v.offset_left = 10
	v.offset_right = -10
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_theme_constant_override("separation", 2)
	v.mouse_filter = MOUSE_FILTER_IGNORE
	for l in L:
		l.mouse_filter = MOUSE_FILTER_IGNORE
		v.add_child(l)
	b.add_child(v)


func _pega(d: String) -> Variant:
	var h := jogo.st.h
	if d.begins_with("e-"):
		return h.eq[d.substr(2)]
	return h.bolsa[int(d)] if d and int(d) < h.bolsa.size() else null


func _casa(i: Variant, d: String, melhor: bool, alto: float) -> Control:
	var b := Button.new()
	b.custom_minimum_size.y = alto
	b.size_flags_horizontal = SIZE_EXPAND_FILL
	b.mouse_filter = MOUSE_FILTER_PASS
	b.disabled = i == null
	var cor := Color(Itens.RAR[i.rar].c) if i else Color("#332e3d")
	for n in ["normal", "hover", "pressed", "disabled"]:
		b.add_theme_stylebox_override(n, _placa(Color("#2a2636") if sel == d and i else Color("#14121b"), Color.WHITE if sel == d and i else cor, 8, 2, 2))
	if not i:
		b.text = Itens.ESPACOS.get(d.substr(2), "")
		b.add_theme_font_size_override("font_size", 14)
		return b
	b.draw.connect(func():
		var t := minf(b.size.x, b.size.y) * .5
		b.draw_texture_rect(Painel.ICONES[i.e], Rect2((b.size - Vector2(t, t)) / 2, Vector2(t, t)), false, cor)
		var p := str(i.poder)
		b.draw_string(Painel.TXF, Vector2(b.size.x - 6 - Painel.TXF.get_string_size(p, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x, b.size.y - 6), p, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Painel.TEXTO)
		if melhor:
			b.draw_colored_polygon(PackedVector2Array([Vector2(6, 15), Vector2(12, 6), Vector2(18, 15)]), Color("#6fe08a")))
	b.pressed.connect(func():
		sel = d
		bolsa())
	return b


func bolsa() -> void:
	if not jogo.modo in ["jogo", "bolsa"]:
		return
	var rolagem := _rolo.scroll_vertical if jogo.modo == "bolsa" and is_instance_valid(_rolo) else 0
	jogo.modo = "bolsa"
	_atual = bolsa
	jogo.painel.novo_item = false
	var h := jogo.st.h
	var i: Variant = _pega(sel)
	if not i:
		sel = "" if h.bolsa.is_empty() else "0"
		i = _pega(sel)
	var estreito := size.x < 640
	var duas := GridContainer.new()
	duas.columns = 1 if estreito else 2
	duas.add_theme_constant_override("h_separation", 18)
	duas.add_theme_constant_override("v_separation", 12)
	var esq := VBoxContainer.new()
	esq.size_flags_horizontal = SIZE_EXPAND_FILL
	esq.add_theme_constant_override("separation", 10)
	var eqs := GridContainer.new()
	eqs.columns = 3
	for e in Itens.ESPACOS:
		eqs.add_child(_casa(h.eq[e], "e-" + e, false, 54))
	var gr := GridContainer.new()
	gr.columns = 7
	for n in maxi(14, h.bolsa.size()):
		var it: Variant = h.bolsa[n] if n < h.bolsa.size() else null
		var uso: Variant = h.eq[it.e] if it else null
		gr.add_child(_casa(it, str(n), it != null and it.poder > (uso.poder if uso else 0), 46))
	esq.add_child(eqs)
	esq.add_child(gr)
	duas.add_child(esq)
	duas.add_child(_detalhe(i))
	var pods := GridContainer.new()
	pods.columns = 1 if estreito else 3
	for k in Regras.PODERES:
		pods.add_child(_carta_poder(k))
	var A: Dictionary = h.A
	var atr := _lb("Dano %d   Vida %d   Armadura %d   Crítico %d%%   Ataque %d%%" % [roundi(A.dano), A.vida, A.arm, roundi(A.crit * 100), roundi(A.velAtq * 100)], 16, Painel.FRACO)
	_janela("Equipamento", [duas, _lb("Poder", 17, Painel.OURO, Painel.TI, false), pods, atr] + _do_mosteiro() + [_linha([_bt("Equipar os melhores", jogo.equipa_melhores), _bt("Fechar", jogo.volta, true)])])
	var rolo := _rolo
	await get_tree().process_frame
	if is_instance_valid(rolo):
		rolo.scroll_vertical = rolagem


## Na bolsa, o que a bênção e os santinhos estão dando agora
func _do_mosteiro() -> Array:
	if jogo.base == null:
		return []
	var L := []
	if jogo.base.bencao:
		L.append(Mosteiro.BENCAOS[jogo.base.bencao].n)
	for k in jogo.st.santos:
		L.append(Mosteiro.SANTOS[k].n)
	return [_lb("Com você: " + ", ".join(L), 16, Painel.OURO)] if L else []


func _detalhe(i: Variant) -> Control:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", _placa(Color(0, 0, 0, 0), Painel.LINHA, 10, 14, 10))
	p.mouse_filter = MOUSE_FILTER_PASS  # senão arrastar aqui em cima não rola a tela
	p.size_flags_horizontal = SIZE_EXPAND_FILL
	p.custom_minimum_size.y = 170
	var v := VBoxContainer.new()
	p.add_child(v)
	if not i:
		v.add_child(_lb("Os itens que você pegar aparecem aqui.", 15, Painel.FRACO, Painel.TX, false))
		return p
	var em_uso := sel.begins_with("e-")
	var at: Variant = null if em_uso else jogo.st.h.eq[i.e]
	var dif: int = i.poder - (at.poder if at else 0)
	v.add_child(_lb(i.nome, 19, Color(Itens.RAR[i.rar].c), Painel.TI, false))
	v.add_child(_lb("%s · %s · poder %d · %s" % [Itens.RAR[i.rar].n, Itens.ESPACOS[i.e], i.poder, "em uso" if em_uso else "%+d" % dif], 15, Painel.FRACO, Painel.TX, false))
	var L := Itens.linhas(i)
	for n in L.size():
		v.add_child(_lb("• " + L[n], 17, Color("#ff9a54") if i.asp and n == L.size() - 1 else Painel.TEXTO, Painel.TX, false))
	if not em_uso:
		v.add_child(_linha([_bt("Equipar", func(): jogo.equipa(int(sel)), true), _bt("Descartar", func(): jogo.descarta(int(sel)))]))
	if at:
		v.add_child(_lb("Em uso: %s (%d)" % [at.nome, at.poder], 15, Painel.FRACO, Painel.TX, false))
	return p


func _carta_poder(k: String) -> Button:
	var h := jogo.st.h
	var q: Dictionary = Regras.PODERES[k]
	var livre: bool = h.nivel >= q.niv
	var b := _bt("", func():
		h.poder = k
		bolsa())
	b.disabled = not livre
	b.size_flags_horizontal = SIZE_EXPAND_FILL
	b.custom_minimum_size.y = 76
	if h.poder == k:
		b.add_theme_stylebox_override("normal", _placa(Color("#2a2314"), Painel.OURO))
	var l := HBoxContainer.new()
	l.set_anchors_preset(PRESET_FULL_RECT)
	l.offset_left = 12
	l.offset_right = -10
	l.mouse_filter = MOUSE_FILTER_IGNORE
	l.add_theme_constant_override("separation", 10)
	var ic := TextureRect.new()
	ic.texture = Painel.ICONES[k]
	ic.modulate = Painel.OURO
	ic.custom_minimum_size.x = 30
	ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	ic.mouse_filter = MOUSE_FILTER_IGNORE
	l.add_child(ic)
	var v := VBoxContainer.new()
	v.size_flags_horizontal = SIZE_EXPAND_FILL
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.mouse_filter = MOUSE_FILTER_IGNORE
	v.add_theme_constant_override("separation", 0)
	for t in [_lb(q.n, 16, Painel.TEXTO, Painel.TXF, false), _lb(q.t if livre else "Abre no nível %d" % q.niv, 14, Painel.FRACO, Painel.TX, false)]:
		t.mouse_filter = MOUSE_FILTER_IGNORE
		t.add_theme_constant_override("line_spacing", -2)
		v.add_child(t)
	l.add_child(v)
	b.add_child(l)
	if not livre:
		b.modulate.a = .5
	return b
