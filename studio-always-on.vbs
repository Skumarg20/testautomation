Set sh = CreateObject("WScript.Shell")
sh.Run "cmd /c """ & CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName) & "\studio-always-on.bat""", 0, False
