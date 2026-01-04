/* ===========================================================
   Agri Price Analytics - script.js (FINAL, ML-enabled)
   Expects model JSON files in: MODEL_BASE (see below)
   =========================================================== */

/* ------------------------
   Configuration / Globals
   ------------------------ */

// If your models are served from a nested folder relative to index.html,
// set MODEL_BASE accordingly. For your setup (option B) models live in:
// mainproject/MainProject/agrianalyticscode/models/
// When the browser serves index.html from mainproject/agrianalyticscode,
// the correct client path becomes './agrianalyticscode/models/'.
const MODEL_BASE = "./agrianalyticscode/models";


const API_URL = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070";
const API_KEY = "579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b";

const crops = [
  { key: "Tomato", emoji: "🍅" },
  { key: "Onion", emoji: "🧅" },
  { key: "Potato", emoji: "🥔" },
  { key: "Rice", emoji: "🌾" },
  { key: "Wheat", emoji: "🌾" },
  { key: "Maize", emoji: "🌽" },
  { key: "Ragi", emoji: "🌾" },
  { key: "Groundnut", emoji: "🥜" },
  { key: "Sugarcane", emoji: "🪵" },
  { key: "Pulses", emoji: "🫘" },
  { key: "Bajra", emoji: "🌾" },
  { key: "Jowar", emoji: "🌾" }
];

const districts = [
  "Bagalkote","Ballari","Belagavi","Bengaluru Rural","Bengaluru Urban","Bidar",
  "Chamarajanagar","Chikkaballapur","Chikkamagaluru","Chitradurga","Dakshina Kannada",
  "Davanagere","Dharwad","Gadag","Hassan","Haveri","Kalaburagi","Kodagu","Kolar",
  "Koppal","Mandya","Mysuru","Raichur","Ramanagara","Shivamogga","Tumakuru",
  "Udupi","Uttara Kannada","Vijayapura","Yadgir","Vijayanagara","Chikkodi"
];

const regions = {
  South: ["Bengaluru Urban","Bengaluru Rural","Mandya","Mysuru","Chamarajanagar","Ramanagara","Kolar","Chikkaballapur"],
  North: ["Belagavi","Bagalkote","Vijayapura","Dharwad","Gadag","Haveri","Koppal","Raichur","Ballari","Bidar","Kalaburagi","Yadgir","Vijayanagara","Chikkodi"],
  Coastal: ["Dakshina Kannada","Udupi","Uttara Kannada"],
  Malnad: ["Shivamogga","Kodagu","Chikkamagaluru","Hassan","Chitradurga","Davanagere"]
};

/* ------------------------
   DOM references
   ------------------------ */
const cropSelect = document.getElementById("cropSelect");
const mandiCropSelect = document.getElementById("mandiCropSelect");
const calcCrop = document.getElementById("calcCrop");
const predictCropSelect = document.getElementById("predictCropSelect");

const cropPreview = document.getElementById("cropPreview");
const mandiCropPreview = document.getElementById("mandiCropPreview");

const regionSelect = document.getElementById("regionSelect");
const districtSelect = document.getElementById("districtSelect");
const districtSearch = document.getElementById("districtSearch");

const priceChartCtx = document.getElementById("priceChart").getContext("2d");
const mandiChartCtx = document.getElementById("mandiChart").getContext("2d");

const downloadBtn = document.getElementById("downloadBtn");
const calcBtn = document.getElementById("calcBtn");
const calcResult = document.getElementById("calcResult");

const predictBtn = document.getElementById("predictBtn");
const predictionResult = document.getElementById("predictionResult");

const smsBox = document.getElementById("smsAlert");
const topPopup = document.getElementById("topPopupAlert");

const langSelect = document.getElementById("langSelect");

/* ------------------------
   UI state & charts
   ------------------------ */
let priceChart = null;
let mandiChart = null;
let currentLang = (langSelect && langSelect.value) ? langSelect.value : "en";

/* ------------------------
   Multilingual templates
   ------------------------ */
