#!/usr/bin/env escript
%%! -name p3@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
-include("/home/otp/lib/ocs-3.4.73/include/ocs.hrl").

main(_) ->
    T = 'ocs@host1.local',
    pong = net_adm:ping(T),
    {ok, Client} = rpc:call(T, ocs, find_client, ["192.168.15.25"]),
    Etag = element(9, Client),
    io:format("client: ~p~netag=~p~n~n", [Client, Etag]),
    % Call patch_client2 directly, inside-module local fun via rpc won't work since local funs not accessible
    % So instead let's replicate its steps inside the escript context by calling raw funs:
    io:format("STEP: replicate patch_client2 by calling ocs_rest_res_client internal steps...~n"),
    % First, let's get the JSON encoding of client (done via code:get_function_location, but it's local fun!
    % So: call erlang:apply/3 with module and exported wrapper? No.
    % Easier: call the PATCH endpoint handler via its 4-arity patch_client function
    OpsJson = "[{\"op\":\"replace\",\"path\":\"/trusted\",\"value\":true},{\"op\":\"replace\",\"path\":\"/passwordRequired\",\"value\":false}]",
    CType = "application/json-patch+json",
    Id = "192.168.15.25",
    io:format("Calling patch_client(~p, ~p, ~p, ~p)...~n", [Id, Etag, CType, OpsJson]),
    Res = (catch rpc:call(T, ocs_rest_res_client, patch_client, [Id, Etag, CType, OpsJson])),
    io:format("Result: ~p~n~n", [Res]),
    % Now try without ETag (undefined)
    io:format("Calling patch_client with Etag=undefined...~n"),
    Res2 = (catch rpc:call(T, ocs_rest_res_client, patch_client, [Id, undefined, CType, OpsJson])),
    io:format("Result: ~p~n", [Res2]),
    halt(0).
