// помощники вывода: элементы, экран, сообщения

export const view = document.querySelector("#view");

// el('p', 'note', 'Текст') — новый элемент с классом и текстом
export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

// show('Заголовок', узел1, узел2…) — заменить экран целиком
export function show(title, ...nodes) {
  document.title = "название экрана";
  document.title = `${title} — Ауа райы`;
  view.innerHTML = "";
  view.append(el("h2", "view-title", title), ...nodes);
}

export function message(text, kind) {
  return el("p", `message ${kind || ""}`, text);
}

// Кнопка «Повторить» — заново открывает текущий экран
export function retryButton() {
  const btn = el("button", "btn", "Повторить");
  btn.addEventListener("click", () => {
    window.dispatchEvent(new Event("hashchange"));
  });
  return btn;
}
