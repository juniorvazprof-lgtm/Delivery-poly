class_name Modelos
extends RefCounted
## Os personagens, feitos de formas simples. Frente = +z, mão direita = -x.
## Cada molde tem corpo, olhos (sempre acesos), pernas, arma e a posição da mão.

static var _prontos := {}


static func _perna(cor: String, r := .13) -> ArrayMesh:
	return Formas.junta([[Formas.caps(r, .34), cor, 0, -.3, 0], [Formas.caixa(r * 2.2, .14, r * 3), cor, 0, -.55, .06]])


static func _espada() -> ArrayMesh:
	return Formas.junta([
		[Formas.caixa(.13, .05, 1.5), "#dfe6f2", 0, 0, .95], [Formas.cone(.09, .3, 4), "#dfe6f2", 0, 0, 1.84, PI / 2, PI / 4],
		[Formas.caixa(.5, .1, .1), "#c9a44a", 0, 0, .18], [Formas.cil(.05, .05, .36), "#5a3a26", 0, 0, 0, PI / 2]])


static func _olhos(cor: String, r: float, x: float, y: float, z: float) -> Array:
	return [[Formas.esfera(r, 6), cor, x, y, z], [Formas.esfera(r, 6), cor, -x, y, z]]


static func molde(tipo: String) -> Dictionary:
	if not _prontos.has(tipo):
		var m := _faz(tipo)
		m.corpo = Formas.junta(m.corpo)
		m.olhos = Formas.junta(m.olhos) if m.has("olhos") else null
		_prontos[tipo] = m
	return _prontos[tipo]


