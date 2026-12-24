class_name CenaMosteiro
extends RefCounted
## Desenho do mosteiro: portão, ruínas e as três obras. Frente = +z, virada para a câmera.

const PEDRA := "#9b958e"
const PEDRA2 := "#857f7a"
const TELHA := "#8a4a38"
const PAU := "#6b4a2e"

static var _prontas := {}


static func portao() -> ArrayMesh:
	return Formas.junta([
		[Formas.caixa(1.1, 2.6, 1.1), PEDRA, -2.4, 1.3, 0], [Formas.caixa(1.1, 2.6, 1.1), PEDRA, 2.4, 1.3, 0],
		[Formas.cone(.95, .8, 4), TELHA, -2.4, 3.0, 0, 0, PI / 4], [Formas.cone(.95, .8, 4), TELHA, 2.4, 3.0, 0, 0, PI / 4],
		[Formas.caixa(.1, 1.7, 1.7), PAU, -1.75, .95, .85], [Formas.caixa(.1, 1.7, 1.7), PAU, 1.75, .95, .85]])


static func obra(k: String, pronta: bool) -> ArrayMesh:
	var c := k + str(pronta)
	if not _prontas.has(c):
		_prontas[c] = Formas.junta(_pecas(k) if pronta else _ruina(k))
	return _prontas[c]


## Paredes caídas e entulho: a planta da obra já se adivinha
static func _ruina(k: String) -> Array:
	var g := 1.15 if k == "capela" else .95
	var r := [[Formas.caixa(5 * g, .12, 4.6 * g), "#6e6a64", 0, .06, 0]]
	for q in [[-2.3, -2, 1.6, 1.0, .5], [-.4, -2, 1.7, 1.7 if k == "capela" else .8, .5], [2.1, -2, 1.0, .7, .5], [-2.4, .1, .5, .9, 1.7], [2.4, -.7, .5, 1.3, 1.5], [2.4, 1.3, .5, .4, 1.0], [-1.9, 2, 1.2, .5, .5]]:
		r.append([Formas.caixa(q[2] * g, q[3], q[4] * g), PEDRA2, q[0] * g, q[3] / 2, q[1] * g])
	for q in [[.6, .3, .35], [-.8, .9, .28], [1.1, 1.1, .22], [-1.2, -.5, .3], [.1, 1.9, .2]]:
		r.append([Formas.esfera(q[2], 5), PEDRA, q[0] * g, .2, q[1] * g])
	r.append([Formas.caixa(.22, .2, 2.8), PAU, .5, .45, -.6, .25, .8])
	r.append([Formas.caixa(.2, .2, 2.2), PAU, -1.1, .35, .2, .1, -.5])
	return r


static func _telhado(larg: float, fundo: float, alto: float, y: float, cor: String, z := 0.0) -> Array:
	var ab := larg / 2 + .3
	var ang := atan2(alto, ab)
	var l := sqrt(ab * ab + alto * alto) + .1
	return [[Formas.caixa(l, .18, fundo), cor, -ab / 2, y + alto / 2, z, 0, 0, ang], [Formas.caixa(l, .18, fundo), cor, ab / 2, y + alto / 2, z, 0, 0, -ang]]


