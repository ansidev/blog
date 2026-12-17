---
outline: deep
type: post
lang: en-US
title: Fix "is damaged and can't be opened" on macOS
date: 2021-01-28T18:11:54+07:00
author: ansidev
gravatar: a2ac3c4477e717c7fa15041d907e71fd
twitter: "@ansidev"
permalink: /mac-os/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos/
categories:
  - macOS
tags:
  - damaged
  - opened
---
<script setup>
import { withBase } from 'vitepress'
</script>

> **Tiếng Việt**: [Khắc phục lỗi "is damaged and can't be opened" trên macOS](/posts/2021-01-28-khac-phuc-loi-is-damaged-and-can-t-be-opened-tren-mac-os/)

## Root Cause

Due to Apple's application verification mechanism, only apps authenticated by Apple can run normally.

## Solutions

### Disable GateKeeper

- Open the **Terminal** app.
- Run the command:

```bash
sudo spctl --master-disable
```

- Enter your password and press `Enter`.
- Open **System Preferences** and go to **Security & Privacy**, check if the "Anywhere" option appears — if it does, you're set.

<img class="medium-zoom" :src="withBase('/uploads/2021/01/28/System_Preferences.webp')" alt="System Preferences" width="780" height="699" />

- Close and reopen the application.

Note:

- If you want to re-enable GateKeeper, open Terminal and run the following command:

```bash
sudo spctl --master-enable
```

- Check if GateKeeper is enabled or disabled with the command:

```bash
spctl --status
```

Expected output:

`assessments enabled`: GateKeeper is enabled.

`assessments disabled`: GateKeeper is disabled.


### Add an exception to allow the app to run

In some cases, even after disabling GateKeeper the issue may persist. Try this alternative:

- Open the **Terminal** app.
- Run the command:

```bash
sudo xattr -rd com.apple.quarantine /Applications/AppName.app
```

Note: Replace `/Applications/AppName.app` with the path to the app you want to allow.

- Enter your password and press `Enter`.