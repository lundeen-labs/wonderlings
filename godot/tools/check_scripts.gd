extends SceneTree
## Compiles every script of the game. The import and the tests both pass when a script that no test loads is
## broken, so this looks at all of them:
##   godot --headless --path godot -s res://tools/check_scripts.gd     (verify.sh runs it)
## Godot prints each mistake with its file and line; this counts the files and sets the exit code.

const FOLDERS := ["res://scripts", "res://test", "res://tools"]


func _initialize() -> void:
	var broken: Array[String] = []
	var checked := 0
	for folder: String in FOLDERS:
		for path in _scripts_in(folder):
			checked += 1
			var script := load(path) as GDScript
			if script == null or not script.can_instantiate():
				broken.append(path)
	for path in broken:
		printerr("check_scripts: does not compile: %s" % path)
	print("check_scripts: %d of %d scripts compile" % [checked - broken.size(), checked])
	quit(1 if not broken.is_empty() else 0)


func _scripts_in(folder: String) -> Array[String]:
	var found: Array[String] = []
	for file in DirAccess.get_files_at(folder):
		if file.ends_with(".gd"):
			found.append(folder.path_join(file))
	for inner in DirAccess.get_directories_at(folder):
		found.append_array(_scripts_in(folder.path_join(inner)))
	return found
