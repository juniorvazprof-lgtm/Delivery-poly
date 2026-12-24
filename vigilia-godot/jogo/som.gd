class_name Som
extends Node
## Toca os sons da pasta sons/. O fundo toca em laço.

var ligado := true
var _vozes: Array[AudioStreamPlayer] = []
var _fundo := AudioStreamPlayer.new()
var _sons := {}
var _ult := {}
var _i := 0

const NOMES := ["acerta", "blinda", "brilho", "candeia", "chefe", "clarao", "contra", "critico", "esquiva", "estoura", "ferido", "final", "flecha", "gira", "golpe", "impacto",
	"investida", "isso", "lendario", "morre", "morreu", "nega", "nivel", "pancada", "pega", "perfeita", "pocao", "portal", "prepara", "quebra", "salto", "ui"]


func _ready() -> void:
	for n in NOMES:
		_sons[n] = load("res://sons/%s.wav" % n)
	for k in 14:
		var v := AudioStreamPlayer.new()
		add_child(v)
		_vozes.append(v)
	var s: AudioStreamWAV = load("res://sons/ambiente.wav")
	s.loop_mode = AudioStreamWAV.LOOP_FORWARD
	s.loop_end = int(s.get_length() * s.mix_rate)
	_fundo.stream = s
	_fundo.volume_db = -6
	add_child(_fundo)


## O navegador só deixa tocar depois do primeiro toque
func liga() -> void:
	if ligado and not _fundo.playing:
		_fundo.play()


func muda(v: bool) -> void:
	ligado = v
	AudioServer.set_bus_mute(0, not v)
	if v:
		liga()


func fx(n: String) -> void:
	var t := Time.get_ticks_msec()
	if not ligado or not _sons.has(n) or t - _ult.get(n, -99) < 45:
		return
	_ult[n] = t
	_i = (_i + 1) % _vozes.size()
	_vozes[_i].stream = _sons[n]
	_vozes[_i].play()
