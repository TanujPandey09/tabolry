param(
  [string]$NarrationFile,
  [string]$AudioDir
)

Add-Type -AssemblyName System.Speech

$data = Get-Content -Raw -Encoding UTF8 -LiteralPath $NarrationFile | ConvertFrom-Json
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try { $synth.SelectVoice('Microsoft Zira Desktop') } catch { Write-Output "Zira unavailable, using default voice" }
$synth.Rate = -1
$synth.Volume = 100

foreach ($s in $data) {
  $out = Join-Path $AudioDir ($s.id + '.wav')
  $synth.SetOutputToWaveFile($out)
  $synth.Speak($s.text)
  $synth.SetOutputToNull()
  Write-Output ("tts: " + $s.id + ".wav")
}

$synth.Dispose()
