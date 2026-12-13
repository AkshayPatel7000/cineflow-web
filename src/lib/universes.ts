import { getCollectionDetails, searchCollections, searchMovies, searchTv } from "@/lib/api/tmdb";
import type { MediaItem } from "@/lib/types";
import { getViewCache, setViewCache } from "@/lib/view-cache";

export type UniverseCategory =
  | "all"
  | "superhero"
  | "scifi"
  | "horror"
  | "fantasy"
  | "action";

export interface UniverseEntry {
  title: string;
  searchQuery?: string;
  mediaType: "movie" | "tv";
  releaseYear: number;
  chronologyOrder: number;
  timelineLabel: string;
  group?: string;
  note?: string;
  resolvedMedia?: MediaItem;
}

export interface SharedUniverse {
  id: string;
  name: string;
  shortName: string;
  category: Exclude<UniverseCategory, "all">;
  tagline: string;
  description: string;
  originYear: number;
  accentColor: string;
  isDynamicCollection?: boolean;
  entries: UniverseEntry[];
}

export const UNIVERSE_CATEGORIES: Array<{ id: UniverseCategory; label: string }> = [
  { id: "all", label: "All Universes" },
  { id: "superhero", label: "Superhero" },
  { id: "scifi", label: "Sci-Fi" },
  { id: "horror", label: "Horror" },
  { id: "fantasy", label: "Fantasy" },
  { id: "action", label: "Action & Drama" },
];

