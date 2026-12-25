---
title: "Install WeKan ® — Open-Source kanban"
---

{::nomarkdown}
<a name="install"></a>

<h2 class="fw-bold">On-Premise: Install WeKan ® Server <span class="version-number">v13.90</span></h2>

<pre id="version-info">WeKan 13.90
FerretDB 1.143.0
Meteor 3.6.4
Node 26.15.1
NPM 12.2.3</pre>
       <ul>
        <li><a href="https://github.com/wekan/wekan/blob/main/.meteor/release">Meteor 3.x</a></li>
        <li>Node.js v26.x
          <a href="https://nodejs.org/dist/latest-v26.x/">official</a> and
          <a href="https://unofficial-builds.nodejs.org/download/release/v26.15.1/">unofficial</a>
        </li>
        <li><a href="https://github.com/wekan/wekan/blob/main/docs/Databases/Supported.md">Databases</a>:
           <ul>
             <li><a href="https://github.com/wekan/FerretDB/releases">FerretDB v1</a> with SQLite, the default on <b>every platform</b> &mdash; bundle, Docker, Snap and Kubernetes. No database server needed.</li>
             <li>FerretDB v1 versions that passed the <a href="https://github.com/wekan/wekan/blob/main/docs/Databases/Supported.md">WeKan database checks</a>:
                 <ul>
                    <li>SQLite: 3.54.1 (embedded).</li>
                    <li>PostgreSQL: 14, 15, 16, 17, 18, 19.0.</li>
                    <li>pgrust: 0.4 beta.</li>
                    <li>YugabyteDB YSQL: 2025.2.6.0-b111, 2026.1.3.2-b1.</li>
                    <li>MySQL: 8.0, 8.4, 9.7.4, 26.10.0.</li>
                    <li>MariaDB: 10.11, 11.4, 11.8, 12.3.4, 13.1.2.</li>
                    <li>Percona Server for MySQL: 8.0, 8.4.</li>
                    <li>TiDB: 7.5.1.</li>
                    <li>Dolt SQL Server: 2.8.0.</li>
                    <li>Firebird: 3.0, 4.0, 5.0.</li>
                    <li>Oracle Database: 21c XE (21.3), 26ai Free.</li>
                    <li>Microsoft SQL Server: 2017, 2019, 2022, 2025.</li>
                    <li>SAP HANA Express: 2.0 SPS 08 (revision 88, image <code>2.00.088.00.20251110.1</code>).</li>
                    <li>Turso Database: Go bindings <code>v0.8.4</code>, local database file.</li>
                    <li>DuckDB: Go driver <code>v2.20001.0</code>, local database file.</li>
                    <li>libSQL Server: <code>sqld 0.24.33</code>, official Docker image.</li>
                 </ul>
                 The SAP HANA Express Docker test is opt-in.
             </li>
             <li><a href="https://github.com/wekan/wekan/blob/main/docs/Databases/Supported.md">Amazon DocumentDB 8.0</a> is available through FerretDB v1 proxy mode with a Compose example. Live WeKan validation remains open.</li>
             <li><a href="https://github.com/wekan/wekan/blob/main/docs/Databases/Supported.md">Azure Cosmos DB for MongoDB (RU)</a> has a direct connection example with polling. Live WeKan validation is pending.</li>
             <li><a href="https://www.mongodb.com/try/download/community">MongoDB 6, 7, 8 and 9</a>. A Snap with old MongoDB data <a href="https://github.com/wekan/wekan/blob/main/docs/Platforms/FOSS/Container/Snap/Migration-to-FerretDB.md">migrates itself to FerretDB</a> &mdash; automatically, with nothing to set. MongoDB refuses to start on Linux kernels 6.19 to 7.0.13 (Ubuntu 26.04 included) until MongoDB 8.0.35 / 9.0.4 or kernel 7.0.14; FerretDB is not affected.</li>
             <li><a href="https://github.com/wekan/wekan/blob/main/docs/Databases/FerretDB/2/PostgreSQL.md">FerretDB v2 with PostgreSQL 17/DocumentDB</a> passed a separate database quick check.</li>
          </ul>
        </li>
      </ul>
     </h2>

     <hr>
{:/nomarkdown}

## Upgrade

