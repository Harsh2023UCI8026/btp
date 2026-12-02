param(
    [string]$OutputPath = (Join-Path (Resolve-Path (Join-Path $PSScriptRoot "..\..")) ".codex-build\zerogpu-space")
)

$ErrorActionPreference = "Stop"
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$sourceSpace = Join-Path $PSScriptRoot "space"
$destination = [System.IO.Path]::GetFullPath($OutputPath)

$rootPrefix = $projectRoot.TrimEnd([char[]]@('\', '/')) + [System.IO.Path]::DirectorySeparatorChar
if (-not $destination.Equals($projectRoot, [System.StringComparison]::OrdinalIgnoreCase) -and
    -not $destination.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "OutputPath must stay inside the project folder: $projectRoot"
}
if (Test-Path -LiteralPath $destination) {
    throw "OutputPath already exists. Remove that generated folder or choose another path: $destination"
}

$destinationParent = Split-Path -Parent $destination
New-Item -ItemType Directory -Path $destinationParent -Force | Out-Null
New-Item -ItemType Directory -Path $destination | Out-Null
New-Item -ItemType Directory -Path (Join-Path $destination "backend") | Out-Null
Copy-Item -LiteralPath (Join-Path $sourceSpace "app.py") -Destination $destination
Copy-Item -LiteralPath (Join-Path $sourceSpace "README.md") -Destination $destination
Copy-Item -LiteralPath (Join-Path $sourceSpace "requirements.txt") -Destination $destination
Copy-Item -LiteralPath (Join-Path $projectRoot "backend\__init__.py") -Destination (Join-Path $destination "backend\__init__.py")
Copy-Item -LiteralPath (Join-Path $projectRoot "backend\inference.py") -Destination (Join-Path $destination "backend\inference.py")

Write-Output "Prepared minimal Gradio Space bundle at: $destination"
Write-Output "It does not contain the checkpoint, dataset, labels, notebooks, or local results."
