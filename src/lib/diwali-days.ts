export interface DiwaliDay {
  dayNumber: number
  dayLabel: string
  day: string
  shortTitle: string
  title: string
  description: string
  region: string
}

export const DIWALI_DAYS: DiwaliDay[] = [
  {
    dayNumber: 1,
    dayLabel: "DAY 01",
    day: "Day 1",
    shortTitle: "Dhanteras",
    title: "Dhanteras",
    description:
      "The festival begins with Dhanteras, dedicated to wealth and prosperity. Homes are cleaned, and it is considered auspicious to buy gold, silver, or new utensils.",
    region: "Across India",
  },
  {
    dayNumber: 2,
    dayLabel: "DAY 02",
    day: "Day 2",
    shortTitle: "Naraka Chaturdashi",
    title: "Naraka Chaturdashi / Choti Diwali",
    description:
      "Celebrated to mark the defeat of the demon Narakasura by Lord Krishna. Early morning oil baths and the lighting of the first few diyas are traditional.",
    region: "Especially significant in South India and Maharashtra",
  },
  {
    dayNumber: 3,
    dayLabel: "DAY 03",
    day: "Day 3",
    shortTitle: "Lakshmi Puja",
    title: "Lakshmi Puja / Diwali",
    description:
      "The main day of the festival. Families gather for Lakshmi Puja to invite the Goddess of Wealth into their homes, followed by feasts and fireworks.",
    region: "Across India",
  },
  {
    dayNumber: 4,
    dayLabel: "DAY 04",
    day: "Day 4",
    shortTitle: "Govardhan Puja",
    title: "Govardhan Puja / Padwa",
    description:
      "Commemorates Lord Krishna lifting Mount Govardhan. In some regions, it is celebrated as the start of the new financial year or as a celebration of marital devotion.",
    region: "North and West India",
  },
  {
    dayNumber: 5,
    dayLabel: "DAY 05",
    day: "Day 5",
    shortTitle: "Bhai Dooj",
    title: "Bhai Dooj",
    description:
      "The final day honors the bond between brothers and sisters. Sisters pray for their brothers' long and happy lives and apply a protective tilak on their foreheads.",
    region: "Across India",
  },
]
