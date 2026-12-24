class_name Formas
extends RefCounted
## Formas simples e a junção delas num modelo só, com cor por vértice e faces retas.
## Cada forma é uma lista de triângulos (3 vértices por face).


static func _solta(m: PrimitiveMesh) -> PackedVector3Array:
	var a := m.get_mesh_arrays()
	var v: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var r := PackedVector3Array()
	for i in a[Mesh.ARRAY_INDEX]:
		r.append(v[i])
	return r


static func caixa(w: float, h: float, d: float) -> PackedVector3Array:
	var m := BoxMesh.new()
	m.size = Vector3(w, h, d)
	return _solta(m)


static func esfera(r: float, n := 10) -> PackedVector3Array:
	var m := SphereMesh.new()
	m.radius = r
	m.height = r * 2
	m.radial_segments = n
	m.rings = maxi(5, n - 4)
	return _solta(m)


static func cil(topo: float, base: float, h: float, n := 10) -> PackedVector3Array:
	var m := CylinderMesh.new()
	m.top_radius = topo
	m.bottom_radius = base
	m.height = h
	m.radial_segments = n
	m.rings = 0
	return _solta(m)


static func cone(r: float, h: float, n := 8) -> PackedVector3Array:
	return cil(0, r, h, n)


static func caps(r: float, h: float) -> PackedVector3Array:
	var m := CapsuleMesh.new()
	m.radius = r
	m.height = h + r * 2
	m.radial_segments = 10
	m.rings = 3
	return _solta(m)


## Telhado de duas águas: base w × d, altura h, cumeeira ao longo de z
static func prisma(w: float, h: float, d: float) -> PackedVector3Array:
	var a := Vector3(-w / 2, 0, d / 2)
	var b := Vector3(w / 2, 0, d / 2)
	var c := Vector3(0, h, d / 2)
	var f := Vector3(0, 0, -d)
	return PackedVector3Array([a, c, b, a + f, b + f, c + f, b, c, c + f, b, c + f, b + f, a, a + f, c + f, a, c + f, c])


## Aro de raio r e grossura t, em pé (plano XY); com arco menor que a volta, vira meia-lua
static func aro(r: float, t: float, arco := TAU) -> PackedVector3Array:
	var p := func(i: int, j: int) -> Vector3:
		var u := i / 18.0 * arco
		var v := j / 6.0 * TAU
		return Vector3((r + t * cos(v)) * cos(u), (r + t * cos(v)) * sin(u), t * sin(v))
	var o := PackedVector3Array()
	for i in 18:
		for j in 6:
			var a: Vector3 = p.call(i, j)
			var b: Vector3 = p.call(i + 1, j)
			var c: Vector3 = p.call(i + 1, j + 1)
			var d: Vector3 = p.call(i, j + 1)
			o.append_array([a, c, b, a, d, c])
	return o


## Anel deitado no chão
static func disco(dentro: float, fora: float, n := 48, arco := TAU) -> PackedVector3Array:
	var o := PackedVector3Array()
	for i in n:
		var a := i * arco / n
		var b := (i + 1) * arco / n
		var u := Vector3(cos(a), 0, -sin(a))
		var v := Vector3(cos(b), 0, -sin(b))
		o.append_array([u * dentro, v * fora, u * fora])
		if dentro > 0:
			o.append_array([u * dentro, v * dentro, v * fora])
	return o


## Junta peças [forma, cor, x, y, z, giro x, giro y, giro z] (do quinto item em diante é opcional)
static func junta(pecas: Array) -> ArrayMesh:
	var vs := PackedVector3Array()
	var ns := PackedVector3Array()
	var cs := PackedColorArray()
	for q: Array in pecas:
		var f := func(i: int) -> float: return q[i] if q.size() > i else 0.0
		var tr := Transform3D(Basis.from_euler(Vector3(f.call(5), f.call(6), f.call(7)), EULER_ORDER_XYZ), Vector3(f.call(2), f.call(3), f.call(4)))
		var v: PackedVector3Array = tr * (q[0] as PackedVector3Array)
		var c := Color(q[1])
		for i in range(0, v.size(), 3):
			var n := (v[i + 2] - v[i]).cross(v[i + 1] - v[i])
			if n.length_squared() < 1e-12:
				continue
			n = n.normalized()
			for k in 3:
				vs.append(v[i + k])
				ns.append(n)
				cs.append(c)
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = vs
	a[Mesh.ARRAY_NORMAL] = ns
	a[Mesh.ARRAY_COLOR] = cs
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	return m


static func uma(forma: PackedVector3Array, y := 0.0) -> ArrayMesh:
	return junta([[forma, "#ffffff", 0, y, 0]])


## Meia-lua do rastro da espada. UV.x corre ao longo do corte
static func lamina(r: float, ab: float, fino: float) -> ArrayMesh:
	var vs := PackedVector3Array()
	var us := PackedVector2Array()
	var p := func(i: int, fora: bool) -> void:
		var u := i / 28.0
		var a := PI / 2 - ab / 2 + u * ab
		var k := r * (1.0 if fora else 1 - (1 - fino) * pow(maxf(0, sin(u * PI)), .7))
		vs.append(Vector3(-cos(a) * k, 0, sin(a) * k))
		us.append(Vector2(u, 0))
	for i in 28:
		for c in [[i, false], [i, true], [i + 1, true], [i, false], [i + 1, true], [i + 1, false]]:
			p.call(c[0], c[1])
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = vs
	a[Mesh.ARRAY_TEX_UV] = us
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	return m
