$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
[IO.Directory]::SetCurrentDirectory($root)
& (Join-Path $root 'build.ps1')
$cs = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path -LiteralPath $cs)) { $cs = Join-Path $env:SystemRoot 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
$homePath = Join-Path $root 'home.html'
$portPng = Join-Path $root 'port.png'
$iconPath = Join-Path $root 'duck.ico'
foreach ($suite in @('Tests','LauncherTests')){
    $outExe = Join-Path $root "$suite.exe"
    & $cs /nologo /target:exe "/main:ZaBurta.$suite" /codepage:65001 /optimize+ "/out:$outExe" "/resource:$homePath,home" "/resource:$portPng,port" "/win32icon:$iconPath" /reference:System.Drawing.dll /reference:System.Windows.Forms.dll /reference:System.Web.Extensions.dll (Join-Path $root "$suite.cs") (Join-Path $root 'Desktop.cs') (Join-Path $root 'Server.cs') (Join-Path $root 'Game.cs') (Join-Path $root 'Deck.cs') (Join-Path $root 'Voyage.cs')
    if($LASTEXITCODE -ne 0){throw 'Compilation failed'}
    if ($suite -eq 'LauncherTests') { [IO.Directory]::CreateDirectory((Join-Path $root 'work')) | Out-Null }
    & $outExe
    if($LASTEXITCODE -ne 0){throw 'Test failed'}
}
