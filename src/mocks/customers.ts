import type { Customer } from "./types";
const names = ["Comercial Andes","Distribuidora Pacífico","Minera Norte","Agro Sur","Retail Central","Frigorífico Bío","Cementos Maipo","Textil Ñuble","Pesquera Costa","Vinos Colchagua","Forestal Arauco","Acero Maule","Lácteos Osorno","Frutas Curicó","Químicos Lampa"];
export const customers: Customer[] = names.map((name, i) => ({
  id: `cu${i + 1}`, name, rut: `7${i}.${100 + i}.${200 + i}-${i % 10}`,
  contact: `Contacto ${i + 1}`, email: `contacto${i + 1}@${name.split(" ")[0].toLowerCase()}.cl`,
  phone: `+569 ${1000 + i}0000`, city: ["Santiago","Valparaíso","Concepción"][i % 3],
  activeOrders: (i * 3) % 7,
}));
