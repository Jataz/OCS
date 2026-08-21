#!/usr/bin/env escript
%%! -name p2@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
-include("/home/otp/lib/ocs-3.4.73/include/ocs.hrl").

main(_) ->
    T = 'ocs@host1.local',
    pong = net_adm:ping(T),
    % find_client("192.168.15.25") -> calls inet_parse internally
    case rpc:call(T, ocs, find_client, ["192.168.15.25"]) of
        {ok, Client} ->
            io:format("STEP1 Found client: ~p~n~n", [Client]),
            Json = rpc:call(T, ocs_rest_res_client, client, [Client]),
            io:format("STEP2 client(#client{}) Json struct:~n  ~p~n~n", [Json]),
            % Step 3: Operations (JSON Patch RFC 6902)
            Ops = {array, [{struct, [{"op","replace"},{"path","/trusted"},{"value",true}]},
                           {struct, [{"op","replace"},{"path","/passwordRequired"},{"value",false}]}]},
            io:format("STEP3 Operations (mochijson decoded):~n  ~p~n~n", [Ops]),
            io:format("STEP4 Calling ocs_rest:patch(Ops, Json)...~n"),
            Res = (catch rpc:call(T, ocs_rest, patch, [Ops, Json])),
            io:format("STEP4 Result:~n  ~p~n~n", [Res]),
            case Res of
                {struct, _} = JS2 ->
                    io:format("STEP5 convert back via client({struct,...}):~n"),
                    R2 = (catch rpc:call(T, ocs_rest_res_client, client, [JS2])),
                    io:format("  ~p~n", [R2]);
                _ -> ok
            end;
        Err -> io:format("find_client error: ~p~n", [Err])
    end,
    halt(0).
