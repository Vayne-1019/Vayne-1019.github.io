/**
 * 預載專案資料夾中的既有會議紀錄 (1214會議記錄.txt)
 * 確保直接開啟 index.html (file://) 時即可立即瀏覽，無需架設後端伺服器。
 */
window.INITIAL_RAW_FILES = [
  {
    fileName: "1214會議記錄.txt",
    date: "2026-12-14",
    htmlContent: `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>正式會議紀錄</title>

<style>
body{
    font-family:"Microsoft JhengHei",sans-serif;
    background:#f5f7fa;
    color:#333;
    margin:0;
    padding:40px;
    line-height:1.8;
}
.container{
    max-width:1200px;
    margin:auto;
    background:#fff;
    padding:40px;
    border-radius:12px;
    box-shadow:0 4px 20px rgba(0,0,0,.08);
}
.header{
    border-bottom:3px solid #0F4C81;
    margin-bottom:30px;
    padding-bottom:15px;
}
.header h1{
    color:#0F4C81;
    margin:0;
}
.section{
    margin-bottom:35px;
}
.section h2{
    color:#0F4C81;
    border-left:5px solid #0F4C81;
    padding-left:10px;
    margin-bottom:15px;
}
table{
    width:100%;
    border-collapse:collapse;
    margin-top:15px;
}
th{
    background:#0F4C81;
    color:#fff;
}
th,td{
    border:1px solid #ddd;
    padding:12px;
    text-align:left;
}
ul{
    margin-top:5px;
}
.tag{
    display:inline-block;
    background:#E8F3FF;
    color:#0F4C81;
    padding:4px 10px;
    border-radius:15px;
    font-size:14px;
}
.note{
    background:#FFF8E7;
    border-left:5px solid #FFB000;
    padding:12px;
    margin-top:10px;
}
</style>
</head>

<body>

<div class="container">

<div class="header">
<h1>正式會議紀錄</h1>
<p>新進人員教育訓練暨公司事業體、系統工具與專案工作說明會</p>
</div>

<div class="section">
<h2>一、會議主題</h2>
<p>
新進人員教育訓練暨公司事業體、系統工具與專案工作說明。
</p>
</div>

<div class="section">
<h2>二、會議重點摘要</h2>

<h3>公司營運方向</h3>
<ul>
<li>以 AI功能局、童年漾診所 為主要核心事業體。</li>
<li>規劃上市上櫃及海外市場拓展。</li>
<li>未來將導入美國資金並布局美國、日本市場。</li>
</ul>

<h3>組織與工作模式</h3>
<ul>
<li>新進同仁工作配置：70%專案工作、30%特助工作。</li>
<li>採線上協作模式，搭配 AI 工具提升工作效率。</li>
<li>鼓勵所有流程優先導入 AI 化。</li>
</ul>

<h3>AI功能局專案</h3>
<ul>
<li>校園AI檢測推廣。</li>
<li>教育局與學校合作。</li>
<li>提供AI分析報告並導流至相關醫療資源。</li>
</ul>

<h3>童年漾診所</h3>
<ul>
<li>台北、台中營運中。</li>
<li>新竹院區建置中。</li>
<li>提供兒童成長及AI高度分析服務。</li>
</ul>

</div>

<div class="section">
<h2>三、主管交辦事項</h2>

<ul>
<li>12月底前完成所有學校公文寄送。</li>
<li>完成邀請函及教師窗口聯繫。</li>
<li>完成學校拜訪排程安排。</li>
<li>完成新竹診所建置。</li>
<li>提出新客開發與舊客維護方案。</li>
<li>完成 AI功能局及童年漾網站檢視與改善建議。</li>
<li>熟悉公司系統及AI工具。</li>
</ul>

</div>

<div class="section">
<h2>四、各部門工作進度</h2>

<table>
<thead>
<tr>
<th>部門</th>
<th>目前進度</th>
</tr>
</thead>

<tbody>
<tr>
<td>AI功能局</td>
<td>持續進行教育局、公文、學校合作及活動安排。</td>
</tr>

<tr>
<td>童年漾診所</td>
<td>台北、台中營運中，新竹診所籌備中。</td>
</tr>

<tr>
<td>資訊與行政</td>
<td>EIP系統、LINE OA、AI工具已導入使用。</td>
</tr>
</tbody>
</table>

</div>

<div class="section">
<h2>五、決議事項</h2>

<ul>
<li>官方LINE為主要客戶溝通管道。</li>
<li>醫療專業問題統一由醫師回覆。</li>
<li>流程與行政作業優先AI化。</li>
<li>系統問題統一由 Sandy 協助處理。</li>
</ul>

</div>

<div class="section">
<h2>六、後續待辦事項</h2>

<table>
<thead>
<tr>
<th>項目</th>
<th>狀態</th>
</tr>
</thead>

<tbody>
<tr>
<td>學校公文寄送</td>
<td>進行中</td>
</tr>

<tr>
<td>教師聯繫與拜訪安排</td>
<td>進行中</td>
</tr>

<tr>
<td>新竹診所建置</td>
<td>進行中</td>
</tr>

<tr>
<td>網站優化建議</td>
<td>待執行</td>
</tr>

<tr>
<td>系統權限設定</td>
<td>待執行</td>
</tr>
</tbody>
</table>

</div>

<div class="section">
<h2>七、負責人及預計完成日期</h2>

<table>
<thead>
<tr>
<th>項目</th>
<th>負責人</th>
<th>預計完成日期</th>
</tr>
</thead>

<tbody>

<tr>
<td>全校公文寄送</td>
<td>AI功能局團隊</td>
<td>12月底前</td>
</tr>

<tr>
<td>教師聯繫與拜訪安排</td>
<td>AI功能局團隊</td>
<td>12月底前</td>
</tr>

<tr>
<td>新竹診所建置</td>
<td>童年漾團隊</td>
<td>12月底前</td>
</tr>

<tr>
<td>網站優化建議</td>
<td>全體同仁</td>
<td>待確認</td>
</tr>

</tbody>
</table>

<div class="note">
<strong>待確認事項：</strong><br>
第三事業體名稱、部分專案負責人姓名、新竹診所正式開幕日期、
教育局合作細節及年度獎金制度等內容，後續由主管確認。
</div>

</div>

</div>

</body>
</html>`
  }
];
