---
title: Building SmolPrint
date: 2026-12-30
topic: mobile
emoji: 🖨️
summary: Keeping my little printer useful.
status: Published
read_minutes: 2
layout: cards
intro: Keeping my little printer useful.
order: 4
---

## The problem

I own an [IMPRINTU portable printer](https://apps.apple.com/sg/app/imprintu/id1643629119). After learning about the discontinuation of the printer set, I built my own iPhone app to experiment with printing without relying on the official app.

## How it works

{{figure:smolprint-mock}}

1. Enter text or select an image.
2. Set the size, preview and connect to the printer.
3. Send the artwork to the printer.

## How I built it

- Used [Bluetooth discovery](https://bleak.readthedocs.io/en/stable/) to understand the connection.
- Found the vendor's printer SDK and integrated it with [SwiftUI](https://developer.apple.com/documentation/swiftui/).
- Installed and tested the connection on my iPhone.

## Limitations

- Still depends on the printer SDK.
- Free [Apple signing](https://developer.apple.com/help/account/basics/about-your-developer-account) requires reinstalling periodically.
- Ink availability remains a separate problem.
- Browser-based design and direct Mac printing need more work.

[Original IMPRINTU mobile app](https://apps.apple.com/sg/app/imprintu/id1643629119)

SmolPrint does not yet have a verified public download link. Printer connection was tested; direct printing is not yet confirmed.
