extends SceneTree
## Fotos do mosteiro e do vale. godot --path . --resolution 1280x720 -s testes/fotos_vale.gd -- pasta toque|pc

func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	seed(11)
	DirAccess.remove_absolute(ProjectSettings.globalize_path("user://mosteiro.save"))
	var p: Node = load("res://jogo/principal.tscn").instantiate()
	root.add_child(p)
	for i in 3: await process_frame
	p.toque = a[1] == "toque"
	p._qualidade()
	var foto := func(n: String) -> void:
		for i in 4: await process_frame
		root.get_texture().get_image().save_png("%s/%s.png" % [a[0], n])
	var ir := func(x: float, z: float, n := 25) -> void:
		p.st.h.x = x
		p.st.h.z = z
		p.st.h.bx = null
		p.cena.centra(x, z)
		for i in n:
			p.st.h.hp = p.st.h.A.vida * .8
			await process_frame
	p.vai_ao_mosteiro()
	await foto.call("01-abertura")
	p.volta()
	var o: Array = p.st.m.obras
	await ir.call(o[0].x + 5.5, o[0].z + 5.5)
	await foto.call("02-ruinas")
	p.telas.obra("capela")
	await foto.call("03-obra")
	p.volta()
	p.base.estoque = {"madeira": 60, "pedra": 60, "ferro": 20, "ervas": 30}
	p.base.gente = ["capelao", "ferreiro", "herborista"]
	for k in ["capela", "forja", "horto"]:
		p.constroi(k)
		if k == "capela":
			for i in 12: await process_frame
			await foto.call("04-construindo")
	p.base.fim = true
	p._em_casa()
	for i in 90: await process_frame
	await ir.call(o[0].x + 5.5, o[0].z + 5.5)
	await foto.call("05-pronto")
	await ir.call(o[1].x + 3.2, o[1].z + 3.8)
	await foto.call("06-forja")
	p.telas.obra("forja")
	await foto.call("07-forja-tela")
	p.volta()
	await ir.call(o[2].x + 3.8, o[2].z + 3.2)
	await foto.call("08-horto")
	p.telas.obra("capela")
	await foto.call("09-bencao")
	p.volta()
	p.base.gente = []
	p.base.obras = ["capela"]
	p.parte()
	p.painel._t_aviso = 0
	var fe: Array = p.st.m.recursos.filter(func(q): return q.tipo == "ferro")
	await ir.call(fe[0].x + 1.4, fe[0].z + 1.4)
	for q in p.st.ini:
		if not q.has("pessoa") and Regras.dist(q, p.st.h) < 20: q.hp = 0.0
	for i in 40: await process_frame
	p._segura = true
	for i in 22: await process_frame
	p._segura = false
	await foto.call("10-colhe")
	var e: Dictionary = p.st.ini.filter(func(q): return q.has("pessoa") and q.pessoa == "ferreiro")[0]
	await ir.call(e.x + 3.5, e.z + 2.5)
	await foto.call("11-preso")
	for q in p.st.ini:
		if q != e: q.hp = 0.0
	e.hp = 1.0
	p.st.fere(e, 50)
	for i in 14: await process_frame
	await foto.call("12-livre")
	for q in p.st.ini: q.hp = 0.0
	var r: Dictionary = p.st.m.oratorios[0]
	await ir.call(r.x + 1.7, r.z + 1.7)
	p.painel._t_aviso = 0
	for i in 30: await process_frame
	await foto.call("13-oratorio")
	p.age()
	await foto.call("14-santinhos")
	print("FIM")
	quit()
