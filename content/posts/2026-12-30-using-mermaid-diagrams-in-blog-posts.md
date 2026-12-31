---
layout: doc
outline: deep
type: post
title: Using Mermaid Diagrams in Blog Posts
date: 2026-12-30T12:00:00+07:00
author: ansidev
categories:
  - Tips and Tricks
tags:
  - Mermaid
  - Markdown
  - VitePress
---

I’ve added Mermaid diagram rendering to this blog. Put diagram source in a fenced code block labeled `mermaid`, and it appears as a diagram in the post. That makes it easier for me to explain a workflow or sequence without creating a separate image.

<!-- more -->

## Start with a flowchart

A flowchart is useful when you want to show steps and decisions. This example maps the path from writing a diagram to showing it in a post:

```mermaid
flowchart LR
  author[Write diagram source] --> fence[Add a mermaid code fence]
  fence --> post[Publish the post]
  post --> reader[Reader sees the diagram]
```

The fence label matters: use the lower-case language name `mermaid` exactly. The diagram source goes between the opening and closing fences, just like other fenced code in Markdown. The blog renders these supported fences as diagrams; other language labels are passed through to the normal code renderer.

## Show interactions with a sequence diagram

Sequence diagrams make it clear who does what, and in which order. They work well for explaining a request, a deployment, or any exchange between a few participants:

```mermaid
sequenceDiagram
  participant Author
  participant Blog as Blog post
  participant Reader
  Author->>Blog: Add a Mermaid diagram
  Blog-->>Reader: Render the diagram
  Reader->>Reader: Follow the steps
```

You can also use labels and Unicode text in a diagram:

```mermaid
flowchart LR
  start[Start: café, 日本語] --> decision{Ready to share?}
  decision -->|Yes| publish[Publish the post]
  decision -->|Not yet| revise[Edit the source]
  revise --> decision
```

## Choose a diagram for the story

Mermaid supports several diagram formats. For example, a state diagram can show how something changes over time:

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Review: submit
  Review --> Published: approve
  Review --> Draft: request changes
  Published --> [*]
```

The same fenced-block approach works for other Mermaid diagram types, such as class diagrams and pie charts. Choose the type that makes the relationship or process in your post easiest to follow.

## Keep the source readable

A Mermaid diagram is text in your Markdown file, so you can edit it alongside the surrounding explanation. Keep the source simple, use descriptive labels, and introduce the point of the diagram in prose. Readers should understand why they are looking at it before they have to parse its details.

Use the controls above a rendered diagram to zoom in or out, or scroll over the diagram to adjust its scale. The current scale appears as a percentage and stays between 50% and 300%. The fullscreen button toggles that diagram between its normal and fullscreen view.

If a Mermaid diagram cannot be rendered, its source stays visible with a short error message so you can still read and fix it.

Only a code fence labeled `mermaid` is treated as a diagram. Other fences keep their normal code presentation. For example, `mmd` is not a supported alias:

```mmd
graph LR
  A --> B
```

And a regular TypeScript example remains code:

```ts
const message = 'ordinary code fence'
console.log(message)
```

I can now explain a process in a post and keep its diagram source alongside the text, where it’s easy for me to revise as the process changes.
