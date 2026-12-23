/*
 * Emblema e cenário de cada empregador. O logo é o ícone do site oficial da empresa
 * (public/logos), usado só para identificar o local; as marcas são das empresas.
 * Sem logo, o card mostra um monograma. A primeira regra que casar vale.
 */
export type Cena =
  | "neve"
  | "praia"
  | "parque"
  | "comida"
  | "pizza"
  | "sorvete"
  | "cafe"
  | "loja"
  | "cidade"
  | "lago"
  | "canyon"
  | "piscina";

type Marca = { re: RegExp; cena: Cena; logo?: string; pixel?: boolean };

const MARCAS: Marca[] = [
  { re: /^Aspen Snowmass/, cena: "neve", logo: "aspensnowmass" },
  { re: /Attitash Mountain Village/, cena: "neve", logo: "attitash" },
  { re: /Grand Summit Hotel at Attitash/, cena: "neve", logo: "attitash2" },
  { re: /^Best Western/, cena: "lago", logo: "bestwestern" },
  { re: /^Blaze Pizza/, cena: "pizza", logo: "blaze" },
  { re: /^Breakwater Inn/, cena: "praia" },
  { re: /^Buffalo Phil/, cena: "comida", logo: "buffalophils" },
  { re: /^Busch Gardens/, cena: "parque", logo: "busch", pixel: true },
  { re: /^Canaan Valley/, cena: "neve", logo: "canaan" },
  { re: /^Cascade Mountain/, cena: "neve", logo: "cascade" },
  { re: /^Cataloochee/, cena: "neve", logo: "cataloochee" },
  { re: /^Chicken Guy/, cena: "comida", logo: "chickenguy" },
  { re: /^Chula Vista/, cena: "parque", logo: "chula" },
  { re: /^Cicis/, cena: "pizza", logo: "cicis" },
  { re: /^Cliff House/, cena: "praia", logo: "cliffhouse", pixel: true },
  { re: /^Colorvision/, cena: "parque", logo: "colorvision" },
  { re: /^Courtyard/, cena: "cidade", logo: "marriottcourtyard" },
  { re: /^Crystal Mountain/, cena: "neve", logo: "crystal" },
  { re: /^(DQ|Dairy Queen)/, cena: "sorvete", logo: "dq" },
  { re: /^Delaware North/, cena: "canyon", logo: "delaware" },
  { re: /^Denny/, cena: "comida", logo: "dennys" },
  { re: /^Diamond Peak/, cena: "neve", logo: "diamondpeak" },
  { re: /^Drury/, cena: "cidade", logo: "drury" },
  { re: /^Dunkin/, cena: "cafe", logo: "dunkin" },
  { re: /^Eagle Point/, cena: "neve", logo: "eaglepoint" },
  { re: /^Eaglecrest/, cena: "neve", logo: "eaglecrest" },
  { re: /^Earl of Sandwich/, cena: "comida", logo: "earl" },
  { re: /^Everline/, cena: "neve", logo: "everline" },
  { re: /Fairmont Orchid/, cena: "praia", logo: "fairmont" },
  { re: /^Flatbread/, cena: "pizza", logo: "flatbread" },
  { re: /^Ghirardelli/, cena: "sorvete", logo: "ghirardelli", pixel: true },
  { re: /^Golden Arrow/, cena: "lago", logo: "goldenarrow" },
  { re: /^Grand Adirondack/, cena: "lago" },
  { re: /^Grand Geneva/, cena: "lago", logo: "grandgeneva" },
  { re: /^Grand Hyatt/, cena: "neve", logo: "hyatt", pixel: true },
  { re: /^Grand Targhee/, cena: "neve", logo: "targhee" },
  { re: /^Great Wolf/, cena: "parque", logo: "greatwolf" },
  { re: /^Haagen/, cena: "sorvete", logo: "haagendazs", pixel: true },
  { re: /^Hannaford/, cena: "loja", logo: "hannaford" },
  { re: /^Hershey/, cena: "parque", logo: "hershey" },
  { re: /^Hilton (Akron|Waikoloa)/, cena: "cidade", logo: "hilton" },
  { re: /^Hilton Head Social/, cena: "cafe", logo: "hhsb" },
  { re: /^Holiday Inn/, cena: "cidade", logo: "holidayinn", pixel: true },
  { re: /^Honolulu Zoo/, cena: "praia", logo: "honoluluzoo" },
  { re: /^Indian Head/, cena: "lago", logo: "indianhead" },
  { re: /^Indian Hill/, cena: "loja" },
  { re: /Aulani/, cena: "praia", logo: "aulani" },
  { re: /^Jeff Ellis/, cena: "piscina", logo: "ellis" },
  { re: /^June Mountain/, cena: "neve", logo: "junemountain" },
  { re: /^Kalahari/, cena: "parque", logo: "kalahari", pixel: true },
  { re: /^Killington Mountain Lodge/, cena: "neve" },
  { re: /^Lake Placid Lodge/, cena: "lago" },
  { re: /^Little Switzerland/, cena: "neve", logo: "littleswitz" },
  { re: /^Lookout Pass/, cena: "neve", logo: "lookout" },
  { re: /^Loon Mountain/, cena: "neve", logo: "loon" },
  { re: /^Lutsen/, cena: "neve", logo: "lutsen" },
  { re: /Nickelodeon Universe/, cena: "parque", logo: "nickelodeon" },
  { re: /^Marlin Bay/, cena: "praia" },
  { re: /^McDonald/, cena: "comida", logo: "mcdonalds" },
  { re: /^Moosejaw/, cena: "comida", logo: "moosejaw" },
  { re: /^Mountain Creek/, cena: "neve", logo: "mountaincreek" },
  { re: /^Mountain Modern/, cena: "neve", logo: "mountainmodern" },
  { re: /^Mountain Top Inn/, cena: "neve", logo: "mountaintop" },
  { re: /^Mountaineer Inn/, cena: "neve" },
  { re: /^Mt\.? Olympus/, cena: "parque", logo: "mtolympus" },
  { re: /^Mt\. Princeton/, cena: "piscina", logo: "mtprinceton" },
  { re: /^My Place/, cena: "cidade", logo: "myplace" },
  { re: /^Naples Bay/, cena: "praia", logo: "naplesbay" },
  { re: /^Nemacolin/, cena: "lago", logo: "nemacolin" },
  { re: /^Nordic Mountain/, cena: "neve", logo: "nordic" },
  { re: /^North Conway Grand/, cena: "neve", logo: "nconwaygrand" },
  { re: /^Ober/, cena: "neve", logo: "ober" },
  { re: /^Ocean Edge/, cena: "praia", logo: "oceanedge", pixel: true },
  { re: /^Omni/, cena: "neve", logo: "omni" },
  { re: /^Otis Ridge/, cena: "neve", logo: "otis", pixel: true },
  { re: /^Peaks Hotel/, cena: "neve" },
  { re: /^Popeye/, cena: "comida", logo: "popeyes", pixel: true },
  { re: /^Port Lobster/, cena: "praia", logo: "portlobster" },
  { re: /^Postcard Inn/, cena: "praia" },
  { re: /^Price Chopper/, cena: "loja", logo: "pricechopper", pixel: true },
  { re: /^Purgatory/, cena: "neve", logo: "purgatory" },
  { re: /^Qdoba/, cena: "comida", logo: "qdoba" },
  { re: /^Quiznos/, cena: "comida", logo: "quiznos" },
  { re: /^Ragged Mountain/, cena: "neve", logo: "ragged" },
  { re: /^Ramada/, cena: "cidade", logo: "ramada", pixel: true },
  { re: /^Residence Inn/, cena: "cidade", logo: "residenceinn" },
  { re: /^Sea Crest/, cena: "praia", logo: "seacrest" },
  { re: /^Shanty Creek/, cena: "neve", logo: "shanty" },
  { re: /^Sierra Nevada Resort/, cena: "neve" },
  { re: /^Sipapu/, cena: "neve", logo: "sipapu" },
  { re: /^Snake River Lodge/, cena: "neve" },
  { re: /^Snowbasin/, cena: "neve", logo: "snowbasin" },
  { re: /^Snowshoe/, cena: "neve", logo: "snowshoe", pixel: true },
  { re: /^Soda Springs/, cena: "neve", logo: "sodasprings" },
  { re: /^Spirit Mountain/, cena: "neve", logo: "spiritmt" },
  { re: /^Spring ?[Hh]ill/, cena: "cidade", logo: "springhill" },
  { re: /^Spring Mountain/, cena: "neve", logo: "springmtn" },
  { re: /^Steak N Shake/, cena: "comida", logo: "steaknshake" },
  { re: /^Steele Hill/, cena: "lago" },
  { re: /^Stewart/, cena: "loja", logo: "stewarts" },
  { re: /^Summit Resort/, cena: "lago" },
  { re: /^Sunset Pool/, cena: "piscina" },
  { re: /^Taco Bell/, cena: "comida", logo: "tacobell" },
  { re: /^Tahoe Donner/, cena: "neve", logo: "tahoedonner" },
  { re: /^Tally Ho/, cena: "comida", logo: "tallyho" },
  { re: /^Terra Hotel/, cena: "neve", logo: "terra" },
  { re: /^The Cloudveil/, cena: "neve", logo: "cloudveil" },
  { re: /^The Florida Aquarium/, cena: "praia", logo: "flaquarium" },
  { re: /^The Highlands/, cena: "neve", logo: "highlands" },
  { re: /^The Kartrite/, cena: "parque", logo: "kartrite" },
  { re: /^The Lodge at Mount Snow/, cena: "neve", logo: "mountsnow" },
  { re: /^Toms Food/, cena: "loja", logo: "toms" },
  { re: /^Treetops/, cena: "neve", logo: "treetops" },
  { re: /^Turning Stone/, cena: "cidade", logo: "turningstone" },
  { re: /Waffle Cabin/, cena: "cafe", logo: "wafflecabin" },
  { re: /^Villa Roma/, cena: "lago", logo: "villaroma" },
  { re: /^Voco/, cena: "lago", logo: "voco" },
  { re: /^Walmart/, cena: "loja", logo: "walmart" },
  { re: /^Wapiti/, cena: "comida", logo: "wapiti" },
  { re: /^Wedgewood/, cena: "lago" },
  { re: /^Wendy/, cena: "comida", logo: "wendys" },
  { re: /^Wilderness( Resort)?$/, cena: "parque", logo: "wildernessres" },
  { re: /^Wilderness at the Smokies/, cena: "parque", logo: "wildsmokies" },
  { re: /^Winter Park Mountain/, cena: "neve" },
  { re: /^Wisp/, cena: "neve", logo: "wisp" },
  { re: /^Woodloch/, cena: "lago", logo: "woodloch" },
  { re: /^Wyndham/, cena: "neve", logo: "wyndham", pixel: true },
  { re: /^Xanterra/, cena: "canyon", logo: "xanterra" },
  { re: /^YMCA/, cena: "neve", logo: "ymca" },
  { re: /^York Harbor/, cena: "praia", logo: "yorkharbor" },
  { re: /^Zaxby/, cena: "comida", logo: "zaxbys" },
  { re: /Waterville Estates/, cena: "neve" },
  { re: /Ski Country/, cena: "neve" },
  { re: /^Dockside Inn/, cena: "lago" },
  { re: /^Town House Lodge/, cena: "lago" },
  { re: /^Great Pines/, cena: "lago", logo: "greatpines" },
  { re: /^Mountain Loft/, cena: "lago" },
  { re: /Pizza/, cena: "pizza" },
  { re: /Disney Springs|Pizza|Grill|Restaurant|Cafe|Bistro|Steakhouse|Sandwich|Brewing|Bar |Pub|Knuckleheads|Supper|Shack|Italian/, cena: "comida" },
  { re: /Breakfast|Bakery/, cena: "cafe" },
  { re: /Trading|Curiosities|Grocery|Provisions|Market|Pictures/, cena: "loja" },
  { re: /Hot Springs|Pool/, cena: "piscina" },
  { re: /Beach|Avalon|Marina/, cena: "praia" },
  { re: /Ski|Snow|Mount|Winter|Alpine|Teton|Killington|Big Sky|Evergreen|Homerun/, cena: "neve" },
  { re: /Hotel|Suites|Convention|Aloft|AKA/, cena: "cidade" },
];

/* no site publicado tudo mora em /zschaberinvail */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function marcaDe(empregador: string, cidade: string) {
  const m = MARCAS.find((x) => x.re.test(empregador));
  return {
    cena: /Grand Canyon|Tusayan/.test(cidade)
      ? ("canyon" as Cena)
      : (m?.cena ?? ("lago" as Cena)),
    logo: m?.logo && `${BASE}/logos/${m.logo}.png`,
    /** ícone minúsculo: ampliar sem suavizar, no estilo pixel do site */
    pixel: m?.pixel ?? false,
    monograma: empregador
      .replace(/^(The|Mt\.?)\s+/, "")
      .split(/[^\p{L}\d]+/u)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join(""),
  };
}
