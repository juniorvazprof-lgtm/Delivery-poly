extends SceneTree
## O robô vive o ciclo do mosteiro: sai, liberta, colhe, volta, constrói. Mostra quantas saídas isso leva.
## godot --headless --path . -s testes/mosteiro.gd -- [primeira semente]

func _init() -> void:
	var a0 := OS.get_cmdline_user_args()
	var de := int(a0[0]) if a0 else 1
	var falhas := 0
	for s in range(de, de + 3):
		seed(s)
		var b := Mosteiro.nova()
		var her := Regras.novo_heroi()
		var R := Robo.new()
		var L := []
		var total := 0
		var pronto := 0
		while L.size() < 14 and not (b.obras.size() == 3 and b.gente.size() == 3 and b.vitorias):
			var casa := Regras.nova_fase(her, 1, 1, null, true, b, true)
			for k in Mosteiro.OBRAS:
				Mosteiro.constroi(b, k)
			for k in Mosteiro.MELHORIAS:
				if b.obras.size() == 3:
					Mosteiro.melhora(b, k)
			if Mosteiro.funciona(b, "capela"):
				b.bencao = Mosteiro.bencaos(b)[0]
			casa.passo({}, 1 / 60.0)
			var st := Regras.nova_fase(her, 1 + b.vitorias, randi(), null, true, b)
			st.sorte_livre = true
			var r := R.expedicao(st)
			total += r.s
			L.append("%s %ds %s" % [r.fim, r.s, st.mochila.values()])
			if r.fim[0] in ["P", "T"]:
				falhas += 1
			for k in b.estoque:
				b.estoque[k] += st.mochila[k] / (2 if r.fim == "caiu" else 1)
			b.vitorias += int(r.fim == "venceu")
			if not pronto and b.obras.size() == 3 and b.gente.size() == 3:
				pronto = L.size()
			b.bencao = ""
			b.oferta = []
			her = Regras.guarda(st.h)
		var ok: bool = b.obras.size() == 3 and b.gente.size() == 3 and Mosteiro.valida(b)
		falhas += int(not ok)
		print("%s %d: casas e gente completas na saída %d; %d saídas em %d min, nível %d, vitórias %d | %s" % ["  ok " if ok else "FALHA", s, pronto, L.size(), total / 60, her.nivel, b.vitorias, " ; ".join(L)])
	print("FALHAS: %d" % falhas)
	quit(falhas)
