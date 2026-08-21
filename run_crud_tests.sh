#!/bin/bash
set -e
BASE=http://localhost:8080
AUTH="-u admin:admin"
HDR_JSON="-H Content-Type: application/json"

echo "===== 1. POST UsageSpecification"
ETAG_USPEC=$(curl -sS $AUTH -X POST $HDR_JSON \
  -d '{"id":"myspec-1","name":"CustomDataUsage","description":"Custom Data Usage Spec","version":"1.0","status":"active","version":"1","@type":"UsageSpecification"}' \
  $BASE/usageManagement/v1/usageSpecification -i | tee /tmp/r1.txt \
  | grep -i '^ETag:' | awk '{print $2}' | tr -d '\r')
echo "Spec created (ETag=$ETAG_USPEC)"
echo "Response:"
cat /tmp/r1.txt | tail -1
echo ""

echo "===== 2. GET UsageSpecification by id"
curl -sS $AUTH $BASE/usageManagement/v1/usageSpecification/myspec-1
echo ""

echo "===== 3. POST Usage (complex, referencing myspec-1)"
ETAG_USAGE=$(curl -sS $AUTH -X POST $HDR_JSON \
  -d '{"id":"u-100","type":"CustomDataUsage","status":"completed","description":"Data upload","usageDate":"2026-08-20T12:00:00.000Z","usageSpecification":{"id":"myspec-1"},"usageCharacteristic":[{"name":"uplinkOctets","value":"10485760"},{"name":"downlinkOctets","value":"5242880"}],"ratedProductUsage":[{"taxIncludedRatingAmount":99,"ratingAmountType":"UsageCharge"}],"relatedParty":[{"id":"sub1001","role":"customer"}]}' \
  $BASE/usageManagement/v1/usage -i | tee /tmp/r2.txt \
  | grep -i '^ETag:' | awk '{print $2}' | tr -d '\r')
echo "Created usage ETag=$ETAG_USAGE"
echo "Response:"
cat /tmp/r2.txt | tail -1
echo ""

echo "===== 4. GET Usage by id"
curl -sS $AUTH $BASE/usageManagement/v1/usage/idu-100
echo ""

echo "===== 5. DELETE Usage"
curl -sS $AUTH -X DELETE $BASE/usageManagement/v1/usage/idu-100 -w "HTTP:%{http_code}\n"
echo ""

echo "===== 6. GET after DELETE (expect 404)"
curl -sS $AUTH $BASE/usageManagement/v1/usage/idu-100 -w "HTTP:%{http_code}\n" | head -c 120
echo ""

echo "===== 7. DELETE UsageSpecification"
curl -sS $AUTH -X DELETE $BASE/usageManagement/v1/usageSpecification/myspec-1 -w "HTTP:%{http_code}\n"

echo "===== DONE ====="
