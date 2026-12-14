// Minimal types for the parts of ESPN's scoreboard JSON that the adapter reads.
// Everything is optional: the feed is unofficial and fields come and go, so the
// adapter must treat every field as possibly missing.

export interface EspnScoreboard {
  events?: EspnEvent[];
}

export interface EspnEvent {
  id?: string;
  date?: string;
  name?: string;
  shortName?: string;
  season?: { year?: number; type?: number; slug?: string };
  competitions?: EspnCompetition[];
  links?: EspnLink[];
  status?: EspnStatus;
}

export interface EspnCompetition {
  id?: string;
  date?: string;
  startDate?: string;
  neutralSite?: boolean;
  competitors?: EspnCompetitor[];
  notes?: { type?: string; headline?: string }[];
  status?: EspnStatus;
  broadcasts?: { market?: string; names?: string[] }[];
  /** Live baseball state. Other sports send down/distance here, which we ignore. */
  situation?: EspnSituation;
}

export interface EspnSituation {
  outs?: number;
  onFirst?: boolean;
  onSecond?: boolean;
  onThird?: boolean;
}

export interface EspnStatus {
  /** Seconds left in the period. */
  clock?: number;
  displayClock?: string;
  period?: number;
  type?: {
    id?: string;
    /** e.g. STATUS_IN_PROGRESS, STATUS_HALFTIME, STATUS_END_PERIOD, STATUS_FINAL. */
    name?: string;
    /** "pre" | "in" | "post". */
    state?: string;
    completed?: boolean;
    description?: string;
    detail?: string;
    shortDetail?: string;
  };
}

export interface EspnCompetitor {
  id?: string;
  homeAway?: string;
  /** A string in scoreboard responses ("24"). */
  score?: string | number;
  team?: EspnTeam;
  records?: { name?: string; type?: string; summary?: string }[];
}

export interface EspnTeam {
  id?: string;
  abbreviation?: string;
  displayName?: string;
  shortDisplayName?: string;
  name?: string;
  location?: string;
  logo?: string;
}

export interface EspnLink {
  rel?: string[];
  href?: string;
}