export const SHARED_UNIVERSES: SharedUniverse[] = [
  {
    id: "mcu",
    name: "Marvel Cinematic Universe",
    shortName: "MCU",
    category: "superhero",
    tagline: "The Infinity Saga & The Multiverse Saga",
    description:
      "Follow Earth's Mightiest Heroes from WWII to the Multiverse across interconnected films and series.",
    originYear: 2008,
    accentColor: "#d6b88a",
    entries: [
      { title: "Captain America: The First Avenger", mediaType: "movie", releaseYear: 2011, chronologyOrder: 1, timelineLabel: "1941–1945", group: "The Infinity Saga", note: "Steve Rogers becomes Captain America during WWII." },
      { title: "Agent Carter", mediaType: "tv", releaseYear: 2015, chronologyOrder: 2, timelineLabel: "1946–1947", group: "The Infinity Saga", note: "Peggy Carter works for the SSR after the war." },
      { title: "Captain Marvel", mediaType: "movie", releaseYear: 2019, chronologyOrder: 3, timelineLabel: "1995", group: "The Infinity Saga", note: "Carol Danvers discovers her powers amid the Kree-Skrull conflict." },
      { title: "Iron Man", mediaType: "movie", releaseYear: 2008, chronologyOrder: 4, timelineLabel: "2008", group: "The Infinity Saga", note: "Tony Stark builds the Mark I armor and announces himself as Iron Man." },
      { title: "Iron Man 2", mediaType: "movie", releaseYear: 2010, chronologyOrder: 5, timelineLabel: "2010", group: "The Infinity Saga" },
      { title: "The Incredible Hulk", mediaType: "movie", releaseYear: 2008, chronologyOrder: 6, timelineLabel: "2010", group: "The Infinity Saga" },
      { title: "Thor", mediaType: "movie", releaseYear: 2011, chronologyOrder: 7, timelineLabel: "2010", group: "The Infinity Saga" },
      { title: "The Avengers", mediaType: "movie", releaseYear: 2012, chronologyOrder: 8, timelineLabel: "2012", group: "The Infinity Saga", note: "The Battle of New York unites the original six Avengers." },
      { title: "Iron Man 3", mediaType: "movie", releaseYear: 2013, chronologyOrder: 9, timelineLabel: "Dec 2012", group: "The Infinity Saga" },
      { title: "Thor: The Dark World", mediaType: "movie", releaseYear: 2013, chronologyOrder: 10, timelineLabel: "2013", group: "The Infinity Saga" },
      { title: "Captain America: The Winter Soldier", mediaType: "movie", releaseYear: 2014, chronologyOrder: 11, timelineLabel: "2014", group: "The Infinity Saga" },
      { title: "Guardians of the Galaxy", mediaType: "movie", releaseYear: 2014, chronologyOrder: 12, timelineLabel: "2014", group: "The Infinity Saga" },
      { title: "Guardians of the Galaxy Vol. 2", mediaType: "movie", releaseYear: 2017, chronologyOrder: 13, timelineLabel: "2014", group: "The Infinity Saga" },
      { title: "Avengers: Age of Ultron", mediaType: "movie", releaseYear: 2015, chronologyOrder: 14, timelineLabel: "2015", group: "The Infinity Saga" },
      { title: "Ant-Man", mediaType: "movie", releaseYear: 2015, chronologyOrder: 15, timelineLabel: "2015", group: "The Infinity Saga" },
      { title: "Captain America: Civil War", mediaType: "movie", releaseYear: 2016, chronologyOrder: 16, timelineLabel: "2016", group: "The Infinity Saga" },
      { title: "Black Widow", mediaType: "movie", releaseYear: 2021, chronologyOrder: 17, timelineLabel: "2016", group: "The Infinity Saga", note: "Set immediately after Civil War." },
      { title: "Black Panther", mediaType: "movie", releaseYear: 2018, chronologyOrder: 18, timelineLabel: "2016", group: "The Infinity Saga" },
      { title: "Spider-Man: Homecoming", mediaType: "movie", releaseYear: 2017, chronologyOrder: 19, timelineLabel: "2016", group: "The Infinity Saga" },
      { title: "Doctor Strange", mediaType: "movie", releaseYear: 2016, chronologyOrder: 20, timelineLabel: "2016–2017", group: "The Infinity Saga" },
      { title: "Thor: Ragnarok", mediaType: "movie", releaseYear: 2017, chronologyOrder: 21, timelineLabel: "2017", group: "The Infinity Saga" },
      { title: "Ant-Man and the Wasp", mediaType: "movie", releaseYear: 2018, chronologyOrder: 22, timelineLabel: "2018", group: "The Infinity Saga" },
      { title: "Avengers: Infinity War", mediaType: "movie", releaseYear: 2018, chronologyOrder: 23, timelineLabel: "2018", group: "The Infinity Saga", note: "Thanos completes the Infinity Gauntlet." },
      { title: "Avengers: Endgame", mediaType: "movie", releaseYear: 2019, chronologyOrder: 24, timelineLabel: "2018–2023", group: "The Infinity Saga" },
      { title: "Loki", mediaType: "tv", releaseYear: 2021, chronologyOrder: 25, timelineLabel: "Outside Time", group: "The Multiverse Saga", note: "Follows the 2012 variant escaped during Endgame." },
      { title: "WandaVision", mediaType: "tv", releaseYear: 2021, chronologyOrder: 26, timelineLabel: "Late 2023", group: "The Multiverse Saga" },
      { title: "The Falcon and the Winter Soldier", mediaType: "tv", releaseYear: 2021, chronologyOrder: 27, timelineLabel: "2024", group: "The Multiverse Saga" },
      { title: "Shang-Chi and the Legend of the Ten Rings", mediaType: "movie", releaseYear: 2021, chronologyOrder: 28, timelineLabel: "2024", group: "The Multiverse Saga" },
      { title: "Eternals", mediaType: "movie", releaseYear: 2021, chronologyOrder: 29, timelineLabel: "2024", group: "The Multiverse Saga" },
      { title: "Spider-Man: Far From Home", mediaType: "movie", releaseYear: 2019, chronologyOrder: 30, timelineLabel: "Summer 2024", group: "The Multiverse Saga" },
      { title: "Spider-Man: No Way Home", mediaType: "movie", releaseYear: 2021, chronologyOrder: 31, timelineLabel: "Late 2024", group: "The Multiverse Saga" },
      { title: "Doctor Strange in the Multiverse of Madness", mediaType: "movie", releaseYear: 2022, chronologyOrder: 32, timelineLabel: "2024", group: "The Multiverse Saga" },
      { title: "Hawkeye", mediaType: "tv", releaseYear: 2021, chronologyOrder: 33, timelineLabel: "Dec 2024", group: "The Multiverse Saga" },
      { title: "Moon Knight", mediaType: "tv", releaseYear: 2022, chronologyOrder: 34, timelineLabel: "2025", group: "The Multiverse Saga" },
      { title: "Black Panther: Wakanda Forever", mediaType: "movie", releaseYear: 2022, chronologyOrder: 35, timelineLabel: "2025", group: "The Multiverse Saga" },
      { title: "Thor: Love and Thunder", mediaType: "movie", releaseYear: 2022, chronologyOrder: 36, timelineLabel: "2025", group: "The Multiverse Saga" },
      { title: "Guardians of the Galaxy Vol. 3", mediaType: "movie", releaseYear: 2023, chronologyOrder: 37, timelineLabel: "2026", group: "The Multiverse Saga" },
      { title: "The Marvels", mediaType: "movie", releaseYear: 2023, chronologyOrder: 38, timelineLabel: "2026", group: "The Multiverse Saga" },
      { title: "Deadpool & Wolverine", mediaType: "movie", releaseYear: 2024, chronologyOrder: 39, timelineLabel: "Multiverse", group: "The Multiverse Saga" },
      { title: "Captain America: Brave New World", mediaType: "movie", releaseYear: 2025, chronologyOrder: 40, timelineLabel: "2026–2027", group: "The Multiverse Saga" },
      { title: "Thunderbolts*", searchQuery: "Thunderbolts", mediaType: "movie", releaseYear: 2025, chronologyOrder: 41, timelineLabel: "2027", group: "The Multiverse Saga" },
    ],
  },
  {
    id: "star-wars",
    name: "Star Wars",
    shortName: "Star Wars",
    category: "scifi",
    tagline: "A Galaxy Far, Far Away in Chronological Order",
    description:
      "Experience the Skywalker Saga, spin-off films, and live-action series from the High Republic to the First Order.",
    originYear: 1977,
    accentColor: "#e6cfa8",
    entries: [
      { title: "The Acolyte", mediaType: "tv", releaseYear: 2024, chronologyOrder: 1, timelineLabel: "132 BBY", group: "High Republic" },
      { title: "Star Wars: Episode I - The Phantom Menace", mediaType: "movie", releaseYear: 1999, chronologyOrder: 2, timelineLabel: "32 BBY", group: "Fall of the Jedi" },
      { title: "Star Wars: Episode II - Attack of the Clones", mediaType: "movie", releaseYear: 2002, chronologyOrder: 3, timelineLabel: "22 BBY", group: "Fall of the Jedi" },
      { title: "Star Wars: The Clone Wars", mediaType: "tv", releaseYear: 2008, chronologyOrder: 4, timelineLabel: "22–19 BBY", group: "Fall of the Jedi" },
      { title: "Star Wars: Episode III - Revenge of the Sith", mediaType: "movie", releaseYear: 2005, chronologyOrder: 5, timelineLabel: "19 BBY", group: "Fall of the Jedi" },
      { title: "Star Wars: The Bad Batch", mediaType: "tv", releaseYear: 2021, chronologyOrder: 6, timelineLabel: "19–18 BBY", group: "Reign of the Empire" },
      { title: "Solo: A Star Wars Story", mediaType: "movie", releaseYear: 2018, chronologyOrder: 7, timelineLabel: "13–10 BBY", group: "Reign of the Empire" },
      { title: "Obi-Wan Kenobi", mediaType: "tv", releaseYear: 2022, chronologyOrder: 8, timelineLabel: "9 BBY", group: "Reign of the Empire" },
      { title: "Andor", mediaType: "tv", releaseYear: 2022, chronologyOrder: 9, timelineLabel: "5–0 BBY", group: "Age of Rebellion" },
      { title: "Star Wars Rebels", mediaType: "tv", releaseYear: 2014, chronologyOrder: 10, timelineLabel: "5–1 BBY", group: "Age of Rebellion" },
      { title: "Rogue One: A Star Wars Story", mediaType: "movie", releaseYear: 2016, chronologyOrder: 11, timelineLabel: "0 BBY", group: "Age of Rebellion", note: "Ends moments before A New Hope." },
      { title: "Star Wars", searchQuery: "Star Wars Episode IV A New Hope", mediaType: "movie", releaseYear: 1977, chronologyOrder: 12, timelineLabel: "0 BBY / ABY", group: "Age of Rebellion" },
      { title: "The Empire Strikes Back", mediaType: "movie", releaseYear: 1980, chronologyOrder: 13, timelineLabel: "3 ABY", group: "Age of Rebellion" },
      { title: "Return of the Jedi", mediaType: "movie", releaseYear: 1983, chronologyOrder: 14, timelineLabel: "4 ABY", group: "Age of Rebellion" },
      { title: "The Mandalorian", mediaType: "tv", releaseYear: 2019, chronologyOrder: 15, timelineLabel: "9 ABY", group: "New Republic" },
      { title: "The Book of Boba Fett", mediaType: "tv", releaseYear: 2021, chronologyOrder: 16, timelineLabel: "9 ABY", group: "New Republic" },
      { title: "Ahsoka", mediaType: "tv", releaseYear: 2023, chronologyOrder: 17, timelineLabel: "9–11 ABY", group: "New Republic" },
      { title: "Star Wars: The Force Awakens", mediaType: "movie", releaseYear: 2015, chronologyOrder: 18, timelineLabel: "34 ABY", group: "Rise of the First Order" },
      { title: "Star Wars: The Last Jedi", mediaType: "movie", releaseYear: 2017, chronologyOrder: 19, timelineLabel: "34 ABY", group: "Rise of the First Order" },
      { title: "Star Wars: The Rise of Skywalker", mediaType: "movie", releaseYear: 2019, chronologyOrder: 20, timelineLabel: "35 ABY", group: "Rise of the First Order" },
    ],
  },
  {
    id: "conjuring",
    name: "The Conjuring Universe",
    shortName: "Conjuring",
    category: "horror",
    tagline: "Case Files of Ed & Lorraine Warren",
    description:
      "Watch the supernatural horror universe in exact in-universe chronological order from 1952 Romania to the 1980s.",
    originYear: 2013,
    accentColor: "#e06c75",
    entries: [
      { title: "The Nun", mediaType: "movie", releaseYear: 2018, chronologyOrder: 1, timelineLabel: "1952", note: "Origin of Valak at Cârța Monastery in Romania." },
      { title: "Annabelle: Creation", mediaType: "movie", releaseYear: 2017, chronologyOrder: 2, timelineLabel: "1955", note: "How the Annabelle doll became possessed." },
      { title: "The Nun II", mediaType: "movie", releaseYear: 2023, chronologyOrder: 3, timelineLabel: "1956", note: "Sister Irene confronts Valak in France." },
      { title: "Annabelle", mediaType: "movie", releaseYear: 2014, chronologyOrder: 4, timelineLabel: "1967", note: "The Form family encounters the cursed doll." },
      { title: "The Conjuring", mediaType: "movie", releaseYear: 2013, chronologyOrder: 5, timelineLabel: "1971", note: "Ed & Lorraine Warren investigate the Perron farmhouse." },
      { title: "Annabelle Comes Home", mediaType: "movie", releaseYear: 2019, chronologyOrder: 6, timelineLabel: "1972", note: "The doll awakens spirits inside the Warrens' artifact room." },
      { title: "The Curse of La Llorona", mediaType: "movie", releaseYear: 2019, chronologyOrder: 7, timelineLabel: "1973", note: "Adjacent spin-off featuring Father Perez." },
      { title: "The Conjuring 2", mediaType: "movie", releaseYear: 2016, chronologyOrder: 8, timelineLabel: "1976–1977", note: "The Enfield poltergeist investigation in London." },
      { title: "The Conjuring: The Devil Made Me Do It", mediaType: "movie", releaseYear: 2021, chronologyOrder: 9, timelineLabel: "1981", note: "The real-life Arne Cheyenne Johnson trial." },
    ],
  },
  {
    id: "monsterverse",
    name: "Monsterverse",
    shortName: "Monsterverse",
    category: "scifi",
    tagline: "Godzilla, Kong & Monarch Titans",
    description:
      "Legendary's shared Titan universe spanning 1973 Skull Island expeditions to Hollow Earth battles.",
    originYear: 2014,
    accentColor: "#7ec699",
    entries: [
      { title: "Kong: Skull Island", mediaType: "movie", releaseYear: 2017, chronologyOrder: 1, timelineLabel: "1973", note: "Monarch discovers Kong on Skull Island." },
      { title: "Skull Island", mediaType: "tv", releaseYear: 2023, chronologyOrder: 2, timelineLabel: "1993", note: "Animated survival series set on Skull Island." },
      { title: "Godzilla", mediaType: "movie", releaseYear: 2014, chronologyOrder: 3, timelineLabel: "2014", note: "Godzilla emerges in San Francisco to fight the MUTOs." },
      { title: "Monarch: Legacy of Monsters", mediaType: "tv", releaseYear: 2023, chronologyOrder: 4, timelineLabel: "1950s / 2015", note: "Bridges Monarch's origins with the 2014 San Francisco aftermath." },
      { title: "Godzilla: King of the Monsters", mediaType: "movie", releaseYear: 2019, chronologyOrder: 5, timelineLabel: "2019", note: "King Ghidorah awakens the Titans." },
      { title: "Godzilla vs. Kong", mediaType: "movie", releaseYear: 2021, chronologyOrder: 6, timelineLabel: "2024", note: "The two alphas clash and uncover Hollow Earth." },
      { title: "Godzilla x Kong: The New Empire", mediaType: "movie", releaseYear: 2024, chronologyOrder: 7, timelineLabel: "2027", note: "Godzilla and Kong unite against Skar King." },
    ],
  },
  {
    id: "dceu",
    name: "DC Extended Universe",
    shortName: "DCEU",
    category: "superhero",
    tagline: "Worlds of DC Timeline",
    description:
      "The interconnected DC superhero slate from Diana Prince's WWI origins to The Flash's multiverse reset.",
    originYear: 2013,
    accentColor: "#6ea8fe",
    entries: [
      { title: "Wonder Woman", mediaType: "movie", releaseYear: 2017, chronologyOrder: 1, timelineLabel: "1918" },
      { title: "Wonder Woman 1984", mediaType: "movie", releaseYear: 2020, chronologyOrder: 2, timelineLabel: "1984" },
      { title: "Man of Steel", mediaType: "movie", releaseYear: 2013, chronologyOrder: 3, timelineLabel: "2013" },
      { title: "Batman v Superman: Dawn of Justice", mediaType: "movie", releaseYear: 2016, chronologyOrder: 4, timelineLabel: "2015" },
      { title: "Suicide Squad", mediaType: "movie", releaseYear: 2016, chronologyOrder: 5, timelineLabel: "2016" },
      { title: "Zack Snyder's Justice League", mediaType: "movie", releaseYear: 2021, chronologyOrder: 6, timelineLabel: "2017" },
      { title: "Aquaman", mediaType: "movie", releaseYear: 2018, chronologyOrder: 7, timelineLabel: "2018" },
      { title: "Shazam!", mediaType: "movie", releaseYear: 2019, chronologyOrder: 8, timelineLabel: "2018" },
      { title: "Birds of Prey", mediaType: "movie", releaseYear: 2020, chronologyOrder: 9, timelineLabel: "2020" },
      { title: "The Suicide Squad", mediaType: "movie", releaseYear: 2021, chronologyOrder: 10, timelineLabel: "2021" },
      { title: "Peacemaker", mediaType: "tv", releaseYear: 2022, chronologyOrder: 11, timelineLabel: "2021" },
      { title: "Black Adam", mediaType: "movie", releaseYear: 2022, chronologyOrder: 12, timelineLabel: "2022" },
      { title: "Shazam! Fury of the Gods", mediaType: "movie", releaseYear: 2023, chronologyOrder: 13, timelineLabel: "2023" },
      { title: "The Flash", mediaType: "movie", releaseYear: 2023, chronologyOrder: 14, timelineLabel: "2023" },
      { title: "Blue Beetle", mediaType: "movie", releaseYear: 2023, chronologyOrder: 15, timelineLabel: "2023" },
      { title: "Aquaman and the Lost Kingdom", mediaType: "movie", releaseYear: 2023, chronologyOrder: 16, timelineLabel: "2023" },
    ],
  },
  {
    id: "x-men",
    name: "X-Men Film Universe",
    shortName: "X-Men",
    category: "superhero",
    tagline: "Mutant Timeline Across Decades",
    description:
      "Navigate the sprawling mutant saga from 1962 Cuba through the Days of Future Past timeline split.",
    originYear: 2000,
    accentColor: "#f0c674",
    entries: [
      { title: "X-Men: First Class", mediaType: "movie", releaseYear: 2011, chronologyOrder: 1, timelineLabel: "1962" },
      { title: "X-Men: Days of Future Past", mediaType: "movie", releaseYear: 2014, chronologyOrder: 2, timelineLabel: "1973 / 2023" },
      { title: "X-Men Origins: Wolverine", mediaType: "movie", releaseYear: 2009, chronologyOrder: 3, timelineLabel: "1979" },
      { title: "X-Men: Apocalypse", mediaType: "movie", releaseYear: 2016, chronologyOrder: 4, timelineLabel: "1983" },
      { title: "Dark Phoenix", mediaType: "movie", releaseYear: 2019, chronologyOrder: 5, timelineLabel: "1992" },
      { title: "X-Men", mediaType: "movie", releaseYear: 2000, chronologyOrder: 6, timelineLabel: "2000" },
      { title: "X2", mediaType: "movie", releaseYear: 2003, chronologyOrder: 7, timelineLabel: "2003" },
      { title: "X-Men: The Last Stand", mediaType: "movie", releaseYear: 2006, chronologyOrder: 8, timelineLabel: "2006" },
      { title: "The Wolverine", mediaType: "movie", releaseYear: 2013, chronologyOrder: 9, timelineLabel: "2013" },
      { title: "Deadpool", mediaType: "movie", releaseYear: 2016, chronologyOrder: 10, timelineLabel: "2016" },
      { title: "Deadpool 2", mediaType: "movie", releaseYear: 2018, chronologyOrder: 11, timelineLabel: "2018" },
      { title: "The New Mutants", mediaType: "movie", releaseYear: 2020, chronologyOrder: 12, timelineLabel: "2020s" },
      { title: "Logan", mediaType: "movie", releaseYear: 2017, chronologyOrder: 13, timelineLabel: "2029" },
    ],
  },
  {
    id: "middle-earth",
    name: "Middle-earth Saga",
    shortName: "Middle-earth",
    category: "fantasy",
    tagline: "The Hobbit & The Lord of the Rings",
    description:
      "Journey from Bilbo Baggins' quest to Erebor through Frodo's march to Mount Doom.",
    originYear: 2001,
    accentColor: "#d6b88a",
    entries: [
      { title: "The Hobbit: An Unexpected Journey", mediaType: "movie", releaseYear: 2012, chronologyOrder: 1, timelineLabel: "T.A. 2941" },
      { title: "The Hobbit: The Desolation of Smaug", mediaType: "movie", releaseYear: 2013, chronologyOrder: 2, timelineLabel: "T.A. 2941" },
      { title: "The Hobbit: The Battle of the Five Armies", mediaType: "movie", releaseYear: 2014, chronologyOrder: 3, timelineLabel: "T.A. 2941" },
      { title: "The Lord of the Rings: The Fellowship of the Ring", mediaType: "movie", releaseYear: 2001, chronologyOrder: 4, timelineLabel: "T.A. 3001–3019" },
      { title: "The Lord of the Rings: The Two Towers", mediaType: "movie", releaseYear: 2002, chronologyOrder: 5, timelineLabel: "T.A. 3019" },
      { title: "The Lord of the Rings: The Return of the King", mediaType: "movie", releaseYear: 2003, chronologyOrder: 6, timelineLabel: "T.A. 3019" },
    ],
  },
  {
    id: "wizarding-world",
    name: "Wizarding World",
    shortName: "Wizarding World",
    category: "fantasy",
    tagline: "Fantastic Beasts & Harry Potter",
    description:
      "Chronological magic from 1926 New York and Grindelwald's rise to the Battle of Hogwarts.",
    originYear: 2001,
    accentColor: "#b89ae6",
    entries: [
      { title: "Fantastic Beasts and Where to Find Them", mediaType: "movie", releaseYear: 2016, chronologyOrder: 1, timelineLabel: "1926" },
      { title: "Fantastic Beasts: The Crimes of Grindelwald", mediaType: "movie", releaseYear: 2018, chronologyOrder: 2, timelineLabel: "1927" },
      { title: "Fantastic Beasts: The Secrets of Dumbledore", mediaType: "movie", releaseYear: 2022, chronologyOrder: 3, timelineLabel: "1932" },
      { title: "Harry Potter and the Philosopher's Stone", mediaType: "movie", releaseYear: 2001, chronologyOrder: 4, timelineLabel: "1991–1992" },
      { title: "Harry Potter and the Chamber of Secrets", mediaType: "movie", releaseYear: 2002, chronologyOrder: 5, timelineLabel: "1992–1993" },
      { title: "Harry Potter and the Prisoner of Azkaban", mediaType: "movie", releaseYear: 2004, chronologyOrder: 6, timelineLabel: "1993–1994" },
      { title: "Harry Potter and the Goblet of Fire", mediaType: "movie", releaseYear: 2005, chronologyOrder: 7, timelineLabel: "1994–1995" },
      { title: "Harry Potter and the Order of the Phoenix", mediaType: "movie", releaseYear: 2007, chronologyOrder: 8, timelineLabel: "1995–1996" },
      { title: "Harry Potter and the Half-Blood Prince", mediaType: "movie", releaseYear: 2009, chronologyOrder: 9, timelineLabel: "1996–1997" },
      { title: "Harry Potter and the Deathly Hallows: Part 1", mediaType: "movie", releaseYear: 2010, chronologyOrder: 10, timelineLabel: "1997–1998" },
      { title: "Harry Potter and the Deathly Hallows: Part 2", mediaType: "movie", releaseYear: 2011, chronologyOrder: 11, timelineLabel: "1998" },
    ],
  },
  {
    id: "alien-predator",
    name: "Alien vs. Predator Universe",
    shortName: "Alien / Predator",
    category: "scifi",
    tagline: "Xenomorphs & Yautja Chronology",
    description:
      "Spanning 1719 Comanche hunting grounds to deep-space Weyland-Yutani expeditions in 2381.",
    originYear: 1979,
    accentColor: "#7ec699",
    entries: [
      { title: "Prey", mediaType: "movie", releaseYear: 2022, chronologyOrder: 1, timelineLabel: "1719" },
      { title: "Predator", mediaType: "movie", releaseYear: 1987, chronologyOrder: 2, timelineLabel: "1987" },
      { title: "Predator 2", mediaType: "movie", releaseYear: 1990, chronologyOrder: 3, timelineLabel: "1997" },
      { title: "Alien vs. Predator", mediaType: "movie", releaseYear: 2004, chronologyOrder: 4, timelineLabel: "2004" },
      { title: "Aliens vs Predator: Requiem", mediaType: "movie", releaseYear: 2007, chronologyOrder: 5, timelineLabel: "2004" },
      { title: "Predators", mediaType: "movie", releaseYear: 2010, chronologyOrder: 6, timelineLabel: "2010" },
      { title: "The Predator", mediaType: "movie", releaseYear: 2018, chronologyOrder: 7, timelineLabel: "2018" },
      { title: "Prometheus", mediaType: "movie", releaseYear: 2012, chronologyOrder: 8, timelineLabel: "2093" },
      { title: "Alien: Covenant", mediaType: "movie", releaseYear: 2017, chronologyOrder: 9, timelineLabel: "2104" },
      { title: "Alien", mediaType: "movie", releaseYear: 1979, chronologyOrder: 10, timelineLabel: "2122" },
      { title: "Alien: Romulus", mediaType: "movie", releaseYear: 2024, chronologyOrder: 11, timelineLabel: "2142" },
      { title: "Aliens", mediaType: "movie", releaseYear: 1986, chronologyOrder: 12, timelineLabel: "2179" },
      { title: "Alien³", searchQuery: "Alien 3", mediaType: "movie", releaseYear: 1992, chronologyOrder: 13, timelineLabel: "2179" },
      { title: "Alien Resurrection", mediaType: "movie", releaseYear: 1997, chronologyOrder: 14, timelineLabel: "2381" },
    ],
  },
  {
    id: "fast-furious",
    name: "Fast & Furious",
    shortName: "Fast Saga",
    category: "action",
    tagline: "The Complete Street-to-Global Timeline",
    description:
      "Note how Tokyo Drift fits chronologically after Fast & Furious 6.",
    originYear: 2001,
    accentColor: "#f0a25e",
    entries: [
      { title: "The Fast and the Furious", mediaType: "movie", releaseYear: 2001, chronologyOrder: 1, timelineLabel: "2001" },
      { title: "2 Fast 2 Furious", mediaType: "movie", releaseYear: 2003, chronologyOrder: 2, timelineLabel: "2003" },
      { title: "Fast & Furious", mediaType: "movie", releaseYear: 2009, chronologyOrder: 3, timelineLabel: "2009" },
      { title: "Fast Five", mediaType: "movie", releaseYear: 2011, chronologyOrder: 4, timelineLabel: "2011" },
      { title: "Fast & Furious 6", mediaType: "movie", releaseYear: 2013, chronologyOrder: 5, timelineLabel: "2013" },
      { title: "The Fast and the Furious: Tokyo Drift", mediaType: "movie", releaseYear: 2006, chronologyOrder: 6, timelineLabel: "2014", note: "Set chronologically between Fast 6 and Furious 7." },
      { title: "Furious 7", mediaType: "movie", releaseYear: 2015, chronologyOrder: 7, timelineLabel: "2015" },
      { title: "The Fate of the Furious", mediaType: "movie", releaseYear: 2017, chronologyOrder: 8, timelineLabel: "2017" },
      { title: "Fast & Furious Presents: Hobbs & Shaw", mediaType: "movie", releaseYear: 2019, chronologyOrder: 9, timelineLabel: "2019" },
      { title: "F9", mediaType: "movie", releaseYear: 2021, chronologyOrder: 10, timelineLabel: "2021" },
      { title: "Fast X", mediaType: "movie", releaseYear: 2023, chronologyOrder: 11, timelineLabel: "2023" },
    ],
  },
  {
    id: "eastrail-177",
    name: "Eastrail 177 Trilogy",
    shortName: "Unbreakable",
    category: "superhero",
    tagline: "M. Night Shyamalan's Grounded Superhero Trilogy",
    description:
      "Three interconnected thrillers bound together by the Eastrail 177 train crash.",
    originYear: 2000,
    accentColor: "#d6b88a",
    entries: [
      { title: "Unbreakable", mediaType: "movie", releaseYear: 2000, chronologyOrder: 1, timelineLabel: "2000" },
      { title: "Split", mediaType: "movie", releaseYear: 2016, chronologyOrder: 2, timelineLabel: "2016" },
      { title: "Glass", mediaType: "movie", releaseYear: 2019, chronologyOrder: 3, timelineLabel: "2019" },
    ],
  },
  {
    id: "miyagi-verse",
    name: "The Miyagi-verse",
    shortName: "Karate Kid",
    category: "action",
    tagline: "The Karate Kid & Cobra Kai Continuity",
    description:
      "From All Valley 1984 to Cobra Kai and Karate Kid: Legends.",
    originYear: 1984,
    accentColor: "#e6cfa8",
    entries: [
      { title: "The Karate Kid", mediaType: "movie", releaseYear: 1984, chronologyOrder: 1, timelineLabel: "1984" },
      { title: "The Karate Kid Part II", mediaType: "movie", releaseYear: 1986, chronologyOrder: 2, timelineLabel: "1985" },
      { title: "The Karate Kid Part III", mediaType: "movie", releaseYear: 1989, chronologyOrder: 3, timelineLabel: "1985" },
      { title: "The Next Karate Kid", mediaType: "movie", releaseYear: 1994, chronologyOrder: 4, timelineLabel: "1994" },
      { title: "The Karate Kid", mediaType: "movie", releaseYear: 2010, chronologyOrder: 5, timelineLabel: "2010", note: "Mr. Han's story connects in Karate Kid: Legends." },
      { title: "Cobra Kai", mediaType: "tv", releaseYear: 2018, chronologyOrder: 6, timelineLabel: "2018–2025" },
      { title: "Karate Kid: Legends", mediaType: "movie", releaseYear: 2025, chronologyOrder: 7, timelineLabel: "2025" },
    ],
  },
  {
    id: "rocky-creed",
    name: "Rocky & Creed",
    shortName: "Rocky / Creed",
    category: "action",
    tagline: "The Complete Boxing Legacy",
    description:
      "Follow Rocky Balboa and Adonis Creed across nine theatrical chapters.",
    originYear: 1976,
    accentColor: "#d6b88a",
    entries: [
      { title: "Rocky", mediaType: "movie", releaseYear: 1976, chronologyOrder: 1, timelineLabel: "1975–1976" },
      { title: "Rocky II", mediaType: "movie", releaseYear: 1979, chronologyOrder: 2, timelineLabel: "1976" },
      { title: "Rocky III", mediaType: "movie", releaseYear: 1982, chronologyOrder: 3, timelineLabel: "1981" },
      { title: "Rocky IV", mediaType: "movie", releaseYear: 1985, chronologyOrder: 4, timelineLabel: "1985" },
      { title: "Rocky V", mediaType: "movie", releaseYear: 1990, chronologyOrder: 5, timelineLabel: "1990" },
      { title: "Rocky Balboa", mediaType: "movie", releaseYear: 2006, chronologyOrder: 6, timelineLabel: "2006" },
      { title: "Creed", mediaType: "movie", releaseYear: 2015, chronologyOrder: 7, timelineLabel: "2015" },
      { title: "Creed II", mediaType: "movie", releaseYear: 2018, chronologyOrder: 8, timelineLabel: "2018" },
      { title: "Creed III", mediaType: "movie", releaseYear: 2023, chronologyOrder: 9, timelineLabel: "2023" },
    ],
  },
  {
    id: "insidious",
    name: "Insidious Universe",
    shortName: "Insidious",
    category: "horror",
    tagline: "The Further & Elise Rainier Timeline",
    description:
      "Watch the Lambert family and Elise Rainier's paranormal investigations in chronological order—starting with the prequels before the 2010 original.",
    originYear: 2010,
    accentColor: "#e06c75",
    entries: [
      { title: "Insidious: Chapter 3", mediaType: "movie", releaseYear: 2015, chronologyOrder: 1, timelineLabel: "2007", note: "Prequel: Elise helps Quinn Brenner after she tries to contact her late mother." },
      { title: "Insidious: The Last Key", mediaType: "movie", releaseYear: 2018, chronologyOrder: 2, timelineLabel: "1953 / 2010", note: "Elise returns to her childhood home in New Mexico, leading right into the Lambert case." },
      { title: "Insidious", mediaType: "movie", releaseYear: 2010, chronologyOrder: 3, timelineLabel: "2010", note: "Josh and Renai Lambert fight to rescue Dalton from The Further." },
      { title: "Insidious: Chapter 2", mediaType: "movie", releaseYear: 2013, chronologyOrder: 4, timelineLabel: "2010", note: "Picks up immediately after the first film as the Lamberts uncover Josh's childhood secret." },
      { title: "Insidious: The Red Door", mediaType: "movie", releaseYear: 2023, chronologyOrder: 5, timelineLabel: "2020", note: "Ten years later, Josh and Dalton confront their repressed past." },
    ],
  },
  {
    id: "transformers",
    name: "Transformers",
    shortName: "Transformers",
    category: "scifi",
    tagline: "Cybertron to Earth Chronological Order",
    description:
      "Follow the Autobots and Decepticons from Cybertron's fall and the 1980s/90s prequels through the Bayverse saga.",
    originYear: 2007,
    accentColor: "#6ea8fe",
    entries: [
      { title: "Transformers One", mediaType: "movie", releaseYear: 2024, chronologyOrder: 1, timelineLabel: "Ancient Cybertron", note: "Origin story of Orion Pax and D-16." },
      { title: "Bumblebee", mediaType: "movie", releaseYear: 2018, chronologyOrder: 2, timelineLabel: "1987" },
      { title: "Transformers: Rise of the Beasts", mediaType: "movie", releaseYear: 2023, chronologyOrder: 3, timelineLabel: "1994" },
      { title: "Transformers", mediaType: "movie", releaseYear: 2007, chronologyOrder: 4, timelineLabel: "2007" },
      { title: "Transformers: Revenge of the Fallen", mediaType: "movie", releaseYear: 2009, chronologyOrder: 5, timelineLabel: "2009" },
      { title: "Transformers: Dark of the Moon", mediaType: "movie", releaseYear: 2011, chronologyOrder: 6, timelineLabel: "2011" },
      { title: "Transformers: Age of Extinction", mediaType: "movie", releaseYear: 2014, chronologyOrder: 7, timelineLabel: "2014" },
      { title: "Transformers: The Last Knight", mediaType: "movie", releaseYear: 2017, chronologyOrder: 8, timelineLabel: "2017" },
    ],
  },
  {
    id: "jurassic",
    name: "Jurassic Park & World",
    shortName: "Jurassic",
    category: "scifi",
    tagline: "Isla Nublar to Dominion",
    description:
      "Every Jurassic Park and Jurassic World film in chronological sequence.",
    originYear: 1993,
    accentColor: "#7ec699",
    entries: [
      { title: "Jurassic Park", mediaType: "movie", releaseYear: 1993, chronologyOrder: 1, timelineLabel: "1993" },
      { title: "The Lost World: Jurassic Park", mediaType: "movie", releaseYear: 1997, chronologyOrder: 2, timelineLabel: "1997" },
      { title: "Jurassic Park III", mediaType: "movie", releaseYear: 2001, chronologyOrder: 3, timelineLabel: "2001" },
      { title: "Jurassic World", mediaType: "movie", releaseYear: 2015, chronologyOrder: 4, timelineLabel: "2015" },
      { title: "Jurassic World: Fallen Kingdom", mediaType: "movie", releaseYear: 2018, chronologyOrder: 5, timelineLabel: "2018" },
      { title: "Jurassic World Dominion", mediaType: "movie", releaseYear: 2022, chronologyOrder: 6, timelineLabel: "2022" },
    ],
  },
  {
    id: "john-wick",
    name: "John Wick Universe",
    shortName: "John Wick",
    category: "action",
    tagline: "The Continental & High Table",
    description:
      "From The Continental's 1970s origins to John Wick's war against the High Table.",
    originYear: 2014,
    accentColor: "#d6b88a",
    entries: [
      { title: "The Continental: From the World of John Wick", searchQuery: "The Continental", mediaType: "tv", releaseYear: 2023, chronologyOrder: 1, timelineLabel: "1970s", note: "Young Winston Scott's rise in 1970s New York." },
      { title: "John Wick", mediaType: "movie", releaseYear: 2014, chronologyOrder: 2, timelineLabel: "2014" },
      { title: "John Wick: Chapter 2", mediaType: "movie", releaseYear: 2017, chronologyOrder: 3, timelineLabel: "2014" },
      { title: "John Wick: Chapter 3 - Parabellum", mediaType: "movie", releaseYear: 2019, chronologyOrder: 4, timelineLabel: "2014" },
      { title: "From the World of John Wick: Ballerina", searchQuery: "Ballerina", mediaType: "movie", releaseYear: 2025, chronologyOrder: 5, timelineLabel: "2014–2015", note: "Takes place between Chapter 3 and Chapter 4." },
      { title: "John Wick: Chapter 4", mediaType: "movie", releaseYear: 2023, chronologyOrder: 6, timelineLabel: "2015" },
    ],
  },
  {
    id: "stephen-king",
    name: "Stephen King Multiverse",
    shortName: "Stephen King",
    category: "horror",
    tagline: "Castle Rock, Derry, Overlook & The Dark Tower",
    description:
      "Interconnected Stephen King films and series spanning 1850s Jerusalem's Lot, Derry's Pennywise cycle, Castle Rock, The Shining/Overlook line, and The Dark Tower.",
    originYear: 1976,
    accentColor: "#e06c75",
    entries: [
      { title: "Chapelwaite", mediaType: "tv", releaseYear: 2021, chronologyOrder: 1, timelineLabel: "1850s", group: "Jerusalem's Lot", note: "Gothic prequel to Salem's Lot." },
      { title: "1922", mediaType: "movie", releaseYear: 2017, chronologyOrder: 2, timelineLabel: "1922" },
      { title: "The Green Mile", mediaType: "movie", releaseYear: 1999, chronologyOrder: 3, timelineLabel: "1935" },
      { title: "The Shawshank Redemption", mediaType: "movie", releaseYear: 1994, chronologyOrder: 4, timelineLabel: "1947–1966" },
      { title: "Stand by Me", mediaType: "movie", releaseYear: 1986, chronologyOrder: 5, timelineLabel: "1959", group: "Castle Rock" },
      { title: "Hearts in Atlantis", mediaType: "movie", releaseYear: 2001, chronologyOrder: 6, timelineLabel: "1960", group: "The Dark Tower" },
      { title: "IT: Welcome to Derry", searchQuery: "Welcome to Derry", mediaType: "tv", releaseYear: 2025, chronologyOrder: 7, timelineLabel: "1962", group: "Derry / Pennywise", note: "Prequel exploring Pennywise's earlier cycle." },
      { title: "Carrie", mediaType: "movie", releaseYear: 1976, chronologyOrder: 8, timelineLabel: "1976" },
      { title: "Salem's Lot", mediaType: "tv", releaseYear: 1979, chronologyOrder: 9, timelineLabel: "1970s", group: "Jerusalem's Lot" },
      { title: "The Shining", mediaType: "movie", releaseYear: 1980, chronologyOrder: 10, timelineLabel: "1979–1980", group: "Overlook Hotel", note: "Jack Torrance's winter at the Overlook Hotel." },
      { title: "Christine", mediaType: "movie", releaseYear: 1983, chronologyOrder: 11, timelineLabel: "1978–1979" },
      { title: "Cujo", mediaType: "movie", releaseYear: 1983, chronologyOrder: 12, timelineLabel: "1983", group: "Castle Rock" },
      { title: "Firestarter", mediaType: "movie", releaseYear: 1984, chronologyOrder: 13, timelineLabel: "1984" },
      { title: "Silver Bullet", mediaType: "movie", releaseYear: 1985, chronologyOrder: 14, timelineLabel: "1976" },
      { title: "Pet Sematary", mediaType: "movie", releaseYear: 1989, chronologyOrder: 15, timelineLabel: "1989" },
      { title: "It", searchQuery: "It", mediaType: "movie", releaseYear: 2017, chronologyOrder: 16, timelineLabel: "1989", group: "Derry / Pennywise", note: "The Losers' Club faces Pennywise." },
      { title: "Misery", mediaType: "movie", releaseYear: 1990, chronologyOrder: 17, timelineLabel: "1990" },
      { title: "Needful Things", mediaType: "movie", releaseYear: 1993, chronologyOrder: 18, timelineLabel: "1991", group: "Castle Rock" },
      { title: "The Mist", mediaType: "movie", releaseYear: 2007, chronologyOrder: 19, timelineLabel: "2007", group: "The Dark Tower", note: "A Todash-space dimensional tear engulfs a Maine town." },
      { title: "1408", mediaType: "movie", releaseYear: 2007, chronologyOrder: 20, timelineLabel: "2007", group: "Overlook Hotel" },
      { title: "It Chapter Two", mediaType: "movie", releaseYear: 2019, chronologyOrder: 21, timelineLabel: "2016", group: "Derry / Pennywise" },
      { title: "Mr. Mercedes", mediaType: "tv", releaseYear: 2017, chronologyOrder: 22, timelineLabel: "2017–2019", group: "Holly Gibney" },
      { title: "Castle Rock", mediaType: "tv", releaseYear: 2018, chronologyOrder: 23, timelineLabel: "2018–2019", group: "Castle Rock", note: "Anthology weaving characters & lore from Maine." },
      { title: "Doctor Sleep", mediaType: "movie", releaseYear: 2019, chronologyOrder: 24, timelineLabel: "2019", group: "Overlook Hotel", note: "Direct sequel to The Shining following adult Dan Torrance." },
      { title: "The Outsider", mediaType: "tv", releaseYear: 2020, chronologyOrder: 25, timelineLabel: "2020", group: "Holly Gibney", note: "Features Holly Gibney from Mr. Mercedes." },
      { title: "The Dark Tower", mediaType: "movie", releaseYear: 2017, chronologyOrder: 26, timelineLabel: "All Worlds", group: "The Dark Tower", note: "The nexus connecting the Stephen King Multiverse." },
    ],
  },
  {
    id: "sony-spiderman",
    name: "Sony's Spider-Man Universe",
    shortName: "Sony Spider-Verse",
    category: "superhero",
    tagline: "Venom, Morbius, Madame Web & Kraven",
    description:
      "Sony's shared Marvel anti-hero universe in chronological timeline order.",
    originYear: 2018,
    accentColor: "#e06c75",
    entries: [
      { title: "Madame Web", mediaType: "movie", releaseYear: 2024, chronologyOrder: 1, timelineLabel: "2003" },
      { title: "Venom", mediaType: "movie", releaseYear: 2018, chronologyOrder: 2, timelineLabel: "2018" },
      { title: "Venom: Let There Be Carnage", mediaType: "movie", releaseYear: 2021, chronologyOrder: 3, timelineLabel: "2021" },
      { title: "Morbius", mediaType: "movie", releaseYear: 2022, chronologyOrder: 4, timelineLabel: "2022" },
      { title: "Venom: The Last Dance", mediaType: "movie", releaseYear: 2024, chronologyOrder: 5, timelineLabel: "2024" },
      { title: "Kraven the Hunter", mediaType: "movie", releaseYear: 2024, chronologyOrder: 6, timelineLabel: "2024" },
    ],
  },
];