static func _pecas(k: String) -> Array:
	match k:
		"capela":
			var r := [
				[Formas.caixa(6, .2, 6), "#7d7a78", 0, .1, 0], [Formas.caixa(4, 2.8, 5), "#cfc7b6", 0, 1.6, -.2],
				[Formas.prisma(4, 1.6, 5), "#cfc7b6", 0, 3.0, -.2],
				[Formas.caixa(1.1, 1.7, .1), PAU, 0, 1.05, 2.33], [Formas.cil(.55, .55, .1, 12), PAU, 0, 1.9, 2.33, PI / 2],
				[Formas.cil(.5, .5, .1, 12), "#ffd98a", 0, 3.45, 2.33, PI / 2], [Formas.caixa(.08, 1.0, .14), "#cfc7b6", 0, 3.45, 2.35], [Formas.caixa(1.0, .08, .14), "#cfc7b6", 0, 3.45, 2.35],
				[Formas.caixa(1.2, 1.3, 1.2), "#cfc7b6", 0, 5.5, -1.4], [Formas.cone(1.1, 1.1, 4), TELHA, 0, 6.7, -1.4, 0, PI / 4],
				[Formas.caixa(.12, 1.1, .12), "#d9b35c", 0, 7.7, -1.4], [Formas.caixa(.66, .12, .12), "#d9b35c", 0, 7.9, -1.4], [Formas.esfera(.3, 8), "#c9a44a", 0, 5.5, -.78]]
			for x in [-2.06, 2.06]:
				for z in [-1.6, .8]:
					r.append([Formas.caixa(.1, 1.3, .5), "#ffd98a", x, 2.0, z])
			return r + _telhado(4, 5.5, 1.9, 2.95, TELHA, -.2)
		"forja":
			var r := [
				[Formas.caixa(5, .14, 4.4), "#6e6a64", 0, .07, 0], [Formas.caixa(5, 2.4, .4), PEDRA2, 0, 1.2, -1.9], [Formas.caixa(.4, 2.4, 2.4), PEDRA2, -2.3, 1.2, -.9],
				[Formas.caixa(1.5, 1.3, 1.2), PEDRA2, -1.1, .65, -1.1], [Formas.caixa(1.0, .5, .12), "#ff8a3a", -1.1, .75, -.48], [Formas.caixa(.8, 2.9, .8), PEDRA, -1.1, 2.7, -1.4],
				[Formas.cil(.32, .4, .55, 8), PAU, .9, .4, .7], [Formas.caixa(.95, .28, .4), "#4a4d58", .9, .82, .7], [Formas.cone(.18, .45, 6), "#4a4d58", 1.55, .84, .7, 0, 0, -PI / 2],
				[Formas.cil(.12, .12, 2.3, 6), PAU, 2.2, 1.2, 1.6], [Formas.cil(.12, .12, 2.3, 6), PAU, -2.2, 1.2, 1.6],
				[Formas.caixa(.08, 1.2, .1), "#dfe6f2", .8, 1.6, -1.65], [Formas.caixa(.08, 1.2, .1), "#dfe6f2", 1.3, 1.6, -1.65], [Formas.caixa(.5, .6, .1), "#5a6b88", 1.95, 1.6, -1.65]]
			# telhado só na metade de trás: a bigorna fica à vista
			return r + [[Formas.caixa(5.4, .16, 2.3), "#5d5148", 0, 2.75, -1.1, .22]]
		_:
			var r := [[Formas.caixa(2.2, 1.9, 1.7), "#cfc7b6", -1.2, .95, -1.4], [Formas.caixa(.6, 1.2, .08), PAU, -1.2, .6, -.52], [Formas.caixa(2.6, .16, 2.1), "#7a6a3a", -1.2, 2.1, -1.4, .2],
				[Formas.cil(.5, .5, .7, 9), PEDRA, 1.7, .35, -1.5], [Formas.cil(.4, .4, .06, 9), "#3a6a8a", 1.7, .7, -1.5]]
			for i in 3:
				var x := -1.7 + i * 1.7
				r.append([Formas.caixa(1.25, .3, 2.2), "#5a4028", x, .15, 1.0])
				for j in 4:
					r.append([Formas.esfera(.24, 5), ["#5f9a4a", "#7fae52", "#4f8a5a"][i], x, .42, .25 + j * .5])
					if i == 1:
						r.append([Formas.esfera(.09, 5), "#d9b3e0", x, .68, .25 + j * .5])
			for x in [-2.6, 2.6]:
				r.append([Formas.caixa(.1, .5, 4.2), PAU, x, .3, .1])
			return r


static func oratorio() -> ArrayMesh:
	return Formas.junta([[Formas.caixa(1.1, .3, 1.0), PEDRA2, 0, .15, 0], [Formas.caixa(.5, 1.0, .5), PEDRA, 0, .8, 0], [Formas.caixa(1.0, 1.1, .2), PEDRA, 0, 1.85, -.3],
		[Formas.caixa(.14, 1.1, .6), PEDRA, -.44, 1.85, 0], [Formas.caixa(.14, 1.1, .6), PEDRA, .44, 1.85, 0], [Formas.caixa(1.0, .12, .8), PEDRA2, 0, 1.34, 0],
		[Formas.cone(.95, .6, 4), TELHA, 0, 2.7, -.05, 0, PI / 4], [Formas.caixa(.07, .4, .07), "#d9b35c", 0, 3.15, -.05], [Formas.caixa(.26, .07, .07), "#d9b35c", 0, 3.2, -.05],
		[Formas.caixa(.36, .6, .06), "#ffd98a", 0, 1.8, -.16]])


static func ferro() -> ArrayMesh:
	return Formas.junta([[Formas.esfera(.9, 6), "#5d5a62", 0, .4, 0], [Formas.cone(.24, .9, 5), "#e08a5a", .3, 1.2, .1, 0, 0, -.3], [Formas.cone(.2, .7, 5), "#f0a070", -.3, 1.1, .2, .2, 0, .4],
		[Formas.cone(.16, .5, 5), "#e08a5a", .1, .8, .7, .9], [Formas.cone(.16, .5, 5), "#f0a070", .75, .7, .3, 0, 0, -1.1]])


static func erva() -> ArrayMesh:
	var r := []
	for a in 5:
		r.append([Formas.cone(.13, .75, 4), "#7cc05a", sin(a * TAU / 5) * .2, .35, cos(a * TAU / 5) * .2, cos(a * TAU / 5) * .45, 0, -sin(a * TAU / 5) * .45])
		r.append([Formas.esfera(.1, 5), "#efe6ff", sin(a * TAU / 5) * .36, .72, cos(a * TAU / 5) * .36])
	return Formas.junta(r)
