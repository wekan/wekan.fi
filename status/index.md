---
title: "Status of WeKan ® — Open-Source kanban"
---

## WeKan Development Status
{: id="devstatus"}

{::nomarkdown}
<a class="btn btn-link" href="https://github.com/wekan/wekan/blob/main/CHANGELOG.md">ChangeLog</a>
<a class="btn btn-link" href="https://github.com/wekan/wekan/releases.atom"><img src="https://wekan.fi/feed-icon.svg" width="20px" height="20px" alt="RSS Feed"> RSS feed of releases</a>
<a class="btn btn-link" href="https://boards.wekan.team/b/D2SzJKZDS4Z48yeQH/wekan-open-source-kanban-board-with-mit-license">Roadmap</a><br />
<br />
{:/nomarkdown}

## Platforms Downloads Uptime Status
{: id="downloads"}

{::nomarkdown}
<a class="btn btn-link" href="https://www.githubstatus.com">GitHub</a>
<a class="btn btn-link" href="https://status.snapcraft.io">Snap</a>
<a class="btn btn-link" href="https://status.canonical.com">Canonical</a>
<a class="btn btn-link" href="https://www.dockerstatus.com">Docker Registry: Docker Hub</a>
<a class="btn btn-link" href="https://status.redhat.com">Docker Registry: RedHat Quay.io</a>
<br />
{:/nomarkdown}

## WeKan Stats
{: id="stats"}

- 2026-01-24 [GitHub repo](https://github.com/wekan/wekan): 20.8K stars, 543 watchers, 3K forks
- 2026-01-24 WeKan [Code Analysis at Open Hub](https://www.openhub.net/p/wekan): About 359 contributors total, estimated 39 years of effort (COCOMO model), first commit in May 2015.
- 2026-01-24 Meteor [Code Analysis at Open Hub](https://www.openhub.net/p/meteor-js): About 819 contributors total, estimated 59 years of effort (COCOMO model), first commit in November 2011. WeKan is made with Meteor.
- 2023-12-09 Largest installation known: 30K users, using Kubernetes
- 2023-12-09 [Snap](https://snapcraft.io/wekan): 10K active installs. Note: Non-snap versions (Source/Docker/etc) don't have count of active installs.
- 2021-11-22 [Docker Hub](https://hub.docker.com/r/wekanteam/wekan): 32M pulls total
- 2017-10-32 [Sandstorm](https://groups.google.com/forum/#!searchin/sandstorm-dev/wekan$20ethercalc%Csort:relevance/sandstorm-dev/_JpC1Xze6q0/VvJG5yNhAQAJ): Owners 7.7K, sharedUsers 1.7K, grains 10K

## About WeKan Cloud
{: id="about"}

[About WeKan Cloud](https://wekan.fi/saas/#about)

## WeKan Cloud Status at Finland time
{: id="cloudstatus"}

### 2026-02-23 04:08-11:57

- 04:08 Downtime Started: WeKan kanban hosting went down at night, when support was sleeping.
- 11:57 Downtime Ended: Updated and rebooted server, now it works.
- Total Downtime: 7h 49min 57sec.
- In Progress: Investigating what is root cause, and improving automatic recovery.

### 2025-08-18 21:00-22:30

- 21:00 After releasing WeKan v7.94, some hosted WeKan kanban went offline. Fixing In Progress.
- 22:30 All hosted WeKan kanban works now.
- Root cause: Snap Candidate WeKan required reboot of server after updates.

### 2025-06-28

- Combined websites wekan.github.io/wekan.team/blog.wekan.team etc to wekan.fi
  that is hosted at GitHub Pages with website source code at [github.com/wekan/wekan.fi](https://github.com/wekan/wekan.fi).
  There was small downtime while moving stuff around, updating redirects
  and configuring SSL/TLS.

### 2024-11-25

{::nomarkdown}
<ul>
              <li>At morning, SaaS hosting was moved to different server, because there was notification
                  that there will be 6 hours downtime at network of server where hosting
                  was previously, because they are making some changes to improve network quality.
                  Moving had minimal downtime.
              <li>Later at evening, there was some downtime.</li>
              <li>20:15 Fixing done, all services back online.</li>
              <li>Root cause:</li>
              <li>1) For Snap, reboot of server made them work.</li>
              <li>2) For RocketChat, lxc containers did not have any network connectivity. Fix was these commands
                  from this webpage: <a href="https://discuss.linuxcontainers.org/t/containers-do-not-have-outgoing-internet-access/10844/3">
                  https://discuss.linuxcontainers.org/t/containers-do-not-have-outgoing-internet-access/10844/3</a></li>
           </ul>
<pre>
for ipt in iptables iptables-legacy ip6tables ip6tables-legacy; do $ipt --flush; $ipt --flush -t nat; $ipt --delete-chain; $ipt --delete-chain -t nat; $ipt -P FORWARD ACCEPT; $ipt -P INPUT ACCEPT; $ipt -P OUTPUT ACCEPT; done

systemctl reload snap.lxd.daemon

</pre>
{:/nomarkdown}

### 2024-10-16

- 2024-10-16 22:04 Adding new WeKan hosting customer. Some downtime.
- 2024-10-17 02:18 All hosting services online
- Root cause: To get new custom domain kanban.somecompany.com
  CNAME TLS cert, had to disable and remove Origin Cert
  from CloudFlare, so that Caddy can get Let's Encrypt cert.
  Changed Sandstorm domain because it works with
  CloudFlare wildcard Origin cert. Had to also reboot router and
  server, to get all working.

### 2024-10-05

- 16:00 SSL/TLS errors at some hosting services.
- 16:30 Fixing done, all services back online.
- Root cause: Had to restart router, it was stuck.

### 2024-09-23

- 16:00 SSL/TLS errors at some hosting services.
- 16:30 Fixing done, all services back online.
- General info: Any WeKan hosting uses custom domain CNAME record (at customer nameserver).
- Root cause: Getting Let's Encrypt TLS cert did not work with CNAME record (at customer nameserver)
  to CNAME record (at WeKan hosting nameserver), it required CNAME record (at customer nameserver) to
  A record (at WeKan hosting nameserver) to IP address.

### 2024-05-21

- 2024-05-21: SSL/TLS issues at many hosting services.
- Notes: <https://github.com/wekan/wekan/issues/5415>
- 2024-05-22: Fixing done, all services back online.
- Root cause: CloudFlare changed their SSL/TLS features, had to find correct working settings by trial and error.
