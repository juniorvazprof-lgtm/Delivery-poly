class_name Principal
extends Node
## Junta tudo: comandos do jogador, passo das regras, desenho, telas e progresso salvo.

const ARQUIVO := "user://vigilia.save"
const MOSTEIRO := "user://mosteiro.save"
const DT := 1 / 60.0
const CORM := {"esqueleto": "#e8dfc8", "arqueiro": "#6d9a5a", "diabrete": "#ff6a3a", "bruto": "#8a7590", "xama": "#8a5ac0", "chefe": "#ff5a3a"}
const TECLAS := {KEY_SPACE: "esq", KEY_Q: "poc", KEY_E: "pod"}
const COISA := {"madeira": "#a8794a", "pedra": "#a8a5a0", "ferro": "#e08a5a", "ervas": "#8fd07a"}

@onready var tela3d: SubViewport = $Tela3D
@onready var cena: Cena = $Tela3D/Cena
@onready var painel: Painel = $Interface/Painel
@onready var telas: Telas = $Interface/Telas
@onready var som: Som = $Som

var st: Regras
var modo := "menu"  ## menu, jogo, pausa, bolsa, mel, morto, passa
var prof := 1
var tempo := 0.0
var toque := false
var salvo: Variant = null
var oferta: Array = []  ## melhorias oferecidas agora
var treino := Treino.new()
var pau_id := -1  ## dedo que está no direcional

var _pau := Vector2.ZERO
var _uma := {}  ## comandos de um toque só
var _segura := false  ## botão de atacar no toque
var _dedos := {}  ## dedo -> botão
var _rato := Vector2.ZERO
var _rato_e := false
var _rato_pend := false
var _rato_alvo: Variant = null
var _rato_chao := false
var _destino: Variant = null
var _t_tecla := -9.0
var _sobra := 0.0
var _trava := 0.0  ## congela um instante no impacto
var _lenta := 0.0  ## câmera lenta da esquiva perfeita
var _t_morte := 0.0
var _t_salva := 0.0
var _t_dica := 0.0
var _poc_antes := 0
var _ultimo := {}
var base: Variant = null  ## o mosteiro, quando se está nele ou no vale; ver Mosteiro
var _casa := false
var _her_base: Variant = null
var _rec: Variant = null  ## árvore, pedra ou erva clicada
var _pronta := false  ## a fase atrás do menu já é a que vai ser jogada
# ajuste de qualidade: ver _ve_desempenho
var _escala := 1.0
var _degrau := 0
var _redesenha := 0
var _tq := 0.0
var _nq := 0
var _antes := 0.0
var _fixo := false


func _ready() -> void:
	treino.jogo = self
	painel.jogo = self
	telas.jogo = self
	toque = _tem_toque()
	get_viewport().disable_3d = true  # o 3D é desenhado à parte, em $Tela3D
	tela3d.msaa_3d = Viewport.MSAA_2X
	$Fundo/Imagem.texture = tela3d.get_texture()
	get_window().size_changed.connect(_ajusta_tela)
	_qualidade()
	salvo = _le()
	menu()


func _tem_toque() -> bool:
	if OS.has_feature("web"):
		var j := JavaScriptBridge.get_interface("window")
		if j:
			return j.matchMedia("(pointer:coarse)").matches
	return OS.has_feature("mobile") or OS.has_feature("web_android") or OS.has_feature("web_ios")


## A interface usa pontos de tela, como num site; o 3D perde um pouco de resolução no celular
func _ajusta_tela() -> void:
	var d := maxf(1, DisplayServer.screen_get_scale())
	if OS.has_feature("mobile"):
		d = maxf(1, DisplayServer.screen_get_dpi() / 160.0)
	get_window().content_scale_factor = d
	var pontos := Vector2(get_window().size) / d
	var dens := minf(d, 1.5 if toque else 2.0)
	dens = minf(dens, sqrt(2.6e6 / maxf(1, pontos.x * pontos.y))) * _escala
	tela3d.size = Vector2i((pontos * dens).round()).max(Vector2i(2, 2))
	cena.escala = tela3d.size.x / maxf(1, pontos.x)
	_redesenha = 2
	telas.ajusta.call_deferred()


# ---------- progresso salvo ----------
func salva() -> void:
	if base != null:
		_salva_mosteiro()
		return
	salvo = {"v": 1, "prof": prof, "her": Regras.guarda(st.h), "fase": st.guarda_fase().duplicate(true)}
	var f := FileAccess.open(ARQUIVO, FileAccess.WRITE)
	if f:
		f.store_var(salvo)


