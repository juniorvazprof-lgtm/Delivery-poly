extends SceneTree
## Joga o jogo inteiro sem janela: treino por toque, telas, progresso salvo e andares com o robô.
## godot --headless --fixed-fps 60 --path . -s testes/teste.gd

var p: Node
var falhas := 0


func _initialize() -> void:
	_roda()


func _ok(c: bool, nome: String) -> void:
	print("  ok  " if c else "FALHA ", nome)
	if not c:
		falhas += 1


func _espera(n: int) -> void:
	for i in n:
		await process_frame


func _dedo(pos: Vector2, desce: bool, n := 0) -> void:
	var e := InputEventScreenTouch.new()
	e.index = n
	e.position = pos * p.get_window().content_scale_factor
	e.pressed = desce
	Input.parse_input_event(e)


func _toca(pos: Vector2, quadros := 3) -> void:
	_dedo(pos, true)
	await _espera(quadros)
	_dedo(pos, false)
	await _espera(2)


func _botao(k: String) -> void:
	await _toca(p.painel.alvos[k].get_center())


## Aperta um botão de menu pelo texto
func _menu(texto: String) -> void:
	await _espera(3)
	for b in p.telas.find_children("*", "Button", true, false):
		if b.text.begins_with(texto) and not b.is_queued_for_deletion():
			await _toca(b.get_global_rect().get_center())
			return
	_ok(false, "botão " + texto)


func _ate(cond: Callable, max_q: int, cada := Callable()) -> bool:
	for i in max_q:
		if cond.call():
			return true
		if cada.is_valid():
			await cada.call()
		await process_frame
	return cond.call()


## Leva o dedo do direcional para a direção de um ponto do chão
func _anda_para(x: float, z: float) -> void:
	var a: Vector2 = p.cena.na_tela(p.st.h.x, 0, p.st.h.z)
	var b: Vector2 = p.cena.na_tela(x, 0, z)
	var c := Vector2(100, p.painel.size.y - 100)
	if p.pau_id == -1:
		_dedo(c, true, 5)
		await process_frame
	var e := InputEventScreenDrag.new()
	e.index = 5
	e.position = (p.painel.pau_centro + (b - a).normalized() * 48) * p.get_window().content_scale_factor
	Input.parse_input_event(e)


func _solta_pau() -> void:
	_dedo(Vector2(100, 100), false, 5)
	await process_frame


func _roda() -> void:
	DirAccess.remove_absolute(ProjectSettings.globalize_path("user://vigilia.save"))
	await _espera(2)
	root.size = Vector2i(844, 390)
	p = load("res://jogo/principal.tscn").instantiate()
	root.add_child(p)
	await _espera(3)
	p.toque = true
	await _treino()
	await _telas()
	await _salvo()
	await _mosteiro()
	await _robo()
	print("FALHAS: %d" % falhas)
	quit(falhas)


