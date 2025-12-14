let fromCurrency = "RUB";
let toCurrency = "USD";
let rates = {};
let lastChanged = "input";
let isOnline = true;
const apiKey = "4f4a893f57-c901daa5b6-t79cww";

const inputAmount = document.querySelector(".input-currency");
const outputAmount = document.querySelector(".output-currency");
const fromButtons = document.querySelectorAll(".converter .box:first-child .tabs button");
const toButtons = document.querySelectorAll(".converter .box:last-child .tabs button");
const rateLeft = document.querySelector(".rate-left");
const rateRight = document.querySelector(".rate-right");
const offlineMessage = document.querySelector(".offline-message");

const formatNumber = n => n === null || !isFinite(n) ? "" : n.toFixed(5).replace(/\.?0+$/, "");
const parseNumber = v => (v === "" || v === ".") ? null : parseFloat(v);
const sanitizeInput = v => {
  v = v.replace(/[^0-9.,]/g, "");
  v = v.replace(/,/g, ".");
  const parts = v.split(".");
  if (parts.length > 2) v = parts[0] + "." + parts.slice(1).join("");
  if (parts[1]) v = parts[0] + "." + parts[1].slice(0, 5);
  if (v === ".") v = "0.";
  return v;
};

const updateButtons = () => {
  fromButtons.forEach(b => b.classList.toggle("active", b.dataset.currency === fromCurrency));
  toButtons.forEach(b => b.classList.toggle("active", b.dataset.currency === toCurrency));
};

const getRate = (from, to) => {
  if (from === to) return 1;
  if (!rates[from] || !rates[to]) return null;
  return rates[to] / rates[from];
};

const convert = () => {
  const inVal = parseNumber(inputAmount.value.trim());
  const outVal = parseNumber(outputAmount.value.trim());

  if (!isOnline) {
    if (fromCurrency === toCurrency) {
      if (lastChanged === "input") outputAmount.value = inVal === null ? "" : formatNumber(inVal);
      else inputAmount.value = outVal === null ? "" : formatNumber(outVal);
      rateLeft.textContent = `1 ${fromCurrency} = 1 ${toCurrency}`;
      rateRight.textContent = `1 ${toCurrency} = 1 ${fromCurrency}`;
    } else {
      if (lastChanged === "input") outputAmount.value = "";
      else inputAmount.value = "";
      rateLeft.textContent = "";
      rateRight.textContent = "";
    }
    return;
  }

  const rate = getRate(fromCurrency, toCurrency);
  if (rate === null) return;

  if (lastChanged === "input") {
    outputAmount.value = inVal === null ? "" : formatNumber(inVal * rate);
  } else {
    inputAmount.value = outVal === null ? "" : formatNumber(outVal / rate);
  }

  rateLeft.textContent = `1 ${fromCurrency} = ${formatNumber(rate)} ${toCurrency}`;
  rateRight.textContent = `1 ${toCurrency} = ${formatNumber(1 / rate)} ${fromCurrency}`;
};

const getRates = async () => {
  if (!navigator.onLine) {
    isOnline = false;
    offlineMessage.style.display = "block";
    convert();
    return;
  }

  try {
    const currencies = ["USD","RUB","EUR","GBP"];
    const toParam = currencies.join(",");
    const r = await fetch(`https://api.fastforex.io/fetch-multi?from=${fromCurrency}&to=${toParam}`, {
      headers: { "Authorization": `Bearer ${apiKey}` }
    });
    if (!r.ok) throw new Error();
    const d = await r.json();
    if (!d.results) throw new Error();
    rates = {};
    rates[fromCurrency] = 1;
    for (const [cur, val] of Object.entries(d.results)) rates[cur] = val;
    isOnline = true;
    offlineMessage.style.display = "none";
    convert();
  } catch {
    isOnline = false;
    offlineMessage.style.display = "block";
    convert();
  }
};

fromButtons.forEach(b => {
  b.addEventListener("click", () => {
    fromCurrency = b.dataset.currency;
    updateButtons();
    getRates();
  });
});

toButtons.forEach(b => {
  b.addEventListener("click", () => {
    toCurrency = b.dataset.currency;
    updateButtons();
    convert();
  });
});

inputAmount.addEventListener("input", () => {
  lastChanged = "input";
  inputAmount.value = sanitizeInput(inputAmount.value);
  convert();
});

outputAmount.addEventListener("input", () => {
  lastChanged = "output";
  outputAmount.value = sanitizeInput(outputAmount.value);
  convert();
});

window.addEventListener("offline", () => {
  isOnline = false;
  offlineMessage.style.display = "block";
  convert();
});

window.addEventListener("online", getRates);

inputAmount.value = "1";
lastChanged = "input";
getRates();
updateButtons();
