const products = [
  { id: "loaf", name: "Signature Loaf", price: 9, description: "A crusty loaf for toast and sandwiches." },
  { id: "pastry", name: "Morning Pastry", price: 4, description: "A flaky breakfast pastry in a rotating variety." },
  { id: "cake", name: "Celebration Cake", price: 35, description: "A simple celebration cake, starting at $35." }
];
const storageKeys = { list: "northStarPreorder", favorite: "northStarFavorite" };
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const findProduct = id => products.find(product => product.id === id);

function readSaved(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}
const savedList = readSaved(storageKeys.list, []);
let preorder = Array.isArray(savedList) ? savedList.filter(item =>
  item && findProduct(item.id) && Number.isInteger(item.quantity) &&
  item.quantity >= 1 && item.quantity <= 20) : [];
const favorite = readSaved(storageKeys.favorite, "");

function listSummary() {
  return preorder.map(item => findProduct(item.id).name + " x " + item.quantity).join(", ");
}
function setupBuilder() {
  const choice = document.querySelector("#product-choice");
  if (!choice) return;
  const status = document.querySelector("#builder-status");
  const restore = document.querySelector("#restore-status");
  const quantity = document.querySelector("#quantity");
  const list = document.querySelector("#preorder-list");
  products.forEach(product => choice.add(new Option(product.name, product.id)));
  if (findProduct(favorite)) choice.value = favorite;

  function showDescription() {
    const product = findProduct(choice.value);
    document.querySelector("#product-description").textContent =
      product.description + " " + money.format(product.price) + (product.id === "cake" ? " starting price." : " each.");
  }
  function renderList() {
    list.replaceChildren();
    let total = 0;
    preorder.forEach(item => {
      const product = findProduct(item.id);
      total += product.price * item.quantity;
      const row = document.createElement("li");
      row.append(product.name + " × " + item.quantity + " — " + money.format(product.price * item.quantity) + " ");
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", "Remove " + product.name);
      remove.addEventListener("click", () => {
        preorder = preorder.filter(entry => entry.id !== item.id);
        save(storageKeys.list, preorder);
        renderList();
        status.textContent = product.name + " removed.";
      });
      row.append(remove);
      list.append(row);
    });
    document.querySelector("#preorder-total").textContent = preorder.length
      ? "Estimated starting total: " + money.format(total) : "Your list is empty.";
  }
  choice.addEventListener("change", showDescription);
  document.querySelector("#add-item").addEventListener("click", () => {
    const count = Number(quantity.value);
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      status.textContent = "Enter a whole quantity from 1 to 20.";
      quantity.focus();
      return;
    }
    const existing = preorder.find(item => item.id === choice.value);
    if (existing && existing.quantity + count > 20) {
      status.textContent = "The limit is 20 of each item.";
      return;
    }
    if (existing) existing.quantity += count;
    else preorder.push({ id: choice.value, quantity: count });
    const saved = save(storageKeys.list, preorder);
    renderList();
    status.textContent = findProduct(choice.value).name + " added." + (saved ? " List saved on this browser." : " Browser storage is unavailable.");
  });
  document.querySelector("#save-favorite").addEventListener("click", () => {
    const saved = save(storageKeys.favorite, choice.value);
    status.textContent = saved ? findProduct(choice.value).name + " saved as your favorite." : "Browser storage is unavailable.";
  });
  if (findProduct(favorite) || preorder.length) {
    restore.hidden = false;
    restore.textContent = "Restored from this browser. " +
      (findProduct(favorite) ? "Favorite: " + findProduct(favorite).name + ". " : "") +
      preorder.reduce((sum, item) => sum + item.quantity, 0) + " item(s) in your list.";
  }
  showDescription();
  renderList();
}

function setupForm() {
  const form = document.querySelector("#request-form");
  if (!form) return;
  const fields = ["name", "email", "type", "items"];
  const result = document.querySelector("#form-result");
  const messages = {
    name: value => value.length < 2 ? "Enter a name with at least 2 characters." : "",
    email: value => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "Enter a valid email address." : "",
    type: value => !value ? "Choose a request type." : "",
    items: value => value.length < 5 ? "Enter at least 5 characters of item details or a question." : ""
  };
  function validate(id) {
    const field = document.getElementById(id);
    const message = messages[id](field.value.trim());
    document.getElementById(id + "-error").textContent = message;
    field.setAttribute("aria-invalid", String(Boolean(message)));
    return !message;
  }
  if (preorder.length) {
    document.querySelector("#type").value = "preorder";
    document.querySelector("#items").value = listSummary();
  }
  fields.forEach(id => {
    const field = document.getElementById(id);
    field.addEventListener("input", () => {
      result.textContent = "";
      if (field.hasAttribute("aria-invalid")) validate(id);
    });
    field.addEventListener("change", () => {
      if (id === "type" && field.value === "preorder" && !document.querySelector("#items").value.trim()) {
        document.querySelector("#items").value = listSummary();
      }
      if (field.hasAttribute("aria-invalid")) validate(id);
    });
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const invalid = fields.filter(id => !validate(id));
    if (invalid.length) {
      result.textContent = "Please correct the highlighted fields.";
      document.getElementById(invalid[0]).focus();
      return;
    }
    result.textContent = "Request reviewed successfully. This demo does not send or confirm a preorder.";
  });
}
setupBuilder();
setupForm();
