# 下载 PaddleOCR ONNX 模型到 public/models/
param(
  [string]$TargetDir = "$PSScriptRoot/../public/models"
)

$modelBase = "https://hf-mirror.com/SWHL/RapidOCR/resolve/main/PP-OCRv4"
# RapidOCR 仓库不含字典，从 PaddleOCR 官方获取
$dictUrl  = "https://cdn.jsdelivr.net/gh/PaddlePaddle/PaddleOCR@release/2.6/ppocr/utils/ppocr_keys_v1.txt"

$files = @(
  @{ Name = "ch_PP-OCRv4_det_infer.onnx"; Url = "$modelBase/ch_PP-OCRv4_det_infer.onnx" },
  @{ Name = "ch_PP-OCRv4_rec_infer.onnx"; Url = "$modelBase/ch_PP-OCRv4_rec_infer.onnx" },
  @{ Name = "ppocr_keys_v1.txt";          Url = $dictUrl }
)

if (!(Test-Path $TargetDir)) {
  New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null
}

foreach ($file in $files) {
  $output = Join-Path $TargetDir $file.Name
  if (Test-Path $output) {
    $size = [math]::Round((Get-Item $output).Length / 1KB, 1)
    Write-Host "已存在: $($file.Name) ($size KB)" -ForegroundColor Yellow
    continue
  }
  Write-Host "下载中: $($file.Name) ..." -ForegroundColor Green
  try {
    # curl 才能正确跟随 hf-mirror 的 308 重定向
    $cmd = "curl -L -o `"$output`" `"$($file.Url)`" --connect-timeout 30 --max-time 120 --silent --show-error"
    cmd /c $cmd
    if ($LASTEXITCODE -eq 0) {
      $size = [math]::Round((Get-Item $output).Length / 1KB, 1)
      Write-Host "完成: $($file.Name) ($size KB)" -ForegroundColor Green
    } else {
      Write-Host "下载失败: $($file.Name)" -ForegroundColor Red
    }
  } catch {
    Write-Host "下载失败: $($file.Name) - $_" -ForegroundColor Red
  }
}

Write-Host "`n模型下载完成" -ForegroundColor Cyan
