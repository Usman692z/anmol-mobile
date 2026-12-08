// Shop facts used across pages (from the old site). Opening hours unknown — add when confirmed.
export const SHOP = {
  name: "Anmol Mobile",
  since: 2016,
  address: "Cantt Plaza, Abbottabad 22010, Khyber Pakhtunkhwa",
  phoneDisplay: "0314 5000994",
  phoneTel: "+923145000994",
  whatsapp: "923145000994",
  facebook: "https://www.facebook.com/share/1G3UdTqYN2/",
  mapsPlace: "https://maps.app.goo.gl/Ze3NfcsVHbmyRHxB8",
  mapsQuery: "Anmol Mobile, Cantt Plaza, Abbottabad",
};

export const waLink = (text?: string) =>
  `https://wa.me/${SHOP.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