func _le(arquivo := ARQUIVO) -> Variant:
	if not FileAccess.file_exists(arquivo):
		return null
	var f := FileAccess.open(arquivo, FileAccess.READ)
	var g: Variant = f.get_var() if f and f.get_length() > 8 else null
	if not g is Dictionary or not g.get("prof") is int or g.prof < 1 or not g.get("her") is Dictionary:
		return null
	var h: Dictionary = g.her
	if not h.has_all(Regras.novo_heroi().keys()) or not h.nivel is int or h.nivel < 1 or not h.xp is float or not h.pontos is int or not h.poc is int:
		return null
	if not h.bolsa is Array or not h.eq is Dictionary or not h.mel is Dictionary or not h.dicas is Dictionary:
		return null
	h.bolsa = h.bolsa.filter(Itens.valido).slice(0, 20)
	for e in Itens.ESPACOS:
		if not Itens.valido(h.eq.get(e)):
			h.eq[e] = null
	for k in h.mel.keys():
		if not Itens.MELHORIAS.has(k) or not h.mel[k] is int:
			h.mel.erase(k)
	h.poc = clampi(h.poc, 0, 5)
	if not Regras.PODERES.has(h.poder):
		h.poder = "sal"
	if not Regras.fase_valida(g.get("fase")):
		g.fase = null
	return g


# ---------- começar, continuar, sair ----------
func _cria_fase(her: Dictionary, f: Variant, vale := false) -> void:
	if _pronta and not her.is_empty():
		_pronta = false
		return
	st = Regras.nova_fase(her, prof, f.sem if f else randi() & 0x7FFFFFFF, f, vale, base, _casa)
	st.sorte_livre = true
	st.evento.connect(_evento)
	cena.fase(st)
	painel.comeca()


func menu() -> void:
	modo = "menu"
	base = null
	_casa = false
	treino.passo = 0
	treino.espera = ""
	prof = salvo.prof if salvo else 1
	_pronta = false
	_cria_fase(salvo.her if salvo else Regras.novo_heroi(), salvo.fase if salvo else null)
	_pronta = true
	painel.visible = false
	telas.menu()
	cena.aquece()


func _comeca(her: Dictionary, f: Variant = null, vale := false) -> void:
	treino.passo = 0
	treino.espera = ""
	_cria_fase(her, f, vale)
	_destino = null
	_lenta = 0
	_trava = 0
	_t_dica = 0
	_t_morte = 0
	oferta = []
	_solta()
	telas.fecha()
	painel.visible = true
	painel.dica("")
	modo = "jogo"
	_rec = null
	if vale:
		return
	if not st.h.dicas.has("treino") and prof == 1 and (not f or f.mortos.is_empty()):
		treino.inicia()
		return
	st.h.dicas.treino = 1
	painel.fala("Andar %d" % prof, "Você está na última candeia." if f else "Encontre e vença o guardião." if prof == 1 else "Os inimigos ficaram mais fortes.", 2.6)


func novo_jogo() -> void:
	prof = 1
	_pronta = _pronta and salvo == null
	_comeca(Regras.novo_heroi())
	salva()


func continua() -> void:
	prof = salvo.prof
	_comeca(salvo.her, salvo.fase)


# ---------- mosteiro: tem herói e progresso próprios, separados das catacumbas ----------
func vai_ao_mosteiro() -> void:
	var g: Variant = _le(MOSTEIRO)
	var novo: bool = g == null or not Mosteiro.valida(g.get("base"))
	base = Mosteiro.nova() if novo else g.base
	_her_base = Regras.novo_heroi() if novo else g.her
	_her_base.dicas.merge({"treino": 1, "esq": 1, "pod": 1, "poc": 1}, true)
	_em_casa()
	if novo:
		salva()
		telas.abertura()
	else:
		painel.fala("Mosteiro", telas.proximo_passo(), 4)


func recomeca_mosteiro() -> void:
	DirAccess.remove_absolute(MOSTEIRO)
	vai_ao_mosteiro()


func _em_casa() -> void:
	_casa = true
	prof = 1 + base.vitorias
	_pronta = false
	_comeca(_her_base, null, true)


func parte() -> void:
	_casa = false
	_her_base = Regras.guarda(st.h)
	base.saidas += 1
	_comeca(_her_base, null, true)
	painel.fala("Vale do Mosteiro" if not base.vitorias else "Vale do Mosteiro %d" % prof, "Bênção: " + Mosteiro.BENCAOS[base.bencao].n if base.bencao else "Segure Atacar perto de árvores e pedras para colher." if base.saidas < 3 else "", 4)
	salva()


