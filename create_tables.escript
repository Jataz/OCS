#!/usr/bin/env escript
%%! -name hotloader1@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
-include("/home/otp/lib/ocs-3.4.73/include/ocs.hrl").

main(_) ->
    T = 'ocs@host1.local',
    pong = net_adm:ping(T),
    Nodes = [T],
    UAttr = record_info(fields, usage),
    USAttr = record_info(fields, usage_spec),
    io:format("usage fields: ~p~nusage_spec fields: ~p~n", [UAttr, USAttr]),
    R1 = rpc:call(T, mnesia, create_table, [usage, [
        {disc_copies, Nodes},
        {user_properties, [{ocs, true}]},
        {attributes, UAttr}
    ]]),
    io:format("Create usage table: ~p~n", [R1]),
    R2 = rpc:call(T, mnesia, create_table, [usage_spec, [
        {disc_copies, Nodes},
        {user_properties, [{ocs, true}]},
        {attributes, USAttr}
    ]]),
    io:format("Create usage_spec table: ~p~n", [R2]),
    timer:sleep(100),
    Tables = rpc:call(T, mnesia, system_info, [tables]),
    io:format("Tables containing usage: ~p~n",
        [lists:filter(fun(X) -> lists:prefix("usage", atom_to_list(X)) end, Tables)]),
    halt(0).
