# PlayTime Tracker

PlayTime Tracker is a Windows app that records playtime for PC and emulated games. Your session history is stored locally.

## Why I built it

Some nights I'd get home from work exhausted and all I wanted was to play a game for a bit. I'd launch a game, play for a while, and fall asleep with it still running. By the time I checked, the playtime counter had added ten hours or more. Looking back, I couldn't tell how long I'd actually played.

I built PlayTime Tracker to separate time spent playing from time spent away. It can also count time without input when you resume playing the same game, such as after a long cutscene.

## Download and run on Windows

1. Open [GitHub Releases](https://github.com/Kienakathatguy/playtimecount/releases/latest) and download **PlayTimeTracker.exe** from **Assets**.
2. Put the EXE in a folder you can write to and open it. No Python installation is required.
3. In **Games Library**, select **Add Game**, then use **Find running games** to pick a game that's already open.
4. Close the dashboard to keep tracking in the system tray. To save active sessions and quit, choose **Exit** from the PlayTime Tracker tray menu.

If you're upgrading, exit the older version first and put the new EXE beside your existing data file to keep your session history.

## How to use it

- **Add a game.** Launch the game, then go to **Games Library → Add Game → Find running games**. Select the game window and save. If several games use the same emulator executable, enter a distinct part of each game's window title in **Window Title Filter**.
- **Track a session.** The dashboard shows playtime and idle status. Tracking pauses when the game moves to the background, the screen locks, or you reach the idle threshold. Use **Pause Tracking** whenever you want to pause manually.
- **Watch a cutscene.** If the game stays in focus and you interact again within 10 minutes after reaching the idle threshold, the app counts the eligible time as playtime. Select **Undo** on the dashboard if you were actually away.
- **Adjust your history.** Open **Session History** to view or edit a session. In the session details, you can mark each recorded period without input as playtime or idle.
