// Basic product data (AED prices to match screenshot style)
const PRODUCTS = [
  {id: 1, title: "24 Flaschen | 200 ml", note: "Oasis natriumarm", price: 14.25, image: "img/bottle.png", discount: 21},
  {id: 2, title: "24 Flaschen | 330 ml", note: "Oasis natriumarm", price: 14.29, image: "img/bottle.png", discount: 31},
  {id: 3, title: "24 Flaschen | 500 ml", note: "Oasis natriumarm", price: 18.50, image: "img/bottle.png", discount: 31},
  {id: 4, title: "12 Flaschen | 1.5 L", note: "Oasis natriumarm", price: 22.90, image: "img/bottle.png", discount: 36},
];

const FREQS = [
  {id: "5d", label: "Alle 5 Tage"},
  {id: "6d", label: "Alle 6 Tage"},
  {id: "7d", label: "Wöchentlich"},
  {id: "10d", label: "Alle 10 Tage"},
  {id: "2w", label: "Alle 2 Wochen"},
  {id: "3w", label: "Alle 3 Wochen"},
  {id: "1m", label: "Monatlich"},
];

const state = {
  cart: {}, // id -> qty
  freq: null,
};

const $ = sel => document.querySelector(sel);
const $$ = sel => document.querySelectorAll(sel);

function fmt(n){ return n.toFixed(2) + " AED"; }

function renderProducts(){
  const root = $("#products");
  root.innerHTML = "";
  PRODUCTS.forEach(p => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = \`
      <div class="img" style="position:relative">
        <img src="\${p.image}" alt="Produkt">
        <span class="badge">\${p.discount}%</span>
      </div>
      <div class="body">
        <h3>\${p.title}</h3>
        <div class="meta">Lieferung: 2–12 Stunden<br>\${p.note}</div>
        <div class="price">\${fmt(p.price)}</div>
        <div class="controls">
          <div class="qty" data-id="\${p.id}" style="display:none">
            <button class="minus" aria-label="minus">–</button>
            <span class="count">1</span>
            <button class="plus" aria-label="plus">+</button>
          </div>
          <button class="add" data-id="\${p.id}">Hinzufügen</button>
        </div>
      </div>\`;
    root.appendChild(card);
  });

  // Wire up events
  $$("#products .add").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const id = +e.currentTarget.dataset.id;
      state.cart[id] = (state.cart[id] || 0) + 1;
      const card = e.currentTarget.closest(".card");
      card.querySelector(".qty").style.display = "flex";
      card.querySelector(".qty .count").textContent = state.cart[id];
      e.currentTarget.style.display = "none";
      updateTotal();
      toast("Zum Warenkorb hinzugefügt");
    });
  });

  $$("#products .qty .minus").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const id = +e.currentTarget.parentElement.dataset.id;
      state.cart[id] = Math.max(0, (state.cart[id]||0) - 1);
      e.currentTarget.parentElement.querySelector(".count").textContent = state.cart[id];
      if(state.cart[id] === 0){
        delete state.cart[id];
        const card = e.currentTarget.closest(".card");
        card.querySelector(".qty").style.display = "none";
        card.querySelector(".add").style.display = "block";
      }
      updateTotal();
    });
  });

  $$("#products .qty .plus").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const id = +e.currentTarget.parentElement.dataset.id;
      state.cart[id] = (state.cart[id]||0) + 1;
      e.currentTarget.parentElement.querySelector(".count").textContent = state.cart[id];
      updateTotal();
    });
  });
}

function updateTotal(){
  const total = Object.entries(state.cart).reduce((sum,[id,qty]) => {
    const product = PRODUCTS.find(p => p.id === +id);
    return sum + product.price * qty;
  }, 0);
  $("#totalLabel").textContent = fmt(total);
}

function renderFreqOptions(){
  const list = $("#freqList");
  list.innerHTML = "";
  FREQS.forEach((f, i) => {
    const li = document.createElement("li");
    li.innerHTML = \`
      <div class="left">
        <input type="radio" name="freq" id="freq-\${f.id}" value="\${f.id}" \${i===0?"checked":""}>
        <label for="freq-\${f.id}">\${f.label}</label>
      </div>
      <span>⏱️</span>
    \`;
    list.appendChild(li);
  });
}

function toast(text){
  const el = $("#toast");
  el.textContent = text;
  el.classList.remove("hidden");
  clearTimeout(window.__toast);
  window.__toast = setTimeout(() => el.classList.add("hidden"), 1700);
}

function openModal(){ $("#modal").classList.remove("hidden"); }
function closeModal(){ $("#modal").classList.add("hidden"); }

// Modal wiring
$("#btnFreq").addEventListener("click", () => {
  renderFreqOptions();
  openModal();
});
$("#btnSelect").addEventListener("click", () => {
  const value = document.querySelector('input[name="freq"]:checked')?.value;
  state.freq = value || null;
  closeModal();
  toast("Abo-Frequenz gespeichert");
});

$("#btnProceed").addEventListener("click", () => {
  if(Object.keys(state.cart).length === 0){
    toast("Wähle mindestens ein Produkt");
    return;
  }
  if(!state.freq){
    toast("Bitte eine Häufigkeit wählen");
    return;
  }
  const items = Object.entries(state.cart).map(([id,qty]) => {
    const p = PRODUCTS.find(x=>x.id===+id);
    return \`\${qty}× \${p.title}\`;
  }).join(", ");
  alert(\`Bestellung:
\${items}
Frequenz: \${FREQS.find(f=>f.id===state.freq).label}\`);
});

// PWA install
let deferredPrompt;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  document.getElementById("installPrompt").classList.remove("hidden");
});
document.getElementById("btnInstall").addEventListener("click", async () => {
  if(!deferredPrompt) return;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  if(outcome === "accepted") {
    toast("Installiert");
  }
  deferredPrompt = null;
  document.getElementById("installPrompt").classList.add("hidden");
});

// Service worker
if("serviceWorker" in navigator){
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js");
  });
}

// Init
renderProducts();
updateTotal();
