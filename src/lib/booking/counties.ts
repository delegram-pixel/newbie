// The event is restricted to UK residents, so the form collects a UK county
// rather than a free-text country. Values are kept in the existing `country`
// field so stored drafts and bookings remain compatible.
export const ukCounties: { nation: string; counties: readonly string[] }[] = [
  {
    nation: "England",
    counties: [
      "Bedfordshire", "Berkshire", "Bristol", "Buckinghamshire", "Cambridgeshire", "Cheshire",
      "City of London", "Cornwall", "Cumbria", "Derbyshire", "Devon", "Dorset", "Durham",
      "East Riding of Yorkshire", "East Sussex", "Essex", "Gloucestershire", "Greater London",
      "Greater Manchester", "Hampshire", "Herefordshire", "Hertfordshire", "Isle of Wight",
      "Kent", "Lancashire", "Leicestershire", "Lincolnshire", "Merseyside", "Norfolk",
      "North Yorkshire", "Northamptonshire", "Northumberland", "Nottinghamshire", "Oxfordshire",
      "Rutland", "Shropshire", "Somerset", "South Yorkshire", "Staffordshire", "Suffolk",
      "Surrey", "Tyne and Wear", "Warwickshire", "West Midlands", "West Sussex",
      "West Yorkshire", "Wiltshire", "Worcestershire",
    ],
  },
  {
    nation: "Scotland",
    counties: [
      "Aberdeen City", "Aberdeenshire", "Angus", "Argyll and Bute", "Clackmannanshire",
      "Dumfries and Galloway", "Dundee City", "East Ayrshire", "East Dunbartonshire",
      "East Lothian", "East Renfrewshire", "City of Edinburgh", "Falkirk", "Fife",
      "Glasgow City", "Highland", "Inverclyde", "Midlothian", "Moray", "Na h-Eileanan Siar",
      "North Ayrshire", "North Lanarkshire", "Orkney Islands", "Perth and Kinross",
      "Renfrewshire", "Scottish Borders", "Shetland Islands", "South Ayrshire",
      "South Lanarkshire", "Stirling", "West Dunbartonshire", "West Lothian",
    ],
  },
  {
    nation: "Wales",
    counties: [
      "Blaenau Gwent", "Bridgend", "Caerphilly", "Cardiff", "Carmarthenshire", "Ceredigion",
      "Conwy", "Denbighshire", "Flintshire", "Gwynedd", "Isle of Anglesey", "Merthyr Tydfil",
      "Monmouthshire", "Neath Port Talbot", "Newport", "Pembrokeshire", "Powys",
      "Rhondda Cynon Taf", "Swansea", "Torfaen", "Vale of Glamorgan", "Wrexham",
    ],
  },
  {
    nation: "Northern Ireland",
    counties: [
      "County Antrim", "County Armagh", "County Down", "County Fermanagh",
      "County Londonderry", "County Tyrone",
    ],
  },
];

const ukCountySet = new Set(ukCounties.flatMap(group => group.counties));

export function isUkCounty(value: string) {
  return ukCountySet.has(value);
}

export function isUkPhone(value: string) {
  const digits = value.replace(/[^\d+]/g, "");
  return /^\+44\d{10}$/.test(digits);
}
