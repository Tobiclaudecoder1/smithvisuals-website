import { Geist, League_Gothic } from "next/font/google";

// Die Schriften der Marke, wie auf der bisherigen smithvisuals.de: League Gothic
// für Headlines (schmal, filmplakat-artig), Geist für Fließtext. Als
// CSS-Variablen, damit `.smith` in globals.css sie über --font-league /
// --font-geist anspricht.
export const leagueGothic = League_Gothic({
  variable: "--font-league-gothic",
  display: "swap",
  subsets: ["latin"],
});

export const geist = Geist({
  variable: "--font-geist-sans",
  display: "swap",
  subsets: ["latin"],
});

export const SMITH_FONT_VARIABLES = `${leagueGothic.variable} ${geist.variable}`;
