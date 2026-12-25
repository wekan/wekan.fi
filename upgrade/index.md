---
title: "Upgrade WeKan ® — Open-Source kanban"
---

# Upgrade
{: class="fw-bold"}

{::nomarkdown}
<br />

<div class="hof">
  <table border="1" margin="0" padding="10px" width="100%">
    <tr>
      <th width="10%">Platform</th>
      <th width="20%">Rating</th>
      <th width="10%">Version</th>
      <th width="60%">Details</th>
    </tr>
    <tr>
     <td valign="top"><a href="../install/">Snap</a></td>
     <td valign="top">
        <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
        <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
        <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
        <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
        <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
     </td>
      <td valign="top">Newest<br />
      <code>sudo snap list</code>
      </td>
      <td valign="top">
{:/nomarkdown}

Already newest.<br>
Automatic updates.

{::nomarkdown}
<h3>If there are missing cards</h3><br />
{:/nomarkdown}

Upgrade to 10.92 or newer. Then:

`sudo snap refresh wekan`

`sudo snap stop wekan`

`sudo cp -a /var/snap/wekan/common /root/wekan-common-backup-$(date +%F)`

`sudo snap run wekan.database-compare`

`sudo snap run wekan.database-merge`

`sudo snap start wekan`

### Please Change to Stable

`sudo snap refresh wekan --channel=latest/stable --amend`

On first start after upgrading from old WeKan 6, it automatically migrates the
MongoDB data and attachments/avatars to FerretDB (SQLite). Migration progress shows
at the WeKan web address, and a migration interrupted by a snap refresh or reboot
resumes where it left off. The original MongoDB data is never modified or deleted.

Watch migration and database logs:<br>
`sudo snap logs -f wekan.mongodb`

Retry or force a fresh MongoDB → FerretDB migration:<br>
`sudo snap run wekan.migrate`

Choose which database WeKan runs on (mongodb also pauses auto-migration,
ferretdb switches to the migrated FerretDB):<br>
`sudo snap run wekan.database mongodb`<br>
`sudo snap run wekan.database ferretdb`

Maintenance page on/off: while on, users see an "under maintenance" page (HTTP 503),
and you can start `sudo snap start wekan.mongodb` or
`sudo snap start wekan.ferretdb` by hand to reach the data over the
MongoDB wire protocol on port 27019 (one at a time, they share the port):<br>
`sudo snap run wekan.maintenance on`<br>
`sudo snap run wekan.maintenance off`

