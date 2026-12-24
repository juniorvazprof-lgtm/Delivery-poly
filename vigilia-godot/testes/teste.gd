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
	await _vale()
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


## Ida e volta à área aberta: o herói leva o que ganhou e o andar salvo continua onde estava
func _vale() -> void:
	p.sai()
	var antes: Dictionary = p.salvo.fase.duplicate(true)
	await _menu("Vale")
	_ok(p.st.vale and p.modo == "jogo" and p.st.faltam() == 3, "entra no vale pelo menu")
	p.set_process(false)
	var R := Robo.new()
	while p.modo == "jogo" and R.n < 30000:
		R.n += 1
		p.st.h.hp = maxf(p.st.h.hp, 30)
		p.st.passo(R.decide(p.st), 1 / 60.0)
		if R.n % 60 == 0:
			R.arruma(p.st)
		if R.n % 4 == 0:
			p.cena.quadro(p.st, 1 / 15.0, {})
			p.painel.atualiza(1 / 15.0, 1 / 15.0)
	p.set_process(true)
	await _espera(4)
	_ok(p.modo == "passa" and p.st.portal != null, "vale terminado em %d s" % (R.n / 60))
	var nivel: int = p.st.h.nivel
	await _menu("Voltar ao menu")
	_ok(p.modo == "menu" and p.salvo.her.nivel == nivel and p.salvo.fase == antes, "volta ao menu com o nível ganho e o andar intacto")
	_ok(p._le() != null, "progresso continua legível")
	await _menu("Continuar")
	_ok(p.modo == "jogo" and not p.st.vale and p.st.h.nivel == nivel, "catacumbas continuam")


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
