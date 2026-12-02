export const PRIMARY_WHATSAPP_NUMBER = '03301285975';
export const SECONDARY_WHATSAPP_NUMBER = '03074214578';

export const formatPakistaniPhoneDisplay = (rawPhone?: string): string => {
  const digits = (rawPhone || PRIMARY_WHATSAPP_NUMBER).replace(/[^0-9]/g, '');
  let local = digits;
  if (local.startsWith('92') && local.length === 12) {
    local = '0' + local.slice(2);
  }
  if (local.length === 11 && local.startsWith('03')) {
    return `${local.slice(0, 4)}-${local.slice(4)}`;
  }
  return rawPhone?.trim() || '0330-1285975';
};

export const formatWhatsAppInternational = (rawPhone?: string): string => {
  const cleanPhone = (rawPhone || PRIMARY_WHATSAPP_NUMBER).replace(/[^0-9]/g, '');
  if (!cleanPhone) return '923301285975';
  return cleanPhone.startsWith('0') ? `92${cleanPhone.slice(1)}` : cleanPhone;
};

export const buildWhatsAppUrl = (rawPhone?: string, message?: string): string => {
  const intl = formatWhatsAppInternational(rawPhone);
  if (!message) return `https://wa.me/${intl}`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
};

export interface StoreWhatsAppLine {
  id: 'primary' | 'secondary';
  raw: string;
  display: string;
  intl: string;
  labelEn: string;
  labelUr: string;
}

export const getStoreWhatsAppLines = (
  primaryPhone?: string,
  secondaryPhone: string = SECONDARY_WHATSAPP_NUMBER
): StoreWhatsAppLine[] => {
  const primaryRaw = primaryPhone?.trim() || PRIMARY_WHATSAPP_NUMBER;
  const secondaryRaw = secondaryPhone?.trim() || SECONDARY_WHATSAPP_NUMBER;

  const lines: StoreWhatsAppLine[] = [
    {
      id: 'primary',
      raw: primaryRaw,
      display: formatPakistaniPhoneDisplay(primaryRaw),
      intl: formatWhatsAppInternational(primaryRaw),
      labelEn: 'WhatsApp Line 1',
      labelUr: 'واٹس ایپ نمبر 1',
    },
  ];

  const primaryDigits = formatWhatsAppInternational(primaryRaw);
  const secondaryDigits = formatWhatsAppInternational(secondaryRaw);

  if (secondaryDigits !== primaryDigits) {
    lines.push({
      id: 'secondary',
      raw: secondaryRaw,
      display: formatPakistaniPhoneDisplay(secondaryRaw),
      intl: secondaryDigits,
      labelEn: 'WhatsApp Line 2',
      labelUr: 'واٹس ایپ نمبر 2',
    });
  } else {
    // Ensure original primary stays listed if primary was edited to secondary
    lines.push({
      id: 'secondary',
      raw: PRIMARY_WHATSAPP_NUMBER,
      display: formatPakistaniPhoneDisplay(PRIMARY_WHATSAPP_NUMBER),
      intl: formatWhatsAppInternational(PRIMARY_WHATSAPP_NUMBER),
      labelEn: 'WhatsApp Line 2',
      labelUr: 'واٹس ایپ نمبر 2',
    });
  }

  return lines;
};
