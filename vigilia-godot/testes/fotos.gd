extends SceneTree
## Abre o jogo de verdade numa janela e tira fotos de várias telas.
## godot --path . --resolution 1280x720 -s testes/fotos.gd -- pasta toque|pc

var p: Node
var pasta: String


func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	pasta = a[0]
	seed(7)
	DirAccess.remove_absolute(ProjectSettings.globalize_path("user://vigilia.save"))
	p = load("res://jogo/principal.tscn").instantiate()
	root.add_child(p)
	_roda(a[1] == "toque")


func _espera(n: int) -> void:
	for i in n:
		await process_frame


func _foto(nome: String) -> void:
	await _espera(3)
	root.get_texture().get_image().save_png("%s/%s.png" % [pasta, nome])


func _roda(toque: bool) -> void:
	await _espera(3)
	p.toque = toque
	p._ajusta_tela()
	await _foto("1-menu")
	p.telas.ajuda()
	await _foto("2-ajuda")
	p.novo_jogo()
	await _espera(25)
	await _foto("3-treino")
	p.pula_treino()
	p.painel._t_aviso = 0
	var st = p.st
	var h: Dictionary = st.h
	h.dicas.poc = 1
	h.fur = 70.0
	var s: Dictionary = st.m.inicio
	h.x = s.cx
	h.z = s.cz
	h.a = .6
	for q in [["esqueleto", 1.7, 1.2], ["bruto", 3.5, -1], ["arqueiro", -3, 3], ["diabrete", 0, 3.4], ["xama", -3.5, -1.5]]:
		st.poe_inimigo(q[0], h.x + q[1], h.z + q[2], s.i, "brasa" if q[0] == "bruto" else "", true)
	p.cena.centra(h.x, h.z)
	for i in 40:
		p._uma.novo = true
		p._segura = true
		h.hp = h.A.vida * .8
		await process_frame
		if i == 22:
			await _foto("4-combate")
	await _foto("5-combate")
	p._segura = false
	var c: Dictionary = st.m.chefe
	h.x = c.cx - 3
	h.z = c.cz + 1.0
	p.cena.centra(h.x, h.z)
	for i in 100:
		h.hp = h.A.vida * .7
		await process_frame
	await _foto("6-chefe")
	h.pontos = 1
	p.telas.melhorias()
	await _foto("7-melhorias")
	p.volta()
	h.pontos = 0
	for i in 9:
		h.bolsa.append(Itens.cria(randf, 3, i % 4, ""))
	h.eq.arma = Itens.cria(randf, 1, 1, "arma")
	p.telas.sel = "3"
	p.telas.bolsa()
	await _foto("8-bolsa")
	p.volta()
	p.telas.pausa()
	await _foto("9-pausa")
	print("FIM")
	quit()
