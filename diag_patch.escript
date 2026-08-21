#!/usr/bin/env escript
%%! -name p1@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
-include("/home/otp/lib/ocs-3.4.73/include/ocs.hrl").

main(_) ->
    T = 'ocs@host1.local',
    pong = net_adm:ping(T),
    % Step 1: find the client record
    {ok, Client} = rpc:call(T, ocs, find_client, [{{192,168,15,25}}]),
    io:format("Found client: ~p~n", [Client]),
    % Step 2: produce JSON representation (client encoder)
    Json = rpc:call(T, ocs_rest_res_client, client, [Client]),
    io:format("client(#client{}) JSON struct: ~p~n", [Json]),
    % Step 3: Operations (what curl sends)
    Ops = {array, [{struct, [{"op","replace"},{"path","/trusted"},{"value",true}]},
                   {struct, [{"op","replace"},{"path","/passwordRequired"},{"value",false}]}]},
    io:format("Ops (decoded mochijson): ~p~n", [Ops]),
    % Step 4: call ocs_rest:patch(Ops, Json)
    io:format("Calling ocs_rest:patch(Operations, JsonStruct)...~n"),
    Res = (catch rpc:call(T, ocs_rest, patch, [Ops, Json])),
    io:format("ocs_rest:patch result: ~p~n", [Res]),
    % Step 5: If OK, convert back to record
    case Res of
        {struct, _} = JS2 ->
            R2 = (catch rpc:call(T, ocs_rest_res_client, client, [JS2])),
            io:format("Back to #client{}: ~p~n", [R2]);
        _ -> ok
    end,
    halt(0).
