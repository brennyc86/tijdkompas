# Tijdkompas: instructions for the Google reviewer

Tijdkompas is a personal planner (tasks, projects and calendar) that runs entirely in the browser. The interface is in Dutch;
below, each button is given with its Dutch label and an English translation.

- App: https://tijdkompas.nl (staging with identical code: https://test.tijdkompas.nl)
- Privacy policy: https://tijdkompas.nl/privacy.html (the Dutch text prevails; the English translation is below the Dutch text)
- Test account: **test@tijdkompas.nl**, password: [[PASSWORD]]
  (no 2-Step Verification, no phone verification). Please use this account in Google Calendar, Google Tasks and Google Drive
  in the same browser to check the results.

## 1. Sign in and grant access

1. Open https://tijdkompas.nl in Chrome.
2. Click **Inloggen met Google** (Sign in with Google) and choose test@tijdkompas.nl. This only uses `openid`, `email`, `profile`.
3. A bar appears at the top: "Zet Tijdkompas aan voor test@tijdkompas.nl …". Click **Toestemming geven** (Give permission).
   Google's consent screen shows all requested scopes (`calendar.readonly`, `calendar.events`, `tasks`, `drive.file`,
   `drive.appdata`). Select all and click **Continue**.
   If the bar does not appear: click the gear icon (top right) → tab **Agenda's & accounts** (Calendars & accounts) →
   **Google-account koppelen** (Link Google account).

## 2. Google Calendar (`calendar.readonly`, `calendar.events`)

1. Click **Agenda** (Calendar) in the menu. The events of the test account's Google Calendar are shown next to the tasks (read).
2. Click **＋ Afspraak** (+ Event), enter a title (field "Titel"), a time, keep the Google calendar of test@tijdkompas.nl selected,
   and click **Opslaan** (Save). Open https://calendar.google.com and refresh: the event is there (create).
3. Back in Tijdkompas, click the event, change the time, save; refresh Google Calendar: it is updated (edit).
4. Click the event again → **🗑 Afspraak verwijderen** (Delete event). Refresh Google Calendar: it is gone (delete).

## 3. Google Tasks (`tasks`)

1. Gear icon → **Agenda's & accounts** → section **Takenlijsten: welke hoort waarbij?** (Task lists: which belongs where?).
2. Next to the Google Tasks list **Demo**, choose **＋ nieuwe lijst „Demo”** (new list "Demo"), then click
   **🔄 Taken synchroniseren** (Sync tasks).
3. Click **Taken** (Tasks) in the menu: the tasks from Google Tasks appear (read).
4. Click the round **＋** button (bottom right), type a task title, choose list Demo and save. Sync again (step 2).
   Open https://tasks.google.com (or the Tasks panel in Google Calendar): the task is in list Demo (create).
5. Tick the task in Tijdkompas and sync: it is completed in Google Tasks (update).
6. Open the task in Tijdkompas, delete it and sync: it is removed from Google Tasks (delete).

## 4. Google Drive (`drive.file`, `drive.appdata`)

1. Open https://drive.google.com → **My Drive** → folder **Tijdkompas**: the files Tijdkompas created (a copy of the planning,
   a README). Tijdkompas cannot see any other files.
2. Drive → gear icon → **Settings** → **Manage apps** → Tijdkompas: it uses hidden app data (the key of the user's encrypted vault).

## 5. Revoking access and deleting data

- In Tijdkompas: gear icon → **Agenda's & accounts** → **Ontkoppelen** (Unlink).
- At Google: https://myaccount.google.com/permissions → Tijdkompas → remove access.
- Delete all data: gear icon → **Overig** (Other) → **Gegevens** (Data) → **Alles wissen en opnieuw beginnen** (Erase everything).

Questions: privacy@tijdkompas.nl