## Fim da saída. Quem cai traz só metade do que juntou
func volta_casa(caiu := false) -> void:
	var trouxe := _metade() if caiu else st.mochila
	var L := []
	for k in trouxe:
		base.estoque[k] += trouxe[k]
		if trouxe[k]:
			L.append("+%d %s" % [trouxe[k], Mosteiro.REC[k].n.to_lower()])
	if st.portal:
		base.vitorias += 1
	base.bencao = ""
	base.oferta = []
	_her_base = Regras.guarda(st.h)
	_em_casa()
	salva()
	painel.fala("De volta ao mosteiro", ", ".join(L), 4)
	_ve_fim.call_deferred()


func _metade() -> Dictionary:
	var r := {}
	for k in st.mochila:
		r[k] = st.mochila[k] / 2
	return r


## Sair no meio de uma saída vale como cair: fica guardada metade do que está na mochila
func _salva_mosteiro() -> void:
	var b: Dictionary = base.duplicate(true)
	if not _casa:
		var m := _metade()
		for k in m:
			b.estoque[k] += m[k]
		b.bencao = ""
		b.oferta = []
	var f := FileAccess.open(MOSTEIRO, FileAccess.WRITE)
	if f:
		f.store_var({"v": 1, "prof": prof, "her": Regras.guarda(st.h), "fase": null, "base": b})


func _ve_fim() -> void:
	if modo == "jogo" and _casa and not base.fim and base.obras.size() == 3 and base.gente.size() == 3:
		base.fim = true
		salva()
		telas.fim_do_teste()


func constroi(k: String) -> void:
	if not Mosteiro.constroi(base, k):
		som.fx("nega")
		return
	salva()
	volta()
	som.fx("portal")
	cena.treme(.5)
	for o in st.m.obras:
		if o.k == k:
			cena.poe_obra(o, true, true)
	var q: Dictionary = Mosteiro.OBRAS[k]
	painel.fala("%s de pé" % q.n, q.t if Mosteiro.funciona(base, k) else "Agora falta trazer %s." % Mosteiro.GENTE[q.quem].o, 3.5)
	get_tree().create_timer(3).timeout.connect(_ve_fim)


func melhora(k: String) -> void:
	if Mosteiro.melhora(base, k):
		som.fx("lendario")
		st.atualiza_base()
		salva()
	telas.obra(Mosteiro.MELHORIAS[k].o)


func abencoa(k: String) -> void:
	base.bencao = k
	som.fx("candeia")
	st.atualiza_base()
	salva()
	volta()
	painel.fala(Mosteiro.BENCAOS[k].n, Mosteiro.BENCAOS[k].t + " na próxima saída.", 3)


func santinho(k: String, oratorio: Dictionary) -> void:
	st.ganha_santinho(k, oratorio)
	som.fx("lendario")
	volta()
	cena.solta(oratorio.x, 1.8, oratorio.z, "#ffe9b0", 24, 4, 1, 1.2)
	painel.fala(Mosteiro.SANTOS[k].n, Mosteiro.SANTOS[k].t, 3)


## O botão de ação: aparece só quando há algo a fazer ali
func age() -> void:
	if modo != "jogo" or not st.acao:
		return
	_solta()
	match st.acao.k:
		"obra": telas.obra(st.acao.q)
		"parte": parte()
		"oratorio": telas.oratorio(st.acao.q)
		"volta": telas.confirma_volta()


func volta() -> void:
	telas.fecha()
	_solta()
	modo = "jogo"


func sai() -> void:
	salva()
	menu()


func levanta() -> void:
	st.renasce()
	volta()


func refaz_treino() -> void:
	st.renasce()
	volta()
	treino.inicia()


func _pausa() -> void:
	if modo == "jogo":
		_solta()
		telas.pausa()


func _desce() -> void:
	prof += 1
	_comeca(Regras.guarda(st.h))
	salva()


func escolhe(k: String) -> void:
	Regras.escolhe(st.h, k)
	oferta = []
	som.fx("pega")
	salva()
	if st.h.pontos:
		telas.melhorias()
	else:
		volta()


func equipa(i: int) -> void:
	Regras.equipa(st.h, i)
	salva()
	telas.bolsa()


func descarta(i: int) -> void:
	st.h.bolsa.remove_at(i)
	telas.bolsa()


