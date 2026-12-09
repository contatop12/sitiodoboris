import { getAttribution } from './attribution.ts';
import { telefoneBrasileiro } from '../../../worker/antispam.ts';

/** Formulário de orçamento → registra o pedido (POST /api/lead) e abre a mensagem pronta no WhatsApp. */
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
    const tel = f('telefone').value.trim();
    if (!nome) return fail('Escreva seu nome para o anfitrião saber com quem fala.', f('nome'));
    if (!telefoneBrasileiro(tel)) return fail('Confira o WhatsApp: informe DDD + número válido, para o anfitrião responder.', f('telefone'));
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
    const at = getAttribution();
    fetch('/api/lead', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        formulario: 'orcamento', nome, telefone: tel, website: f('website').value,
        campos: { Entrada: fmt(ent), Saída: fmt(sai), Noites: String(noites), Adultos: String(ad), Crianças: String(cr), Mensagem: msg },
        pagina: location.pathname, landing: at.landing, referrer: at.referrer, utm: at.utm,
      }),
    }).catch(() => {});
    const w = window as unknown as { dataLayer?: unknown[] };
    w.dataLayer?.push({ event: 'orcamento_whatsapp', noites, pessoas: ad + cr });
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });
}
