#!/bin/bash
# Double-click on a Mac to run the site on this computer with the AI claim checker working.
# Asks for your Anthropic API key the first time (hidden), then opens http://localhost:3000.
cd "$(dirname "$0")" || exit 1
(sleep 12 && open "http://localhost:3000/fact-check/") &
npm run dev:ai
