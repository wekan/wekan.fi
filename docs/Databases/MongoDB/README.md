# MongoDB

WeKan requires **MongoDB 4.4 or newer** for direct application and oplog
connections. Use older MongoDB versions only as migration sources.
See [supported databases](../Supported.md) for the versions tested.

The [MongoDB Compose profile](https://github.com/wekan/wekan/blob/main/docker-compose.yml)
runs MongoDB 7. Alternatively, use [FerretDB v1](../FerretDB/1/) with
embedded SQLite (the default) or another supported backend.

| File | What it answers |
| --- | --- |
| [Driver-System.md](Driver-System.md) | Historical guide — Which Node driver is used for which server version, and how that is decided |
| [Version-Management.md](Version-Management.md) | Historical guide — Detecting the server version and switching to the matching binary + driver |
| [Compatibility-Guide.md](Compatibility-Guide.md) | Historical guide — What breaks between MongoDB 3.0 and 8.0 with Meteor, and the fixes |
| [Storage-Requirements.md](Storage-Requirements.md) | Why the data directory must be on a local filesystem, and what an SMB/NFS-backed one does (fsync ENOSPC aborts, slow queries) |
| [Oplog-Configuration.md](Oplog-Configuration.md) | Why the OpLog matters for pub/sub, and how to turn it on |
| [OpLog-Enablement.md](OpLog-Enablement.md) | Whether it IS on, per deployment platform |
| [avx-qemu.md](avx-qemu.md) | Running MongoDB 5+ on a CPU with no AVX, through qemu-user |
| [raspi4-qemu.md](raspi4-qemu.md) | The same on a Raspberry Pi 4 and older (ARMv8.0, no ARMv8.2-A) |

Both qemu pages describe what WeKan's `cpu-exec` helper now does by itself: it
runs a binary under qemu-user when the CPU lacks the features that binary needs.

## See also

- [../FerretDB/1](../FerretDB/1) — the default database, and the four SQL backends behind it
- [../Migrations](../Migrations) — WeKan's own schema migrations
