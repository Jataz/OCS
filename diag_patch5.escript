#!/usr/bin/env escript
%%! -name p5@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
-include("/home/otp/lib/ocs-3.4.73/include/ocs.hrl").

main(_) ->
    T = 'ocs@host1.local',
    pong = net_adm:ping(T),
    % Real encoder (what patch_client2 actually gets):
    % client(#client{address=..., port=undefined, secret=undefined, password_required=true})
    % The actual encoder output:
    RealStruct = {struct, [
        {"href","/ocs/v1/client/192.168.15.25"},
        {"id","192.168.15.25"},
        {"identifier",""},
        {"protocol","DIAMETER"},
        {"trusted",true}
    ]},
    io:format("Real struct (5 fields, note passwordRequired/port/secret MISSING):~n  ~p~n~n", [RealStruct]),
    Ops = {array, [{struct, [{"op","replace"},{"path","/trusted"},{"value",true}]},
                   {struct, [{"op","replace"},{"path","/passwordRequired"},{"value",false}]}]},
    io:format("Running ocs_rest:patch on REAL struct (passwordRequired missing)...~n"),
    Res = (catch rpc:call(T, ocs_rest, patch, [Ops, RealStruct])),
    io:format("Result: ~p~n", [Res]),
    halt(0).
