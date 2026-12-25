---
title: "WeKan App"
---

# WeKan App

## Install
{: class="fw-bold"}

{::nomarkdown}
<a class="btn btn-link" href="https://open-store.io/app/wekan.wekanteam"><img src="../store/openstore.png" width="auto" height="50px"
   alt="Ubuntu Touch app at OpenStore" aria-label=="Ubuntu Touch app at OpenStore" /></a>
<a class="btn btn-link" href="https://play.google.com/store/apps/details?id=team.wekan.boards.twa"><img src="../store/playstore.png" width="auto" height="50px"
   alt="Android app at Play Store" aria-label=="Android app at Play Store" /></a>
<a class="btn btn-link" href="https://www.microsoft.com/fi-fi/p/wekan/9p2mrxvd087r#activetab=pivot:overviewtab"><img src="../store/msstore.png" width="auto" height="50px"
   alt="Windows desktop app at Microsoft Store" aria-label=="Windows desktop app at Microsoft Store" /></a><br />
<br />
{:/nomarkdown}

## Acceptable Store Policy
{: class="fw-bold"}

Some Stores require test account for testing functionality of App, that is acceptable as Normal User permission.
If some Store adds a requirement to have highest level of access, like Add/Edit/Delete users of Admin Panel,
that is a clear GDPR and security violation, and against WeKan [Privacy Policy](https://wekan.fi/privacy),
so WeKan will immediately remove WeKan App from that Store.
WeKan Free Apps are always available with Safari/Chromium/Firefox based browsers at
<https://boards.wekan.team/sign-in>,
and all Free Apps are full screen webbrowsers at every Store, like
Morph Browser at Ubuntu Touch OpenStore, Chrome at Play Store, and
Microsoft Chromium Edge at Microsoft Store at Windows desktop.
There is not any platform-specific native functionality WeKan Apps, every WeKan App is full-screen webbrowser.
WeKan Free App (above URL and above Apps) with Normal User only permission and
[WeKan SaaS](https://wekan.fi/saas/) with full Admin Access of SaaS Customer is provided by
maintainer of WeKan xet7 at WeKan Cloud at servers located [at Finland](https://wekan.fi/saas).
For WeKan SaaS and [self-hosted WeKan Server](https://wekan.fi/install),
you can create your own app icon like this:
[Create your own app icon](https://github.com/wekan/wekan/blob/main/docs/Browsers/PWA.md).
Full WeKan Server Source Code for all Platforms is Open Source with MIT license at
<https://github.com/wekan/wekan> .
All known [Security Issues](https://github.com/wekan/wekan/blob/main/SECURITY.md) have been already fixed.

## App data save location
{: class="fw-bold"}

App data is saved to [Finland to WeKan Cloud, that is managed by xet7, maintainer of WeKan](https://wekan.fi/saas/)

[WeKan Roadmap](https://boards.wekan.team/b/D2SzJKZDS4Z48yeQH/wekan-open-source-kanban-board-with-mit-license) is also at WeKan Cloud.

[Terms of Service](../terms/)

[Privacy Policy](https://wekan.fi/privacy)

## Login help
{: class="fw-bold"}

Login may require allowing popups. This will be fixed later to now require popups.

If you can not login, please email [support@wekan.fi](mailto:support@wekan.fi) from your
login email address. Or alternatively, try the tips below.

a) Android: At **Play Store** install **Chrome** and **WeKan**, with Android **⚙ Settings / Default Settings** set **Chrome** as default browser, with **Chrome** login to [mail.google.com](https://mail.google.com), with **WeKan** click **Login with Google**. After that, **WeKan** starts fullscreen.

b) iOS: At **App Store** install **Chrome**, with **Chrome** login to [mail.google.com](https://mail.google.com), with **Chrome** at [boards.wekan.team](https://boards.wekan.team) click **Login with Google**.

c) Ubuntu Touch: At **OpenStore** install **WeKan**, with **Morph browser** login to [mail.google.com](https://mail.google.com), with **WeKan** click **Login with Google**.

d) Windows: At **MS Store** install **WeKan**, with **WeKan** click **Login with Google**.

e) Desktop browsers based on Safari/Firefox/Chromium: Login at [boards.wekan.team](https://boards.wekan.team). [Compatible Webbrowsers](https://github.com/wekan/wekan/blob/main/docs/Browsers/Browser-compatibility-matrix.md).

f) Password: Write email address and password, and click **Sign In** at bottom.

g) Your own WeKan server URL: [Create your own app icon](https://github.com/wekan/wekan/blob/main/docs/Browsers/PWA.md)

## Pwabuilder.com based apps at various app stores
{: class="fw-bold"}

<https://www.pwabuilder.com>

[site.webmanifest](https://github.com/wekan/wekan/blob/main/public/old-site.webmanifest)

## Ubuntu Touch
{: class="fw-bold"}

<https://open-store.io/app/wekan.wekanteam>

Source code for OpenStore apps:

- For Ubuntu 20.04 based Ubuntu Touch <https://github.com/wekan/wekan-openstore2>
- For Ubuntu 16.04 based Ubuntu Touch <https://github.com/wekan/wekan-openstore>

Source code of WeKan:

<https://github.com/wekan/wekan>

Fixed drag-drop at Ubuntu Touch <https://github.com/wekan/wekan/commit/af63259f091cb2ade84493a288ea37c53cd37321>

App tested at Fairphone 4 with Ubuntu 20.04 based Ubuntu Touch.

## Enable all touch screen support
{: class="fw-bold"}

[Touch screen support](/docs/Features/DragDrop/Touch-Screen-support/)

## Compatible Webbrowsers
{: class="fw-bold"}

<https://github.com/wekan/wekan/blob/main/docs/Browsers/Browser-compatibility-matrix.md>

## Upgrading to Android SDK 34
{: class="fw-bold"}

<https://www.youtube.com/watch?v=DbarW15E058> that was mentioned at
<https://github.com/pwa-builder/PWABuilder/issues/4766#issuecomment-2229867608>

<https://github.com/wekan/wekan/blob/main/docs/Browsers/PWA.md#fullscreen-android-app-with-caddy-and-wekan-server>

<https://forums.meteor.com/t/play-store-rejecting-apps-built-with-latest-meteor-android-sdk-34/62028>

## Upgrading to Android SDK 35
{: class="fw-bold"}

2025-07-03: pwabuilder.com does make make .aab package for Play Console that uses Android SDK 35.

## Assetlinks for Android full screen app
{: class="fw-bold"}

To have Play Store app fullscreen, pwabuilder.com has assetlinks.json where need to be added 2nd SHA256 that is at Play Console/YourApp/Release/Setup/AppIntegrity/App Signing/App signing key certificate/SHA256 certificate fingerprint.
In Finnish: Play Console/Sovelluksesi/Testaa ja julkaise/Sovelluksen vaatimuksenmukaisuus/Sovelluksen allekirjoittaminen/Sovelluksen allekirjoitusavaimen varmenne/SHA-256-varmenteen tunnuste.

## Pwabuilder.com settings for Android full screen app
{: class="fw-bold"}

{::nomarkdown}
<pre>
- id: your.company.app.twa
- Web view (Custom Tabs did not work)
- Fullscreen
- Notifications [X] Enable
- Signing key [X] Use mine
- Version: 1.0.0.0 (I usually increment to 2.0.0.0, 3.0.0.0 etc)
- Version code: 1 (I usually increment to 2, 3 etc)
</pre>
{:/nomarkdown}