func equipa_melhores() -> void:
	var h := st.h
	for e in Itens.ESPACOS:
		var b := -1
		var melhor: int = h.eq[e].poder if h.eq[e] else 0
		for n in h.bolsa.size():
			if h.bolsa[n].e == e and h.bolsa[n].poder > melhor:
				melhor = h.bolsa[n].poder
				b = n
		if b >= 0:
			Regras.equipa(h, b)
	salva()
	telas.bolsa()


# ---------- comandos ----------
func _solta() -> void:
	_uma.clear()
	_dedos.clear()
	painel.apertados.clear()
	_segura = false
	_rato_e = false
	_rato_pend = false
	pau_id = -1
	_pau = Vector2.ZERO
	_destino = null


func _notification(n: int) -> void:
	if n == NOTIFICATION_APPLICATION_FOCUS_OUT or n == NOTIFICATION_WM_WINDOW_FOCUS_OUT or n == NOTIFICATION_APPLICATION_PAUSED:
		if is_node_ready():
			_pausa()
	if n == NOTIFICATION_WM_GO_BACK_REQUEST:
		_pausa()


func _input(ev: InputEvent) -> void:
	if ev is InputEventKey:
		_tecla(ev)
	elif ev is InputEventScreenTouch:
		if not toque:  # alguém tocou numa tela que parecia não ter toque
			toque = true
			_degrau = 0
			_qualidade()
		if modo == "jogo" or not ev.pressed:
			_toca(ev.index, ev.position, ev.pressed)
	elif ev is InputEventScreenDrag:
		if ev.index == pau_id:
			_move_pau(ev.position)
	elif ev is InputEventMouse and ev.device != InputEvent.DEVICE_ID_EMULATION:
		_rato = ev.position
		if ev is InputEventMouseButton:
			if modo == "jogo" or not ev.pressed:
				_clica(ev)


func _tecla(ev: InputEventKey) -> void:
	if ev.echo or not ev.pressed:
		return
	var k := ev.physical_keycode if ev.physical_keycode else ev.keycode
	if k in [KEY_ESCAPE, KEY_P]:
		if modo == "jogo":
			_pausa()
		elif modo in ["pausa", "bolsa", "mel"]:
			volta()
		get_viewport().set_input_as_handled()
	elif k in [KEY_I, KEY_B, KEY_TAB] and modo in ["jogo", "bolsa"]:
		if modo == "bolsa":
			volta()
		else:
			telas.bolsa()
		get_viewport().set_input_as_handled()
	elif modo == "jogo":
		if k in [KEY_F, KEY_ENTER, KEY_KP_ENTER]:
			age()
		elif k == KEY_C:
			telas.melhorias()
		elif TECLAS.has(k):
			_uma[TECLAS[k]] = true
		get_viewport().set_input_as_handled()


## Botões do painel, iguais para dedo e mouse (dedo -1)
func _aperta(dedo: int, b: String) -> void:
	som.liga()
	_dedos[dedo] = b
	painel.apertados[b] = true
	if b == "golpe":
		_segura = true
		_uma.novo = true
	elif b in ["esq", "pod", "poc"]:
		_uma[b] = true


func _larga(dedo: int, p: Vector2) -> void:
	var b: String = _dedos.get(dedo, "")
	if not b:
		return
	_dedos.erase(dedo)
	painel.apertados.erase(b)
	if b == "golpe":
		_segura = false
	if modo != "jogo" or painel.acha(p) != b:
		return
	match b:
		"bolsa": telas.bolsa()
		"pausa": _pausa()
		"sobe": telas.melhorias()
		"pula": pula_treino()
		"acao": age()


func _toca(dedo: int, p: Vector2, desceu: bool) -> void:
	if not desceu:
		if dedo == pau_id:
			pau_id = -1
			_pau = Vector2.ZERO
		_larga(dedo, p)
		return
	som.liga()
	var b := painel.acha(p)
	if b:
		_aperta(dedo, b)
	elif pau_id == -1 and p.x < painel.size.x * .46 and p.y > painel.size.y * .28:
		pau_id = dedo
		painel.pau_centro = p
		_move_pau(p)


func _move_pau(p: Vector2) -> void:
	var d := p - painel.pau_centro
	painel.pau_ponta = d.limit_length(50)
	_pau = d.normalized() * minf(1, d.length() / 50) if d.length() > 9 else Vector2.ZERO


