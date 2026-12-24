extends SceneTree
## Joga os mesmos andares que a versão web (mesma semente) e grava um resumo para comparar.
## Uso: godot --headless --path . -s testes/compara.gd -- saida.json

func _init() -> void:
	var tudo := []
	for s in [7, 21, 99, 1234]:
		var st := Regras.nova_fase(Regras.novo_heroi(), 1 + s % 3, s)
		var r := {"chao": Marshalls.raw_to_base64(st.m.chao), "ini": st.ini.map(func(e): return [e.id, e.tipo, e.elite, e.x, e.z, e.hp]), "cand": st.cand.map(func(c): return [c.x, c.z]), "ev": [], "pos": []}
		var robo := Robo.new()
		st.evento.connect(func(n, _a, _b): r.ev.append("%d %s" % [robo.n, n]))
		while robo.n < 9000 and not (st.portal and st.portal.usado):
			robo.n += 1
			st.passo(robo.decide(st), 1 / 60.0)
			if st.h.morto:
				st.renasce()
			if robo.n % 60 == 0:
				Robo.arruma(st)
				r.pos.append([st.h.x, st.h.z, st.h.hp, st.h.nivel])
		tudo.append(r)
	FileAccess.open(OS.get_cmdline_user_args()[0], FileAccess.WRITE).store_string(JSON.stringify(tudo, "", true, true))
	quit()