const T = {
  popupSell: {
    en: "🔔 {crop} prices increasing tomorrow — Best: {best} (₹{price}) — SELL!",
    kn: "🔔 ನಾಳೆ {crop} ಬೆಲೆ ಹೆಚ್ಚಾಗಲಿದೆ — ಅತ್ಯುತ್ತಮ: {best} (₹{price}) — ಮಾರಿರಿ!",
    hi: "🔔 कल {crop} के दाम बढ़ेंगे — सर्वश्रेष्ठ: {best} (₹{price}) — बेचें!"
  },
  popupWait: {
    en: "🔔 {crop} prices dropping tomorrow — Better to WAIT.",
    kn: "🔔 ನಾಳೆ {crop} ಬೆಲೆ ಇಳಿಯಬಹುದು — ಕಾಯುವುದು ಉತ್ತಮ.",
    hi: "🔔 कल {crop} के दाम गिरेंगे — इंतजार करना बेहतर है।"
  },
  popupStable: {
    en: "🔔 {crop} market stable tomorrow — Monitor before selling.",
    kn: "🔔 ನಾಳೆ {crop} ಮಾರುಕಟ್ಟೆ ಸ್ಥಿರ — ಗಮನಿಸಿ ನಂತರ ಮಾರಾಟ ಮಾಡಿ.",
    hi: "🔔 कल {crop} बाजार स्थिर रहेगा — बेचने से पहले निगरानी करें।"
  },
  smsSell: {
    en: "📩 Price Increase Alert\nBest place to sell {crop}: {best}\nPredicted Price: ₹{price}\nGood time to SELL!",
    kn: "📩 ಬೆಲೆ ಏರಿಕೆ ಸಂದೇಶ\n{crop} ಮಾರಲು ಉತ್ತಮ ಸ್ಥಳ: {best}\nಅಂದಾಜು ಬೆಲೆ: ₹{price}\nಮಾರಲು ಉತ್ತಮ ಸಮಯ!",
    hi: "📩 मूल्य वृद्धि अलर्ट\n{crop} बेचने के लिए सर्वश्रेष्ठ जिला: {best}\nअनुमानित कीमत: ₹{price}\nबेचने का अच्छा समय!"
  },
  smsWait: {
    en: "📩 Price Drop Alert\nPossible drop in {dist}.\nBetter to WAIT.",
    kn: "📩 ಬೆಲೆ ಇಳಿಕೆ ಸೂಚನೆ\n{dist} ನಲ್ಲಿ ಇಳಿಕೆ ಸಾಧ್ಯ.\nಕಾಯಿರಿ.",
    hi: "📩 मूल्य गिरावट अलर्ट\n{dist} में गिरावट संभव है।\nप्रतीक्षा करें।"
  },
  smsStable: {
    en: "📩 Stable Market\nNo major change expected.\nMonitor trends.",
    kn: "📩 ಸ್ಥಿರ ಮಾರುಕಟ್ಟೆ\nಯಾವುದೇ ಪ್ರಮುಖ ಬದಲಾವಣೆ ಇಲ್ಲ.\nಗಮನಿಸಿ.",
    hi: "📩 स्थिर बाजार\nकोई बड़ा बदलाव नहीं।\nनिगरानी रखें।"
  }
};

function tpl(templateObj, vars = {}) {
  const lang = currentLang || "en";
  let s = templateObj[lang] || templateObj.en;
  Object.keys(vars).forEach(k => {
    s = s.replaceAll(`{${k}}`, vars[k] === undefined ? "" : vars[k]);
  });
  return s;
}

/* ------------------------
   Populate UI selects
   ------------------------ */
function populateCrops() {
  crops.forEach(c => {
    const o = document.createElement("option");
    o.value = c.key;
    o.textContent = c.key;
    cropSelect.appendChild(o.cloneNode(true));
    mandiCropSelect.appendChild(o.cloneNode(true));
    calcCrop.appendChild(o.cloneNode(true));
    predictCropSelect.appendChild(o.cloneNode(true));
  });

  const defaultCrop = crops[0].key;
  cropSelect.value = defaultCrop;
  mandiCropSelect.value = defaultCrop;
  calcCrop.value = defaultCrop;
  predictCropSelect.value = defaultCrop;

  cropPreview.textContent = `${crops[0].emoji} ${crops[0].key}`;
  mandiCropPreview.textContent = `${crops[0].emoji} ${crops[0].key}`;
}

