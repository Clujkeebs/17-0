// What changed on the site and when, newest first. Shown at /updates. Keep copy plain and free of em-dashes and en-dashes.
// Add a line when something ships: a new game, a rule or formula change, a fix people would notice. Dates are the day it went out.

export interface Update { date: string; title: string; body: string }

/** The day the repository began. Nothing on the site, a blog post included, may carry an earlier date. */
export const SITE_STARTED = '2026-09-28';

export const UPDATES: Update[] = [
  {
    date: '2026-11-16',
    title: 'Coach grades follow this season',
    body: 'A head coach\'s grade now moves with his team\'s record this season, read from ESPN every day. A 2-7 start costs more than a Super Bowl and three playoff trips are worth, so Nick Sirianni went from 96 to 85 while 7-2 and 8-1 coaches moved up. Grades still run from 80 to 97, and the legends in All-time mode are unchanged.',
  },
  {
    date: '2026-11-11',
    title: 'NBA Top 100 changes category every day',
    body: 'Both NBA Top 100 lists now rotate through six categories, one a day: the overall rating (our season grade for All-time, the 2K overall for Now), then points, rebounds, assists, steals and blocks per game. All-time is each player\'s best season in that stat since 1984-85; Now is each player\'s latest season with at least 20 games. The hint on each slot shows the number. Casual picks a category at random.',
  },
  {
    date: '2026-11-08',
    title: 'Best possible builds count as perfect',
    body: 'A Build a Player result that matches the best build its board allowed now counts in the Perfect column on the Overall leaderboard, next to undefeated seasons and flawless mini games. Results from before today count too.',
  },
  {
    date: '2026-11-06',
    title: 'Build a Player: NBA',
    body: 'A new basketball game. Five NBA teams, each in one real season since 1984-85, with six of their rotation players. Take one player from each team and give his season a skill: Scoring, Rebounding, Playmaking, Steals or Blocks, each used once. Your player gets those numbers, scored against a star\'s level, and the reveal shows the best build the board allowed. Play it Today for the leaderboard or in Casual as often as you like.',
  },
  {
    date: '2026-11-06',
    title: 'Scoring guards play both guard spots in 82-0 Standard',
    body: 'In 82-0 Standard, a guard who scores 20 or more points a game now plays point guard and shooting guard at no cost. Luka Doncic, Shai Gilgeous-Alexander, Stephen Curry and Jalen Brunson are listed at the point by 2K and score like twos, so a lineup with two of them no longer loses value. The scoring line is read from his latest season with at least 20 games, so a hot first week does not decide it.',
  },
  {
    date: '2026-11-04',
    title: 'Perfect mini games count on the Overall board',
    body: 'The Perfect column on the Overall leaderboard now counts every game, not just the four draft games. A mini game counts when it ends with nothing missed: every round right, a puzzle solved with no mistakes, a ranking with every pair in order. Every Today one counts. Casual ones count up to five a day across all the mini games, on top of five a day per draft game.',
  },
  {
    date: '2026-11-01',
    title: 'The whole \'80s in 82-0, and perfect seasons on the Overall board',
    body: 'The \'80s era now runs from 1979-80 to 1988-89 and holds every team\'s full rotation: Larry Bird, Kevin McHale, Magic Johnson, Isiah Thomas and the rest. ESPN only had a thin slice of 1985 to 1989, so the decade now comes from Wikipedia\'s career tables like the \'60s and \'70s, graded against its own league. The Overall leaderboard gets a Perfect column: undefeated seasons across 17-0, 82-0, 162-0 and 44-0, counted the way the Undefeated boards count them.',
  },
  {
    date: '2026-11-01',
    title: 'The \'60s and \'70s come to 82-0',
    body: '82-0 now spins seven eras, from the \'60s to the \'20s, and each game still uses five. The new decades hold every NBA team of the time and the players on them: Wilt Chamberlain\'s 50-point season, Bill Russell\'s Celtics, Kareem in Milwaukee, George Gervin in San Antonio. ESPN has almost nothing before 1985, so these numbers come from Wikipedia\'s career tables, credited on the Credits page. Each season is graded against its own league, so a \'62 center and a \'12 guard sit on one scale. ABA seasons are not in. The nightly balance fits the win line to the new eras.',
  },
  {
    date: '2026-10-28',
    title: 'A profile stat for everyone, and better positions in 44-0',
    body: 'Profiles now show Games tried, how many different games you have played, where they used to show a 17-0 record that read "--" for anyone who plays something else. In 44-0 a listed center can play power forward at no cost. The league lists players only as guard, forward or center, so A\'ja Wilson at the four used to lose 6 percent of her value for no good reason. ESPN has no position for most players before 2010, so those cards read "NA" and played as small forwards. Each is now placed from her stats, so a center plays center.',
  },
  {
    date: '2026-10-27',
    title: 'Tables that fit a phone, cleaner results, and a 44-0 page that matches the game',
    body: 'Tables on a phone now keep the number they are ranked by, so the Coaches page shows Impact and the player lists show OVR instead of hiding them off the side. A long name on a board ends in dots instead of being cut mid-letter. The 17-0 result no longer runs its point differential into the next line, a share card fits a long headline such as "Streak 24", and the 404 page shows one header instead of two. The Build a Player position cards line up, the blog list sits tighter on a tablet, and the 44-0 page no longer mentions eras, since it drafts from this season only.',
  },
  {
    date: '2026-10-27',
    title: 'Tablet fixes, cleaner boards, current teams',
    body: 'The header no longer collides on a tablet or half an iPad, and pages start under the logo at every width. Leaderboard rows are one tidy pill with the result beside it, and a profile banner shows its whole picture. The NBA 2K edition of 82-0 files each player under his team on ESPN\'s current roster, so Kawhi Leonard is a Raptor.',
  },
  {
    date: '2026-10-27',
    title: 'More to read, and the numbers checked',
    body: 'The blog grows to 31 posts that explain how every grade, win line and odds table is built, with worked examples. Every quick game page now has a written guide under the game. Team and coach pages show how a roster ranks by unit and what the coach slot is worth in wins. Wrong figures on the home page, the per-team 17-0 FAQ and the coaches pages were corrected. About and Updates are now linked from every page.',
  },
  {
    date: '2026-10-18',
    title: 'A harder 17-0, one copy of each player, Undefeated boards',
    body: 'The nightly balance now aims the best tenth of 17-0 runs at 15-2 instead of 16-1, so perfect seasons are rarer. A roster can hold the same person once in every draft game. Leaderboards get an Undefeated view for 17-0, 82-0, 162-0 and 44-0.',
  },
  {
    date: '2026-10-14',
    title: 'Cleaner boards and fantasy fixes',
    body: 'Leaderboard rows are one clean pill per player. The team wheel in 82-0, 44-0 and 162-0 lists only franchises that can really be drawn. The waiver wire stops listing stars, fantasy points say what the big number means, and position pages say they rank today\'s ratings.',
  },
  {
    date: '2026-10-13',
    title: 'WNBA 44-0, college Build a Player, 68 legendary coaches',
    body: '44-0 brings the draft game to the WNBA, with challenges for friends. Build a Player comes to college football and to men\'s and women\'s college basketball. 17-0 All-time adds 68 franchise head coaches, each graded on his record with that team.',
  },
  {
    date: '2026-10-12',
    title: 'College games, Sports Strands, free shop drops',
    body: 'Higher or Lower, Blind Resume, Who Led and Whose Team arrive for college football and for men\'s and women\'s college basketball. Sports Strands joins the daily puzzles. The shop gets free timed drops, there are 70 achievements with some hidden, and the fantasy hub is rebuilt. Difficulty is balanced each night from real results.',
  },
  {
    date: '2026-10-09',
    title: '53-man 17-0, Build a Soccer Player, WNBA games',
    body: '17-0 can be played with a full 53-man roster and a depth chart. Build a Soccer Player and four WNBA games arrive. 82-0 and 162-0 get harder and replay the season on the result page. 17-0 All-time deepens its list of greats.',
  },
  {
    date: '2026-10-05',
    title: 'Start \'Em and two more Rank \'Em games',
    body: 'Start \'Em asks which of two fantasy players you would start. Rank \'Em gets a fantasy version and a baseball version.',
  },
  {
    date: '2026-10-04',
    title: 'Sports Crossword and profile badges',
    body: 'A daily mini crossword, ranked by time, joins the puzzles. Profiles show badges earned from real play, and one day a week pays double points for ranked games.',
  },
  {
    date: '2026-10-03',
    title: 'Fantasy hub, trade calculator and cheat sheet',
    body: 'The fantasy hub opens with rankings, a waiver wire, a trade calculator, a printable draft cheat sheet, a draft order randomizer and a tier list maker. Values follow recent form instead of the season average alone.',
  },
  {
    date: '2026-10-03',
    title: 'Baseball, soccer and NBA 2K',
    body: '162-0 drafts an MLB lineup from real seasons since 1970. Four soccer games arrive on a new Soccer tab, with a daily sync of six leagues. 82-0 gets a Standard edition on NBA 2K ratings, and three NBA 2K games follow. 17-0 All-time is rebuilt from ESPN history so every franchise has legends at every stat position.',
  },
  {
    date: '2026-10-03',
    title: 'Points, the shop, puzzles, Pick \'em and challenges',
    body: 'Playing earns points that buy name colors, fonts, avatar rings and banners. Every game gets a leaderboard for Today, this week and all time. Sports Connections and Sportle arrive as daily puzzles, Top 100 lists are added for the NFL, NBA and MLB, weekly NFL Pick \'em locks at kickoff, and challenges let a friend play the exact same spins.',
  },
  {
    date: '2026-10-02',
    title: 'playunbeaten.com, and 82-0 for basketball',
    body: 'The site moves to playunbeaten.com. 82-0 drafts an NBA starting five across five eras, graded on real stats from 1984-85 on, with four basketball mini games. 17-0 gets 6, 12 and 16 man rosters, a Fantasy edition scored on real points, and a Hard setting with no re-rolls.',
  },
  {
    date: '2026-09-30',
    title: 'The first release',
    body: 'Unbeaten opens with 17-0, Build a Player and ten daily football games, each with a ranked Today board and unlimited Casual play. Ratings come from EA\'s Madden 27 ratings, and rosters and head coaches from ESPN.',
  },
];