func _treino() -> void:
	await _menu("Como jogar")
	await _menu("Entendi")
	await _menu("Descer")
	_ok(p.modo == "jogo" and p.treino.passo == 1, "Descer abre o treino")
	var h: Dictionary = p.st.h
	var s: Dictionary = p.st.m.inicio
	_ok(await _ate(func(): return p.treino.passo == 2, 300, func(): await _anda_para(s.cx, s.cz)), "1 andar com o direcional")
	await _solta_pau()
	var g: Vector2 = p.painel.alvos.golpe.get_center()
	_dedo(g, true)
	_ok(await _ate(func(): return p.treino.passo == 3, 900), "2 segurar Atacar vence a ossada")
	_dedo(g, false)
	_ok(await _ate(func(): return p.treino.espera == "esq", 1500, func():
		var e = p.treino._e
		if e and Regras.dist(e, h) > 3:
			await _anda_para(e.x, e.z)), "3 o tempo para no brilho")
	await _solta_pau()
	var t: float = p.st.t
	await _espera(30)
	_ok(p.st.t == t, "  e continua parado")
	await _botao("esq")
	_ok(await _ate(func(): return p.treino.passo == 4, 60), "  esquiva perfeita")
	_ok(await _ate(func(): return p.treino.espera == "golpe", 90), "4 para de novo no contragolpe")
	await _botao("golpe")
	_ok(await _ate(func(): return p.treino.passo == 5, 400, func():
		if p.st.h.contra > 0 and p._dedos.is_empty() and p.st.h.acao == null:
			await _botao("golpe")), "  contragolpe acerta")
	_dedo(g, true)
	_ok(await _ate(func(): return p.treino.passo == 6, 2400), "5 quebrar a postura e finalizar")
	_dedo(g, false)
	await _botao("pod")
	_ok(await _ate(func(): return p.treino.passo == 7, 300), "6 usar o poder")
	_dedo(g, true)
	await _ate(func(): return not p.st.ini.any(func(e): return e.treino and e.hp > 0), 900)
	_dedo(g, false)
	var c: Dictionary = p.st.cand[0]
	_ok(await _ate(func(): return p.treino.passo == 0, 600, func(): await _anda_para(c.x, c.z)), "7 acender a candeia")
	await _solta_pau()
	_ok(not p.st.treino and p.salvo.her.dicas.has("treino"), "treino termina e salva")


func _telas() -> void:
	var h: Dictionary = p.st.h
	await _botao("pausa")
	_ok(p.modo == "pausa", "pausa pelo botão")
	await _menu("Som")
	_ok(not p.som.ligado, "desliga o som")
	await _menu("Som")
	await _menu("Continuar")
	_ok(p.modo == "jogo", "volta da pausa")
	h.bolsa.append(Itens.cria(randf, 3, 3, "arma"))
	h.bolsa.append(Itens.cria(randf, 3, 2, "anel"))
	await _botao("bolsa")
	_ok(p.modo == "bolsa", "abre a bolsa")
	await _menu("Equipar")
	_ok(h.eq.arma != null, "equipa o item escolhido")
	p.equipa_melhores()
	_ok(h.eq.anel != null and h.bolsa.is_empty(), "equipa os melhores")
	p.volta()
	h.pontos = 1
	await _espera(3)
	await _botao("sobe")
	_ok(p.modo == "mel", "abre as melhorias")
	p.escolhe(p.oferta[0])
	_ok(p.modo == "jogo" and h.pontos == 0 and h.mel.size() == 1, "escolhe melhoria")
	p.notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT)
	_ok(p.modo == "pausa", "pausa ao sair da janela")
	p.volta()
	p.refaz_treino()
	await _espera(5)
	_ok(p.treino.passo == 1, "refaz o treino")
	await _botao("pula")
	_ok(p.treino.passo == 0, "pula o treino pelo botão")
	h.hp = 1.0
	p.st.poe_inimigo("esqueleto", h.x + 1, h.z, -1, "", true)
	_ok(await _ate(func(): return p.modo == "morto", 1500), "cair mostra a tela")
	await _menu("Levantar")
	_ok(p.modo == "jogo" and h.hp == h.A.vida, "levanta na candeia")


func _salvo() -> void:
	p.st.h.nivel = 4
	p.sai()
	_ok(p.modo == "menu", "sai para o menu")
	var g: Variant = p._le()
	_ok(g != null and g.her.nivel == 4 and g.her.eq.arma != null and g.fase != null, "progresso lido do disco")
	await _menu("Continuar")
	_ok(p.modo == "jogo" and p.st.h.nivel == 4 and p.treino.passo == 0, "continua de onde parou")
	for ruim in [{"prof": 1}, "lixo", {"prof": 1, "her": {"nivel": "x"}}, 7]:
		var f := FileAccess.open(p.ARQUIVO, FileAccess.WRITE)
		f.store_var(ruim)
		f.close()
		_ok(p._le() == null, "arquivo estragado é ignorado")
	p.salva()


