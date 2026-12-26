# Changelog (English)

Translation of `CHANGELOG.md`. Each version starts with `## <version> - <date>`; a version missing here shows in Portuguese.

## 0.1.3 - 2026-12-26

### Fixes
- Hardened security: the app windows only show the app's own pages (no websites or extra windows) and follow a strict content policy.

## 0.1.2 - 2026-12-26

### New
- **7 days of Pro for free** the first time you sign in with Discord, no card needed. The account card shows when the trial ends, and you can subscribe during it: the first charge only comes when the trial ends.

## 0.1.1 - 2026-12-26

### New
- **Compare attempts** (Compare tab on a boss): puts two attempts side by side on the timeline and shows **when the boss's health started to diverge**, and what changed between them: deaths, kicks, cooldowns, mechanics and players.
- **Which phase you wiped in**: intermissions are inferred from the boss's health. Each wipe shows the phase it ended in, Attempts gets a per-phase summary and the timeline shades the intermissions.
- **Pull notes**: write down what you agreed on for the next pull ("swap the soak", "lust on P2"). The note is saved with the pull and can go along in **Share** and in the **Discord** summary ("Include the note").
- **Potion and healthstone before death** (Deaths tab): shows who died without using a healing potion or a healthstone, in any game language.
- **Dispels** (Mechanics tab): how many dispellable debuffs were removed, the average time to dispel and who dispelled.
- **Mythic+ pace** (first tab of a dungeon): time to each boss compared with **your best run of the same dungeon**, the stretch where the most time was lost and why (wipes and deaths in that stretch).

### Improvements
- Players tab: the **"Hit most by"** column lists one mechanic per line, easier to read.
- **Feedback & bugs** now has its own tab in Settings.
- Cleaner dropdowns and Share close button.

The new analyses show up on pulls recorded from this version on.

## 0.1.0 - 2026-12-25

### New
- **WoWverlay Pro is live.** In **Settings → Account**, sign in with Discord and subscribe to get the **automatic summary in your Discord channel** after every pull and every run (text and image, with the option to send kills only). You can also send it right away with the **Send to Discord** button in Share.
- The account card shows **when Pro renews** or, if renewal was cancelled, until when it lasts. If a payment fails, it asks you to update your card.
- **Manage subscription** opens Stripe's secure portal to change your card or cancel.
- **Export CSV/JSON** (Pro) in Share: one row per player with damage, healing, deaths, interrupts and avoidable mechanics, ready for spreadsheets, or the full report as JSON.
- **Suggestions and bugs** in Settings: share an idea or a problem right from the app, with or without an account. Bug reports can include diagnostics (no player names).
- Links to the **Terms of use** and the **Privacy policy** in the account card.

### Fixes
- **Delete account** cancels the subscription too and tells you first. If the cancellation can't be done right away, the account is not deleted and the app explains why.

Everything that already existed stays free, with no account and no limits.

## 0.0.9 - 2026-12-25

### New
- The account card shows **when Pro renews** or, if renewal was cancelled, until when it lasts. If a payment fails, it asks you to update your card.

## 0.0.8 - 2026-12-25

### New
- **WoWverlay Pro is available**: sign in with Discord in **Settings → Account** and subscribe to get the automatic summary in your Discord channel.

### Changes
- The Guild plan was removed from the subscribe screen until it gets its own features.

## 0.0.7 - 2026-12-26

### What's new
- **WoWverlay Pro (coming soon)** card in Settings, with the planned plans and the waitlist on the website. Everything that exists today stays free.
- Groundwork for **WoWverlay Pro**: sign in with Discord, subscribe and the **automatic summary in your Discord channel**. It shows up in Settings as soon as the service opens; until then, nothing changes.

### Behind the scenes
- Automatic updates now come from a public releases-only repository. Nothing changes for you: the app keeps updating itself.

## 0.0.6 - 2026-12-25

### Fixes
- Spacing reviewed across the whole report: the intro text, options, charts, tables and section titles of each tab no longer run into each other.
- Chart and Settings cards have space between the title, the explanation and the content.
- Tags inside tables are separated from the text ("best" in the Attempts tab) and from each other (top mechanics in the Players tab).
- In dungeon runs, the chart in the Bosses tab has its own title and only shows up when there was a wipe.