func _clica(ev: InputEventMouseButton) -> void:
	if ev.button_index == MOUSE_BUTTON_LEFT:
		if not ev.pressed:
			_rato_e = false
			_larga(-1, ev.position)
			return
		som.liga()
		var b := painel.acha(ev.position)
		if b:
			_aperta(-1, b)
			return
		_rato_e = true
		_rato_pend = true
		_uma.novo = true
		var a: Variant = _sob_cursor()
		_rato_alvo = a.id if a else null
		_rato_chao = a == null
		_rec = null
		if not a and base != null and not _casa:
			var p := cena.no_chao(_rato, .5)
			for q in st.m.recursos:
				if Regras.dist(q, p) < q.r + .7:
					_rec = q
	elif ev.pressed and ev.button_index == MOUSE_BUTTON_RIGHT:
		_uma.pod = true
	elif ev.pressed and ev.button_index == MOUSE_BUTTON_WHEEL_UP:
		cena.muda_zoom(.94)
	elif ev.pressed and ev.button_index == MOUSE_BUTTON_WHEEL_DOWN:
		cena.muda_zoom(1.06)


func _sob_cursor() -> Variant:
	var b: Variant = null
	var menor := 0.0
	for y in [.2, 1.1]:
		var p := cena.no_chao(_rato, y)
		for e in st.ini:
			if e.hp <= 0:
				continue
			var d: float = Regras.dist(e, p) - e.r - (.9 if e.tipo == "chefe" else .45)
			if d < menor:
				menor = d
				b = e
	return b


func _tem(a: Key, b: Key) -> float:
	return 1.0 if Input.is_physical_key_pressed(a) or Input.is_physical_key_pressed(b) else 0.0


## Traduz teclado, mouse ou toque para o comando que as regras entendem
func _entrada() -> Dictionary:
	var o := _uma.duplicate()
	_uma.clear()
	var h := st.h
	var a := _tem(KEY_D, KEY_RIGHT) - _tem(KEY_A, KEY_LEFT)
	var b := _tem(KEY_W, KEY_UP) - _tem(KEY_S, KEY_DOWN)
	if a or b:
		_t_tecla = tempo
		_destino = null
		var n := sqrt(a * a + b * b)
		a /= n
		b /= n
	if pau_id != -1:
		a = _pau.x
		b = -_pau.y
	# a câmera olha em diagonal: gira o comando para a tela
	o.mx = (a - b) * sqrt(.5)
	o.mz = (-a - b) * sqrt(.5)
	if toque:
		o.auto = true
		o.atacar = _segura
		return o
	if _segura:  # clicou no botão Atacar do painel
		o.auto = true
		o.atacar = true
		return o
	o.mira = cena.no_chao(_rato, .6)
	var clicou := _rato_e or _rato_pend
	_rato_pend = false
	if clicou:
		if tempo - _t_tecla < 2.5 or Input.is_key_pressed(KEY_SHIFT):
			o.atacar = true
			o.parado = true
			_destino = null
		elif _rato_chao:
			_destino = _chao_livre(cena.no_chao(_rato))
		else:
			var e: Variant = st._acha(_rato_alvo)
			if not e:
				e = _sob_cursor()
				if not e or e.hp <= 0:
					e = _perto_do_cursor(o.mira)
				_rato_alvo = e.id if e else null
			_destino = null
			if e:
				o.alvo = e.id
				o.atacar = true
				o.mira = {"x": e.x, "z": e.z}
	if _rec:  # clicou numa árvore ou pedra: vai até lá e trabalha até acabar
		if _rec.hp <= 0 or tempo - _t_tecla < .1 or st.leva() >= st.cabe() or st.mais_perto(5) and st.mais_perto(5).est != "dorme":
			_rec = null
			_destino = null
		elif Regras.dist(_rec, h) - _rec.r > 1.4:
			_destino = {"x": _rec.x, "z": _rec.z}
			o.atacar = false
			o.novo = false
		else:
			_destino = null
			o.atacar = true
			o.parado = true
			o.mira = {"x": _rec.x, "z": _rec.z}
	if _destino and Regras.dist(_destino, h) < .4:
		_destino = null
	o.destino = _destino
	var f: Variant = _sob_cursor()
	o.foco = f.id if f else null
	return o


func _perto_do_cursor(p: Dictionary) -> Variant:
	var b: Variant = null
	var menor := 4.0
	for e in st.ini:
		if e.hp > 0 and e.est != "dorme" and Regras.dist(e, p) < menor:
			menor = Regras.dist(e, p)
			b = e
	return b