## Põe o herói num lugar e espera o botão de ação aparecer
func _vai(x: float, z: float) -> void:
	p.st.h.x = x
	p.st.h.z = z
	p.st.h.bx = null
	p.cena.centra(x, z)
	await _espera(20)


## O ciclo do mosteiro pela tela: abertura, casas, saída, coleta, resgate, oratório, volta, bênção e queda
func _mosteiro() -> void:
	p.sai()
	var antes: Dictionary = p.salvo.duplicate(true)
	DirAccess.remove_absolute(ProjectSettings.globalize_path(p.MOSTEIRO))
	await _menu("Mosteiro")
	_ok(p.st.casa and p.modo == "pausa", "entra no mosteiro e vê a abertura")
	await _menu("Começar")
	_ok(p.modo == "jogo", "abertura fecha")
	var o: Dictionary = p.st.m.obras[0]
	await _vai(o.x + 4.2, o.z + 4.2)
	_ok(p.painel.alvos.has("acao") and p.st.acao.q == "capela", "botão de ação na capela")
	await _botao("acao")
	await _menu("Reconstruir")
	_ok(p.base.obras.is_empty(), "sem recursos não constrói")
	await _menu("Fechar")
	await _vai(p.st.m.portao.x - 1, p.st.m.portao.z - 1)
	await _botao("acao")
	await _espera(5)
	_ok(p.modo == "jogo" and not p.st.casa and p.st.m.oratorios.size() > 0, "portão leva ao vale")
	# colhe uma árvore segurando Atacar
	for e in p.st.ini:
		e.hp = 0.0 if not e.has("pessoa") else 1.0
	var q: Dictionary = p.st.m.recursos.filter(func(r): return r.tipo == "arvore")[0]
	await _vai(q.x + 1.3, q.z + 1.3)
	_dedo(p.painel.alvos.golpe.get_center(), true, 3)
	await _ate(func(): return p.st.mochila.madeira > 0, 400)
	_dedo(p.painel.alvos.golpe.get_center(), false, 3)
	_ok(p.st.mochila.madeira > 0, "segurar Atacar colhe madeira")
	# com o mouse, um clique basta: vai até a pedra e trabalha até acabar
	var pd: Dictionary = p.st.m.recursos.filter(func(r): return r.tipo == "pedra")[0]
	await _vai(pd.x + 4, pd.z + 1)
	p.toque = false
	p._rato = p.cena.na_tela(pd.x, .5, pd.z)
	var clique := InputEventMouseButton.new()
	clique.button_index = MOUSE_BUTTON_LEFT
	clique.position = p._rato
	clique.pressed = true
	p._clica(clique)
	await _espera(2)
	clique.pressed = false
	p._clica(clique)
	await _ate(func(): return p.st.mochila.pedra > 0, 500)
	p.toque = true
	_ok(p.st.mochila.pedra > 0 and pd.hp <= 0, "um clique colhe a pedra")
	await _espera(5)
	var preso: Dictionary = p.st.ini.filter(func(e): return e.has("pessoa"))[0]
	p.st.fere(preso, 50)
	await _espera(5)
	_ok(p.base.gente == [preso.pessoa] and p.st.gente.size() == 1, "quem estava preso volta a si")
	var or_: Dictionary = p.st.m.oratorios[0]
	await _vai(or_.x + 1.6, or_.z + 1.6)
	for e in p.st.ini:
		e.hp = 0.0
	await _espera(15)
	await _botao("acao")
	await _espera(4)
	var cartas: Array = p.telas.find_children("*", "Button", true, false).filter(func(b): return b.text == "")
	_ok(cartas.size() == 2, "oratório mostra dois santinhos")
	await _toca(cartas[0].get_global_rect().get_center())
	_ok(p.st.santos.size() == 1 and or_.usado and p.modo == "jogo", "leva um santinho")
	# sair no meio guarda metade
	p.st.mochila = {"madeira": 20, "pedra": 20, "ferro": 9, "ervas": 11}
	p.salva()
	_ok(p._le(p.MOSTEIRO).base.estoque == {"madeira": 10, "pedra": 10, "ferro": 4, "ervas": 5}, "no meio da saída fica guardada metade")
	var c: Dictionary = p.st.cand[0]
	await _vai(c.x + 1.6, c.z + 1.6)
	await _botao("acao")
	await _menu("Voltar")
	await _espera(5)
	_ok(p.st.casa and p.base.estoque.madeira == 20 and p.st.gente.size() == 1, "volta com tudo e a pessoa está lá")
	p.base.gente = ["capelao", "ferreiro", "herborista"]
	await _vai(o.x + 4.2, o.z + 4.2)
	await _botao("acao")
	await _menu("Reconstruir")
	_ok(p.base.obras == ["capela"] and p.base.estoque.pedra == 8 and p.modo == "jogo", "reconstrói a capela")
	await _espera(20)
	await _botao("acao")
	await _espera(4)
	cartas = p.telas.find_children("*", "Button", true, false).filter(func(b): return b.text == "")
	await _toca(cartas[0].get_global_rect().get_center())
	_ok(p.base.bencao != "", "recebe uma bênção")
	p.base.obras = ["capela", "forja", "horto"]
	p.telas.obra("forja")
	await _espera(4)
	cartas = p.telas.find_children("*", "Button", true, false).filter(func(b): return b.text == "" and not b.disabled)
	var dano: float = p.st.h.A.dano
	await _toca(cartas[0].get_global_rect().get_center())
	_ok(p.base.nv.get("arma") == 1 and p.st.h.A.dano > dano, "forja melhora a arma")
	await _menu("Fechar")
	# cair traz metade para casa
	p.parte()
	await _espera(5)
	p.st.mochila.pedra = 9
	var pedra: int = p.base.estoque.pedra
	p.st.h.hp = 0.0
	p.st.h.morto = true
	p._evento("morreu", p.st.h, null)
	await _ate(func(): return p.modo == "morto", 300)
	await _menu("Voltar")
	await _espera(5)
	_ok(p.st.casa and p.base.estoque.pedra == pedra + 4 and not p.st.h.morto, "cair traz metade para casa")
	await _menu("Continuar")  # fim do teste: três casas e três pessoas
	_ok(p.base.fim and p.modo == "jogo", "mensagem de fim do teste")
	p.sai()
	_ok(p.salvo.her == antes.her and p.salvo.fase == antes.fase, "herói e andar das catacumbas intactos")
	await _menu("Mosteiro")
	_ok(p.st.casa and p.base.obras.size() == 3 and p.modo == "jogo", "mosteiro continua de onde parou")
	p.sai()
	await _menu("Continuar")
	_ok(p.modo == "jogo" and not p.st.vale, "catacumbas continuam")


## O robô joga com desenho, sons e painel ligados, descendo dois andares
func _robo() -> void:
	p.set_process(false)
	var R := Robo.new()
	var alvo: int = p.prof + 2
	var quedas := 0
	var n := 0
	while p.prof < alvo and n < 60000:
		n += 1
		R.n += 1
		p.st.passo(R.decide(p.st), 1 / 60.0)
		if n % 60 == 0:
			R.arruma(p.st)
		if n % 4 == 0:
			p.cena.quadro(p.st, 1 / 15.0, {})
			p.painel.atualiza(1 / 15.0, 1 / 15.0)
		if p.st.h.morto:
			quedas += 1
			p.st.renasce()
		if p.modo == "passa":
			p._desce()
	_ok(p.prof == alvo, "robô desce dois andares (%d s de jogo, %d quedas, nível %d)" % [n / 60, quedas, p.st.h.nivel])
	await _espera(3)
	_ok(p.cena.get_child_count() < 140, "nada sobra na cena (%d objetos)" % p.cena.get_child_count())