static func _faz(tipo: String) -> Dictionary:
	match tipo:
		"heroi":
			return {"pernas": _perna("#2b3246", .14), "arma": _espada(), "mao": Vector3(-.48, 1.12, .12), "corpo": [
				[Formas.caps(.34, .5), "#7c8aa5", 0, 1.15, 0], [Formas.cil(.36, .44, .5, 8), "#30415f", 0, .82, 0],
				[Formas.caixa(.3, .52, .06), "#e9e2cf", 0, 1.18, .33], [Formas.caixa(.07, .4, .03), "#b8912f", 0, 1.2, .37], [Formas.caixa(.24, .07, .03), "#b8912f", 0, 1.27, .37],
				[Formas.esfera(.27, 12), "#a4b0c6", 0, 1.82, 0], [Formas.caixa(.4, .07, .1), "#161a26", 0, 1.83, .22], [Formas.caixa(.07, .34, .4), "#b8912f", 0, 1.99, 0],
				[Formas.esfera(.22, 8), "#a4b0c6", .45, 1.42, 0], [Formas.esfera(.22, 8), "#a4b0c6", -.45, 1.42, 0], [Formas.caixa(.72, 1.1, .06), "#8f1d2c", 0, .98, -.4, .14],
				[Formas.cil(.36, .36, .08, 12), "#30415f", .55, 1.0, .25, PI / 2], [Formas.caixa(.08, .5, .03), "#e9e2cf", .55, 1.0, .3], [Formas.caixa(.34, .08, .03), "#e9e2cf", .55, 1.06, .3]]}
		"esqueleto":
			return {"pernas": _perna("#cfc5aa", .08), "mao": Vector3(-.36, 1.1, .1), "olhos": _olhos("#ff5a3a", .055, .09, 1.76, .23),
				"arma": Formas.junta([[Formas.caixa(.1, .05, 1.0), "#8d8272", 0, 0, .6], [Formas.caixa(.3, .07, .08), "#5a4630", 0, 0, .12]]), "corpo": [
				[Formas.cil(.2, .15, .55, 7), "#d8cfb6", 0, 1.12, 0], [Formas.caixa(.56, .12, .2), "#d8cfb6", 0, 1.4, 0], [Formas.caixa(.42, .06, .26), "#a79c80", 0, 1.2, .02],
				[Formas.caixa(.38, .06, .24), "#a79c80", 0, 1.06, .02], [Formas.esfera(.25, 9), "#e8dfc8", 0, 1.74, .02], [Formas.caixa(.24, .12, .2), "#e8dfc8", 0, 1.56, .08], [Formas.caixa(.34, .3, .24), "#5a4630", 0, .78, 0]]}
		"arqueiro":
			return {"pernas": _perna("#3a2f28", .1), "mao": Vector3(-.3, 1.15, .3), "olhos": _olhos("#c8ff6a", .05, .08, 1.62, .22),
				"arma": Formas.junta([[Formas.aro(.55, .04, PI), "#8a5a30", 0, 0, .1, PI / 2], [Formas.cil(.012, .012, 1.1, 4), "#e8dfc8", 0, 0, .1, 0, 0, PI / 2]]), "corpo": [
				[Formas.cone(.42, 1.1, 7), "#3e5a3c", 0, 1.0, 0], [Formas.esfera(.24, 9), "#2c412b", 0, 1.62, 0], [Formas.cone(.26, .4, 7), "#2c412b", 0, 1.86, -.06, -.3], [Formas.cil(.1, .1, .6, 6), "#5a3a26", .15, 1.3, -.3, .3, 0, .3]]}
		"diabrete":
			return {"pernas": _perna("#7a1f1c", .08), "olhos": _olhos("#ffd24a", .08, .13, .78, .28), "corpo": [
				[Formas.esfera(.34, 9), "#b8322a", 0, .72, 0], [Formas.cone(.09, .34, 5), "#3a1a1a", .18, 1.08, 0, 0, 0, -.35], [Formas.cone(.09, .34, 5), "#3a1a1a", -.18, 1.08, 0, 0, 0, .35], [Formas.cone(.06, .5, 5), "#7a1f1c", 0, .6, -.42, -1.9]]}
		"bruto":
			return {"pernas": _perna("#4a3a50", .22), "mao": Vector3(-.85, 1.35, .2),
				"olhos": [[Formas.caixa(.1, .06, .04), "#ff5a3a", .12, 2.16, .46], [Formas.caixa(.1, .06, .04), "#ff5a3a", -.12, 2.16, .46]],
				"arma": Formas.junta([[Formas.cil(.08, .08, 1.5, 7), "#5a3a26", 0, 0, .55, PI / 2], [Formas.caixa(.62, .62, .74), "#57525f", 0, 0, 1.42]]), "corpo": [
				[Formas.caixa(1.25, 1.1, .85), "#6d5a72", 0, 1.45, 0], [Formas.caixa(1.0, .5, .75), "#4a3a30", 0, .86, 0], [Formas.caixa(.5, .44, .46), "#7d6a82", 0, 2.12, .22],
				[Formas.cone(.1, .4, 5), "#d8cfb6", .3, 2.4, .2, 0, 0, -.5], [Formas.cone(.1, .4, 5), "#d8cfb6", -.3, 2.4, .2, 0, 0, .5], [Formas.caixa(.4, 1.15, .42), "#7d6a82", .84, 1.25, .1, -.2],
				[Formas.esfera(.36, 8), "#3a3444", .7, 2.02, 0], [Formas.esfera(.36, 8), "#3a3444", -.7, 2.02, 0]]}
		"xama":
			return {"mao": Vector3(-.45, 1.05, .35), "olhos": _olhos("#ff7af0", .05, .08, 1.62, .23) + [[Formas.esfera(.15, 8), "#ff6a2a", -.45, 2.12, .35]],
				"arma": Formas.junta([[Formas.cil(.04, .05, 2.0, 6), "#5a3a26", 0, -.05, 0]]), "corpo": [
				[Formas.cone(.52, 1.5, 8), "#4b2f6a", 0, .85, 0], [Formas.esfera(.25, 9), "#2c1c40", 0, 1.62, 0], [Formas.cone(.32, .7, 8), "#4b2f6a", 0, 2.0, -.05, -.15], [Formas.caixa(.5, .08, .4), "#c9a44a", 0, 1.42, 0]]}
		"ferreiro":
			return {"pernas": _perna("#3a3230", .15), "mao": Vector3(-.5, 1.1, .15), "arma": Formas.junta([[Formas.cil(.05, .05, .8, 6), "#5a3a26", 0, 0, .3, PI / 2], [Formas.caixa(.34, .24, .22), "#57525f", 0, 0, .7]]), "corpo": [
				[Formas.caps(.4, .45), "#8a5a3c", 0, 1.15, 0], [Formas.caixa(.56, .9, .1), "#4a3626", 0, .95, .38], [Formas.esfera(.25, 10), "#d9a87e", 0, 1.82, 0], [Formas.esfera(.2, 8), "#5a3a26", 0, 1.68, .12],
				[Formas.esfera(.19, 8), "#d9a87e", .46, 1.35, 0], [Formas.esfera(.19, 8), "#d9a87e", -.46, 1.35, 0], [Formas.caixa(.38, .1, .36), "#4a3626", 0, 2.02, -.02]]}
		"capelao":
			return {"corpo": [[Formas.cone(.55, 1.9, 9), "#5d432e", 0, .95, 0], [Formas.cil(.3, .4, .5, 9), "#5d432e", 0, 1.3, 0], [Formas.cil(.44, .46, .08, 9), "#e9e2cf", 0, .92, 0], [Formas.caixa(.07, .5, .05), "#e9e2cf", .16, .66, .42],
				[Formas.esfera(.25, 10), "#d9a87e", 0, 1.78, 0], [Formas.cil(.27, .27, .12, 10), "#8a8580", 0, 1.84, -.02], [Formas.esfera(.18, 8), "#cfcac2", 0, 1.64, .12], [Formas.cil(.32, .4, .22, 9), "#4a3524", 0, 1.52, -.04],
				[Formas.caixa(.36, .28, .1), "#8f1d2c", 0, 1.2, .42, -.4]]}
		"herborista":
			return {"corpo": [[Formas.cone(.55, 1.8, 9), "#6b7a5a", 0, .9, 0], [Formas.cil(.28, .38, .5, 9), "#6b7a5a", 0, 1.25, 0], [Formas.esfera(.23, 10), "#d9a87e", 0, 1.72, .04], [Formas.esfera(.27, 10), "#f0ebe0", 0, 1.76, -.06],
				[Formas.cone(.36, .7, 9), "#f0ebe0", 0, 1.5, -.12], [Formas.cil(.24, .18, .22, 8), "#8a6238", .38, 1.05, .28], [Formas.esfera(.16, 6), "#7cc05a", .38, 1.2, .28]]}
	# chefe
	return {"pernas": _perna("#20222e", .3), "mao": Vector3(-1.25, 2.1, .4),
		"olhos": [[Formas.caixa(.16, .08, .06), "#ff4a2a", .17, 3.66, .56], [Formas.caixa(.16, .08, .06), "#ff4a2a", -.17, 3.66, .56], [Formas.esfera(.24, 8), "#ff4a2a", 0, 2.55, .82]],
		"arma": Formas.junta([[Formas.caixa(.34, .1, 3.1), "#8d93a8", 0, 0, 2.1], [Formas.cone(.24, .6, 4), "#8d93a8", 0, 0, 3.9, PI / 2, PI / 4], [Formas.caixa(1.1, .2, .2), "#c9a44a", 0, 0, .5], [Formas.cil(.1, .1, .9), "#3a2a20", 0, 0, .05, PI / 2]]), "corpo": [
		[Formas.caps(.85, 1.0), "#3b3f52", 0, 2.2, 0], [Formas.cil(.8, 1.15, 1.2, 9), "#2a2436", 0, 1.35, 0], [Formas.esfera(.5, 11), "#20222e", 0, 3.62, .1],
		[Formas.cone(.16, .9, 5), "#c9a44a", .42, 4.1, 0, 0, 0, -.5], [Formas.cone(.16, .9, 5), "#c9a44a", -.42, 4.1, 0, 0, 0, .5], [Formas.cone(.14, .7, 5), "#c9a44a", 0, 4.25, 0],
		[Formas.esfera(.55, 9), "#565c74", 1.05, 3.0, 0], [Formas.esfera(.55, 9), "#565c74", -1.05, 3.0, 0], [Formas.cone(.2, .6, 5), "#c9a44a", 1.15, 3.55, 0, 0, 0, -.3], [Formas.cone(.2, .6, 5), "#c9a44a", -1.15, 3.55, 0, 0, 0, .3],
		[Formas.caixa(1.7, 2.6, .12), "#5a1626", 0, 1.9, -.95, .12], [Formas.caixa(.34, 1.3, .36), "#565c74", 1.2, 2.2, .2, -.3]]}
