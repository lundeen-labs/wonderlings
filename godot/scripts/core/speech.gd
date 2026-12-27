class_name Speech
extends RefCounted
## Reads a line aloud with the device's own voice where Godot has one (DisplayServer text-to-speech, on when the
## project setting audio/general/text_to_speech is on and a voice exists); silent otherwise. Used for the K-1
## thinking line (pre-readers hear everything, web rules THINK_READ_ALOUD). The web build plays recorded voices.

## Whether a line can be read here.
static func available() -> bool:
	return bool(ProjectSettings.get_setting("audio/general/text_to_speech", false)) and not DisplayServer.tts_get_voices().is_empty()


## Read a line, replacing any line still being read; false when the device has no voice.
static func say(text: String) -> bool:
	if text == "" or not available():
		return false
	DisplayServer.tts_stop()
	DisplayServer.tts_speak(text, DisplayServer.tts_get_voices()[0].id, 50, 1.0, 0.9)
	return true