[More upgrade info](https://github.com/wekan/wekan/blob/main/docs/Backup/Backup.md)

{::nomarkdown}
</td>
</tr>
<tr>
 <td valign="top"><a name="Kubernetes" href="../install/">Docker, Kubernetes, OpenShift</a>
 <br /><br />
 <a href="https://github.com/wekan/wekan/releases">.zip Bundle
 Windows/Linux/Mac</a></td>
 <td valign="top">
    <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
    <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
    <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
    <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
    <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
 </td>
  <td valign="top">Newest</td>
  <td valign="top">If installing now, newest available.<br /><br />

    Bitnami MongoDB Docker images do not exist anymore.
    <a href="https://github.com/wekan/charts/issues/45">MongoDump/MongoRestore to groundhog2k MongoDB images</a><br /><br />
    <a href="https://github.com/wekan/wekan/blob/main/docs/Backup/Backup.md">Manual upgrade info</a>
{:/nomarkdown}

### General Upgrade Steps

With these steps, attachments and avatars are visible.

{::nomarkdown}
<ol>
            <li><b>Production Setup</b>, for 14k or more users: <a href="https://github.com/wekan/wekan/tree/main/docs/Platforms/FOSS/Container/Docker/Meteor3">Docker amd64/arm64</a> where is
                <code>METEOR_REACTIVITY_ORDER=oplog,polling</code> with other settings mentioned at
                <a href="https://raw.githubusercontent.com/wekan/wekan/refs/heads/main/docker-compose.yml">docker-compose.yml</a> and
                <a href="https://wekan.fi/docs/">Docs</a>
            </li>
            <li>For automatic updates, <a href="https://wekan.fi/install">Snap Beta amd64/arm64</a>,
                that may need <code>sudo snap set wekan mongodb-port='27019'</code>.
                Other settings similar like above Docker.
            </li>
            <li>For <a href="https://github.com/wekan/wekan/blob/main/docs/Platforms/Propietary/OS/Windows/Offline.md">Windows</a>:
                <code>METEOR_REACTIVITY_ORDER=polling</code> and
                <a href="https://github.com/wekan/wekan/tree/main/docs/Platforms/FOSS/Container/Docker/Meteor3/restore">these Docker settings</a>
                (NOT experimental changeStreams and NOT oplog) and others similar like above Docker.
            </li>
            <li>(or MongoDB alternative, experimental <a href="https://github.com/wekan/wekan/blob/main/docs/Databases/FerretDB/2/PostgreSQL.md">FerretDB 2/PostgreSQL</a>,
                see <a href="https://github.com/wekan/wekan/issues/6425">issue 6425</a>)
            </li>
            <li>mongodump <a href="https://github.com/wekan/wekan/blob/main/docs/Backup/Backup.md#backup-wekan-snap-to-directory-dump">MongoDB 3.x</a>) or any other MongoDB version</li>
            <li>mongorestore to MongoDB 6, 7, 8 or 9 (<a href="https://github.com/wekan/wekan/blob/main/docs/Databases/Supported.md">supported databases</a>)</li>
            <li>If there is WRITABLE_PATH/ files attachments avatars, copy from /var/snap/wekan/common/files or /data/files to newest WeKan directory</li>
            <li>Admin Panel/Attachments/Default Storage: Filesystem</li>
            <li>Admin Panel/Attachments/Move Attachments from MongoDB CollectionFS to Filesystem</li>
            <li>Admin Panel/Attachments/Move Attachments from MongoDB Meteor-Files to Filesystem</li>
            <li>Admin Panel/Attachments/MongoDB GridFS Storage/Compact MongoDB database, to make it use less disk space.</li>
          </ol>
        </td>
      </tr>
      <tr>
       <td valign="top"><a href="https://github.com/wekan/wekan/tree/main/docs/Platforms/FOSS/Container/Docker/UCS">UCS</a></td>
       <td valign="top">
          <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
          <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
          <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
          <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
          <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
       </td>
        <td valign="top">Newest</td>
        <td valign="top">Upgrade at UCS App Center<br /><br />
        Newest WeKan is available for upgrade at UCS App Center.
        That upgrade also migrates collections/tables data like board, cards etc from MongoDB to
        <a href="https://github.com/wekan/FerretDB">FerretDB v1 SQLite</a>,
        and attachments and avatars from MongoDB GridFS to filesystem.<br /><br />
        </td>
      </tr>
      <tr>
       <td valign="top"><a href="https://github.com/wekan/wekan/tree/main/">Sandstorm</a></td>
       <td valign="top">
          <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
          <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
          <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
          <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
          <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
       </td>
        <td valign="top">Newest</td>
        <td valign="top">
          Newest WeKan available</a><br /><br />
          <a href="https://github.com/wekan/wekan/blob/main/docs/Backup/Backup.md">1. Backup Sandstorm</a><br /><br />
          <a href="https://github.com/wekan/wekan/tree/main/docs/Platforms/FOSS/Container/Sandstorm">2. Upgrade Sandstorm WeKan</a>
          <br /><br />
        </td>
      </tr>
      <tr>
       <td valign="top"><a href="https://github.com/sandstorm-org/tempest">Sandstorm Tempest</a></td>
       <td valign="top">
          <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
       </td>
        <td valign="top">Not available yet</td>
        <td valign="top">Tempest is still In Development.
        <br /><br />
        It will be tried how to run Tempest, and see what it would require to have WeKan at Tempest<br /><br />
        <ul>
        <li><a href="https://sandstorm.org/news/2023-10-23-sandstorm-tempest-and-the-future">Tempest Blog post</a></li>
        <li><a href="https://sandstorm.zulipchat.com/#narrow/channel/477894-tempest">Tempest Forum</a></li>
        <li><a href="https://github.com/sandstorm-org/tempest">Tempest Repo</a></li>
        </ul>
        </td>
      </tr>
      <tr>
       <td valign="top"><a href="https://github.com/wekan/wekan/tree/main/docs/Platforms/FOSS/Container/Docker/Friend">Friend</a></td>
       <td valign="top">
          <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
       </td>
        <td valign="top">Old</td>
        <td valign="top">Friend development continues at <a href="https://os-kin.com">Kin</a>.
        Current version is Kin-Legacy, and version in development is Kin-2.
        When it will be available, it will be tried what would it require
        to have WeKan at Kin-2.
        </td>
      </tr>
      <tr>
       <td valign="top"><a href="https://github.com/wekan/wekan/tree/main/docs/Databases/ToroDB/PostgreSQL">ToroDB</a></td>
       <td valign="top">
          <img src="../hall-of-fame/GoldStar.png" width="30px" height="auto" />
       </td>
        <td valign="top">Old</td>
        <td valign="top">ToroDB is not developed anymore.<br /><br />
        To replace MongoDB, instead use
        <a href="https://github.com/wekan/FerretDB">FerretDB</a>.
        </td>
      </tr>
      </table>
    </div>
  </div>
</div>

<div class="container-fluid bg-white">
    <div class="container px-4 py-5">
{:/nomarkdown}

## Versions of WeKan
{: class="fw-bold"}

Above with 5 stars are maintained versions of WeKan. [Others](https://github.com/wekan) are currently being added or paused.
