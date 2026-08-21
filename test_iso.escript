#!/usr/bin/env escript
%%! -name hl7@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
main(_) ->
    T = 'ocs@host1.local',
    pong = net_adm:ping(T),
    A = "2026-08-20T12:00:00.000Z",
    % Strip trailing Z
    B = string:trim(A, trailing, "Z"),
    R = rpc:call(T, ocs_rest, iso8601, [B]),
    io:format("A=~p B=~p iso8601=~p~n", [A,B,R]),
    halt(0).
