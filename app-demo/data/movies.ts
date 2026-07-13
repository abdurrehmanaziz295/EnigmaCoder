export interface Movie {
  id: string;
  title: string;
  year: number;
  rating: string;
  duration: string;
  genres: string[];
  description: string;
}

export const MOVIES: Movie[] = [
  {
    id: "1",
    title: "Midnight Echoes",
    year: 2024,
    rating: "PG-13",
    duration: "2h 3m",
    genres: ["Drama", "Mystery"],
    description:
      "A tense psychological drama exploring memory, regret, and the line between truth and fiction.",
  },
  {
    id: "2",
    title: "Neon Run",
    year: 2025,
    rating: "R",
    duration: "1h 55m",
    genres: ["Action", "Sci-Fi"],
    description:
      "A high-octane chase across a cyber-metropolis as a courier fights to deliver a secret that could topple corporations.",
  },
  {
    id: "3",
    title: "The Quiet Orchard",
    year: 2023,
    rating: "PG",
    duration: "1h 42m",
    genres: ["Family", "Drama"],
    description:
      "A warm, intimate story about a family rebuilding their lives on an orchard after unexpected loss.",
  },
  {
    id: "4",
    title: "Skyline Thieves",
    year: 2022,
    rating: "PG-13",
    duration: "2h 10m",
    genres: ["Crime", "Thriller"],
    description:
      "A stylish heist film with clever twists and a cityscape playground.",
  },
  {
    id: "5",
    title: "Arcadia Dreams",
    year: 2026,
    rating: "PG-13",
    duration: "2h 18m",
    genres: ["Fantasy", "Adventure"],
    description:
      "A young hero traverses mythical realms to restore balance to a fractured world.",
  },
  {
    id: "6",
    title: "Hollow Signal",
    year: 2020,
    rating: "R",
    duration: "1h 48m",
    genres: ["Horror", "Sci-Fi"],
    description:
      "A drifting research vessel receives a mysterious transmission that unravels their sanity.",
  },
];
