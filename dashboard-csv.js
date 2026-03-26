function toNumber(value) {
  if (value === null || value === undefined) return 0;

  const cleaned = String(value)
    .replace(/S\/?/g, "")
    .replace(/\s/g, "")
    .replace(/\./g, "")
    .replace(/,/g, ".")
    .trim();

  return Number(cleaned) || 0;
}

function groupSum(rows, key, valueKey) {
  const map = {};
  rows.forEach(row => {
    const k = row[key] || "Sin dato";
    map[k] = (map[k] || 0) + toNumber(row[valueKey]);
  });
  return map;
}

function groupCount(rows, key) {
  const map = {};
  rows.forEach(row => {
    const k = row[key] || "Sin dato";
    map[k] = (map[k] || 0) + 1;
  });
  return map;
}

function topEntries(obj, limit = 10) {
  return Object.entries(obj)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

function renderKPI(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function formatMoney(n) {
  return "S/ " + n.toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

let chartRegionInstance = null;
let chartSituacionInstance = null;

function createBarChart(canvasId, labels, data, label) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  if (chartRegionInstance) {
    chartRegionInstance.destroy();
  }

  chartRegionInstance = new Chart(canvas, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label,
        data
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

function createDoughnutChart(canvasId, labels, data, label) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  if (chartSituacionInstance) {
    chartSituacionInstance.destroy();
  }

  chartSituacionInstance = new Chart(canvas, {
    type: "doughnut",
    data: {
      labels,
      datasets: [{
        label,
        data
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

function renderTable(rows) {
  const tbody = document.getElementById("tabla-reembolsos-body");
  if (!tbody) return;

  tbody.innerHTML = rows.slice(0, 50).map(r => `
    <tr>
      <td>${r["Periodo"] || ""}</td>
      <td>${r["Región"] || ""}</td>
      <td>${r["Sede"] || ""}</td>
      <td>${r["Tipo de Atención"] || ""}</td>
      <td>${r["Medio de Solicitud"] || ""}</td>
      <td>${r["Solicitante"] || ""}</td>
      <td>${r["Situación"] || ""}</td>
      <td>${r["Número de Asegurados"] || ""}</td>
      <td>${r["Solicitudes de reembolso"] || ""}</td>
      <td>${r["Monto pagado"] || ""}</td>
    </tr>
  `).join("");
}

Papa.parse("data/Dataset_Reembolsos_Atendidos_20251130.csv", {
  download: true,
  header: true,
  delimiter: ";",
  skipEmptyLines: true,
  complete: function(results) {
    const rows = results.data;

    const totalMonto = rows.reduce((acc, r) => acc + toNumber(r["Monto pagado"]), 0);
    const totalSolicitudes = rows.reduce((acc, r) => acc + toNumber(r["Solicitudes de reembolso"]), 0);
    const totalAsegurados = rows.reduce((acc, r) => acc + toNumber(r["Número de Asegurados"]), 0);
    const promedio = totalSolicitudes ? totalMonto / totalSolicitudes : 0;

    renderKPI("kpi-total-monto", formatMoney(totalMonto));
    renderKPI("kpi-total-solicitudes", totalSolicitudes.toLocaleString("es-PE"));
    renderKPI("kpi-total-asegurados", totalAsegurados.toLocaleString("es-PE"));
    renderKPI("kpi-promedio", formatMoney(promedio));

    const montoPorRegion = topEntries(groupSum(rows, "Región", "Monto pagado"), 10);
    createBarChart(
      "chart-region",
      montoPorRegion.map(x => x[0]),
      montoPorRegion.map(x => x[1]),
      "Monto pagado por región"
    );

    const solicitudesPorSituacion = topEntries(groupCount(rows, "Situación"), 10);
    createDoughnutChart(
      "chart-situacion",
      solicitudesPorSituacion.map(x => x[0]),
      solicitudesPorSituacion.map(x => x[1]),
      "Solicitudes por situación"
    );

    renderTable(rows);
    console.log("CSV cargado correctamente:", rows);
  },
  error: function(err) {
    console.error("Error leyendo CSV:", err);
    alert("No se pudo leer el archivo CSV. Verifica la ruta data/");
  }
});