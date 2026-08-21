#!/usr/bin/env escript
%%! -name hlr30@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
-include("/home/otp/lib/ocs-3.4.73/include/ocs.hrl").

main(_) ->
    T = 'ocs@host1.local',
    pong = net_adm:ping(T),
    % Create dup1, then try again
    io:format("(a) first post dup1: "),
    R1 = rpc:call(T, ocs_rest_res_usage, post_usage,
        ["{\"id\":\"dup1\",\"type\":\"T\",\"status\":\"completed\"}"]),
    io:format("~p~n", [R1]),
    io:format("(b) second post dup1: "),
    R2 = rpc:call(T, ocs_rest_res_usage, post_usage,
        ["{\"id\":\"dup1\",\"type\":\"T\",\"status\":\"completed\"}"]),
    io:format("~p~n", [R2]),
    rpc:call(T, ocs, remove_usage, ["dup1"]),
    io:format("(c) get_usages empty query: "),
    R3 = rpc:call(T, ocs_rest_res_usage, get_usages, [[], []]),
    io:format("~p~n", [R3]),
    halt(0).