## Clique numa parede: vale o ponto livre mais perto na mesma direção
func _chao_livre(p: Dictionary) -> Dictionary:
	var h := st.h
	var d := Regras.dist(p, h)
	var k := d
	while k > 0:
		var q := {"x": h.x + (p.x - h.x) * k / d, "z": h.z + (p.z - h.z) * k / d}
		if st.m.livre(q.x, q.z):
			return q
		k -= .4
	return {"x": h.x, "z": h.z}


# ---------- acontecimentos: som, efeitos e textos ----------
func _evento(n: String, a: Variant, b: Variant) -> void:
	var h := st.h
	if treino.passo:
		treino.evento(n, a, b)
	match n:
		"candeia":
			som.fx("candeia")
			cena.onda(a.x, a.z, 4, "#ffd27a", .8)
			cena.solta(a.x, 1.6, a.z, "#ffd27a", 24, 4, 1, 1.2)
			if not st.h.dicas.has("treino") or treino.passo:
				return
			if painel._t_aviso <= 0 or painel._aviso.text != "Treino completo":
				if st.vale:
					painel.fala("Candeia acesa" if b else "Descanso", "Por ela você volta ao mosteiro quando quiser.", 2.6)
				else:
					painel.fala("Candeia acesa" if b else "Descanso", "Vida cheia e jogo salvo aqui.", 2.6)
			salva()
		"candPerigo": painel.numero(h.x, 2.8, h.z, "Inimigos por perto", "#ff9a7a")
		"golpe": som.fx("golpe")
		"corte":
			cena.corte(h, h.acao.n)
			if b.n:
				_trava = .1 if b.f else .045
			if b.f:
				cena.treme(.55 if b.n else .25)
				som.fx("pancada")
		"brilho":
			som.fx("brilho")
			cena.brilho(a)
		"perfeita":
			som.fx("perfeita")
			_lenta = .5
			painel.numero(h.x, 2.6, h.z, "Esquiva perfeita", "#ffe2a0", 1.2)
			cena.onda(h.x, h.z, 2.2, "#ffe2a0", .4)
		"contra": som.fx("contra")
		"corteContra":
			cena.corte_contra(h)
			if b.n:
				_trava = .13
				cena.treme(.7)
		"quebra":
			som.fx("quebra")
			cena.onda(a.x, a.z, a.r + 2, "#8fb4ff", .5)
			painel.numero(a.x, 3, a.z, "Abalado!", "#9fc0ff", 1.5)
			_trava = .1
		"preFinal": som.fx("salto")
		"final":
			som.fx("final")
			_trava = .2
			cena.treme(1.1)
			if b:
				cena.onda(b.x, b.z, b.r + 3, "#ffd27a", .5)
				cena.solta(b.x, 1.2, b.z, "#ffe2a0", 22, 8, .7, 1.4)
		"poder":
			som.fx({"sal": "salto", "giro": "investida", "luz": "prepara"}[b])
			if b == "sal":
				cena.solta(h.x, .2, h.z, "#a89f8c", 6, 3, .4)
		"semLuz":
			som.fx("nega")
			painel.numero(h.x, 2.6, h.z, "Falta luz", "#f0a43c", .95)
		"varrida":
			som.fx("investida")
			cena.varrida(a, b)
		"ondaChefe":
			som.fx("impacto")
			cena.treme(.6)
		"corre": som.fx("investida")
		"acerta":
			if b.bloq:
				painel.numero(a.x, 2, a.z, "Bloqueio", "#ffd24a")
			else:
				painel.dano(a, b.d, b.crit)
			cena.solta(a.x, 1.1, a.z, CORM[a.tipo], 5 if b.crit else 2, 4.5, .35)
			som.fx("critico" if b.crit else "acerta")
			if b.crit:
				cena.treme(.3)
		"morre":
			var chefe: bool = a.tipo == "chefe"
			cena.solta(a.x, 1, a.z, CORM[a.tipo], 60 if chefe else 26 if a.elite else 13, 9 if chefe else 6, .8, 1.7 if a.elite else 1.2)
			som.fx("morre")
			if a.elite or chefe:
				_trava = .12
				cena.treme(.9)
				cena.onda(a.x, a.z, 4, CORM[a.tipo])
		"gira": som.fx("gira")
		"esquiva":
			som.fx("esquiva")
			cena.solta(h.x, .2, h.z, "#a89f8c", 6, 3, .4)
		"impacto":
			som.fx("impacto")
			cena.onda(a.x, a.z, b.r, "#ffb060")
			cena.solta(a.x, .2, a.z, "#8d8272", 24, 8, .7, 1.5)
			cena.treme(.8)
		"clarao":
			som.fx("clarao")
			cena.onda(a.x, a.z, b.r, "#ffe9b0", .7)
			cena.onda(a.x, a.z, b.r * .7, "#ffffff", .5, 1)
			cena.solta(a.x, 1.2, a.z, "#ffe9b0", 40, 11, .9, 1.5)
			cena.treme(1)
			_trava = .08
		"onda": cena.onda(a.x, a.z, b.r, b.c)
		"ferido":
			painel.numero(h.x, 2.3, h.z, "-%d" % b, "#ff5a5a", 1.15)
			som.fx("ferido")
			cena.treme(minf(.8, .3 + float(b) / h.A.vida * 2))
		"pocao":
			som.fx("pocao")
			cena.solta(h.x, 1, h.z, "#ff5a6a", 12, 3, .6)
		"flecha", "blinda": som.fx(n)
		"pancada":
			som.fx("pancada")
			cena.treme(.5)
			cena.solta(a.x + sin(a.a) * 2, .2, a.z + cos(a.a) * 2, "#8d8272", 12, 6, .5, 1.3)
		"estoura":
			som.fx("estoura")
			cena.onda(a.x, a.z, a.r, "#ffd27a", .35)
			cena.solta(a.x, .3, a.z, "#ffd27a", 10, 5, .5, 1.2)
		"pega": _pegou(b)
		"nivel":
			som.fx("nivel")
			cena.onda(h.x, h.z, 5, "#ffe2a0", .8)
			cena.solta(h.x, 1, h.z, "#ffe2a0", 26, 6, .9, 1.3)
			painel.numero(h.x, 3, h.z, "Nível %d!" % h.nivel, "#ffe2a0", 1.5)
			for k in Regras.PODERES:
				var p: Dictionary = Regras.PODERES[k]
				if p.niv == h.nivel and p.niv > 1:
					painel.fala("Novo poder: " + p.n, "Troque de poder na bolsa.", 3.5)
					painel.novo_item = true
		"chefe":
			som.fx("chefe")
			painel.fala(a.nome, "Guardião do vale" if st.vale else "Guardião deste andar", 3)
			cena.treme(1)
		"desperta":
			som.fx("chefe")
			painel.fala.call_deferred("O guardião despertou", "Ele espera nas ruínas da capela.", 4)
			cena.treme(.8)
		"fase":
			som.fx("chefe")
			cena.onda(a.x, a.z, 9, "#ff5a3a", .8)
			cena.treme(1)
		"portal":
			som.fx("portal")
			if st.vale:
				painel.fala("Vale em paz", "+6 de ferro. Pegue os itens e entre na luz.", 4)
			else:
				painel.fala("Andar vencido", "Pegue os itens e entre na luz para descer.", 4)
			salva.call_deferred()
		"desce":
			modo = "passa"
			if st.vale:
				volta_casa.call_deferred()
				return
			_desce.call_deferred()
		"livre":
			_trava = .15
			som.fx("portal")
			cena.treme(.6)
			var g: Dictionary = Mosteiro.GENTE[b]
			painel.fala("%s, %s" % [g.n, g.o], "“%s”" % g.livre, 5)
			salva.call_deferred()
		"bate":
			som.fx("pancada")
			_trava = .03
			cena.balanca(a, false)
			cena.solta(a.x, 1, a.z, COISA[Mosteiro.COLHE[a.tipo].rec], 5, 4, .4)
		"colhe":
			som.fx("pega")
			cena.balanca(a, true)
			cena.solta(a.x, .8, a.z, COISA[b.rec], 12, 5, .6, 1.2)
			painel.numero(a.x, 1.8, a.z, "+%d %s" % [b.n, Mosteiro.REC[b.rec].n.to_lower()], Mosteiro.REC[b.rec].c, 1.05)
			if st.leva() >= st.cabe():
				painel.fala("Mochila cheia", "Volte ao mosteiro por uma candeia acesa.", 3)
		"cheia":
			som.fx("nega")
			painel.numero(h.x, 2.6, h.z, "Mochila cheia", "#f0a43c", .95)
		"morreu":
			som.fx("morreu")
			_trava = .3
			_t_morte = 1.8


