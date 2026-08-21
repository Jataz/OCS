#!/bin/bash
# Create usage / usage_spec Mnesia tables and hot-load all new beams

set -e
cd /home/otp

NODE=$(grep '^-name ' releases/3.4.73/vm.args | awk '{print $2}')
echo "Using node: $NODE"

# Hot-load all modules
for MOD in ocs ocs_app ocs_rest_res_usage mod_ocs_rest_post mod_ocs_rest_delete mod_ocs_rest_patch ocs_diameter_3gpp_s6a_application_cb; do
    bin/ocs rpc code load_file "$MOD" 2>&1 | head -3
    echo "  -> loaded $MOD"
done

# Determine running nodes
RNODES=$(bin/ocs rpc mnesia system_info '[running_db_nodes]' 2>&1)
echo "Running DB nodes: $RNODES"

# Extract attributes from records via the compiled beam info
# Simply invoke the create_table function from ocs_app module via rpc:
# Running node list should be available as only local node

NODE_ARG=$(bin/ocs rpc node self 2>&1 | tr -d '\r')
echo "Self node: $NODE_ARG"

# Build an Erlang script (using escript eval via rpc using ensure_loaded + call)
bin/ocs rpc ocs_app create_table usage "[$NODE_ARG]" 2>&1 || true
bin/ocs rpc ocs_app create_table usage_spec "[$NODE_ARG]" 2>&1 || true

# Ensure tables exist
echo "== Tables list =="
bin/ocs rpc mnesia system_info '[tables]' 2>&1 | tr ',' '\n' | grep -E 'usage|offer|bucket|service' | head -20
echo "================="
echo DONE
