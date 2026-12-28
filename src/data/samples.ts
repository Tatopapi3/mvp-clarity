import type { CommitmentOutput, LaneTradeoffs, MVPLane, TradeoffRating } from "@/types/mvp";

/**
 * Three polished example ideas with precomputed, realistic results for every step. They let the whole flow
 * (compare, weights, recommendation, one-page commitment) run with zero AI, which is what the demo does when no
 * API key is configured or the visitor is over the limit.
 */
export interface SampleIdea {
  id: string;
  label: string;
  emoji: string;
  /** One sentence the visitor would have typed (max 280 characters, like the idea box). */
  idea: string;
  blurb: string;
  keywords: string[];
  lanes: MVPLane[];
  tradeoffs: LaneTradeoffs[];
  /** Keyed by lane id. */
  commitments: Record<string, CommitmentOutput>;
}

type Level = TradeoffRating["level"];
const L: Record<"l" | "m" | "h", Level> = { l: "low", m: "medium", h: "high" };

/** [level, explanation] for the five criteria in order: urgency, validation, scope, differentiation, leverage. */
type Row = [["l" | "m" | "h", string], ["l" | "m" | "h", string], ["l" | "m" | "h", string], ["l" | "m" | "h", string], ["l" | "m" | "h", string]];
const r = ([level, explanation]: ["l" | "m" | "h", string]): TradeoffRating => ({ level: L[level], explanation });
const tradeoff = (laneId: string, row: Row): LaneTradeoffs => ({
  laneId,
  userUrgency: r(row[0]),
  easeOfValidation: r(row[1]),
  scopeDiscipline: r(row[2]),
  differentiation: r(row[3]),
  founderLeverage: r(row[4]),
});

const pet: SampleIdea = {
  id: "pet-sitting",
  label: "Pet-sitting marketplace",
  emoji: "🐕",
  idea: "A marketplace that connects busy pet owners with trusted local pet sitters when they travel or work late.",
  blurb: "Owners need someone they trust, sitters need steady bookings. Which side do you start with?",
  keywords: ["pet", "dog", "cat", "sitter", "sitting", "walker", "animal", "vet", "puppy"],
  lanes: [
    { id: "pet-1", targetUser: "Urban professionals who travel for work and own a dog or cat", coreProblem: "They find out about a trip days before leaving and have no sitter they trust, so they pay boarding fees or cancel.", primaryAction: "Send a booking request for specific dates to three vetted sitters in their own neighborhood." },
    { id: "pet-2", targetUser: "Students and retirees who love animals and want a flexible side income", coreProblem: "They can offer sitting but have no steady stream of bookings, and generic gig platforms bury them in listings.", primaryAction: "Publish a one-page sitter profile with availability and rates, and receive booking requests." },
    { id: "pet-3", targetUser: "Owners of senior or medicated pets, such as insulin-dependent dogs or cats on daily pills", coreProblem: "Most sitters will not handle medication, and owners cannot relax away from home when care is complicated.", primaryAction: "Describe the care routine and get matched with sitters who have vet-tech or medication experience." },
  ],
  tradeoffs: [
    tradeoff("pet-1", [
      ["h", "A trip next week with no sitter is a stressful, expensive problem today."],
      ["h", "Ten owners and three sitters in one neighborhood can be tested within a week."],
      ["m", "Booking is simple, but payments, reviews and insurance tempt scope creep."],
      ["l", "Rover and Wag already own this exact space with huge supply."],
      ["m", "Needs sitter supply and trust signals, which is manageable in one area."],
    ]),
    tradeoff("pet-2", [
      ["m", "Sitters want more bookings, but it is a want, not an emergency."],
      ["m", "Easy to recruit sitters, but proving owners will book them takes longer."],
      ["h", "A profile page and a request form is a very small, contained build."],
      ["m", "A friendlier profile helps, but it is not clearly different from other gig sites."],
      ["h", "A solo founder can build and run this alone with simple tools."],
    ]),
    tradeoff("pet-3", [
      ["h", "Owners with medicated pets cannot travel at all without trusted help."],
      ["l", "Recruiting qualified sitters and matching them safely takes weeks of effort."],
      ["l", "Health records, liability and medication rules pull the product toward a clinic."],
      ["h", "Almost no marketplace specializes in medical care, so the gap is real."],
      ["l", "Needs veterinary credentials and insurance partnerships the founder lacks."],
    ]),
  ],
  commitments: {
    "pet-1": {
      targetUser: "Urban professionals in one neighborhood who travel for work and own a dog or cat, and who usually learn about a trip less than a week ahead.",
      coreProblem: "They have no sitter they trust on short notice, so they pay for expensive boarding or cancel the trip.",
      oneActionMVP: "An owner enters the dates and sends one booking request to three vetted sitters in their neighborhood, and the first sitter to accept gets the job.",
      notBuilding: ["In-app payments or payouts", "Reviews and star ratings", "A sitter mobile app", "Pet insurance or liability coverage"],
      biggestRisk: "Owners may still prefer asking friends or a big platform, so no one will trust three strangers from a new site.",
      nextStep: "This week, recruit five sitters from local groups, then ask ten owners in the same neighborhood to book them for a real upcoming trip.",
    },
    "pet-2": {
      targetUser: "Students and retirees in one city who love animals and want a flexible, small side income from pet sitting.",
      coreProblem: "They can offer sitting but have no steady bookings, and large gig platforms bury new sitters in listings.",
      oneActionMVP: "A sitter publishes a one-page profile with availability and rates and receives booking requests by email.",
      notBuilding: ["A search or marketplace homepage", "Owner accounts and saved pets", "Payments or deposits", "Background checks"],
      biggestRisk: "Sitters will list themselves, but no owners will arrive, so the profiles never turn into bookings.",
      nextStep: "This week, build five sitter pages by hand and share each one in two local neighborhood groups, then count the booking requests.",
    },
    "pet-3": {
      targetUser: "Owners of senior or medicated pets who currently skip trips because no sitter will handle daily medication.",
      coreProblem: "Most sitters refuse medical care, and owners cannot relax away from home when the routine is complicated.",
      oneActionMVP: "An owner writes down the care routine and gets matched with one sitter who has vet-tech or medication experience.",
      notBuilding: ["Medical records storage", "Telehealth or vet chat", "A general sitter marketplace", "Medication reminders and device integrations"],
      biggestRisk: "There may be too few qualified sitters to match, and one medical mistake would end trust and bring liability.",
      nextStep: "This week, interview eight owners of medicated pets and three vet techs to confirm that owners would pay a premium and sitters would take the work.",
    },
  },
};