export async function resolveUniverseEntryMedia(
  entry: UniverseEntry
): Promise<MediaItem | null> {
  if (entry.resolvedMedia) return entry.resolvedMedia;

  const cacheKey = `universe:tmdb:${entry.mediaType}:${entry.title.toLowerCase()}:${entry.releaseYear}`;
  const cached = getViewCache<MediaItem>(cacheKey);
  if (cached) return cached;

  const q = entry.searchQuery || entry.title;
  try {
    const res =
      entry.mediaType === "tv"
        ? await searchTv(q, 1)
        : await searchMovies(q, 1);
    const list = res.results || [];
    if (!list.length) return null;

    // Pick closest match by release year & title
    const exactYear = list.find((m) => {
      const y = Number(String(m.releaseDate || m.year || "").slice(0, 4));
      return Math.abs(y - entry.releaseYear) <= 1;
    });
    const best = exactYear || list[0];
    setViewCache(cacheKey, best);
    return best;
  } catch {
    return null;
  }
}

export async function searchDynamicUniverses(
  query: string
): Promise<SharedUniverse[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const cacheKey = `universe:dyn:${q.toLowerCase()}`;
  const cached = getViewCache<SharedUniverse[]>(cacheKey);
  if (cached) return cached;

  try {
    const summaries = await searchCollections(q);
    const top = summaries.slice(0, 5);
    const detailsList = await Promise.all(
      top.map((s) => getCollectionDetails(s.id).catch(() => null))
    );

    const dynamicUniverses: SharedUniverse[] = [];
    for (const col of detailsList) {
      if (!col || !col.parts.length) continue;
      const sortedParts = [...col.parts].sort((a, b) => {
        const da = String(a.releaseDate || a.year || "9999");
        const db = String(b.releaseDate || b.year || "9999");
        return da.localeCompare(db);
      });
      const firstYear = Number(
        String(sortedParts[0]?.releaseDate || sortedParts[0]?.year || "2000").slice(0, 4)
      ) || 2000;

      const shortName = col.name.replace(/\s+Collection$/i, "").trim();
      dynamicUniverses.push({
        id: `tmdb-col-${col.id}`,
        name: col.name,
        shortName,
        category: "action",
        tagline: "TMDB Film Collection Sequence",
        description:
          col.overview ||
          `Complete ${col.parts.length}-film sequence for ${col.name}.`,
        originYear: firstYear,
        accentColor: "#d6b88a",
        isDynamicCollection: true,
        entries: sortedParts.map((part, idx) => {
          const yr =
            Number(String(part.releaseDate || part.year || "").slice(0, 4)) ||
            firstYear;
          return {
            title: part.title || part.name || `Part ${idx + 1}`,
            mediaType: "movie",
            releaseYear: yr,
            chronologyOrder: idx + 1,
            timelineLabel: yr ? String(yr) : `Part ${idx + 1}`,
            note: part.overview || undefined,
            resolvedMedia: part,
          };
        }),
      });
    }

    setViewCache(cacheKey, dynamicUniverses);
    return dynamicUniverses;
  } catch {
    return [];
  }
}
