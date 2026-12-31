param(
    [Parameter(Mandatory=$true)]
    [string[]]$Keywords,
    [int]$MinStock = 5,
    [int]$Limit = 10
)

$csvPath = "e:\Antigravity\Chuyện phía sau\DANH_MUC_SACH_TON_KHO_ALPHABOOKS.csv"
if (-not (Test-Path $csvPath)) {
    Write-Error "Khong tim thay file: $csvPath"
    exit 1
}

function Remove-Diacritics([string]$text) {
    if ([string]::IsNullOrWhiteSpace($text)) { return "" }
    $text = $text.Replace("đ", "d").Replace("Đ", "D")
    $norm = $text.Normalize([System.Text.NormalizationForm]::FormD)
    $sb = New-Object System.Text.StringBuilder
    foreach ($ch in $norm.ToCharArray()) {
        if ([System.Globalization.CharUnicodeInfo]::GetUnicodeCategory($ch) -ne [System.Globalization.UnicodeCategory]::NonSpacingMark) {
            [void]$sb.Append($ch)
        }
    }
    return $sb.ToString().Normalize([System.Text.NormalizationForm]::FormC).ToLower()
}

$normKeywords = $Keywords | ForEach-Object { $_ -split ',' } | ForEach-Object { Remove-Diacritics ($_.Trim()) } | Where-Object { $_ -ne "" }
$rows = Import-Csv -Path $csvPath

$results = foreach ($r in $rows) {
    $qty = 0; [void][int]::TryParse($r.TonKho, [ref]$qty)
    if ($qty -lt $MinStock) { continue }
    $normTitle = Remove-Diacritics $r.TenSach
    $score = 0
    foreach ($kw in $normKeywords) {
        if ($normTitle -match [regex]::Escape($kw)) { $score += 1 }
    }
    if ($score -gt 0) {
        $hasLink = if ([string]::IsNullOrWhiteSpace($r.LinkAlphaBooks)) { 0 } else { 1 }
        [PSCustomObject]@{
            Score = $score
            HasLink = $hasLink
            TonKho = $qty
            GiaBan = $r.GiaBan
            TenSach = $r.TenSach
            LinkAlphaBooks = $r.LinkAlphaBooks
        }
    }
}

$results | Sort-Object -Property @{Expression="Score";Descending=$true}, @{Expression="HasLink";Descending=$true}, @{Expression="TonKho";Descending=$true} |
    Select-Object -First $Limit | ForEach-Object {
        Write-Output ("[{0} cuon | {1}d] {2} | {3}" -f $_.TonKho, $_.GiaBan, $_.TenSach, $(if ($_.LinkAlphaBooks) { $_.LinkAlphaBooks } else { "(chua co link sitemap)" }))
    }