function populateDistricts(list = districts) {
  const prev = districtSelect.value;
  districtSelect.innerHTML = "";
  const allOpt = document.createElement("option");
  allOpt.value = "";
  allOpt.textContent = "All Districts";
  districtSelect.appendChild(allOpt);

  list.forEach(d => {
    const o = document.createElement("option");
    o.value = d;
    o.textContent = d;
    districtSelect.appendChild(o);
  });

  if ([...districtSelect.options].some(o => o.value === prev)) {
    districtSelect.value = prev;
  } else {
    districtSelect.value = "";
  }
}

/* ------------------------
   District filter helpers
   ------------------------ */
function filterDistrictsByText(text) {
  const t = (text || "").trim().toLowerCase();
  if (!t) {
    applyRegionFilter(regionSelect.value);
    return;
  }
  const filtered = districts.filter(d => d.toLowerCase().includes(t));
  populateDistricts(filtered);
}

function applyRegionFilter(regionKey) {
  if (!regionKey || regionKey === "All") {
    populateDistricts(districts);
    return;
  }
  const list = regions[regionKey] || [];
  populateDistricts(list);
}

/* ------------------------
   Fetch live data (API or fallback)
   ------------------------ */
async function fetchLiveData(crop, district = "") {
  try {
    let url = `${API_URL}?api-key=${API_KEY}&format=json&filters[state]=Karnataka&filters[commodity]=${encodeURIComponent(crop)}`;
    if (district) url += `&filters[district]=${encodeURIComponent(district)}`;
    url += "&limit=500";
    const res = await fetch(url);
    const j = await res.json();
    if (!j.records || j.records.length === 0) {
      return getSampleData(crop, district);
    }
    return j.records.map(r => ({
      arrival_date: r.arrival_date || r.trade_date || (r.date ? r.date.split("T")[0] : new Date().toISOString().split("T")[0]),
      modal_price: r.modal_price || r.min_price || r.price || "0",
      district: r.district || r.mandal || "Unknown",
      state: r.state || "Karnataka"
    }));
  } catch (err) {
    console.warn("API fetch failed, using sample data", err);
    return getSampleData(crop, district);
  }
}

/* ------------------------
   Fallback sample data generator
   ------------------------ */
function getSampleData(crop, district = "") {
  const today = new Date();
  const out = [];
  if (district) {
    for (let i=0;i<20;i++){
      const d = new Date(today);
      d.setDate(d.getDate()-i);
      out.push({
        arrival_date: d.toISOString().split("T")[0],
        modal_price: (1200 + Math.round(Math.random()*600)).toString(),
        district,
        state: "Karnataka"
      });
    }
    return out;
  }
  districts.forEach((dist, idx) => {
    for (let i=0;i<20;i++){
      const d = new Date(today);
      d.setDate(d.getDate()-i);
      out.push({
        arrival_date: d.toISOString().split("T")[0],
        modal_price: (900 + idx*15 + Math.round(Math.random()*500)).toString(),
        district: dist,
        state: "Karnataka"
      });
    }
  });
  return out;
}

/* ------------------------
   Charts (price trend + mandi comparison)
   ------------------------ */
async function updatePriceChart(crop, district="") {
  const data = await fetchLiveData(crop, district);
  if (!data || data.length === 0) {
    console.warn("No data for price chart");
    return;
  }
  const grouped = {};
  data.forEach(r => {
    grouped[r.arrival_date] = grouped[r.arrival_date] || [];
    grouped[r.arrival_date].push(+r.modal_price);
  });
  const labels = Object.keys(grouped).sort().slice(-30);
  const avg = labels.map(l => {
    const arr = grouped[l];
    return +(arr.reduce((a,b)=>a+b,0)/arr.length).toFixed(2);
  });

  if (priceChart) priceChart.destroy();
  priceChart = new Chart(priceChartCtx, {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: `${crop} Avg Price (₹/quintal) ${district? "– " + district : ""}`,
        data: avg,
        borderColor: "#2e8b57",
        backgroundColor: "rgba(46,139,87,0.08)",
        tension: 0.2,
        pointRadius: 3
      }]
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      scales: { y: { ticks: { callback: v => Number(v).toLocaleString() } } }
    }
  });
}

