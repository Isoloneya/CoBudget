export function esc(value: unknown): string { return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!); }
export function money(value: string | number): string { return `${Number(value).toLocaleString('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₴`; }
export function date(value: string): string { return new Date(value.length === 10 ? `${value}T12:00:00` : value).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', year: 'numeric' }); }
export function today(): string { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
const paths: Record<string, string> = {
  home: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  wallet: '<path d="M20 8V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h16v11H5a3 3 0 0 1-3-3V6"/><path d="M21 12h-6v5h6"/>',
  swap: '<path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4"/>',
  tag: '<path d="m3 3 9 .1L21 12l-9 9-9-9Z"/><circle cx="8" cy="8" r="1"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M2 21v-3a7 7 0 0 1 14 0v3M16 5a3 3 0 0 1 0 6m3 4a5 5 0 0 1 3 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  down: '<path d="M12 4v16m-6-6 6 6 6-6"/>', up: '<path d="M12 20V4m-6 6 6-6 6 6"/>',
  logout: '<path d="M9 4H4v16h5m5-12 4 4-4 4m-5-4h12"/>', close: '<path d="m6 6 12 12M6 18 18 6"/>',
  edit: '<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14Z"/>', trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  leaf: '<path d="M20 3C9 2 3 7 4 14c1 8 15 6 16-11ZM3 22 15 10"/>', check: '<path d="m5 12 4 4L19 6"/>',
};
export function icon(name: string): string { return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.wallet}</svg>`; }
export function brand(): string { return '<a class="brand" href="/"><span class="brand-mark" aria-hidden="true">co</span>CoBudget<span style="color:#8fac72">.</span></a>'; }
export function empty(title: string, text: string, action = ''): string { return `<div class="empty">${icon('leaf')}<strong>${esc(title)}</strong>${esc(text)}${action}</div>`; }
export function button(action: string, label: string, glyph = 'plus', secondary = false, id = ''): string { return `<button class="button${secondary ? ' secondary' : ''}" data-action="${action}" ${id ? `data-id="${esc(id)}"` : ''}>${icon(glyph)}${label}</button>`; }
export function heading(title: string, subtitle: string, action = ''): string { return `<div class="page-heading"><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div>${action}</div>`; }
export function field(label: string, name: string, value = '', attrs = ''): string { return `<label class="field"><span>${label}</span><input name="${name}" value="${esc(value)}" ${attrs}></label>`; }
let toastTimer = 0;
export function toast(message: string): void { const el = document.querySelector<HTMLDivElement>('#toast')!; el.textContent = message; clearTimeout(toastTimer); toastTimer = window.setTimeout(() => { el.textContent = ''; }, 4500); }
export function message(error: unknown): string { return error instanceof Error ? error.message : 'Не вдалося виконати дію.'; }
export function bindForm(form: HTMLFormElement, submit: (data: FormData) => Promise<void>): void {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
    if (button.disabled) return;
    const error = form.querySelector<HTMLElement>('.error')!;
    error.textContent = '';
    const data = new FormData(form);
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    try { await submit(data); } catch (e) { error.textContent = message(e); }
    finally { button.disabled = false; button.removeAttribute('aria-busy'); }
  });
}
export function openForm(title: string, fields: string, submit: (data: FormData) => Promise<void>, label = 'Зберегти', danger = false): void {
  const modal = document.querySelector<HTMLDialogElement>('#modal')!;
  modal.innerHTML = `<div class="panel-heading"><h2 id="modal-title">${esc(title)}</h2><button type="button" class="icon-button" data-action="close" aria-label="Закрити">${icon('close')}</button></div><form>${fields}<div class="error" role="alert"></div><div class="actions"><button type="button" class="button secondary" data-action="close">Скасувати</button><button class="button${danger ? ' danger' : ''}" type="submit">${label}</button></div></form>`;
  bindForm(modal.querySelector('form')!, submit);
  modal.showModal();
}
