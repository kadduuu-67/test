let toastTimer;
export function toast(message, duration = 3200) {
  const el = document.querySelector('#toast'); if (!el) return;
  el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), duration);
}
export function esc(value='') { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
export function shell(kicker, title, subtitle, body) {
  return `<section class="page-wrap"><div class="page-heading"><p class="eyebrow">${kicker}</p><h1>${title}</h1><p class="muted">${subtitle}</p></div>${body}</section>`;
}
export function button(label, action, cls='btn') { return `<button class="${cls}" data-action="${action}">${label}</button>`; }
export function bindActions(root, actions) { root.querySelectorAll('[data-action]').forEach(el => el.addEventListener('click', () => actions[el.dataset.action]?.(el))); }
export function setScreen(html) { document.querySelector('#screen').innerHTML = html; }
