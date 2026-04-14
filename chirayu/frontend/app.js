const API_BASE = "http://127.0.0.1:5000/api";
const FREE_DELIVERY_THRESHOLD = 1999;

const state = {
  products: [],
  categories: ["All"],
  filter: { category: "All", search: "" },
  cart: { items: [] },
  selectedProduct: null,
  selectedSize: "",
  selectedColor: "",
  coupon: "",
  couponStatus: "",
};

const refs = {
  categoryNav: document.getElementById("categoryNav"),
  searchInput: document.getElementById("searchInput"),
  productGrid: document.getElementById("productGrid"),
  resultInfo: document.getElementById("resultInfo"),
  bagCount: document.getElementById("bagCount"),
  cartToggle: document.getElementById("cartToggle"),
  cartDrawer: document.getElementById("cartDrawer"),
  overlay: document.getElementById("overlay"),
  closeDrawer: document.getElementById("closeDrawer"),
  drawerItems: document.getElementById("drawerItems"),
  drawerTotal: document.getElementById("drawerTotal"),
  checkoutBtn: document.getElementById("checkoutBtn"),
  checkoutView: document.getElementById("checkoutView"),
  backToShop: document.getElementById("backToShop"),
  checkoutSubtotal: document.getElementById("checkoutSubtotal"),
  checkoutDiscount: document.getElementById("checkoutDiscount"),
  checkoutDelivery: document.getElementById("checkoutDelivery"),
  checkoutTotal: document.getElementById("checkoutTotal"),
  couponInput: document.getElementById("couponInput"),
  applyCoupon: document.getElementById("applyCoupon"),
  couponStatus: document.getElementById("couponStatus"),
  deliveryPreview: document.getElementById("deliveryPreview"),
  freeDeliveryLabel: document.getElementById("freeDeliveryLabel"),
  freeDeliveryAmount: document.getElementById("freeDeliveryAmount"),
  freeDeliveryProgress: document.getElementById("freeDeliveryProgress"),
  orderMessage: document.getElementById("orderMessage"),
  placeOrderBtn: document.getElementById("placeOrderBtn"),
  checkoutItems: document.getElementById("checkoutItems"),
  checkoutItemCount: document.getElementById("checkoutItemCount"),
  nameInput: document.getElementById("nameInput"),
  phoneInput: document.getElementById("phoneInput"),
  cityInput: document.getElementById("cityInput"),
  pinInput: document.getElementById("pinInput"),
  streetInput: document.getElementById("streetInput"),
  productModal: document.getElementById("productModal"),
  closeModal: document.getElementById("closeModal"),
  modalImage: document.getElementById("modalImage"),
  modalTitle: document.getElementById("modalTitle"),
  modalPrice: document.getElementById("modalPrice"),
  modalStrike: document.getElementById("modalStrike"),
  modalMeta: document.getElementById("modalMeta"),
  modalDescription: document.getElementById("modalDescription"),
  sizeChips: document.getElementById("sizeChips"),
  colorChips: document.getElementById("colorChips"),
  addToBagBtn: document.getElementById("addToBagBtn"),
};

const money = (value) => `Rs${value.toLocaleString("en-IN")}`;

async function fetchJson(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!response.ok) {
    const errorPayload = await response.json().catch(() => ({}));
    throw new Error(errorPayload.error || "Request failed");
  }
  return response.json();
}

async function loadInitialData() {
  const [products, categories, cart] = await Promise.all([
    fetchJson("/products"),
    fetchJson("/categories"),
    fetchJson("/cart"),
  ]);

  state.products = products;
  state.categories = ["All", ...categories];
  state.cart = cart;

  renderCategories();
  renderProducts();
  renderCart();
}

function renderCategories() {
  refs.categoryNav.innerHTML = "";
  state.categories.forEach((category) => {
    const button = document.createElement("button");
    button.className = `tab ${state.filter.category === category ? "active" : ""}`;
    button.dataset.category = category;
    button.textContent = category;
    button.addEventListener("click", () => {
      state.filter.category = category;
      renderCategories();
      renderProducts();
    });
    refs.categoryNav.appendChild(button);
  });
}

function getFilteredProducts() {
  return state.products.filter((product) => {
    const categoryPass =
      state.filter.category === "All" || product.category === state.filter.category;
    const searchPass =
      state.filter.search.length === 0 ||
      product.name.toLowerCase().includes(state.filter.search.toLowerCase()) ||
      product.description.toLowerCase().includes(state.filter.search.toLowerCase());
    return categoryPass && searchPass;
  });
}

