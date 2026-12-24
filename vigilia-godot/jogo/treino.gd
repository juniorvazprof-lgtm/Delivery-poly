class_name Treino
extends RefCounted
## Treino na primeira sala, um passo por vez. Só avança quando a pessoa faz.

var jogo: Principal
var passo := 0  ## 0 = sem treino
var espera := ""  ## o tempo está parado até a pessoa apertar este botão
var _anda := 0.0
var _prox := 0.0
var _para := 0.0
var _caiu := false
var _e: Variant = null


func _bt(a: String, b: String) -> String:
	return "Toque em [b]%s[/b]" % a if jogo.toque else "Use [b]%s[/b]" % b


func inicia() -> void:
	var st := jogo.st
	st.h.merge(st.no_ponto(), true)
	st.h.fur = 0.0
	st.h.contra = 0.0
	st.treino = true
	st.proj = []
	_anda = 0
	_caiu = false
	_e = null
	st.cand[0].acesa = false
	st.cand[0].fechada = true
	_vai(1)


func _alvo(tipo: String, d := 4.0) -> Dictionary:
	var h := jogo.st.h
	var s := jogo.st.m.inicio
	var a := atan2(s.cx - h.x, s.cz - h.z)
	var e := jogo.st.poe_inimigo(tipo, h.x + sin(a) * d, h.z + cos(a) * d, -1, "", true)
	e.treino = true
	e.cd = 999.0
	e.d *= .4
	return e


func _vai(p: int) -> void:
	passo = p
	_prox = 0
	var h := jogo.st.h
	var D: Dictionary = h.dicas
	var dica := jogo.painel.dica
	match p:
		1: dica.call("Arraste o polegar no lado esquerdo da tela para [b]andar[/b]." if jogo.toque else "Clique no chão para [b]andar[/b], ou use W A S D.", "", 1)
		2:
			_alvo("esqueleto")
			dica.call(("Segure [b]ATACAR[/b]" if jogo.toque else "Clique na ossada e [b]segure[/b]") + ". O herói vai até ela e bate sozinho.", "golpe", 2)
		3:
			D.esq = 1
			_e = _alvo("bruto", 3)
			_e.imortal = true
			_e.cd = 3.5
			dica.call("Agora a defesa. Fique perto do bruto e espere a arma dele [b]brilhar[/b].", "", 3)
		4: dica.call("Esquiva perfeita! O herói brilha: %s para o [b]contragolpe[/b]." % _bt("ATACAR", "o clique"), "golpe", 4)
		5:
			_e.cd = 999.0
			dica.call("A [b]barra azul[/b] do inimigo é a postura. Continue atacando até ela encher.", "golpe", 5)
		6:
			D.pod = 1
			h.fur = 50.0
			_alvo("esqueleto", 4)
			_alvo("esqueleto", 5.5)
			dica.call("Seus golpes juntam luz. Com metade da barra laranja, %s [b]%s[/b]." % ["toque em" if jogo.toque else "use o clique direito:", Regras.PODERES[h.poder].n.to_upper()], "pod", 6)
		7:
			D.poc = 1
			var c: Dictionary = jogo.st.cand[0]
			c.fechada = false
			c.dentro = false
			dica.call("Chegue perto da [b]candeia[/b] apagada para acendê-la. Ela cura, salva o jogo e vira seu ponto de volta.", "", 7)


func _feito(p: int) -> void:
	if _prox > 0 or passo != p:
		return
	_prox = 1.3
	jogo.som.fx("isso")
	jogo.painel.dica("Isso!", "", p)


func evento(n: String, a: Variant, b: Variant) -> void:
	var h := jogo.st.h
	var p := passo
	if p == 2 and n == "morre":
		_feito(2)
	if p == 3 and n == "brilho" and a == _e and Regras.dist(a, h) < 5:
		a.post = 0.0
		espera = "esq"
		jogo.painel.dica("Brilhou! O tempo parou para você ver. %s." % _bt("ESQUIVAR", "Espaço"), "esq", 3)
	if p == 3 and n == "perfeita":
		_para = .3
		_vai(4)
	if p == 4 and n == "corteContra":
		if b.n:
			_prox = 1.6
			jogo.som.fx("isso")
			jogo.painel.dica("Isso! O contragolpe é o seu ataque mais forte contra os grandes.", "", 4)
		else:
			h.contra = 2.0
	if n == "quebra" and p > 3 and a == _e:
		passo = 5
		_prox = 0
		_caiu = true
		a.imortal = false
		a.hp = 1.0
		jogo.painel.dica("Ele caiu! Ataque agora para o [b]golpe final[/b].", "golpe", 5)
	if p == 5 and n == "morre":
		_feito(5)
	if p == 6 and n == "poder":
		_feito(6)
	if p == 7 and n == "candeia":
		fim()
		jogo.painel.fala("Treino completo", "Encontre e vença o guardião deste andar.", 4)


func tempo(dt: float) -> void:
	if espera:
		return
	var h := jogo.st.h
	if _e and _e.hp > 0:
		if _e.imortal:
			_e.hp = _e.hpM
		if _caiu:
			_e.queb = 2.0
		if passo == 4:
			_e.pausa = 1.0
	if passo == 1 and not _prox > 0:
		_anda += h.anda * dt
		if _anda > 1.1:
			_feito(1)
	if passo == 3 and _e and _e.est == "segue" and _e.cd > 900:
		_e.cd = 2.0
	if passo == 4 and not _prox > 0:
		h.contra = 2.0
		if _para > 0:
			_para -= dt
			if _para <= 0:
				espera = "golpe"
	if _prox > 0:
		_prox -= dt
		if _prox <= 0:
			_vai(passo + 1)


func fim() -> void:
	var st := jogo.st
	var c: Dictionary = st.cand[0]
	c.fechada = false
	c.acesa = true
	c.dentro = true
	passo = 0
	espera = ""
	st.treino = false
	st.ini = st.ini.filter(func(e): return not e.treino)
	st.h.dicas.merge({"treino": 1, "esq": 1, "pod": 1}, true)
	st.h.hp = float(st.h.A.vida)
	jogo.painel.dica("")
	jogo.salva()
