# Operations

## Backup of the code

Each commit copies the whole history to `~/cargo-pilot-backups` (`CARGO_PILOT_BACKUP_DIR` changes the place). It does
not hold uncommitted work, and it is on the same disk: **push to a remote as well**.

Restore into a new directory: `git clone -b master <file>.bundle cargo-pilot`, then turn on the hooks again.

## Backup of the data

Not built. Local data is seed data and can be made again.

## Problems seen

| Problem | Fix |
| --- | --- |
| Gradle cannot find Java 21 | Set `JAVA_HOME` to a complete JDK 21 |
| Tests cannot find Docker on Engine 29 | Put `api.version=1.44` in `~/.docker-java.properties` |