const habit: SampleIdea = {
  id: "habit-tracker",
  label: "Habit tracker for students",
  emoji: "📚",
  idea: "A habit tracker for college students that helps them build study routines and stay consistent during exams.",
  blurb: "Plenty of habit apps exist. Where is the sharpest, smallest place to start?",
  keywords: ["habit", "study", "student", "college", "exam", "routine", "streak", "school", "homework"],
  lanes: [
    { id: "habit-1", targetUser: "First-year college students building their own study routine for the first time", coreProblem: "Without a school schedule, they start the semester motivated and quietly stop studying consistently by week three.", primaryAction: "Choose one study habit, such as 30 focused minutes, and check in each day with a single tap." },
    { id: "habit-2", targetUser: "Students in the two weeks before exams who are cramming under pressure", coreProblem: "They have too many topics and no plan, so they panic and study whatever feels urgent instead of what matters.", primaryAction: "Enter the exam date and topics and get a day-by-day study checklist to tick off." },
    { id: "habit-3", targetUser: "Friend groups and roommates who want to keep each other accountable", coreProblem: "Solo habit apps are easy to ignore, and nobody notices when a streak quietly ends.", primaryAction: "Create a shared habit with friends and see who checked in today." },
  ],
  tradeoffs: [
    tradeoff("habit-1", [
      ["m", "Students feel guilty about slipping, but it rarely feels like an emergency."],
      ["m", "Easy to recruit first-years, but real habit change takes weeks to measure."],
      ["h", "One habit and one daily check-in is about as small as a product can be."],
      ["m", "Many habit apps exist, but few focus on students in their first semester."],
      ["h", "A simple web page with reminders is easy for one person to build and run."],
    ]),
    tradeoff("habit-2", [
      ["h", "Exam week is a hard deadline and the pressure is immediate and real."],
      ["h", "Exams are on the calendar, so you can test with students within days."],
      ["m", "Planning logic is simple at first, but personalizing plans invites scope creep."],
      ["l", "Planners, flashcard apps and study timers already crowd the exam-season market."],
      ["m", "A decent schedule generator is buildable, but quality depends on good content."],
    ]),
    tradeoff("habit-3", [
      ["l", "Nobody urgently needs this, and groups drift away once the novelty fades."],
      ["m", "Groups are easy to reach, but they take time to form and settle."],
      ["l", "Invites, feeds, reactions and notifications quickly turn this into a social app."],
      ["h", "Shared accountability among friends feels fresh compared with solo trackers."],
      ["m", "Multi-user features are doable, but they need real engineering and moderation."],
    ]),
  ],
  commitments: {
    "habit-1": {
      targetUser: "First-year college students who are building their own study routine for the first time and tend to lose consistency by the third week.",
      coreProblem: "Without a fixed school schedule they start motivated, then quietly stop studying regularly.",
      oneActionMVP: "A student picks one study habit, such as 30 focused minutes, and checks in each day with one tap on a single page.",
      notBuilding: ["Multiple habits or custom categories", "Social feeds, friends or leaderboards", "Rewards, points or gamified badges", "A native mobile app"],
      biggestRisk: "Students may enjoy the first few check-ins and then stop opening the page, so the habit never forms.",
      nextStep: "This week, recruit ten first-years, give each a simple shared page and a daily text reminder, and count how many still check in after seven days.",
    },
    "habit-2": {
      targetUser: "Students in the two weeks before a major exam who are cramming across several topics with no clear plan.",
      coreProblem: "They have too many topics and too little time, so they study whatever feels urgent instead of what will matter.",
      oneActionMVP: "A student enters the exam date and topics and gets a day-by-day study checklist to tick off.",
      notBuilding: ["Flashcards or quizzes", "A focus timer or app blocker", "Calendar or LMS integrations", "Personalized AI tutoring"],
      biggestRisk: "Students may already have a plan in their notes app, so a generated checklist adds little over what they do now.",
      nextStep: "This week, ask twelve students with exams coming up for their topics and dates, write each a checklist by hand, and see who actually uses it.",
    },
    "habit-3": {
      targetUser: "Friends and roommates who want to keep each other accountable for studying during a semester.",
      coreProblem: "Solo habit apps are easy to ignore, and nobody notices when a streak quietly ends.",
      oneActionMVP: "A group creates one shared habit and sees who has checked in today on a single page.",
      notBuilding: ["Chat or comments", "Public profiles or discovery", "Notification and reminder settings", "Group challenges and rewards"],
      biggestRisk: "Groups may never form, because someone has to invite friends and everyone has to join before it is useful.",
      nextStep: "This week, ask five existing friend groups to try one shared habit for a week through a shared document, and see which ones keep checking in.",
    },
  },
};