function renderProducts() {
  const products = getFilteredProducts();
  refs.resultInfo.textContent = `${products.length} styles found`;
  refs.productGrid.innerHTML = "";

  products.forEach((product) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <img src="${product.image}" alt="${product.name}" />
      <div class="card-body">
        <h3>${product.name}</h3>
        <p class="muted">${product.category}</p>
        <div class="price-line">
          <span class="main">${money(product.price)}</span>
          <span class="strike">${money(product.original_price)}</span>
          <span class="discount">${product.discount}% OFF</span>
        </div>
        <button class="small-btn">View & Add</button>
      </div>
    `;
    card.querySelector(".small-btn").addEventListener("click", () => openModal(product));
    refs.productGrid.appendChild(card);
  });
}

function openModal(product) {
  state.selectedProduct = product;
  state.selectedSize = product.sizes[0] || "";
  state.selectedColor = product.colors[0] || "";

  refs.modalImage.src = product.image;
  refs.modalTitle.textContent = product.name;
  refs.modalPrice.textContent = money(product.price);
  refs.modalStrike.textContent = money(product.original_price);
  refs.modalMeta.textContent = `${product.rating} stars (${product.reviews} reviews) | ${product.brand}`;
  refs.modalDescription.textContent = product.description;

  paintChips(refs.sizeChips, product.sizes, state.selectedSize, (value) => {
    state.selectedSize = value;
  });

  paintChips(refs.colorChips, product.colors, state.selectedColor, (value) => {
    state.selectedColor = value;
  });

  refs.productModal.hidden = false;
  refs.overlay.hidden = false;
}

function paintChips(container, values, selected, onPick) {
  container.innerHTML = "";
  values.forEach((value) => {
    const chip = document.createElement("button");
    chip.className = `chip ${value === selected ? "active" : ""}`;
    chip.textContent = value;
    chip.addEventListener("click", () => {
      onPick(value);
      paintChips(container, values, value, onPick);
    });
    container.appendChild(chip);
  });
}

function closeModal() {
  refs.productModal.hidden = true;
}

function toggleDrawer(open = true) {
  refs.cartDrawer.classList.toggle("open", open);
  refs.overlay.hidden = !open;
  refs.cartDrawer.setAttribute("aria-hidden", String(!open));
  document.body.classList.toggle("cart-open", open);
}

function closeAllPanels() {
  closeModal();
  toggleDrawer(false);
  refs.overlay.hidden = true;
}

function cartSummary() {
  const subtotal = state.cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = state.coupon.toUpperCase() === "FASHION10" ? Math.floor(subtotal * 0.1) : 0;
  const delivery = subtotal > 0 && subtotal < FREE_DELIVERY_THRESHOLD ? 49 : 0;
  return { subtotal, discount, delivery, total: subtotal - discount + delivery };
}

function sanitizeName(value) {
  return value.replace(/[^a-zA-Z ]+/g, "").replace(/\s{2,}/g, " ");
}

function sanitizeDigits(value, maxLength) {
  return value.replace(/\D+/g, "").slice(0, maxLength);
}

function updateDeliveryPreview() {
  const name = refs.nameInput.value.trim();
  const street = refs.streetInput.value.trim();
  const city = refs.cityInput.value.trim();
  const pin = refs.pinInput.value.trim();

  if (!street && !city && !pin) {
    refs.deliveryPreview.textContent = "Enter address details to preview delivery location.";
    return;
  }

  const parts = [street, city].filter(Boolean);
  const addressText = parts.join(", ");
  const pinText = pin ? ` - ${pin}` : "";
  const nameText = name ? `${name}, ` : "";
  refs.deliveryPreview.textContent = `Delivering to: ${nameText}${addressText}${pinText}`;
}

function renderCouponStatus() {
  refs.couponStatus.className = "muted";
  if (state.couponStatus === "valid") {
    refs.couponStatus.textContent = "Coupon applied successfully.";
    refs.couponStatus.classList.add("status-valid");
    return;
  }
  if (state.couponStatus === "invalid") {
    refs.couponStatus.textContent = "Coupon not valid.";
    refs.couponStatus.classList.add("status-invalid");
    return;
  }
  refs.couponStatus.textContent = "";
}

function renderFreeDeliveryStatus(subtotal) {
  const progress = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));
  refs.freeDeliveryProgress.style.width = `${progress}%`;
  refs.freeDeliveryAmount.textContent = `${money(subtotal)} / ${money(FREE_DELIVERY_THRESHOLD)}`;

  if (subtotal >= FREE_DELIVERY_THRESHOLD) {
    refs.freeDeliveryLabel.textContent = "You unlocked free delivery.";
    return;
  }

  const remaining = FREE_DELIVERY_THRESHOLD - subtotal;
  refs.freeDeliveryLabel.textContent = `Add ${money(remaining)} more to get free delivery.`;
}

function renderCheckoutBagItems() {
  refs.checkoutItems.innerHTML = "";
  const totalItems = state.cart.items.reduce((sum, item) => sum + item.quantity, 0);
  refs.checkoutItemCount.textContent = `${totalItems} item${totalItems === 1 ? "" : "s"}`;

  if (state.cart.items.length === 0) {
    refs.checkoutItems.innerHTML = '<p class="muted">Your shopping bag is empty.</p>';
    return;
  }

  state.cart.items.forEach((item) => {
    const row = document.createElement("article");
    row.className = "checkout-item";
    const lineTotal = item.price * item.quantity;
    row.innerHTML = `
      <img src="${item.image}" alt="${item.name}" />
      <div class="checkout-item-copy">
        <strong>${item.name}</strong>
        <span class="muted">${item.size || "-"} | ${item.color || "-"}</span>
        <span class="muted">Qty ${item.quantity} x ${money(item.price)}</span>
      </div>
      <strong>${money(lineTotal)}</strong>
    `;
    refs.checkoutItems.appendChild(row);
  });
}

function validateDeliveryDetails(customer, address) {
  const nameOk = /^[A-Za-z ]+$/.test(customer.name) && /[A-Za-z]/.test(customer.name);
  if (!nameOk) {
    return "Full name should contain alphabets and spaces only.";
  }

  if (!/^\d{10}$/.test(customer.phone)) {
    return "Phone number should contain exactly 10 digits.";
  }

  if (!address.city || !address.street) {
    return "Please fill required delivery details.";
  }

  if (!/^\d{6}$/.test(address.postal_code)) {
    return "Pincode should contain exactly 6 digits.";
  }

  return "";
}

function renderCart() {
  refs.drawerItems.innerHTML = "";
  const totalItems = state.cart.items.reduce((sum, item) => sum + item.quantity, 0);
  refs.bagCount.textContent = String(totalItems);

  if (state.cart.items.length === 0) {
    refs.drawerItems.innerHTML = '<p class="muted">Your shopping bag is empty.</p>';
  }

  state.cart.items.forEach((item) => {
    const card = document.createElement("article");
    card.className = "item";
    card.innerHTML = `
      <img src="${item.image}" alt="${item.name}" />
      <div>
        <strong>${item.name}</strong>
        <div class="muted">${item.size || "-"} | ${item.color || "-"}</div>
        <div>${money(item.price)}</div>
        <div class="qty">
          <button data-step="-1">-</button>
          <span>${item.quantity}</span>
          <button data-step="1">+</button>
        </div>
      </div>
      <button class="close-btn" aria-label="remove">x</button>
    `;

    const qtyButtons = card.querySelectorAll(".qty button");
    qtyButtons.forEach((button) => {
      button.addEventListener("click", async () => {
        const step = Number(button.dataset.step);
        await changeQty(item, item.quantity + step);
      });
    });

    card.querySelector(".close-btn").addEventListener("click", async () => {
      await removeItem(item);
    });

    refs.drawerItems.appendChild(card);
  });

  const totals = cartSummary();
  refs.drawerTotal.textContent = money(totals.total);
  refs.checkoutSubtotal.textContent = money(totals.subtotal);
  refs.checkoutDiscount.textContent = `- ${money(totals.discount)}`;
  refs.checkoutDelivery.textContent = money(totals.delivery);
  refs.checkoutTotal.textContent = money(totals.total);
  renderCouponStatus();
  renderFreeDeliveryStatus(totals.subtotal);
  renderCheckoutBagItems();
}

async function addToCart() {
  if (!state.selectedProduct) return;
  const payload = {
    product_id: state.selectedProduct.id,
    quantity: 1,
    size: state.selectedSize,
    color: state.selectedColor,
  };
  state.cart = await fetchJson("/cart", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  renderCart();
  closeModal();
  toggleDrawer(true);
}

async function changeQty(item, quantity) {
  state.cart = await fetchJson("/cart/item", {
    method: "PUT",
    body: JSON.stringify({
      product_id: item.product_id,
      quantity,
      size: item.size,
      color: item.color,
    }),
  });
  renderCart();
}

async function removeItem(item) {
  state.cart = await fetchJson("/cart/item", {
    method: "DELETE",
    body: JSON.stringify({
      product_id: item.product_id,
      size: item.size,
      color: item.color,
    }),
  });
  renderCart();
}

async function placeOrder() {
  refs.orderMessage.textContent = "";
  if (state.cart.items.length === 0) {
    refs.orderMessage.textContent = "Your bag is empty.";
    return;
  }

  const customer = {
    name: refs.nameInput.value.trim(),
    phone: refs.phoneInput.value.trim(),
  };
  const address = {
    city: refs.cityInput.value.trim(),
    postal_code: refs.pinInput.value.trim(),
    street: refs.streetInput.value.trim(),
  };

  const validationMessage = validateDeliveryDetails(customer, address);
  if (validationMessage) {
    refs.orderMessage.textContent = validationMessage;
    return;
  }

  const order = await fetchJson("/orders", {
    method: "POST",
    body: JSON.stringify({
      customer,
      address,
      coupon: state.coupon,
    }),
  });

  state.cart = { items: [] };
  state.coupon = "";
  state.couponStatus = "";
  refs.couponInput.value = "";
  renderCart();
  refs.orderMessage.textContent = `Order #${order.id} placed successfully.`;
  toggleDrawer(false);
}

async function openCartDrawer() {
  try {
    state.cart = await fetchJson("/cart");
    renderCart();
  } catch {
    // Keep last known cart in UI if refresh fails.
  }
  toggleDrawer(true);
}

function wireEvents() {
  refs.searchInput.addEventListener("input", (event) => {
    state.filter.search = event.target.value.trim();
    renderProducts();
  });

  refs.cartToggle.addEventListener("click", openCartDrawer);
  refs.closeDrawer.addEventListener("click", () => toggleDrawer(false));
  refs.overlay.addEventListener("click", closeAllPanels);
  refs.closeModal.addEventListener("click", closeModal);
  refs.addToBagBtn.addEventListener("click", addToCart);

  refs.nameInput.addEventListener("input", (event) => {
    const sanitized = sanitizeName(event.target.value);
    if (event.target.value !== sanitized) {
      event.target.value = sanitized;
    }
    updateDeliveryPreview();
  });

  refs.phoneInput.addEventListener("input", (event) => {
    const sanitized = sanitizeDigits(event.target.value, 10);
    if (event.target.value !== sanitized) {
      event.target.value = sanitized;
    }
  });

  refs.pinInput.addEventListener("input", (event) => {
    const sanitized = sanitizeDigits(event.target.value, 6);
    if (event.target.value !== sanitized) {
      event.target.value = sanitized;
    }
    updateDeliveryPreview();
  });

  refs.cityInput.addEventListener("input", updateDeliveryPreview);
  refs.streetInput.addEventListener("input", updateDeliveryPreview);

  refs.checkoutBtn.addEventListener("click", () => {
    refs.checkoutView.hidden = false;
    refs.checkoutView.scrollIntoView({ behavior: "smooth", block: "start" });
    toggleDrawer(false);
  });

  refs.backToShop.addEventListener("click", () => {
    refs.checkoutView.hidden = true;
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  refs.applyCoupon.addEventListener("click", () => {
    const code = refs.couponInput.value.trim().toUpperCase();
    if (!code) {
      state.coupon = "";
      state.couponStatus = "";
    } else if (code === "FASHION10") {
      state.coupon = code;
      state.couponStatus = "valid";
    } else {
      state.coupon = "";
      state.couponStatus = "invalid";
    }
    renderCart();
  });

  refs.placeOrderBtn.addEventListener("click", async () => {
    try {
      await placeOrder();
    } catch (error) {
      refs.orderMessage.textContent = error.message;
    }
  });
}

async function bootstrap() {
  wireEvents();
  try {
    await loadInitialData();
  } catch (error) {
    refs.productGrid.innerHTML = `<p class="muted">${error.message}. Start backend on port 5000.</p>`;
  }
}

bootstrap();