async function updateMandiChart(crop) {
  const data = await fetchLiveData(crop);
  if (!data || data.length === 0) {
    console.warn("No data for mandi chart");
    return;
  }
  const dates = Array.from(new Set(data.map(d=>d.arrival_date))).sort();
  const latest = dates.pop() || "";
  let averages = districts.map(d => {
    const rows = data.filter(r => r.district === d && r.arrival_date === latest);
    if (!rows.length) return 0;
    return +(rows.reduce((a,b)=>a + (+b.modal_price),0)/rows.length).toFixed(2);
  });

  // if all zeros fallback to any-date averages
  if (averages.every(v=>v===0)) {
    averages = districts.map(d => {
      const rows = data.filter(r => r.district === d).map(x => +x.modal_price);
      if (!rows.length) return 0;
      return +(rows.reduce((a,b)=>a+b,0)/rows.length).toFixed(2);
    });
  }

  if (mandiChart) mandiChart.destroy();
  mandiChart = new Chart(mandiChartCtx, {
    type: "bar",
    data: {
      labels: districts,
      datasets: [{
        label: `${crop} Prices (${latest || "Latest"})`,
        data: averages,
        backgroundColor: districts.map((_,i)=>`rgba(${40 + (i*7)%200}, ${120 + (i*3)%120}, ${160 + (i*5)%90}, 0.85)`)
      }]
    },
    options: { responsive:true, maintainAspectRatio:false }
  });
}

/* ------------------------
   CSV download
   ------------------------ */
