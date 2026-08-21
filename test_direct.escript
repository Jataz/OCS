#!/usr/bin/env escript
%%! -name hotloader5@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
-include("/home/otp/lib/ocs-3.4.73/include/ocs.hrl").

main(_) ->
    T = 'ocs@host1.local',
    pong = net_adm:ping(T),
    Json = "{\"id\":\"usage-test-5\",\"type\":\"AAAAccountingUsage\",\"status\":\"completed\",\"description\":\"X\"}",
    Res = rpc:call(T, ocs_rest_res_usage, post_usage, [Json]),
    io:format("post_usage direct: ~p~n", [Res]),
    halt(0).
