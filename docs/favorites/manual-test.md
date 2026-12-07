## `GET /api/favorites` (signed-in user only)

Signed-in cases need the session cookie: copy the `Cookie` request header of
any page request from the browser's DevTools (Network tab) after signing in.

Each command prints `expect: ...` first, then the response body and
`=> got [status]`.

```sh
T='<paste from DevTools>'   # single quotes: the value contains ";"
C="Cookie: $T"
B=http://localhost:3000/api/favorites
W='\n=> got [%{http_code}]\n\n'

echo 'expect: [401] {"error":"Not signed in."}' &&
  curl -s -w "$W" $B

echo 'expect: [400] "Invalid query." with details for type' &&
  curl -s -w "$W" "$B?type=bogus"

echo "expect: [200] only this user's favorites, newest first" &&
  curl -s -w "$W" -H "$C" $B

echo 'expect: [200] only "pattern" rows titled with "sock" and tagged "lace"; the empty status is ignored' &&
  curl -s -w "$W" -H "$C" "$B?q=sock&type=pattern&status=&tag=lace"

echo 'expect: [200] only titles that contain "%", not every row' &&
  curl -s -w "$W" -H "$C" "$B?q=%25"
```

With a second account, the first account's favorites must not appear.

## `POST /api/favorites` (signed-in user only)

```sh
echo 'expect: [401] {"error":"Not signed in."}' &&
  curl -s -w "$W" -X POST -H 'content-type: application/json' \
    -d '{"title":"t","url":"https://example.com","type":"article"}' $B

echo 'expect: [400] {"error":"Invalid JSON body."}' &&
  curl -s -w "$W" -X POST -d 'nope' $B

echo 'expect: [400] "Invalid input." with details for url, type and tags' &&
  curl -s -w "$W" -X POST -H 'content-type: application/json' \
    -d '{"title":"t","url":"ftp://x","type":"x","tags":"lace"}' $B

echo 'expect: [201] the created row with id, tags and created_at (no user_id)' &&
  curl -s -w "$W" -X POST -H "$C" -H 'content-type: application/json' \
    -d '{"title":"Lace socks","url":"https://example.com/socks","type":"pattern","tags":["lace","socks"],"status":"trying"}' $B

echo 'expect: [201] the row belongs to the signed-in user; user_id in the body is dropped by Zod' &&
  curl -s -w "$W" -X POST -H "$C" -H 'content-type: application/json' \
    -d '{"title":"t","url":"https://example.com","type":"other","user_id":"00000000-0000-0000-0000-000000000000"}' $B
```

## `PATCH /api/favorites/[id]` (signed-in user only)

`ID` is one of this user's favorites (for example the `id` in a `POST`
response). `OTHER` is a favorite created by a second account. The body is
checked before the session, so the 401 case sends a valid body.

```sh
ID=<id of this user's favorite>
OTHER=<id of a second account's favorite>
J='content-type: application/json'

echo 'expect: [401] {"error":"Not signed in."}' &&
  curl -s -w "$W" -X PATCH -H "$J" -d '{"status":"done"}' $B/$ID

echo 'expect: [400] {"error":"Invalid JSON body."}' &&
  curl -s -w "$W" -X PATCH -H "$C" -d 'nope' $B/$ID

echo 'expect: [400] formErrors: ["No field is set."]' &&
  curl -s -w "$W" -X PATCH -H "$C" -H "$J" -d '{}' $B/$ID

echo 'expect: [400] formErrors: ["No field is set."] (unknown keys are dropped)' &&
  curl -s -w "$W" -X PATCH -H "$C" -H "$J" -d '{"foo":1}' $B/$ID

echo 'expect: [400] fieldErrors for id' &&
  curl -s -w "$W" -X PATCH -H "$C" -H "$J" -d '{"status":"done"}' $B/abc

echo 'expect: [400] fieldErrors for tags: "Tags must be unique." (case is ignored)' &&
  curl -s -w "$W" -X PATCH -H "$C" -H "$J" -d '{"tags":["wool","Wool"]}' $B/$ID

echo 'expect: [400] fieldErrors for title (empty)' &&
  curl -s -w "$W" -X PATCH -H "$C" -H "$J" -d '{"title":"  "}' $B/$ID

echo 'expect: [400] fieldErrors for title (title cannot be null)' &&
  curl -s -w "$W" -X PATCH -H "$C" -H "$J" -d '{"title":null}' $B/$ID

echo 'expect: [200] status "done", tags ["lace","wool"], updated_at later than created_at; other fields unchanged' &&
  curl -s -w "$W" -X PATCH -H "$C" -H "$J" -d '{"status":"done","tags":["Lace"," WOOL "]}' $B/$ID

echo 'expect: [200] thumbnail_url, status and notes are null, tags is []' &&
  curl -s -w "$W" -X PATCH -H "$C" -H "$J" \
    -d '{"thumbnail_url":null,"status":null,"notes":null,"tags":null}' $B/$ID

echo 'expect: [404] {"error":"Favorite not found."}' &&
  curl -s -w "$W" -X PATCH -H "$C" -H "$J" -d '{"status":"done"}' $B/999999

echo "expect: [404] {\"error\":\"Favorite not found.\"} (another user's row looks missing)" &&
  curl -s -w "$W" -X PATCH -H "$C" -H "$J" -d '{"status":"done"}' $B/$OTHER
```

## `DELETE /api/favorites/[id]` (signed-in user only)

Run this after the `PATCH` cases: it deletes `ID`.

```sh
echo 'expect: [401] {"error":"Not signed in."}' &&
  curl -s -w "$W" -X DELETE $B/$ID

echo 'expect: [400] fieldErrors for id' &&
  curl -s -w "$W" -X DELETE -H "$C" $B/abc

echo "expect: [404] {\"error\":\"Favorite not found.\"} (another user's row is not deleted)" &&
  curl -s -w "$W" -X DELETE -H "$C" $B/$OTHER

echo 'expect: [204] empty body' &&
  curl -s -w "$W" -X DELETE -H "$C" $B/$ID

echo 'expect: [404] {"error":"Favorite not found."} (already deleted)' &&
  curl -s -w "$W" -X DELETE -H "$C" $B/$ID
```

With the second account, check that `OTHER` still exists.
