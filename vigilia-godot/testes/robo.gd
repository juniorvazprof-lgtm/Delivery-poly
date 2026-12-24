class_name Robo
extends RefCounted
## Jogador automático, mediano: ataca o mais próximo e reage ao brilho da arma, às vezes tarde, às vezes não.

var n := 0
var reflexo := .6
var chave := ""


func decide(st: Regras) -> Dictionary:
	var h := st.h
	var inp := {"auto": true, "mx": 0.0, "mz": 0.0}
	var vivos := st.ini.filter(func(e): return e.hp > 0)
	var ac := vivos.filter(func(e): return e.est != "dorme")
	var alvo: Variant = st.mais_perto(9)
	if st.portal:
		inp.destino = st.portal
		for i in st.itens:
			if not i.poc:
				inp.destino = i
				break
		return inp
	if h.hp < h.A.vida * .42 and not h.cura:
		inp.poc = true
	var mal: Variant = null
	for e in ac:
		if e.est == "arma" and e.dur - e.t < .2 and e.tr and Regras.dist(e, h) < (7.0 if e.tipo == "chefe" else e.r + 3.2):
			mal = e
			break
	var on: Variant = null
	for w in st.ondas:
		var k: float = Regras.dist(w, h) - w.r
		if k > 0 and k < 1.7:
			on = w
			break
	var nova := ""
	if mal:
		nova = "%d:%d" % [mal.id, floori(st.t - mal.t + .5)]
	elif on:
		nova = "w%d" % on.id
	if nova and chave != nova:
		chave = nova
		if st.rnd() < reflexo:
			var o: Dictionary = mal if mal else on
			var a := atan2(o.x - h.x, o.z - h.z) + (1.5 if mal else 0.0)
			inp.mx = sin(a)
			inp.mz = cos(a)
			inp.esq = true
			return inp
	if alvo:
		inp.atacar = true
		var perto := ac.filter(func(e): return Regras.dist(e, h) < 4.5).size()
		if h.fur >= 50 and (perto >= 3 or alvo.postM) and n % 20 == 0:
			inp.pod = true
			var p := Regras.poderes(h)
			h.poder = p[n / 20 % p.size()]
		return inp
	for i in st.itens:
		if Regras.dist(i, h) < 9 and not (i.poc and h.poc >= 5):
			inp.destino = i
			return inp
	if ac:
		inp.destino = ac[0]
	elif st.vale and st.faltam():
		var b: Variant = null
		for c in st.cand:
			if not c.acesa and (not b or Regras.dist(c, h) < Regras.dist(b, h)):
				b = c
		inp.destino = b
	elif vivos:
		var b: Dictionary = vivos[0]
		for e in vivos:
			var pe: float = Regras.dist(e, h) + (1000 if e.tipo == "chefe" else 0)
			if pe < Regras.dist(b, h) + (1000 if b.tipo == "chefe" else 0):
				b = e
		inp.destino = b
	return inp


static func arruma(st: Regras) -> void:
	var h := st.h
	while h.pontos:
		var o := st.sorteia_melhorias()
		if o.is_empty():
			break
		Regras.escolhe(h, o[0])
	for i in h.bolsa.size():
		if i < h.bolsa.size():
			var usa: Variant = h.eq[h.bolsa[i].e]
			if h.bolsa[i].poder > (usa.poder if usa else 0):
				Regras.equipa(h, i)
