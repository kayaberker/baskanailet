export async function sendSms(phone, message) {
  const params = new URLSearchParams({
    usercode: process.env.NETGSM_USERNAME,
    password: process.env.NETGSM_PASSWORD,
    gsmno: phone.replace(/\D/g, ''),
    message,
    msgheader: process.env.NETGSM_HEADER,
    dil: 'TR',
  });

  const res = await fetch(
    `https://api.netgsm.com.tr/sms/send/get/?${params}`
  );
  const text = await res.text();

  if (!text.startsWith('00') && !text.startsWith('01')) {
    throw new Error(`Netgsm hatası: ${text}`);
  }
  return true;
}

export function rejectionMessage(reason) {
  return `Baskanailet: Bildiriminiz "${reason}" gerekçesiyle yayınlanamadı. Lütfen uygun içerikle tekrar deneyin.`;
}

export function approvalMessage() {
  return `Baskanailet: Bildiriminiz onaylandı ve haritada yayınlandı. Katkınız için teşekkürler!`;
}