async function downloadCSV() {
  const crop = cropSelect.value;
  const district = districtSelect.value;
  const data = await fetchLiveData(crop, district);

  let csv = "Date,District,State,Price\n";
  data.forEach(r => csv += `${r.arrival_date},${r.district},${r.state},${r.modal_price}\n`);

  const blob = new Blob([csv], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${crop}_${district || "AllDistricts"}_prices.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/* ------------------------
   Profit calc
   ------------------------ */
async function calculateRevenue() {
  const qty = +document.getElementById("quantity").value;
  if (!qty || qty <=0) {
    calcResult.textContent = "⚠️ Please enter valid quantity.";
    return;
  }
  const crop = calcCrop.value;
  const data = await fetchLiveData(crop);
  const prices = data.map(d => +d.modal_price).filter(v=>v>0);
  const avg = prices.length ? (prices.reduce((a,b)=>a+b,0)/prices.length) : 0;
  const revenue = (qty/100) * avg;
  calcResult.textContent = `💰 Expected Revenue for ${qty} kg of ${crop}: ₹${revenue.toFixed(2)} (avg ₹${avg.toFixed(2)}/quintal)`;
}

/* ------------------------
   ML-based prediction
   ------------------------ */
async function predictTomorrowPrices() {
  const crop = (predictCropSelect && predictCropSelect.value) ? predictCropSelect.value : crops[0].key;
  const today = new Date();
  const epoch = new Date("1970-01-01");
  const tomorrowDayNum = Math.floor((today - epoch)/86400000) + 1;

  let predictionText = `✨ Tomorrow Price Prediction for ${crop}\n\n`;
  let bestDistrict = "";
  let bestPrice = 0;

  const sellDistricts = [];
  const waitDistricts = [];
  const stableDistricts = [];

  for (const dist of districts) {
    const modelPath = `${MODEL_BASE}/${crop}_${dist.replace(/ /g,"_")}.json`;
    try {
      const res = await fetch(modelPath);
      if (!res.ok) {
        // missing model — skip
        continue;
      }
      const model = await res.json();
      // model has: coef(array), intercept (number)
      const coef = (Array.isArray(model.coef) && model.coef.length>0) ? +model.coef[0] : 0;
      const intercept = +model.intercept || 0;
      const predicted = coef * tomorrowDayNum + intercept;

      if (predicted > bestPrice) { bestPrice = predicted; bestDistrict = dist; }

      // Simple classification thresholds (tweakable)
      if (coef > 1.5) sellDistricts.push(dist);
      else if (coef < -1) waitDistricts.push(dist);
      else stableDistricts.push(dist);

      predictionText += `📍 ${dist}\n` +
                        `• Predicted Tomorrow: ₹${predicted.toFixed(2)}\n` +
                        `• Trend: ${coef >= 0 ? "⬆ Increasing" : "⬇ Decreasing"}\n` +
                        `• Advice: ${coef >= 0 ? "Good time to SELL" : "Better to WAIT"}\n\n`;

    } catch (err) {
      // network/json error — skip
      console.log("model load error for", dist, err);
      continue;
    }
  }

  predictionText += `----------------------------------\n`;
  predictionText += `🌟 BEST DISTRICT TO SELL TOMORROW: ${bestDistrict}\n`;
  predictionText += `Predicted Price: ₹${bestPrice.toFixed(2)}\n`;

  if (predictionResult) predictionResult.textContent = predictionText;

  // popup & SMS alert (multilingual)
  if (topPopup) {
    if (sellDistricts.length) {
      topPopup.className = "top-popup popup-sell";
      topPopup.textContent = tpl(T.popupSell, { crop, best: bestDistrict, price: bestPrice.toFixed(2) });
    } else if (waitDistricts.length) {
      topPopup.className = "top-popup popup-wait";
      topPopup.textContent = tpl(T.popupWait, { crop });
    } else {
      topPopup.className = "top-popup popup-stable";
      topPopup.textContent = tpl(T.popupStable, { crop });
    }
    topPopup.style.top = "0";
    setTimeout(()=> topPopup.style.top = "-80px", 5000);
  }

  if (smsBox) {
    if (sellDistricts.length) {
      smsBox.className = "sms-alert sms-sell";
      smsBox.textContent = tpl(T.smsSell, { crop, best: bestDistrict, price: bestPrice.toFixed(2) });
    } else if (waitDistricts.length) {
      smsBox.className = "sms-alert sms-wait";
      smsBox.textContent = tpl(T.smsWait, { dist: waitDistricts[0] || "" });
    } else {
      smsBox.className = "sms-alert sms-stable";
      smsBox.textContent = tpl(T.smsStable, {});
    }
    smsBox.style.display = "block";
  }
}

/* ------------------------
   Event wiring
   ------------------------ */
function wireEvents() {
  // language change
  if (langSelect) {
    langSelect.addEventListener("change", e => {
      currentLang = e.target.value;
    });
  }

  cropSelect.addEventListener("change", () => {
    const c = crops.find(x=>x.key===cropSelect.value);
    cropPreview.textContent = `${c.emoji} ${c.key}`;
    updatePriceChart(c.key, districtSelect.value);
  });

  mandiCropSelect.addEventListener("change", () => {
    const c = crops.find(x=>x.key===mandiCropSelect.value);
    mandiCropPreview.textContent = `${c.emoji} ${c.key}`;
    updateMandiChart(c.key);
  });

  calcCrop.addEventListener("change", ()=>{ /* nothing extra */ });

  regionSelect.addEventListener("change", () => {
    applyRegionFilter(regionSelect.value);
    updatePriceChart(cropSelect.value, districtSelect.value);
  });

  districtSearch.addEventListener("input", e => filterDistrictsByText(e.target.value));
  districtSelect.addEventListener("change", () => updatePriceChart(cropSelect.value, districtSelect.value));

  downloadBtn.addEventListener("click", downloadCSV);
  calcBtn.addEventListener("click", calculateRevenue);

  if (predictBtn) predictBtn.addEventListener("click", predictTomorrowPrices);
}

/* ------------------------
   Init
   ------------------------ */
async function init() {
  populateCrops();
  populateDistricts();
  wireEvents();

  // defaults
  const DEFAULT_CROP = "Tomato";
  try {
    cropSelect.value = DEFAULT_CROP;
    mandiCropSelect.value = DEFAULT_CROP;
    calcCrop.value = DEFAULT_CROP;
    predictCropSelect.value = DEFAULT_CROP;
  } catch(e){}

  // initial charts
  updatePriceChart(DEFAULT_CROP, "");
  updateMandiChart(DEFAULT_CROP);
}

init();
