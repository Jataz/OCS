#!/usr/bin/env escript
%%! -name hotloader3@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
-include("/home/otp/lib/ocs-3.4.73/include/ocs.hrl").

main(_) ->
    T = 'ocs@host1.local',
    pong = net_adm:ping(T),
    Json = "{\"id\":\"usage-test-2\",\"type\":\"AAAAccountingUsage\",\"status\":\"completed\",\"description\":\"Test usage from BSS\"}",
    Res = rpc:call(T, ocs_rest_res_usage, post_usage, [Json]),
    io:format("post_usage: ~p~n", [Res]),
    halt(0).
