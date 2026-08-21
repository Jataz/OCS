#!/usr/bin/env escript
%%! -name hlr80@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
-include("/home/otp/lib/ocs-3.4.73/include/ocs.hrl").

main(_) ->
    T = 'ocs@host1.local',
    timer:sleep(500),
    pong = net_adm:ping(T),
    io:format("=== Tables exist? ===~n"),
    All = rpc:call(T, mnesia, system_info, [tables]),
    io:format("All tables count: ~p~n", [length(All)]),
    HasU = lists:member(usage, All),
    HasS = lists:member(usage_spec, All),
    io:format("usage table present: ~p  usage_spec present: ~p~n", [HasU, HasS]),
    if HasU -> io:format("usage size: ~p~n", [rpc:call(T, mnesia, table_info, [usage, size])]);
       true -> ok end,
    if HasS -> io:format("usage_spec size: ~p~n", [rpc:call(T, mnesia, table_info, [usage_spec, size])]);
       true -> ok end,
    io:format("~n=== Try to post a simple usage via direct RPC ===~n"),
    R = rpc:call(T, ocs_rest_res_usage, post_usage,
        ["{\"id\":\"tst\",\"type\":\"X\",\"status\":\"completed\"}"]),
    io:format("post_usage result: ~p~n", [R]),
    halt(0).
