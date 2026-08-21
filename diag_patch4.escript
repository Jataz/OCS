#!/usr/bin/env escript
%%! -name p4@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
-include("/home/otp/lib/ocs-3.4.73/include/ocs.hrl").

main(_) ->
    T = 'ocs@host1.local',
    pong = net_adm:ping(T),
    {ok, Client} = rpc:call(T, ocs, find_client, ["192.168.15.25"]),
    Address = element(2, Client),
    ReqBody = "[{\"op\":\"replace\",\"path\":\"/trusted\",\"value\":true},{\"op\":\"replace\",\"path\":\"/passwordRequired\",\"value\":false}]",
    io:format("Address = ~p~n", [Address]),
    % Step 1: mochijson:decode(ReqBody)
    Ops = rpc:call(T, mochijson, decode, [ReqBody]),
    io:format("Step 1 mochijson decode OK: ~p~n", [Ops]),
    % Step 2: call client(Client) to get struct (LOCAL CALL, need to call via patch fun)
    io:format("Step 2: try calling client/1 via rpc (will fail, not exported)...~n"),
    ClientMod = ocs_rest_res_client,
    % Instead, let's see what the LOCAL encoder does — we can mirror it
    Fields = rpc:call(T, erlang, element, [1, rpc:call(T, code, which, [ClientMod])]),
    io:format("...alternatively: replicate the encoder (client/3)~n"),
    % Let's manually replicate what client(#client{}) does:
    Header = [{"href", "/ocs/v1/client/192.168.15.25"}, {"id", "192.168.15.25"}],
    Header2 = Header ++ [{"protocol", "DIAMETER"},
                          {"trusted", true},
                          {"passwordRequired", true}],
    Struct = {struct, Header2},
    io:format("Step 2 Simulated client struct = ~p~n", [Struct]),
    % Step 3: ocs_rest:patch(Ops, Struct)
    io:format("Step 3: ocs_rest:patch(Ops, Struct)...~n"),
    PRes = (catch rpc:call(T, ocs_rest, patch, [Ops, Struct])),
    io:format("Step 3 Result = ~p~n", [PRes]),
    case PRes of
        {struct, JS} ->
            io:format("Step 4: convert back via client({struct, ...})...~n"),
            Conv = (catch rpc:call(T, ClientMod, client, [{struct, JS}])),
            io:format("Step 4 Result: ~p~n", [Conv]);
        _ -> ok
    end,
    halt(0).
