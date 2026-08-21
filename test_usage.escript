#!/usr/bin/env escript
%%! -name hotloader2@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
-include("/home/otp/lib/ocs-3.4.73/include/ocs.hrl").

main(_) ->
    T = 'ocs@host1.local',
    pong = net_adm:ping(T),
    U = #usage{id = "t1", type = "AAAccountingUsage", status = completed,
            description = "d1"},
    Res = rpc:call(T, ocs, add_usage, [U]),
    io:format("add_usage result: ~p~n", [Res]),
    R2 = rpc:call(T, ocs, find_usage, ["t1"]),
    io:format("find_usage result: ~p~n", [R2]),
    halt(0).
