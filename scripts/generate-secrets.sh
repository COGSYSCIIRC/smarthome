#!/usr/bin/env bash
# Generate .env (secure secrets), Mosquitto password + ACL files, and Zigbee2MQTT
# runtime config. Idempotent: existing .env is preserved unless FORCE=1.
set -Eeuo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
load_env

require_cmd openssl
require_cmd docker

# --- .env -----------------------------------------------------------------
if [ -f "$ROOT/.env" ] && [ "${FORCE:-0}" != "1" ]; then
  ok ".env already exists (use FORCE=1 to regenerate)"
else
  log "Generating .env with secure random secrets"
  cp "$ROOT/.env.example" "$ROOT/.env"
  replace() { # key value
    local key="$1" val="$2"
    # Escape / and & for sed replacement safety (hex values are safe anyway).
    sed -i "s|^${key}=.*|${key}=${val}|" "$ROOT/.env"
  }
  replace MOSQUITTO_HA_PASSWORD "$(rand_secret)"
  replace MOSQUITTO_Z2M_PASSWORD "$(rand_secret)"
  replace MOSQUITTO_CONTROLLER_PASSWORD "$(rand_secret)"
  replace MOSQUITTO_SIM_PASSWORD "$(rand_secret)"
  replace CONTROLLER_TOKEN "$(rand_token)"
  replace SIMULATOR_TOKEN "$(rand_token)"
  chmod 0600 "$ROOT/.env"
  ok "Generated .env (0600)"
fi

# Reload with the freshly generated values.
load_env

# --- Mosquitto password file ---------------------------------------------
log "Generating Mosquitto password file"
passwd_dir="$ROOT/mosquitto/config"
mkdir -p "$passwd_dir"
: > "$passwd_dir/passwd"
docker run --rm -v "$passwd_dir:/mosquitto/config" \
  "eclipse-mosquitto:${MOSQUITTO_VERSION:-2.1.2-alpine}" sh -c "
    mosquitto_passwd -b /mosquitto/config/passwd homeassistant '${MOSQUITTO_HA_PASSWORD}' &&
    mosquitto_passwd -b /mosquitto/config/passwd zigbee2mqtt '${MOSQUITTO_Z2M_PASSWORD}' &&
    mosquitto_passwd -b /mosquitto/config/passwd showroom-controller '${MOSQUITTO_CONTROLLER_PASSWORD}' &&
    mosquitto_passwd -b /mosquitto/config/passwd device-simulator '${MOSQUITTO_SIM_PASSWORD}'
  "
chmod 0644 "$passwd_dir/passwd"
ok "Mosquitto password file written"

# --- Mosquitto ACL --------------------------------------------------------
log "Writing Mosquitto ACL (least privilege)"
cat > "$passwd_dir/acl" <<'ACL'
# Home Assistant: discovery + canonical topics + its own status/birth.
user homeassistant
topic readwrite homeassistant/#
topic readwrite ciirc/showroom/v1/#

# Zigbee2MQTT: only its own namespace.
user zigbee2mqtt
topic readwrite zigbee2mqtt/#

# Showroom Controller: bridges simulator/zigbee/canonical + owns discovery.
user showroom-controller
topic readwrite ciirc/showroom/v1/#
topic readwrite ciirc/simulator/v1/#
topic readwrite zigbee2mqtt/#
topic readwrite homeassistant/#

# Device Simulator: only the simulator namespace.
user device-simulator
topic readwrite ciirc/simulator/v1/#
ACL
chmod 0644 "$passwd_dir/acl"
ok "Mosquitto ACL written"

# --- Zigbee2MQTT runtime config ------------------------------------------
log "Rendering Zigbee2MQTT runtime configuration"
mkdir -p "$ROOT/runtime/zigbee2mqtt" "$ROOT/runtime/secrets"
net_key="[$(for i in $(seq 1 16); do printf '%d,' "$((RANDOM % 256))"; done | sed 's/,$//')]"
pan_id="$(( (RANDOM % 65533) + 1 ))"
ext_pan_id="[$(for i in $(seq 1 8); do printf '0x%02x,' "$((RANDOM % 256))"; done | sed 's/,$//')]"
{
  echo "ZIGBEE_NETWORK_KEY=${net_key}"
  echo "ZIGBEE_PAN_ID=${pan_id}"
  echo "ZIGBEE_EXT_PAN_ID=${ext_pan_id}"
} > "$ROOT/runtime/secrets/zigbee.env"
chmod 0600 "$ROOT/runtime/secrets/zigbee.env"

adapter_path="${ZIGBEE_ADAPTER_PATH:-/dev/ttyACM0}"
sed \
  -e "s|__MQTT_PASSWORD__|${MOSQUITTO_Z2M_PASSWORD}|" \
  -e "s|__ADAPTER_PATH__|/dev/ttyACM0|" \
  -e "s|__NETWORK_KEY__|${net_key}|" \
  -e "s|__PAN_ID__|${pan_id}|" \
  -e "s|__EXT_PAN_ID__|${ext_pan_id}|" \
  "$ROOT/zigbee2mqtt/configuration.template.yaml" > "$ROOT/runtime/zigbee2mqtt/configuration.yaml"
ok "Zigbee2MQTT config rendered (adapter host path: ${adapter_path})"

ok "Secret generation complete"
