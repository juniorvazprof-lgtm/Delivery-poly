extends SceneTree
## Fotos da área aberta. godot --path . --resolution 1280x720 -s testes/fotos_vale.gd -- pasta toque|pc

func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	seed(11)
	DirAccess.remove_absolute(ProjectSettings.globalize_path("user://vigilia.save"))
	var p: Node = load("res://jogo/principal.tscn").instantiate()
	root.add_child(p)
	for i in 3: await process_frame
	p.toque = a[1] == "toque"
	p._qualidade()
	var foto := func(n: String) -> void:
		for i in 4: await process_frame
		root.get_texture().get_image().save_png("%s/%s.png" % [a[0], n])
	await foto.call("0-menu")
	p.vai_ao_vale()
	for i in 20: await process_frame
	await foto.call("1-chegada")
	p.painel._t_aviso = 0
	var st = p.st
	var h: Dictionary = st.h
	var ir := func(x: float, z: float) -> void:
		h.x = x
		h.z = z
		h.bx = null
		p.cena.centra(x, z)
		for i in 25:
			h.hp = h.A.vida * .8
			await process_frame
	for q in [2, 3, 4]:
		var s: Dictionary = st.m.salas[q]
		await ir.call(s.cx + 3, s.cz + 3)
		await foto.call("%d-acampamento" % q)
		for e in st.ini:
			if e.sala == s.i: e.hp = 0.0
		if q == 3:  # a ponte
			var b := []
			for k in Mapa.N * Mapa.N:
				if st.m.corr[k] == 2: b.append(k)
			var k: int = b[b.size() / 2]
			await ir.call((k % Mapa.N + .5) * 2, (k / Mapa.N + .5) * 2)
			await foto.call("5-ponte")
	for e in st.ini: e.hp = 0.0
	for c in st.cand:
		c.dentro = false
		await ir.call(c.x + .5, c.z + .5)
	for i in 100: await process_frame
	await ir.call(st.m.chefe.cx + 3, st.m.chefe.cz + 5)
	await foto.call("6-capela")
	print("FIM")
	quit()