const csa: SampleIdea = {
  id: "farm-box",
  label: "Local-farm CSA box",
  emoji: "🥕",
  idea: "A subscription that delivers a weekly box of seasonal produce from nearby small farms to busy city households.",
  blurb: "Farms want steady customers, households want fresh food. Where does the first dollar come from?",
  keywords: ["farm", "csa", "produce", "vegetable", "food", "grocery", "organic", "subscription", "box", "delivery"],
  lanes: [
    { id: "csa-1", targetUser: "Busy city households who want fresh local produce but do not have time to shop", coreProblem: "Farmers markets are hard to fit into a work week, and supermarket produce feels anonymous and stale.", primaryAction: "Subscribe to a weekly seasonal box and pick it up at a nearby neighborhood point." },
    { id: "csa-2", targetUser: "Small local farms with surplus produce and no reliable way to reach city customers", coreProblem: "They lose money on unsold harvests and cannot commit to a full CSA program on their own.", primaryAction: "List this week's surplus and receive pre-paid orders from households in a nearby city." },
    { id: "csa-3", targetUser: "Office managers who want to offer employees a fresh produce perk at work", coreProblem: "Employee perks are generic, and nobody wants to coordinate individual produce orders.", primaryAction: "Choose a size and a delivery day for one weekly produce drop at the office." },
  ],
  tradeoffs: [
    tradeoff("csa-1", [
      ["m", "People like the idea of fresh produce, but they already have other options."],
      ["h", "One farm and twenty neighbors can be tested with a simple pre-order next week."],
      ["m", "Subscriptions, delivery routes and substitutions can grow beyond one person."],
      ["m", "CSAs exist, but a single-farm box in one neighborhood still feels distinct."],
      ["m", "Needs a farm partner and pickup logistics, but both can start by hand."],
    ]),
    tradeoff("csa-2", [
      ["h", "Unsold harvest is lost money every week, so farms feel it right now."],
      ["h", "Three farms and one email list can confirm real demand within days."],
      ["m", "Listing and ordering are simple, but pricing and inventory add complexity."],
      ["m", "Farm-first selling is a different angle, though other platforms are starting to copy it."],
      ["h", "One person can run the whole thing with a shared spreadsheet and a payment link."],
    ]),
    tradeoff("csa-3", [
      ["m", "Perks are nice to have, and a rollout rarely feels urgent to an office."],
      ["l", "Selling into companies means long approvals and slow, unclear buying cycles."],
      ["m", "A single weekly drop is simple, but billing and employee sign-ups grow fast."],
      ["h", "Workplace produce delivery is uncommon, so the offer stands out."],
      ["m", "Needs reliable delivery and corporate invoicing, which a solo founder can manage slowly."],
    ]),
  ],
  commitments: {
    "csa-1": {
      targetUser: "Busy households in one city neighborhood who want fresh local produce but cannot make it to a farmers market.",
      coreProblem: "Markets do not fit a work week, and supermarket produce feels anonymous and stale.",
      oneActionMVP: "A household subscribes to one weekly seasonal box from a single partner farm and picks it up at one neighborhood pickup point.",
      notBuilding: ["Home delivery routes", "Customizable boxes and substitutions", "A mobile app", "Multiple farms and a farm directory"],
      biggestRisk: "People may like the idea but not commit to a weekly subscription at a price that covers the farm and pickup costs.",
      nextStep: "This week, agree a price with one farm and ask thirty neighbors to pre-pay for a four-week trial, then see if you reach twenty sign-ups.",
    },
    "csa-2": {
      targetUser: "Small local farms with weekly surplus produce and no dependable way to reach city customers.",
      coreProblem: "Unsold harvests mean lost money, and a full CSA program is too much commitment for them alone.",
      oneActionMVP: "A farm lists this week's surplus box and receives pre-paid orders from households in a nearby city.",
      notBuilding: ["A multi-farm marketplace", "A custom delivery fleet", "Inventory and forecasting tools", "Recurring subscriptions"],
      biggestRisk: "Farms will list surplus, but customers will not trust an unknown seller enough to pre-pay for produce.",
      nextStep: "This week, ask three local farms for one surplus box each and sell it to an email list of fifty people with a simple payment link.",
    },
    "csa-3": {
      targetUser: "Office managers at mid-sized workplaces who want to offer employees a fresh produce perk.",
      coreProblem: "Employee perks are generic, and nobody wants to coordinate individual produce orders for the team.",
      oneActionMVP: "An office manager picks a box size and delivery day, and one weekly produce drop arrives at the office.",
      notBuilding: ["Individual employee accounts", "Custom produce selection", "Corporate dashboards or reports", "A delivery app for drivers"],
      biggestRisk: "Companies may love the idea but take months to approve a recurring perk, so revenue arrives too slowly.",
      nextStep: "This week, offer a free one-time produce drop to five nearby offices and ask each manager if they would pay to repeat it.",
    },
  },
};

export const SAMPLES: SampleIdea[] = [pet, habit, csa];

export const getSample = (id: string) => SAMPLES.find((s) => s.id === id);

/** The sample whose ideas or lane ids match, or null. Used so later steps know a flow came from a sample. */
export function findSampleByLanes(lanes: { id: string }[]): SampleIdea | null {
  if (!lanes.length) return null;
  return SAMPLES.find((s) => lanes.every((l) => s.lanes.some((sl) => sl.id === l.id))) ?? null;
}

export function findSampleByIdea(idea: string): SampleIdea | null {
  const norm = (v: string) => v.trim().toLowerCase();
  return SAMPLES.find((s) => norm(s.idea) === norm(idea)) ?? null;
}

/** The sample closest to free text, by keyword hits. Falls back to the first one so the demo always has something to show. */
export function nearestSample(idea: string): SampleIdea {
  const text = idea.toLowerCase();
  let best = SAMPLES[0];
  let bestHits = -1;
  for (const s of SAMPLES) {
    const hits = s.keywords.filter((k) => text.includes(k)).length;
    if (hits > bestHits) {
      best = s;
      bestHits = hits;
    }
  }
  return best;
}
