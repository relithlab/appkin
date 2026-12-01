#!/usr/bin/env bash
set -euo pipefail
repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
node_binary="$(command -v node)"
codex_binary="${MELD_CODEX_BIN:-$(command -v codex || true)}"
[[ -n "$codex_binary" && -x "$codex_binary" ]] || { echo 'Codex CLI is required for account connection. Install it or set MELD_CODEX_BIN to its executable path.'; exit 1; }
codex_binary="$(command -v "$codex_binary")"
[[ "$codex_binary" == /* ]] || { echo 'Codex CLI must resolve to an absolute executable path.'; exit 1; }
command -v systemctl >/dev/null || { echo 'systemd is required for a managed service. Use npm start for a foreground server.'; exit 1; }
cd "$repo_root"
"$node_binary" scripts/doctor.mjs
# systemd quoted paths need literal percent signs escaped as specifiers.
unit_root="${repo_root//%/%%}"; unit_node="${node_binary//%/%%}"; unit_codex="${codex_binary//%/%%}"
[[ "$unit_root$unit_node$unit_codex" != *'"'* && "$unit_root$unit_node$unit_codex" != *$'\n'* && "$unit_root$unit_node$unit_codex" != *'\'* ]] || { echo 'Use repository, Node and Codex paths without quotes, backslashes or newlines.'; exit 1; }
mkdir -p "$HOME/.config/systemd/user"
cat > "$HOME/.config/systemd/user/recast.service" <<EOF
[Unit]
Description=Appkin website and API
After=network.target
StartLimitIntervalSec=60
StartLimitBurst=5
[Service]
Type=simple
WorkingDirectory="$unit_root"
Environment=MELD_SERVE_FRONTEND=true
Environment=MELD_API_PORT=4173
Environment="MELD_CODEX_BIN=$unit_codex"
Environment="PATH=$(dirname "$node_binary"):/usr/local/bin:/usr/bin:/bin"
ExecStart="$unit_node" --import ./pipeline/node_modules/tsx/dist/loader.mjs backend/src/server.ts
Restart=on-failure
RestartSec=3
TimeoutStopSec=15
[Install]
WantedBy=default.target
EOF
systemctl --user daemon-reload
printf '%s\n' 'Installed the Appkin service (recast.service).' 'Start: systemctl --user enable --now recast' 'Status: systemctl --user status recast' 'Logs: journalctl --user -u recast -f'
