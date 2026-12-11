# Make PWA install icons from assets/icon.png.
# Run: powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/make-pwa-icons.ps1
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing

$src = Join-Path (Get-Location) 'assets/icon.png'
$out = Join-Path (Get-Location) 'public'

function Save-Png($bmp, $path) {
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Host "wrote $path"
}

$img = [System.Drawing.Image]::FromFile($src)

foreach ($pair in @(@(192, 'icon-192.png'), @(512, 'icon-512.png'))) {
  $size = $pair[0]
  $bmp = New-Object System.Drawing.Bitmap($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::FromArgb(21, 14, 32))
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.DrawImage($img, 0, 0, $size, $size)
  $g.Dispose()
  Save-Png $bmp (Join-Path $out $pair[1])
}

# Maskable: the art is scaled to 80% so it survives the circular crop.
$size = 512
$bmp = New-Object System.Drawing.Bitmap($size, $size)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::FromArgb(255, 90, 60))
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$inner = [int]($size * 0.8)
$off = [int](($size - $inner) / 2)
$g.DrawImage($img, $off, $off, $inner, $inner)
$g.Dispose()
Save-Png $bmp (Join-Path $out 'icon-maskable-512.png')

$img.Dispose()
