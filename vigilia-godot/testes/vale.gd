extends SceneTree
## O robô joga a área aberta em vários vales sorteados: tudo é alcançável e dá para terminar?
## godot --headless --path . -s testes/vale.gd -- [primeira semente] [desenha]

func _init() -> void:
	var falhas := 0
	var a0 := OS.get_cmdline_user_args()
	var de := int(a0[0]) if a0 else 1
	for s in range(de, de + 10):
		var st := Regras.nova_fase(Regras.novo_heroi(), 1, s * 77, null, true)
		if s == de and a0.has("desenha"):
			_mostra(st)
		var campo := st.m.campo(st.h.x, st.h.z, 999)
		var alcanca := st.cand.all(func(c): return campo[Mapa.cel(c.z) * Mapa.N + Mapa.cel(c.x)] >= 0) and campo[st.m.chefe.cj * Mapa.N + st.m.chefe.ci] >= 0
		var R := Robo.new()
		var quedas := 0
		var acesas := []
		var parado := 0.0
		var antes := Vector2()
		st.evento.connect(func(n, _a, b): if n == "candeia" and b: acesas.append(int(st.t)))
		while R.n < 60 * 600 and not (st.portal and st.portal.usado):
			R.n += 1
			st.passo(R.decide(st), 1 / 60.0)
			if R.n % 60 == 0:
				Robo.arruma(st)
				var p := Vector2(st.h.x, st.h.z)
				parado = parado + 1 if p.distance_to(antes) < .3 and not st.ini.any(func(e): return e.hp > 0 and e.est != "dorme") else 0.0
				antes = p
				if parado > 15:
					break
			if st.h.morto:
				quedas += 1
				st.renasce()
		var ok: bool = alcanca and st.portal != null and st.portal.usado
		falhas += 0 if ok else 1
		print("%s vale %d: %d s, candeias em %s, %d quedas, nível %d, %d inimigos, %d obstáculos%s" % ["  ok " if ok else "FALHA", s, st.t, acesas, quedas, st.h.nivel, st.ini.size(), st.m.redondos.size(), "" if ok else " | herói em %d,%d alcança %s, quer %s, perto %s" % [Mapa.cel(st.h.x), Mapa.cel(st.h.z), alcanca, _quer(R.decide(st)), st.m.redondos.filter(func(q): return Vector2(q.x - st.h.x, q.z - st.h.z).length() < 3.5)]])
	print("FALHAS: %d" % falhas)
	quit(falhas)


func _mostra(st: Regras) -> void:
	for j in Mapa.N:
		var l := ""
		for i in Mapa.N:
			var v := st.m.chao[j * Mapa.N + i]
			var c := st.m.corr[j * Mapa.N + i]
			l += " " if v == 0 else "#" if v == 2 else "~" if v == 3 else ["." , ":", "=", "+"][c]
		print(l)


func _quer(c: Dictionary) -> String:
	return "%.1f,%.1f" % [c.destino.x, c.destino.z] if c.get("destino") else str(c)
