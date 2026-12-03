# Run the PBOS preview

In PowerShell, open the updated project folder on each developer's PC. After pulling dependency changes, run:

```powershell
npm.cmd ci
npm.cmd run web
```

Open http://localhost:4173 in Edge or Chrome. Use the preview URL printed by the launcher if you set PBOS_WEB_PORT. Keep the terminal running while editing. On a wide window, the page displays the real app at a 1280 × 800 desktop viewport and a 390 × 844 mobile viewport. On a narrow window the panes stack. Source edits refresh through Expo. Each pane has independent navigation. After changing records in one pane, use Reload above the other to read the latest saved state.

Use the same browser profile, hostname and port between sessions to keep the same local development data. Both preview panes share one SQLite database. Expo supplies SQLite, including its browser WebAssembly build. No SQLite server installation is needed. For a physical phone, use `npx.cmd expo start` and Expo Go on the same LAN.

## Prepare the team database on Windows

The current app saves data locally. The following prepares a database for the subsequent shared-storage phase.

1. On the host PC, install [MySQL Community Server 8.4 for Windows](https://dev.mysql.com/doc/refman/8.4/en/windows-installation.html). Use MySQL Configurator to start the Windows service. Keep the database accessible on loopback for the API running on that PC.
2. In the MySQL command-line client, sign in as the local administrator and run the following once. Save the generated application password on the host.

```sql
CREATE DATABASE pbos CHARACTER SET utf8mb4;
CREATE USER 'pbos_api'@'localhost' IDENTIFIED BY RANDOM PASSWORD;
GRANT SELECT, INSERT, UPDATE, DELETE ON pbos.* TO 'pbos_api'@'localhost';
```

3. Use a separate migration account when creating the application tables. The API will use the restricted account above. Keep its password in the API's server-side environment.
4. The shared-storage phase needs an authenticated API on this PC, schema migrations and SQLite synchronization. Clients will send changes to the API and fetch updates from it. Use separate user IDs for personal journeys, or an explicitly shared test workspace. For offline changes, queue writes locally and retry with stable IDs when the host is reachable.
5. Give teammates the API address over HTTPS on the private LAN or VPN. Keep port 3306 private. The host PC and API must be running for other devices to fetch new changes.

To verify that phase, create a test task on one PC, fetch it on a second PC, then reconnect an offline client and verify its queued edit appears once.