[Upgrades for all platforms](https://wekan.fi/upgrade/)

---

## Newest WeKan at platforms

- [Windows/Mac/Linux bundle .zip](https://github.com/wekan/wekan/releases), no container, includes Node.js/FerretDB v1/SQLite and start-wekan script
- Automatic Updates: [Snap](https://snapcraft.io/wekan) amd64/arm64. Trying to add s390x/ppc64el/riscv64
- [Docker](https://raw.githubusercontent.com/wekan/wekan/refs/heads/main/docker-compose.yml) amd64/arm64/s390x/ppc64le/riscv64 at Docker Registries:
  [GitHub](https://github.com/wekan/wekan/pkgs/container/wekan),
  [Docker Hub](https://hub.docker.com/r/wekanteam/wekan) and
  [RedHat Quay.io](https://quay.io/repository/wekan/wekan?tab=tags&tag=latest)
- [Sandstorm](https://github.com/wekan/wekan/tree/main/) amd64
- [Kubernetes](https://artifacthub.io/packages/helm/wekan/wekan) amd64, with FerretDB in the chart ([charts#54](https://github.com/wekan/charts/issues/54))

Fixing other platforms In Progress.

---

## Requirements

At least [Daily Backups](https://github.com/wekan/wekan/blob/main/docs/Backup/Backup.md). **Bugs, updates, users deleting list or card, harddrive full, harddrive crash etc can destroy your data. There is no undo yet.**

Backup this Snap directory, when WeKan and its database are not running:

```
    sudo snap stop wekan

    # Backup this:
    /var/snap/wekan/common

    sudo snap start wekan
```

**Only newest WeKan is supported**. Old versions are buggy and vulnerable.
If you use Standalone WeKan on public Internet, it's better use
[Snap x64 automatic updates](https://github.com/wekan/wekan/blob/main/docs/Platforms/FOSS/Container/Snap/Install.md) and
restore from backup when needed, than to leave old vulnerable manually updated WeKan running.
You can revert to previous snap version with:

```
    sudo snap stop wekan
    sudo snap revert
    sudo snap start wekan
```

And try to upgrade later with:

```
    sudo snap refresh
```

The database files — FerretDB's SQLite, and the MongoDB files it was migrated from, which are never deleted — stay in SNAP_COMMON:

```
    /var/snap/wekan/common
```

WeKan 8.00-8.06 had wrong raw database directory setting /var/snap/wekan/common/wekan and some cards were not visible.
Those are fixed at WeKan 8.07 where database directory is back to /var/snap/wekan/common and all cards are visible.

[Sandstorm WeKan](https://github.com/wekan/wekan/tree/main/) is not usually affected by
any Standalone WeKan security issues.

{::nomarkdown}
<hr>
{:/nomarkdown}

#### Linux Snap

If you are using Linux, it's easiest to install WeKan Snap, that has automatic updates.

1. Install Snapd: <https://snapcraft.io/docs/installing-snapd>

2. Install WeKan Server:

```
sudo snap install wekan
sudo snap set wekan root-url="http://YOUR-IP-ADDRESS"
sudo snap set wekan port='80'
```

If using manual snap package, with
[Parallel Snap](https://github.com/wekan/wekan/blob/main/docs/Platforms/FOSS/Container/Snap/Many-Snaps-on-LXC.md)
that has name wekan_other:

```
sudo snap refresh --dangerous wekan-VERSION.snap wekan_other --amend
```

Please change to stable channel, if you are at candidate/beta/edge channel. All channels have newest WeKan.

```
sudo snap refresh wekan --channel=latest/stable --amend
```

3. Register and login at http://YOUR-IP-ADDRESS/sign-in . First user will be Admin, and have
Admin Panel at right top username / Admin Panel. Other registered users will be Normal users.
At Admin Panel, it's possible to turn off self-registration at People/Login, manage users at
People/People, and set your logo at Settings/Visibility, etc.

#### SSL/TLS

If WeKan is at public Internet, you can add SSL/TLS for example with
[Caddy](https://github.com/wekan/wekan/tree/main/docs/Platforms/Webserver)

#### Windows

[On-Premise](https://github.com/wekan/wekan/blob/main/docs/Platforms/Propietary/OS/Windows/Offline.md)

#### Docker Windows/Mac/Linux

Edit docker-compose.yml from <https://github.com/wekan/wekan> to have:

```
ROOT_URL=http://YOUR-IP-ADDRESS
```

Then start WeKan server:

```
docker compose up -d
```

Then use webbrowser at http://YOUR-IP-ADDRESS

{::nomarkdown}
<hr>

        <div class="action-buttons">
{:/nomarkdown}

## FOSS backend

### Standalone WeKan

#### Docker/VM

{::nomarkdown}
<a class="btn btn-link" href="https://github.com/wekan/wekan/tree/main/">VM +integrated IdM (UCS)</a>
<a class="btn btn-link" href="https://artifacthub.io/packages/helm/wekan/wekan">Kubernetes (Helm Chart)</a>
<a class="btn btn-link" href="https://github.com/wekan/wekan/issues/3874#issuecomment-867526249">Upgrading Docker</a>
<a class="btn btn-link" href="https://github.com/wekan/wekan/tree/main/">Docker amd64</a>
<a class="btn btn-link" href="https://github.com/wekan/wekan/tree/main/">OpenShift</a>
<a class="btn btn-link" href="https://github.com/wekan/wekan/blob/main/docs/Databases/FerretDB/2/PostgreSQL.md">FerretDB2/PostgreSQL</a>
<br />
<br />
{:/nomarkdown}

#### Snap

{::nomarkdown}
<a class="btn btn-link" href="https://github.com/wekan/wekan/blob/main/docs/Platforms/FOSS/Container/Snap/Install.md">Snap x64 automatic updates</a>
<a class="btn btn-link" href="https://github.com/wekan/wekan/blob/main/docs/Platforms/FOSS/Container/Snap/Many-Snaps-on-LXC.md">Many Snaps on LXC</a>
<a class="btn btn-link" href="https://github.com/wekan/wekan/blob/main/docs/Platforms/FOSS/Container/Snap/Ubuntu-Core.md">Ubuntu Core</a>
<a class="btn btn-link" href="https://github.com/wekan/wekan/tree/main/">Snap Chromebook</a>
<a class="btn btn-link" href="https://github.com/wekan/wekan/blob/main/docs/Platforms/FOSS/Container/Snap/CentOS-7.md">CentOS 7 and RHEL7 and newer</a>
<br />
<br />
{:/nomarkdown}

#### Without container/VM

{::nomarkdown}
<a class="btn btn-link" href="https://github.com/wekan/wekan/blob/main/docs/Platforms/FOSS/HW/RaspberryPi/Raspberry-Pi.md">Bash/Service x64/arm64/s390x/ppc64el</a>
            <a class="btn btn-link" style="color: red;" href="https://github.com/wekan/wekan/blob/main/docs/Platforms/Propietary/OS/Windows/Offline.md">On-Premise LAN, Windows and other CPU/OS</a>
            <a class="btn btn-link" href="https://github.com/wekan/wekan/tree/main/">Mac</a>
	    <a class="btn btn-link" href="https://github.com/wekan/wekan/blob/main/docs/Platforms/FOSS/OS/FreeBSD.md">FreeBSD</a>
            <a class="btn btn-link" href="https://github.com/wekan/wekan/blob/main/docs/Platforms/FOSS/OS/SmartOS.md">SmartOS</a>
            <a class="btn btn-link" href="https://github.com/wekan/wekan/tree/main/">Qnap NAS</a>
            <a class="btn btn-link" href="https://github.com/wekan/wekan/blob/main/docs/Platforms/FOSS/OS/Android.md">Server for Android</a>
            <br />
            <br />
{:/nomarkdown}

### Sandstorm WeKan

#### Grain

{::nomarkdown}
<a class="btn btn-link" href="https://github.com/wekan/wekan/tree/main/">Sandstorm x64</a>
<br />
<br />

<hr>
{:/nomarkdown}

### Client: Javascript enabled mobile or desktop webbrowser

{::nomarkdown}
<a class="btn btn-link" href="https://github.com/wekan/wekan/blob/main/docs/Browsers/PWA.md">Creating Mobile and Desktop App icons of your On-Premise WeKan Server</a>
    <a class="btn btn-link" href="/docs/Features/DragDrop/Touch-Screen-support/">Enable All Touch Screen Support</a>
    <a class="btn btn-link" href="https://github.com/wekan/wekan/blob/main/docs/Browsers/Browser-compatibility-matrix.md">Compatible webbrowsers</a>

</div>
{:/nomarkdown}
