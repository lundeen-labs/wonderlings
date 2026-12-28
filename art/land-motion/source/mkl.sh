# bash mkl.sh module land... : build several lands side by side and take one frame of each
m=$1; shift; bash mk.sh
for l in "$@"; do (python3 -c "import $m;$m.$l()" && node shot.mjs $l f/$l 3.3 0.5 2) 2>&1 | grep -v frames & done; wait
