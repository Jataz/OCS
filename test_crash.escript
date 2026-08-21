#!/usr/bin/env escript
%%! -name hlr20@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
-include("/home/otp/lib/ocs-3.4.73/include/ocs.hrl").

main(_) ->
    T = 'ocs@host1.local',
    pong = net_adm:ping(T),
    % First create usageSpec
    io:format("(a) post_usagespec... "),
    SpecR = rpc:call(T, ocs_rest_res_usage, post_usagespec,
        ["{\"id\":\"sp2\",\"name\":\"S2\",\"@type\":\"UsageSpecification\",\"version\":\"1\",\"status\":\"active\"}"]),
    io:format("~p~n", [SpecR]),
    % POST Usage referencing spec
    io:format("(b) post_usage with spec... "),
    UR = rpc:call(T, ocs_rest_res_usage, post_usage,
        ["{\"id\":\"u301\",\"type\":\"VoiceUsage\",\"status\":\"inProgress\",\"usageSpecification\":{\"id\":\"sp2\"}}"]),
    io:format("~p~n", [UR]),
    % Try GET u-201 (created earlier, still exists?)
    io:format("(c) get_usage id=u-201 (created earlier)... "),
    GR1 = rpc:call(T, ocs_rest_res_usage, get_usage, ["u-201", "all"]),
    io:format("~p~n", [GR1]),
    halt(0).
