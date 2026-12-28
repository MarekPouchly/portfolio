// CENNÍK: jediné miesto, kde sa menia ceny. Všetko v eurách.
self.CENNIK = {
  materialy: {
    // kg = cena filamentu za kilogram, zmatky = rezerva na nepodarky, hustota g/cm³, prietok mm³/s, minVrstva s
    PLA:  { kg: 25, zmatky: 1.05, hustota: 1.24, prietok: 21, minVrstva: 6, popis: 'Do interiéru, na modely a držiaky. V horúcom aute zmäkne.' },
    PETG: { kg: 25, zmatky: 1.07, hustota: 1.27, prietok: 13, minVrstva: 8, popis: 'Pevnejší a húževnatejší, znesie vlhko aj viac tepla.' },
    ASA:  { kg: 30, zmatky: 1.10, hustota: 1.05, prietok: 16, minVrstva: 4, popis: 'Do auta aj von, znáša slnko a teplo.' }
  },
  hodina: 2.0,        // hodina tlače (stroj, elektrina, opotrebenie, zisk)
  rozohrev: 7,        // minúty na zohriatie a kalibráciu jednej platne
  priprava: 4.0,      // príprava zákazky s jedným modelom
  dalsiModel: 1.0,    // príplatok k príprave za každý ďalší model
  ineNastavenie: 0.5, // príplatok k príprave za každé ďalšie nastavenie (iný materiál, pevnosť alebo povrch)
  kus: 0.5,           // odobratie z platne, kontrola a balenie jedného kusa
  podpery: 0.03,      // odstránenie podpier za každý cm² plochy, ktorej sa dotýkajú
  minimum: 8.0,       // najmenšia cena objednávky
  zlavaSeria: 0.20,   // najväčšia zľava z hodiny tlače pri sérii
  zlavaOd: 50,        // od koľkých kusov platí celá zľava
  dopyt: 'https://script.google.com/macros/s/AKfycbz62nhH2UJTQ7Wn6C5Lly7pZ6R5ALL1NZFKiQ9_EOUQfSFaLOVJvUnN7_OrJGRkRQUJ/exec', // adresa skriptu, ktorý pošle dopyt mailom; prázdne = dopyt sa skopíruje pre Instagram
};
