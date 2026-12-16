#!/bin/bash
# Double-click on a Mac to deploy the AI Worker and add your Anthropic API key to Cloudflare.
cd "$(dirname "$0")" || exit 1
node worker/scripts/set-key.mjs
echo
read -n 1 -s -r -p "Press any key to close this window."
