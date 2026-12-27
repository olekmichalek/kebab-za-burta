$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
[IO.Directory]::SetCurrentDirectory($root)
$cs = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path -LiteralPath $cs)) { $cs = Join-Path $env:SystemRoot 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
function Read-Utf8File([string]$name) {
    $filePath=Join-Path $root $name
    if(Test-Path -LiteralPath $filePath){return [IO.File]::ReadAllText($filePath,[Text.Encoding]::UTF8)}
    return ''
}
$index = (Read-Utf8File 'index.html').Replace('/*STYLE*/',(Read-Utf8File 'style.css')).Replace('/*PAINT*/',(Read-Utf8File 'paint.js')).Replace('/*SCENES*/',(Read-Utf8File 'scenes.js')).Replace('/*CLIENT*/',(Read-Utf8File 'client.js'))
$homePath = Join-Path $root 'home.html'
[IO.File]::WriteAllText($homePath,$index,[Text.UTF8Encoding]::new($false))
$icon=@()
$iconPath = Join-Path $root 'duck.ico'
if(Test-Path -LiteralPath $iconPath){$icon=@("/win32icon:$iconPath")}
$outExe = Join-Path $root 'KebabZaBurta.exe'
$portPng = Join-Path $root 'port.png'
& $cs /nologo /target:winexe /codepage:65001 /optimize+ "/out:$outExe" "/resource:$homePath,home" "/resource:$portPng,port" /reference:System.Web.Extensions.dll /reference:System.Windows.Forms.dll /reference:System.Drawing.dll @icon (Join-Path $root 'Server.cs') (Join-Path $root 'Game.cs') (Join-Path $root 'Deck.cs') (Join-Path $root 'Voyage.cs') (Join-Path $root 'Desktop.cs')
if($LASTEXITCODE -ne 0){throw 'Build failed'}
Write-Output 'OK - KebabZaBurta.exe'
