shader_type spatial;
// Rastro da espada: só aparece o trecho entre ini e fim
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;
uniform vec4 cor : source_color = vec4(1.0);
uniform float ini = 0.0;
uniform float fim = 1.0;
uniform float opaco = 1.0;

void fragment() {
	if (UV.x < ini || UV.x > fim) {
		discard;
	}
	ALBEDO = cor.rgb;
	ALPHA = opaco;
}