func _pegou(i: Dictionary) -> void:
	var h := st.h
	if i.poc:
		som.fx("pega")
		painel.numero(h.x, 2.6, h.z, "+1 poção", "#ff7a8a", .9)
		return
	painel.novo_item = true
	som.fx("lendario" if i.it.rar == 3 else "pega")
	painel.numero(h.x, 2.8, h.z, i.it.nome, Itens.RAR[i.it.rar].c, .95)
	if i.it.rar == 3:
		painel.fala(i.it.nome, "Lendário! Abra a bolsa para equipar.", 3)


func pula_treino() -> void:
	if treino.passo:
		treino.fim()
		painel.fala("Andar %d" % prof, "Encontre e vença o guardião.", 2.6)


## Fora do treino, a única dica: como se curar, na primeira vez que faz falta
func _dicas(dt: float) -> void:
	if treino.passo:
		return
	var h := st.h
	if _t_dica > 0:
		_t_dica -= dt
		if _t_dica <= 0 or h.poc < _poc_antes:
			_t_dica = 0
			painel.dica("")
	elif not h.dicas.has("poc") and h.hp < h.A.vida * .6:
		h.dicas.poc = 1
		_poc_antes = h.poc
		_t_dica = 14
		painel.dica("Você está ferido. Toque em [b]CURAR[/b] para beber uma poção." if toque else "Você está ferido. Aperte [b]Q[/b] para beber uma poção.", "poc")


