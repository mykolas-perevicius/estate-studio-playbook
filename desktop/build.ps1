[CmdletBinding()]
param([string]$IconPath)
$ErrorActionPreference='Stop'
$repo=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$dist=Join-Path $repo 'dist'
$bin=Join-Path $dist 'win-x64'
$web=Join-Path $bin 'www'
$version='1.0.3967.48'
$package=Join-Path $dist "microsoft.web.webview2.$version.nupkg"
$checksum='50aQQCAY6Y78fcULLIsli750tq+VdLrJsdq7leYk5Zbbbi510kCjLBAG9EoZyEBAa7tlKpqnJ+5F7yuJXn3pfg=='
if(!(Test-Path -LiteralPath (Join-Path $dist 'index.html'))){throw 'Run npm run build first.'}
[void][IO.Directory]::CreateDirectory($web)
if(!(Test-Path -LiteralPath $package)){
    Invoke-WebRequest -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $package -UseBasicParsing
}
$hash=[Security.Cryptography.SHA512]::Create()
try{$actual=[Convert]::ToBase64String($hash.ComputeHash([IO.File]::ReadAllBytes($package)))}finally{$hash.Dispose()}
if($actual -cne $checksum){throw 'The downloaded package differs from the pinned package.'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::OpenRead($package)
$parts=@('lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','runtimes/win-x64/native/WebView2Loader.dll')
try{
    foreach($part in $parts){
        $entry=$zip.GetEntry($part)
        if(!$entry){throw "Missing SDK component $part"}
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,(Join-Path $bin $entry.Name),$true)
    }
    foreach($doc in @('LICENSE.txt','NOTICE.txt','THIRD-PARTY-NOTICES.txt')){
        $entry=$zip.GetEntry($doc)
        if($entry){[IO.Compression.ZipFileExtensions]::ExtractToFile($entry,(Join-Path $bin ('WebView2-'+$doc)),$true)}
    }
}finally{$zip.Dispose()}
Copy-Item -LiteralPath (Join-Path $dist 'index.html') -Destination $web -Force
Copy-Item -LiteralPath (Join-Path $repo 'LICENSE'),(Join-Path $dist 'THIRD-PARTY.txt') -Destination $bin -Force
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$core=Join-Path $bin 'Microsoft.Web.WebView2.Core.dll'
$forms=Join-Path $bin 'Microsoft.Web.WebView2.WinForms.dll'
$exe=Join-Path $bin 'Estate Studio.exe'
$options=@('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001','/r:System.dll','/r:System.Core.dll','/r:System.Drawing.dll','/r:System.Windows.Forms.dll',"/r:$core","/r:$forms","/out:$exe")
if($IconPath){$options+="/win32icon:$IconPath"}
& $compiler @options (Join-Path $PSScriptRoot 'Host.cs')
if($LASTEXITCODE){throw 'Desktop build failed.'}
Get-Item -LiteralPath $exe|Select-Object FullName,Length
