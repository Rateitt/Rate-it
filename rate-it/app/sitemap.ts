import type { MetadataRoute } from "next";

const baseUrl = "https://rate-it-three.vercel.app";

const destinations: Record<string, string[]> = {
  uganda: [
    "Kampala", "Entebbe", "Jinja", "Mbarara", "Fort Portal",
    "Gulu", "Mbale", "Kabale", "Kisoro", "Rukungiri",
    "Bushenyi", "Hoima", "Masaka", "Arua", "Soroti",
    "Lira", "Tororo", "Iganga", "Mukono", "Kasese",
    "Bundibugyo", "Kanungu", "Ntungamo", "Moroto", "Kotido",
    "Kaabong", "Kidepo Valley National Park", "Bwindi Impenetrable Forest",
    "Queen Elizabeth National Park", "Murchison Falls National Park",
    "Lake Mburo National Park", "Kibale Forest National Park",
    "Mgahinga Gorilla National Park", "Rwenzori Mountains National Park",
    "Semuliki National Park", "Mount Elgon National Park", "Sipi Falls",
    "Lake Bunyonyi", "Lake Mutanda", "Lake Victoria", "Ssese Islands",
    "Ziwa Rhino Sanctuary", "Mabamba Swamp", "Pian Upe Wildlife Reserve",
    "Kidepo", "Bwindi", "Kalangala", "Nakasongola", "Pakwach", "Nebbi",
  ],

  kenya: [
    "Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret",
    "Thika", "Nyeri", "Machakos", "Meru", "Malindi",
    "Fort Jesus", "Lamu Old Town", "Gedi Ruins", "Karen Blixen Museum",
    "Nairobi National Museum", "Thimlich Ohinga", "Koobi Fora",
    "Hyrax Hill", "Olorgesailie", "Kaya Kinondo Sacred Forest",
    "Maasai Mara National Reserve", "Amboseli National Park",
    "Tsavo East National Park", "Tsavo West National Park",
    "Lake Nakuru National Park", "Mount Kenya National Park",
    "Hell's Gate National Park", "Samburu National Reserve",
    "Lake Naivasha", "Diani Beach", "Watamu", "Kisii", "Kitale",
    "Nanyuki", "Naivasha", "Garissa", "Isiolo", "Lodwar", "Voi",
    "Kilifi", "Lamu", "Ukunda", "Homa Bay", "Bungoma", "Kericho",
    "Embu", "Murang'a", "Kakamega", "Kajiado", "Turkana",
  ],

  tanzania: [
    "Dar es Salaam", "Zanzibar", "Arusha", "Dodoma", "Mwanza",
    "Mbeya", "Morogoro", "Tanga", "Moshi", "Iringa",
    "Stone Town", "Bagamoyo", "Kilwa Kisiwani", "Kondoa Rock-Art Sites",
    "Olduvai Gorge", "Engaruka Ruins", "Mikindani", "Kaole Ruins",
    "Isimila Stone Age Site", "Maji Matitu", "Serengeti National Park",
    "Mount Kilimanjaro", "Ngorongoro Conservation Area",
    "Tarangire National Park", "Lake Manyara National Park",
    "Nyerere National Park", "Ruaha National Park", "Mikumi National Park",
    "Lake Natron", "Udzungwa Mountains National Park", "Pemba Island",
    "Mafia Island", "Nungwi", "Kendwa", "Paje", "Jambiani",
    "Matemwe", "Kiwengwa", "Kigoma", "Tabora", "Songea",
    "Sumbawanga", "Musoma", "Shinyanga", "Singida", "Babati",
    "Lushoto", "Karatu", "Mto wa Mbu", "Same",
  ],

  rwanda: [
    "Kigali", "Musanze", "Rubavu", "Huye", "Nyagatare",
    "Rusizi", "Muhanga", "Rwamagana", "Nyanza", "Karongi",
    "Kigali Genocide Memorial", "King's Palace Museum",
    "Ethnographic Museum", "Nyanza Royal Palace",
    "Campaign Against Genocide Museum", "Kandt House Museum",
    "Rwanda Art Museum", "Inema Arts Center", "Rwesero Arts Museum",
    "Ntarama Genocide Memorial", "Volcanoes National Park",
    "Akagera National Park", "Nyungwe National Park", "Lake Kivu",
    "Gishwati-Mukura National Park", "Mount Bisoke", "Mount Karisimbi",
    "Lake Ihema", "Canopy Walkway", "Buhanga Eco-Park", "Gisenyi",
    "Kibuye", "Cyangugu", "Ruhengeri", "Gitarama", "Byumba",
    "Kibungo", "Ruhango", "Gicumbi", "Nyamata", "Ruhengeri Town",
    "Kirehe", "Ngoma", "Nyabihu", "Rubavu Town", "Rutsiro",
    "Ngororero", "Nyaruguru", "Gisagara", "Bugesera",
  ],

  ethiopia: [
    "Addis Ababa", "Bishoftu", "Adama", "Hawassa", "Bahir Dar",
    "Gondar", "Lalibela", "Axum", "Mekelle", "Dire Dawa",
    "Harar", "Jimma", "Arba Minch", "Jinka", "Konso",
    "Turmi", "Debre Markos", "Debre Birhan", "Dessie", "Kombolcha",
    "Shashamene", "Wolaita Sodo", "Dilla", "Nekemte", "Gambela",
    "Assosa", "Semera", "Jijiga", "Robe", "Bale Mountains National Park",
    "Simien Mountains National Park", "Danakil Depression", "Erta Ale",
    "Lake Tana", "Blue Nile Falls", "Omo Valley", "Awash National Park",
    "Nechisar National Park", "Abijatta-Shalla Lakes National Park",
    "Sof Omar Caves", "Tiya", "Debre Libanos", "Wenchi Crater Lake",
    "Entoto", "Menagesha Forest", "Ziway", "Lake Langano",
    "Yirgalem", "Goba", "Bule Hora",
  ],
};

const mainPages: MetadataRoute.Sitemap = [
  {
    url: baseUrl,
    changeFrequency: "weekly",
    priority: 1,
  },
  {
    url: `${baseUrl}/hotels`,
    changeFrequency: "daily",
    priority: 0.9,
  },
  ...["uganda", "kenya", "tanzania", "rwanda", "ethiopia"].map(
    (country) => ({
      url: `${baseUrl}/${country}`,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })
  ),
  {
    url: `${baseUrl}/properties`,
    changeFrequency: "weekly",
    priority: 0.7,
  },
  {
    url: `${baseUrl}/cars`,
    changeFrequency: "weekly",
    priority: 0.7,
  },
  {
    url: `${baseUrl}/transfers`,
    changeFrequency: "weekly",
    priority: 0.7,
  },
];

const destinationPages: MetadataRoute.Sitemap = Object.entries(
  destinations
).flatMap(([country, countryDestinations]) =>
  countryDestinations.map((destination) => {
    const url = new URL("/hotels", baseUrl);

    url.searchParams.set(
      "country",
      country.charAt(0).toUpperCase() + country.slice(1)
    );

    url.searchParams.set("destination", destination);

    return {
      url: url.toString(),
      changeFrequency: "weekly" as const,
      priority: 0.75,
    };
  })
);

export default function sitemap(): MetadataRoute.Sitemap {
  return [...mainPages, ...destinationPages];
}