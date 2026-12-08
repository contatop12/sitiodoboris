/** Formulário de orçamento → mensagem pronta no WhatsApp (nada é enviado ao servidor). */
const WA = '5511992127031';
const fmt = (d: string) => (d ? d.split('-').reverse().join('/') : '');

export function waForm() {
  const form = document.querySelector<HTMLFormElement>('[data-wa-form]');
  if (!form) return;
  const err = form.querySelector<HTMLElement>('[data-form-error]')!;
  const f = (n: string) => form.elements.namedItem(n) as HTMLInputElement;
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  f('entrada').min = today;
  f('saida').min = today;
  f('entrada').addEventListener('change', () => {
    f('saida').min = f('entrada').value || today;
    if (f('saida').value && f('saida').value <= f('entrada').value) f('saida').value = '';
  });

  const fail = (msg: string, field: HTMLInputElement) => {
    err.textContent = msg;
    err.hidden = false;
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  };
  form.addEventListener('input', (e) => {
    (e.target as Element).removeAttribute('aria-invalid');
    err.hidden = true;
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = f('nome').value.trim();
    const ent = f('entrada').value;
    const sai = f('saida').value;
    const ad = Number(f('adultos').value || 0);
    const cr = Number(f('criancas').value || 0);
    if (!nome) return fail('Escreva seu nome para o anfitrião saber com quem fala.', f('nome'));
    if (!ent) return fail('Escolha a data de entrada.', f('entrada'));
    if (!sai || sai <= ent) return fail('A data de saída precisa ser depois da entrada.', f('saida'));
    if (ad < 1) return fail('Informe pelo menos 1 adulto.', f('adultos'));
    if (ad + cr > 14) return fail(`O sítio recebe no máximo 14 pessoas. Vocês somam ${ad + cr}.`, f('criancas'));
    const msg = (form.elements.namedItem('mensagem') as HTMLTextAreaElement).value.trim();
    const noites = Math.round((Date.parse(sai) - Date.parse(ent)) / 864e5);
    const text = [
      `Olá! Meu nome é ${nome} e vim pelo site do Sítio do Boris.`,
      `Gostaria de um orçamento:`,
      `• Entrada: ${fmt(ent)}`,
      `• Saída: ${fmt(sai)} (${noites} ${noites === 1 ? 'noite' : 'noites'})`,
      `• Pessoas: ${ad} ${ad === 1 ? 'adulto' : 'adultos'}${cr ? ` e ${cr} ${cr === 1 ? 'criança' : 'crianças'}` : ''}`,
      msg ? `• Observações: ${msg}` : '',
    ].filter(Boolean).join('\n');
    const w = window as unknown as { dataLayer?: unknown[] };
    w.dataLayer?.push({ event: 'orcamento_whatsapp', noites, pessoas: ad + cr });
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });
}
