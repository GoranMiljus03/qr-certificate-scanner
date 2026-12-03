# AIMCS QR - mali lokalni web server (samo za testiranje/demo; nije potreban za rad ekstenzije).
# Pokretanje:  powershell -ExecutionPolicy Bypass -File alati\server.ps1
# Zatim u Chrome-u:  http://localhost:8765/demo/demo-aimcs-klanje.html
#                    http://localhost:8765/tests/testovi.html
# Server slusa SAMO na localhost-u (nije dostupan sa drugih racunara). Zaustavljanje: Ctrl+C.
param([int]$Port = 8765)

$koren = Split-Path -Parent $PSScriptRoot
$tipovi = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'; '.png' = 'image/png'; '.svg' = 'image/svg+xml'; '.txt' = 'text/plain; charset=utf-8'
  '.md' = 'text/plain; charset=utf-8'; '.ico' = 'image/x-icon'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try {
  $listener.Start()
} catch {
  Write-Host "Port $Port je vec zauzet - demo server verovatno vec radi (drugi crni prozor)."
  Write-Host "Demo: http://localhost:$Port/demo/demo-aimcs-klanje.html"
  Start-Sleep -Seconds 4
  exit 0
}
Write-Host "AIMCS QR server radi: http://localhost:$Port/  (koren: $koren)  - Ctrl+C za kraj"

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $odgovor = $ctx.Response
    # Greska u jednom zahtevu (npr. browser prekine vezu) ne sme da ugasi server.
    try {
      $putanja = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
      if ($putanja -eq '') { $putanja = 'demo/demo-aimcs-klanje.html' }
      $fajl = [System.IO.Path]::GetFullPath((Join-Path $koren $putanja))
      if ([System.IO.Path]::GetExtension($fajl).ToLower() -eq '.php') {
        # Ovaj server ne izvrsava PHP (za to je XAMPP/Apache) - izvorni kod se ne salje.
        $odgovor.StatusCode = 403
      } elseif ($fajl.StartsWith($koren, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path $fajl -PathType Leaf)) {
        $bajtovi = [System.IO.File]::ReadAllBytes($fajl)
        $ext = [System.IO.Path]::GetExtension($fajl).ToLower()
        $odgovor.ContentType = $(if ($tipovi.ContainsKey($ext)) { $tipovi[$ext] } else { 'application/octet-stream' })
        $odgovor.Headers.Add('Cache-Control', 'no-store')
        $odgovor.ContentLength64 = $bajtovi.Length
        # HEAD zahtev: samo zaglavlja, bez sadrzaja (inace HttpListener baca gresku)
        if ($ctx.Request.HttpMethod -ne 'HEAD') { $odgovor.OutputStream.Write($bajtovi, 0, $bajtovi.Length) }
      } else {
        $odgovor.StatusCode = 404
      }
    } catch {
      Write-Host "Greska pri zahtevu $($ctx.Request.Url): $($_.Exception.Message)"
    } finally {
      try { $odgovor.Close() } catch { }
    }
  }
} finally {
  $listener.Stop()
}