## 0.0.5 - 2026-12-25

### What's new
- **Charts in the report**, to read the information at a glance:
  - **Progress across attempts** (Attempts tab): boss health at the end of each attempt, with the best wipe highlighted and the kill marked; click a bar to open the pull.
  - **Progress over the night** (raid night): every pull in night order, grouped by boss.
  - **Who took what** (Mechanics tab): a heatmap of players × avoidable mechanics.
  - **Causes of death** (Deaths tab): the most common killing blows.
  - **Health before death**: when you open a death, a chart of the player's health over the last 10 s, with every hit and heal.
  - Bars inside the tables: players hit per mechanic, avoidable hits per player and interrupted × went through for each spell.
- Every chart has a tooltip on hover.

### Visual
- A more modern look: Inter font, cards with subtle depth, rounder corners, pill-style tabs and switches, the active item highlighted in the sidebar, sticky table headers and larger numbers in the summary tiles.

## 0.0.4 - 2026-12-24

### What's new
- **Languages**: the app is now available in Portuguese (Brazil), English and Spanish. On first launch it uses the Windows language; you can switch it in Settings › Appearance. Ability, boss and player names stay as WoW writes them to the log.
- **Share** button on every boss pull, raid night and dungeon run, to paste into Discord:
  - **Copy image**: a card with the result, the verdict, the timeline and the deaths (or the boss sequence for the night/run).
  - **Copy text**: a summary in Discord Markdown, within the 2000-character limit.
  - **Save PNG** to keep it or send it elsewhere.
- **Hide names** option, which replaces players with role and number (Tank 1, Healer 2, DPS 3), and an option to include the preparation (no flask/food) or not.
- Preview of the text and image before copying. Nothing is sent over the internet: everything goes to the clipboard or to a file.

### Visual
- Custom title bar on the Settings and Report windows, in the theme color (the Windows buttons keep Snap Layouts).
- The **Pull summary** widget highlights the boss health and shows "why did we wipe?" in up to 3 sentences; the comparison with the best attempt no longer counts the kill (it used to show "best 0%").
- Overlay widgets with more contrast over the game (more opaque background, shadow and lighter secondary text).
- Report: header with the title and the Share button on the same line and the numbers in a single row; tabs scroll in narrow windows instead of wrapping; bosses with a single attempt use the same layout as the others.
- Settings: buttons in the same size and the log diagnostics collapsed when everything is fine.

## 0.0.3 - 2026-12-24

### What's new
- **Why did we wipe?**: at the top of every pull, a summary of what decided the attempt (when the pull fell apart, the first death, the deadliest mechanic, deaths with no defensive, missed kicks and a comparison with the best attempt).
- **Pull timeline**: boss health over the fight, with deaths, lust, raid cooldowns and battle resurrections marked, and the best attempt's curve underneath for comparison.
- **Preparation** tab on every pull: each player's specialization, item level, flask, food and rune, who changed talents and which raid buffs were missing.
- **Ctrl+Shift+H** shortcut to show or hide the overlay.
- **Start with Windows** option, opening straight to the tray.
- The report always opens on the most recent pull (or run) and jumps to the next one when it ends; the "Follow the most recent" option is gone.
- Cleanup of old combat logs: shows the size of the Logs folder and moves files older than 7, 14, 30 or 90 days to the Recycle Bin, right away or when the app starts.

## 0.0.2 - 2026-12-24

### What's new
- Automatic updates: the app looks for new versions, downloads them in the background and installs them when you close it or with the **Restart and update** button.
- **Updates** tab in Settings, with the update status and what's new in each version.
- Tray notification when an update is ready to install.
- Turn the overlay on and off from the tray menu or with the **Overlay on** button in Settings. When it's off, the log keeps being read and the reports keep working.

## 0.0.1 - 2026-12-23

### First version
- Boss pull report: deaths with recap, mechanics, enemy casts, attempts and a per-player view.
- Analysis of whole dungeons and raids, with the boss sequence, trash, damage and healing per player.
- Overlay with the pull summary and the fight events (pull, lust, raid cooldowns, battle resurrections).
- **WoWverlay Logger** addon, which turns `/combatlog` back on when entering instances.
- Class colors and settings split into tabs.
