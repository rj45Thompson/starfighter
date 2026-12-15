# every finished item's check (or only the ids given), a few side by side; prints only failures
cd "$(dirname "$0")/.."; D=$(mktemp -d)
python -c "import json,sys;[print(x['id'],x['check'],sep='\t') for x in json.load(open('requirements.json',encoding='utf8'))['items'] if x.get('check') and x['state'] in ('done','red') and (not sys.argv[1:] or x['id'] in sys.argv[1:])]" "$@" | tr -d '\r' > "$D/list"
n=0; while IFS=$'\t' read -r id cmd; do (eval "$cmd" > "$D/$id.log" 2>&1 || touch "$D/$id.bad") < /dev/null & n=$((n+1)); [ $((n % ${PAR:-4})) = 0 ] && wait; done < "$D/list"; wait
node sim.test.mjs > "$D/sim.log" 2>&1 || touch "$D/sim.bad"
for f in "$D"/*.bad; do [ -e "$f" ] || continue; id=$(basename "$f" .bad); echo "== $id"; grep -v '^ok' "$D/$id.log" | tail -6; done; echo "$n checks run"
