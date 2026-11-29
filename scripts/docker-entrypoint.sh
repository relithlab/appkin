#!/bin/bash
set -euo pipefail
mkdir -p "$ANDROID_HOME/cmdline-tools"
if [ ! -x "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" ]; then
  cp -a /opt/android-commandline/cmdline-tools "$ANDROID_HOME/cmdline-tools/latest"
fi
if [ "${1:-start}" = setup ]; then
  sdkmanager --licenses
  sdkmanager "platform-tools" "platforms;android-35" "build-tools;35.0.0"
  echo "Appkin is ready to build."
  exit 0
fi
if [ "${1:-start}" = start ]; then
  # OpenAI's local callback listens on loopback. Forward the container interface.
  container_ip="$(hostname -I | awk '{print $1}')"
  socat TCP-LISTEN:4173,bind="$container_ip",fork,reuseaddr TCP:127.0.0.1:4173 &
  socat TCP-LISTEN:1455,bind="$container_ip",fork,reuseaddr TCP:127.0.0.1:1455 &
  exec node scripts/production.mjs
fi
exec "$@"
