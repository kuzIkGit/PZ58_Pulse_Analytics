const chart = document.querySelector("#chart");
const tableBody = document.querySelector("#tableBody");
const metric = document.querySelector("#metric");
const status = document.querySelector("#status");
const sum = document.querySelector("#sum");
const max = document.querySelector("#max");
const metricHeader = document.querySelector("#metricHeader");
let rows = [];
const NS = "http://www.w3.org/2000/svg";
function svgElement(tag, attributes = {}, text = "") {
  const el = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attributes))
    el.setAttribute(key, String(value));
  if (text !== "") el.textContent = text;
  return el;
}
function renderTable(key) {
  tableBody.replaceChildren();
  for (const item of rows) {
    const tr = document.createElement("tr");
    const name = document.createElement("td");
    name.textContent = item.month;
    const value = document.createElement("td");
    value.textContent = item[key];
    tr.append(name, value);
    tableBody.append(tr);
  }
}
function drawChart(key, peak, average) {
  chart.replaceChildren();
  if (!rows.length) return;
  const bottom = 318;
  const step = 760 / rows.length;
  const width = step * 0.6;
  const scale = 246 / (peak || 1);
  const axis = { x1: 20, x2: 780, y1: bottom, y2: bottom, stroke: "#94a3b8" };
  chart.append(svgElement("line", axis));
  rows.forEach((row, i) => {
    const x = 20 + step * (i + 0.5);
    const height = row[key] * scale;
    const y = bottom - height;
    const label = { x, "text-anchor": "middle", "font-size": 18 };
    chart.append(
      svgElement("rect", { x: x - width / 2, y, width, height, rx: 5,
        fill: key === "visits" ? "#4059ca" : "#087e76" }),
      svgElement("text", { ...label, y: y - 10 }, row[key]),
      svgElement("text", { ...label, y: bottom + 27 }, row.month)
    );
  });
  const y = bottom - average * scale;
  chart.append(
    svgElement("line", { ...axis, y1: y, y2: y, stroke: "#d45b18",
      "stroke-width": 2, "stroke-dasharray": "7 5" }),
    svgElement("text", { x: 20, y: 25, fill: "#a34110", "font-size": 18 },
      "Среднее: " + average.toLocaleString("ru-RU"))
  );
}
function updateDashboard() {
  const key = metric.value;
  const values = rows.map(row => row[key]);
  const total = values.reduce((a, b) => a + b, 0);
  const peak = Math.max(0, ...values);
  metricHeader.textContent = metric.selectedOptions[0].textContent;
  chart.setAttribute("aria-label", metricHeader.textContent + " по месяцам");
  sum.textContent = rows.length ? total : "—";
  max.textContent = rows.length ? peak : "—";
  drawChart(key, peak, total / (rows.length || 1));
  renderTable(key);
}
const reloadButton = document.querySelector("#reload");
async function loadMetrics() {
  reloadButton.disabled = true;
  status.textContent = "Получаем показатели…";
  status.classList.remove("error");
  try {
    const response = await fetch("/api/metrics");
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    if (!Array.isArray(data.items) || !data.items.every(row =>
      typeof row?.month === "string" && [row.visits, row.applications]
        .every(value => Number.isFinite(value) && value >= 0))) {
      throw new Error("Некорректные показатели");
    }
    rows = data.items;
    status.textContent = rows.length ? "Данные за " + data.period + " год загружены." : "Нет данных";
  } catch (error) {
    rows = [];
    status.textContent = "Ошибка: " + error.message;
    status.classList.add("error");
  } finally {
    reloadButton.disabled = false;
    updateDashboard();
  }
}
metric.addEventListener("change", updateDashboard);
reloadButton.addEventListener("click", loadMetrics);
loadMetrics();
