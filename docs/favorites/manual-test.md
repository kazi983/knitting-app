```sh
B=http://localhost:3001/api/favorites

curl --write-out '\n[%{http_code}]\n' -X POST -H 'content-type: application/json' -d '{"title":"test","url":"https://www.youtube.com/watch?v=p_R1UDsNOMk&t=274s","type":"video"}' $B
# → OK

curl --write-out '\n[%{http_code}]\n' -X GET $B
# → OK

curl --write-out '\n[%{http_code}]\n' -X DELETE $B/1
# → OK
```
