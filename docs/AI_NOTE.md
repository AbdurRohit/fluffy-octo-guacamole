# Why I used AI the way I did

The value of a check-in tool depends on the quality of the feedback it stores. With 20 people every month, the manager's real problems are not about scoring. Comments become generic by the twelfth review of the evening. A score of 2 sits next to a sentence of praise. Last month's "work on punctuality" is never followed up. Patterns across the team go unnoticed. So I put the AI **inside the act of writing a review**, not in a side panel:

1. **Before writing:** a brief of the person's recent reviews and last month's focus item, so each review builds on the previous one.
2. **While writing:** rough notes become a specific, behaviour-based draft that the manager edits.
3. **On submit:** a check for problems the manager can't easily see in their own text: scores and comment that disagree, vague or personal wording, harsh tone, biased references. It suggests a rewrite but never blocks.
4. **Across the team:** the code finds the signal (a team-wide attendance dip, a slow decline in one person's teamwork) and the AI turns it into plain language and next steps.
5. **For the employee:** a progress summary that says whether past goals were met, and feedback in their own language, which matters for frontline warehouse and transport staff.

Three rules kept it from being decoration:

- **The AI changes what gets stored.** Better comments and concrete focus items end up in the database and on the employee's timeline.
- **Code computes, AI explains.** Numbers come from tested functions, and the AI may only explain them.
- **The manager stays in control.** AI never scores and never saves, and the tool works fully when the AI is down.

I tested it like code: 15 real-model eval cases check that it flags what it should, passes fair reviews (including honest criticism), ignores instructions hidden in comments, invents nothing and never guesses anyone's gender from their name.

# What I'd improve with more time

- **Real authentication** (Supabase Auth + RLS policies per user) instead of hardcoded logins and server-only access.
- **Measure the AI's effect:** I already store `ai_assisted` and `ai_check`. Next I'd track how often managers accept a rewrite and whether AI-assisted reviews lead to more achieved focus items.
- **Calibration across managers:** with several managers, flag systematic leniency or harshness.
- **Employee voice:** a self-assessment and a reply to each review, with AI summarising disagreements before the 1:1.
- **Better model where it pays:** a stronger model for the monthly team pulse (once a month, latency doesn't matter), and Flash-Lite for interactive features.
- **Operations:** a shared rate limiter (Redis), the AI eval run in CI on every prompt change, and a scheduled job to keep the free Supabase project awake.
