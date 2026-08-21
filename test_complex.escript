#!/usr/bin/env escript
%%! -name hotloader6@host1.local -pa /home/otp/lib/ocs-3.4.73/ebin
-include("/home/otp/lib/ocs-3.4.73/include/ocs.hrl").

main(_) ->
    T = 'ocs@host1.local',
    pong = net_adm:ping(T),
    Json = "{\"id\":\"u-200\",\"type\":\"CustomDataUsage\",\"status\":\"completed\",\"description\":\"Data upload\",\"usageDate\":\"2026-08-20T12:00:00.000Z\",\"usageSpecification\":{\"id\":\"myspec-1\"},\"usageCharacteristic\":[{\"name\":\"uplinkOctets\",\"value\":\"10485760\"}],\"ratedProductUsage\":[{\"taxIncludedRatingAmount\":99,\"ratingAmountType\":\"UsageCharge\"}],\"relatedParty\":[{\"id\":\"sub1001\",\"role\":\"customer\"}]}",
    io:format("Trying post_usage...~n"),
    try rpc:call(T, ocs_rest_res_usage, post_usage, [Json]) of
        {badrpc, Reason} -> io:format("badrpc: ~p~n", [Reason]);
        Else -> io:format("OK: ~p~n", [Else])
    catch
        E:R:Stk -> io:format("CAUGHT ~p:~p~n~p~n", [E,R,Stk])
    end,
    halt(0).
