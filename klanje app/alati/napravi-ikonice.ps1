# AIMCS QR - pravi ikonice ekstenzije (extension/icons/ikona16/48/128.png).
# Pokretanje: powershell -ExecutionPolicy Bypass -File alati\napravi-ikonice.ps1
Add-Type -AssemblyName System.Drawing
$koren = Split-Path -Parent $PSScriptRoot
$izlaz = Join-Path $koren 'extension\icons'
New-Item -ItemType Directory -Force $izlaz | Out-Null

# 7x7 QR-olik motiv (1 = tamno polje)
$motiv = @(
  '1110111',
  '1010100',
  '1110101',
  '0001010',
  '1110011',
  '1010110',
  '1110101'
)

foreach ($vel in 16, 48, 128) {
  $bmp = New-Object System.Drawing.Bitmap $vel, $vel
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::Transparent)
  $zelena = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(46, 125, 50))
  $bela = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
  $r = [Math]::Max(2, [int]($vel * 0.18))
  $put = New-Object System.Drawing.Drawing2D.GraphicsPath
  $put.AddArc(0, 0, 2 * $r, 2 * $r, 180, 90)
  $put.AddArc($vel - 2 * $r - 1, 0, 2 * $r, 2 * $r, 270, 90)
  $put.AddArc($vel - 2 * $r - 1, $vel - 2 * $r - 1, 2 * $r, 2 * $r, 0, 90)
  $put.AddArc(0, $vel - 2 * $r - 1, 2 * $r, 2 * $r, 90, 90)
  $put.CloseFigure()
  $g.FillPath($zelena, $put)
  $g.SmoothingMode = 'None'
  $margina = [Math]::Max(2, [int]($vel * 0.16))
  $celija = ($vel - 2 * $margina) / 7.0
  for ($y = 0; $y -lt 7; $y++) {
    for ($x = 0; $x -lt 7; $x++) {
      if ($motiv[$y][$x] -eq '1') {
        $g.FillRectangle($bela, [float]($margina + $x * $celija), [float]($margina + $y * $celija), [float][Math]::Ceiling($celija), [float][Math]::Ceiling($celija))
      }
    }
  }
  $g.Dispose()
  $bmp.Save((Join-Path $izlaz "ikona$vel.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Host "napravljena ikona$vel.png"
}
