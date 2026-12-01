const digits = (value: string) => value.replace(/\D/g, '');

export const toPhE164 = (phone: string) => `+63${digits(phone)}`;

export function fromPhE164(phone: string | null | undefined) {
  const local = digits(phone ?? '').replace(/^63/, '');
  if (local.length !== 10) return local;
  return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
}

export function toIsoDate(mmddyyyy: string) {
  const [mm, dd, yyyy] = mmddyyyy.split('/');
  return `${yyyy}-${mm}-${dd}`;
}

export function fromIsoDate(iso: string | null | undefined) {
  if (!iso) return '';
  const [yyyy, mm, dd] = iso.split('-');
  return `${mm}/${dd}/${yyyy}`;
}
