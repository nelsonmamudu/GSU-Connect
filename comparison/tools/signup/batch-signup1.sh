set -e
run() { node /tmp/ck/shot-signup.mjs "$1" "$2" "$4" "$3" >/dev/null 2>&1; }
for pair in "15:faceid-offer" "16:faceid-why" "17:locked" "18:forgot" "19:reset-sent" "20:new-password" "21:role" "22:role-lecturer" "23:role-staff" "24:role-applicant"; do
  n=${pair%%:*}; s=${pair##*:}
  for w in 375 320; do
    run "$s" "/tmp/ck/sg/$n-$s-$w.png" "$w" light
    run "$s" "/tmp/ck/sg/$n-$s-$w-dark.png" "$w" dark
  done
  echo "shot $n $s"
done