# ---------- laço ----------
func _process(delta: float) -> void:
	var dt := minf(.1, delta)
	var q := avanca(dt)
	if modo in ["jogo", "menu", "morto"]:
		cena.quadro(st, q, _ultimo if modo == "jogo" else {})
		tela3d.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	else:  # com uma janela aberta, a última imagem fica parada no fundo e o aparelho descansa
		if _redesenha:  # a janela mudou de tamanho: refaz a imagem do fundo
			cena.quadro(st, 0, {})
		tela3d.render_target_update_mode = SubViewport.UPDATE_ONCE if _redesenha else SubViewport.UPDATE_DISABLED
		_redesenha = maxi(0, _redesenha - 1)
	if painel.visible:
		if modo == "jogo":
			_dicas(dt)
		painel.atualiza(dt if modo == "jogo" else 0.0, q if modo == "jogo" else 0.0)
	if modo == "jogo":
		_ve_desempenho(delta)


func avanca(dt: float) -> float:
	tempo += dt
	if modo != "jogo":
		return dt
	if treino.passo:
		treino.tempo(dt)
	if treino.espera:  # o tempo só volta quando a pessoa aperta o botão certo
		if _uma.has("esq" if treino.espera == "esq" else "novo"):
			treino.espera = ""
		else:
			_uma.clear()
			return 0
	elif _trava > 0:
		_trava -= dt
		dt *= .06
	elif _lenta > 0:
		_lenta -= dt
		dt *= .4
	_sobra = minf(.051, _sobra + dt)  # no máximo 3 passos: num aparelho lento o jogo desacelera em vez de travar
	while _sobra >= DT and modo == "jogo" and not treino.espera:
		_sobra -= DT
		_ultimo = _entrada()
		st.passo(_ultimo, DT)
	if _t_morte > 0:
		_t_morte -= dt
		if _t_morte <= 0:
			_solta()
			telas.morto()
	_t_salva += dt
	if _t_salva > 15 and not st.h.morto and not treino.passo:
		_t_salva = 0
		salva()
	return dt


## Aparelho lento: tira resolução e sombra aos poucos, e só fica com o que de fato ajudou.
## Se o quadro não ficou mais rápido, o peso não era da imagem: devolve a qualidade e para de tentar.
func _ve_desempenho(dt: float) -> void:
	if _fixo or dt > .12:  # uma parada isolada não conta
		return
	_tq += dt
	_nq += 1
	if _nq < 100:
		return
	var media := _tq / _nq
	_tq = 0
	_nq = 0
	if _antes and media > _antes * .92:
		_degrau -= 1
		_fixo = true
		_qualidade()
	elif media > 1 / 42.0 and _degrau < (2 if toque else 3):
		_antes = media
		_degrau += 1
		_qualidade()
	else:
		_antes = 0


## No celular a sombra de verdade fica desligada desde o começo: ela faz o aparelho desenhar tudo duas vezes
func _qualidade() -> void:
	_escala = ([1.0, .85, .7] if toque else [1.0, 1.0, .85, .7])[_degrau]
	cena.sombra(not toque and _degrau == 0)
	_ajusta_tela()
